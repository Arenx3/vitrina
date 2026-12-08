#!/usr/bin/env node
/**
 * Validates agent skills against the Agent Skills specification
 * (https://agentskills.io/specification) and checks that every bundled file a
 * skill points to exists, with the exact same letter case.
 *
 * Usage:
 *   node scripts/validate-skill.mjs              validates every skills/<name>/
 *   node scripts/validate-skill.mjs <dir> ...    validates the given skill folders
 *
 * Exits with 1 when any skill has errors. Node 18+, no dependencies.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

export const LIMITS = Object.freeze({
  name: 64,
  description: 1024,
  compatibility: 500,
  bodyLines: 500,
});

const NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const KNOWN_FIELDS = new Set(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools']);

/** Folders inside a skill. A path in code that starts with one of them is a reference to a bundled file. */
export const BUNDLED_DIRS = Object.freeze(['reference', 'references', 'scripts', 'gallery', 'assets']);

/** Characters that mark a path as a template (`reference/<id>.md`), which is not checked. */
const PLACEHOLDER_CHARS = /[<>*{}$?[\]]/;

export class FrontmatterError extends Error {
  constructor(message, line) {
    super(line ? `line ${line}: ${message}` : message);
    this.name = 'FrontmatterError';
    this.line = line;
  }
}

// ---------------------------------------------------------------------------
// Frontmatter
// ---------------------------------------------------------------------------

/**
 * Splits a SKILL.md into its frontmatter data and its markdown body.
 *
 * Supports the YAML subset skills use: top-level `key: value` pairs, plain
 * scalars (also continued on indented lines), single and double quoted
 * scalars, block scalars (`|` and `>` with optional chomping) and one level
 * of nested mapping such as `metadata`. Anything else is reported instead of
 * being guessed, because agents parse this block with a full YAML parser and
 * a value that only looks right here can break the skill there.
 */
export function parseSkillFile(text) {
  const lines = normalizeNewlines(text).replace(/^﻿/, '').split('\n');
  if (lines[0].trimEnd() !== '---') {
    throw new FrontmatterError('SKILL.md must start with a "---" line that opens the frontmatter');
  }
  const end = lines.findIndex((line, i) => i > 0 && line.trimEnd() === '---');
  if (end === -1) throw new FrontmatterError('frontmatter is never closed with a "---" line');

  return {
    data: parseMappingBlock(lines.slice(1, end), 2, true),
    body: lines.slice(end + 1).join('\n'),
    bodyStartLine: end + 2,
  };
}

function normalizeNewlines(text) {
  return text.replace(/\r\n?/g, '\n');
}

const isBlankOrComment = (line) => /^\s*(?:#.*)?$/.test(line);
const indentOf = (line) => /^ */.exec(line)[0].length;

/**
 * Parses `key: value` lines that all share the indentation of the first one.
 * `firstLine` is the file line number of lines[0], used in error messages.
 */
function parseMappingBlock(lines, firstLine, allowNesting) {
  const result = {};
  let indent = -1;
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const lineNo = firstLine + i;
    if (isBlankOrComment(raw)) {
      i++;
      continue;
    }
    if (/^\s*\t/.test(raw)) throw new FrontmatterError('tabs are not allowed for indentation', lineNo);
    if (indent === -1) indent = indentOf(raw);
    if (indentOf(raw) !== indent) throw new FrontmatterError('unexpected indentation', lineNo);

    const match = /^ *([A-Za-z0-9_][A-Za-z0-9_.-]*):(?:[ \t]+(.*))?$/.exec(raw);
    if (!match) throw new FrontmatterError(`expected "key: value", got "${raw.trim()}"`, lineNo);
    const [, key, rawValue = ''] = match;
    if (Object.prototype.hasOwnProperty.call(result, key)) {
      throw new FrontmatterError(`"${key}" is defined twice`, lineNo);
    }
    const value = rawValue.trim();
    i++;

    const block = takeMoreIndented(lines, i, indent);
    const blockStart = firstLine + i;
    i += block.length;
    const hasBlock = block.some((line) => !isBlankOrComment(line));

    if (value === '' || value.startsWith('#')) {
      if (!hasBlock) {
        result[key] = null;
      } else if (!allowNesting) {
        throw new FrontmatterError(`"${key}" nests more than one level, which is not supported`, lineNo);
      } else {
        result[key] = parseMappingBlock(block, blockStart, false);
      }
    } else if (value[0] === '|' || value[0] === '>') {
      const header = /^([|>])([+-]?)\s*(?:#.*)?$/.exec(value);
      if (!header) throw new FrontmatterError(`unsupported block scalar header "${value}"`, lineNo);
      result[key] = readBlockScalar(block, header[1], header[2]);
    } else {
      result[key] = parseInlineScalar(value, lineNo, hasBlock ? block : []);
    }
  }
  return result;
}

/** Lines after `start` that are blank or indented deeper than `indent`. Trailing blank lines are left out. */
function takeMoreIndented(lines, start, indent) {
  let end = start;
  while (end < lines.length && (lines[end].trim() === '' || indentOf(lines[end]) > indent)) end++;
  while (end > start && lines[end - 1].trim() === '') end--;
  return lines.slice(start, end);
}

function readBlockScalar(block, style, chomping) {
  const contentIndent = Math.min(...block.filter((l) => l.trim() !== '').map(indentOf));
  const lines = block.map((l) => (l.trim() === '' ? '' : l.slice(contentIndent)));
  let text;
  if (style === '|') {
    text = lines.join('\n');
  } else {
    text = '';
    let previousWasText = false;
    for (const line of lines) {
      if (line === '') {
        text += '\n';
        previousWasText = false;
      } else {
        text += (previousWasText ? ' ' : '') + line;
        previousWasText = true;
      }
    }
  }
  text = text.replace(/\n+$/, '');
  if (chomping === '-' || text === '') return text;
  return `${text}\n`;
}

function parseInlineScalar(value, lineNo, continuation) {
  const first = value[0];
  if (first === '"' || first === "'") {
    if (continuation.length) {
      throw new FrontmatterError('quoted values that span several lines are not supported; use ">" instead', lineNo);
    }
    return first === '"' ? readDoubleQuoted(value, lineNo) : readSingleQuoted(value, lineNo);
  }
  if ('[{'.includes(first)) {
    throw new FrontmatterError('flow collections ([...] or {...}) are not supported; quote the value or use a block mapping', lineNo);
  }
  if ('@`&*!%,]}'.includes(first) || /^[-?:](?:\s|$)/.test(value)) {
    throw new FrontmatterError(`a plain value cannot start with "${first}"; wrap it in quotes`, lineNo);
  }

  const parts = [stripTrailingComment(value)];
  for (const line of continuation) {
    if (line.trim() === '') parts.push('\n');
    else parts.push(stripTrailingComment(line.trim()));
  }
  const text = parts.reduce((acc, part) => {
    if (part === '\n') return `${acc}\n`;
    return acc === '' || acc.endsWith('\n') ? acc + part : `${acc} ${part}`;
  }, '');

  if (/:(?:\s|$)/.test(text)) {
    throw new FrontmatterError('a plain value contains ": ", which YAML reads as a new key; wrap the value in quotes or use ">"', lineNo);
  }
  return text;
}

function stripTrailingComment(text) {
  const hash = text.search(/\s#/);
  return (hash === -1 ? text : text.slice(0, hash)).trim();
}

function assertOnlyComment(rest, lineNo) {
  if (!/^\s*(?:#.*)?$/.test(rest)) {
    throw new FrontmatterError(`unexpected text after the closing quote: "${rest.trim()}"`, lineNo);
  }
}

function readDoubleQuoted(value, lineNo) {
  const escapes = { '"': '"', '\\': '\\', '/': '/', n: '\n', t: '\t', r: '\r', '0': '\0', ' ': ' ' };
  let out = '';
  for (let i = 1; i < value.length; i++) {
    const ch = value[i];
    if (ch === '"') {
      assertOnlyComment(value.slice(i + 1), lineNo);
      return out;
    }
    if (ch !== '\\') {
      out += ch;
      continue;
    }
    const next = value[++i];
    if (next === 'u' && /^[0-9a-fA-F]{4}$/.test(value.slice(i + 1, i + 5))) {
      out += String.fromCharCode(parseInt(value.slice(i + 1, i + 5), 16));
      i += 4;
    } else if (next !== undefined && Object.prototype.hasOwnProperty.call(escapes, next)) {
      out += escapes[next];
    } else {
      throw new FrontmatterError(`unknown escape "\\${next ?? ''}" in a double-quoted value`, lineNo);
    }
  }
  throw new FrontmatterError('double-quoted value is never closed', lineNo);
}

function readSingleQuoted(value, lineNo) {
  let out = '';
  for (let i = 1; i < value.length; i++) {
    if (value[i] !== "'") {
      out += value[i];
    } else if (value[i + 1] === "'") {
      out += "'";
      i++;
    } else {
      assertOnlyComment(value.slice(i + 1), lineNo);
      return out;
    }
  }
  throw new FrontmatterError('single-quoted value is never closed', lineNo);
}

// ---------------------------------------------------------------------------
// References
// ---------------------------------------------------------------------------

/**
 * Lists the local paths a markdown document points at.
 *
 * - `link`: targets of inline links, images and reference definitions,
 *   resolved against the folder of the document.
 * - `code`: tokens inside inline code or fenced blocks that start with a
 *   bundled folder (`scripts/serve.mjs`), resolved against the skill root.
 *
 * External URLs, anchors and template paths with placeholders are skipped.
 */
export function findReferences(markdown) {
  const refs = [];
  let fence = null;

  normalizeNewlines(markdown).split('\n').forEach((line, index) => {
    const lineNo = index + 1;
    if (fence) {
      if (fence.test(line)) fence = null;
      else collectCodeTokens(line, lineNo, refs);
      return;
    }
    const opening = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    if (opening) {
      const marker = opening[1];
      fence = new RegExp(`^ {0,3}${marker[0] === '`' ? '`' : '~'}{${marker.length},}\\s*$`);
      return;
    }

    const prose = line.replace(/(`+)([\s\S]*?[^`])\1(?!`)/g, (_, ticks, code) => {
      collectCodeTokens(code, lineNo, refs);
      return ' '.repeat(ticks.length * 2 + code.length);
    });

    const definition = /^ {0,3}\[[^\]]+\]:\s*(<[^>]*>|\S+)/.exec(prose);
    if (definition) addLink(definition[1], lineNo, refs);

    const inline = /!?\[(?:[^[\]]|\[[^\]]*\])*\]\(\s*(<[^>]*>|[^\s)]+)(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/g;
    for (const match of prose.matchAll(inline)) addLink(match[1], lineNo, refs);
  });

  return refs;
}

function addLink(rawTarget, line, refs) {
  let target = rawTarget.replace(/^<|>$/g, '');
  if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('#') || target.startsWith('//')) return;
  target = target.replace(/[#?].*$/, '');
  if (!target) return;
  try {
    target = decodeURIComponent(target);
  } catch {
    // keep the raw target; the existence check will report it
  }
  refs.push({ kind: 'link', target, line });
}

function collectCodeTokens(code, line, refs) {
  for (const raw of code.split(/[\s"'`(),;=|]+/)) {
    const token = raw.replace(/[.:]+$/, '');
    const bare = token.replace(/^\.\//, '');
    const top = bare.split('/')[0];
    if (!bare.includes('/') || !BUNDLED_DIRS.includes(top) || PLACEHOLDER_CHARS.test(bare)) continue;
    refs.push({ kind: 'code', target: bare, line });
  }
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

/** Validates one skill folder. Returns lists of error and warning messages. */
export function validateSkill(skillDir) {
  const root = path.resolve(skillDir);
  const errors = [];
  const warnings = [];
  const skillFile = path.join(root, 'SKILL.md');

  if (!existsSync(skillFile)) {
    errors.push('SKILL.md not found');
    return { errors, warnings };
  }
  if (!existsWithExactCase(root, 'SKILL.md')) {
    errors.push('SKILL.md must be spelled in uppercase exactly as "SKILL.md"');
  }

  let parsed;
  try {
    parsed = parseSkillFile(readFileSync(skillFile, 'utf8'));
  } catch (error) {
    if (!(error instanceof FrontmatterError)) throw error;
    errors.push(`SKILL.md frontmatter: ${error.message}`);
    return { errors, warnings };
  }

  checkFrontmatter(parsed.data, path.basename(root), errors, warnings);

  const bodyLines = parsed.body.split('\n').length;
  if (bodyLines > LIMITS.bodyLines) {
    warnings.push(`SKILL.md body has ${bodyLines} lines; keep it under ${LIMITS.bodyLines} and move detail into reference files`);
  }

  checkReferences(root, errors);
  return { errors, warnings };
}

function checkFrontmatter(data, folderName, errors, warnings) {
  const field = (key) => `frontmatter "${key}"`;

  const { name } = data;
  if (name === undefined) {
    errors.push(`${field('name')} is required`);
  } else if (typeof name !== 'string' || name === '') {
    errors.push(`${field('name')} must be a non-empty string`);
  } else {
    if (name.length > LIMITS.name) errors.push(`${field('name')} is ${name.length} characters; the limit is ${LIMITS.name}`);
    if (!NAME_PATTERN.test(name)) {
      errors.push(`${field('name')} "${name}" may only use a-z, 0-9 and single hyphens, and cannot start or end with a hyphen`);
    }
    if (name !== folderName) errors.push(`${field('name')} "${name}" must match the folder name "${folderName}"`);
  }

  const { description } = data;
  if (description === undefined) {
    errors.push(`${field('description')} is required`);
  } else if (typeof description !== 'string' || description.trim() === '') {
    errors.push(`${field('description')} must be a non-empty string`);
  } else if (description.length > LIMITS.description) {
    errors.push(`${field('description')} is ${description.length} characters; the limit is ${LIMITS.description}`);
  }

  if ('license' in data && (typeof data.license !== 'string' || data.license === '')) {
    errors.push(`${field('license')} must be a non-empty string`);
  }

  if ('compatibility' in data) {
    const value = data.compatibility;
    if (typeof value !== 'string' || value === '') errors.push(`${field('compatibility')} must be a non-empty string`);
    else if (value.length > LIMITS.compatibility) {
      errors.push(`${field('compatibility')} is ${value.length} characters; the limit is ${LIMITS.compatibility}`);
    }
  }

  if ('metadata' in data) {
    const value = data.metadata;
    if (value === null || typeof value !== 'object') {
      errors.push(`${field('metadata')} must be a mapping of keys to string values`);
    } else {
      for (const [key, entry] of Object.entries(value)) {
        if (typeof entry !== 'string') errors.push(`${field(`metadata.${key}`)} must be a string`);
      }
    }
  }

  if ('allowed-tools' in data && typeof data['allowed-tools'] !== 'string') {
    errors.push(`${field('allowed-tools')} must be a space-separated string`);
  }

  for (const key of Object.keys(data)) {
    if (!KNOWN_FIELDS.has(key)) {
      warnings.push(`${field(key)} is not part of the Agent Skills spec; some agents will ignore it`);
    }
  }
}

/** Follows references from SKILL.md through every markdown file it reaches inside the skill. */
function checkReferences(root, errors) {
  const queue = ['SKILL.md'];
  const visited = new Set(queue);

  while (queue.length) {
    const file = queue.shift();
    const markdown = readFileSync(path.join(root, file), 'utf8');

    for (const ref of findReferences(markdown)) {
      const where = `${file}:${ref.line}`;
      if (ref.kind === 'link' && path.isAbsolute(ref.target)) {
        errors.push(`${where}: "${ref.target}" is an absolute path; use a path relative to the file`);
        continue;
      }
      const base = ref.kind === 'link' ? path.dirname(path.join(root, file)) : root;
      const resolved = path.resolve(base, ref.target);
      const relative = path.relative(root, resolved);

      if (relative.startsWith('..') || path.isAbsolute(relative)) {
        errors.push(`${where}: "${ref.target}" points outside the skill folder, which is not installed with it`);
        continue;
      }
      if (!existsSync(resolved)) {
        errors.push(`${where}: "${ref.target}" does not exist`);
        continue;
      }
      if (!existsWithExactCase(root, relative)) {
        errors.push(`${where}: "${ref.target}" exists with different letter case; it breaks on case-sensitive file systems`);
        continue;
      }

      const key = toPosix(relative);
      if (key.toLowerCase().endsWith('.md') && statSync(resolved).isFile() && !visited.has(key)) {
        visited.add(key);
        queue.push(key);
      }
    }
  }
}

function existsWithExactCase(root, relative) {
  let current = root;
  for (const segment of toPosix(relative).split('/').filter(Boolean)) {
    if (segment === '.') continue;
    let entries;
    try {
      entries = readdirSync(current);
    } catch {
      return false;
    }
    if (!entries.includes(segment)) return false;
    current = path.join(current, segment);
  }
  return true;
}

const toPosix = (p) => p.split(path.sep).join('/');

/** Every folder under `<repo>/skills/` that holds a SKILL.md. */
export function findSkillDirs(repoRoot) {
  const container = path.join(repoRoot, 'skills');
  if (!existsSync(container)) return [];
  return readdirSync(container, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(path.join(container, entry.name, 'SKILL.md')))
    .map((entry) => path.join(container, entry.name))
    .sort();
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

export function main(args, { cwd = process.cwd(), log = console.log } = {}) {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const dirs = args.length ? args.map((arg) => path.resolve(cwd, arg)) : findSkillDirs(repoRoot);

  if (dirs.length === 0) {
    log('No skills found. Pass a skill folder or run from a repository with skills/<name>/SKILL.md.');
    return 1;
  }

  let failed = 0;
  for (const dir of dirs) {
    const { errors, warnings } = validateSkill(dir);
    const label = toPosix(path.relative(cwd, dir)) || '.';
    log(`${errors.length ? 'FAIL' : 'ok  '} ${label}`);
    for (const message of errors) log(`  error: ${message}`);
    for (const message of warnings) log(`  warning: ${message}`);
    if (errors.length) failed++;
  }
  return failed ? 1 : 0;
}

function isEntryPoint() {
  if (!process.argv[1]) return false;
  const self = fileURLToPath(import.meta.url);
  const invoked = path.resolve(process.argv[1]);
  return process.platform === 'win32' ? self.toLowerCase() === invoked.toLowerCase() : self === invoked;
}

if (isEntryPoint()) process.exitCode = main(process.argv.slice(2));
