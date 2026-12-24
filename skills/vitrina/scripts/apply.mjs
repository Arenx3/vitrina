#!/usr/bin/env node
/**
 * Writes the chosen direction into the project (reference/apply.md): its
 * tokens in the format the stack uses, mapped onto the names the project
 * already declares, and DESIGN.md with the system, why it fits and the rules
 * that keep later work consistent.
 *
 * Nothing outside .vitrina/ is written until the diff has been shown. The
 * first call stages every file in .vitrina/apply/ and prints the diff;
 * --write then writes exactly what was staged, and refuses when a target
 * changed since.
 *
 * Usage:
 *   node scripts/apply.mjs [project-dir] [--from <run>] [--direction <id>]
 *        [--format tailwind-v4|tailwind-v3|shadcn|css|json] [--out <file>] [--map <map.json>] [--json]
 *   node scripts/apply.mjs [project-dir] --write
 *
 * Node 18+, no dependencies.
 */

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { checkComponent, componentRecipes, findComponents, findSizedControls, recipeText, vocabulary } from './components.mjs';
import { contrastRatio, oklchOf, parseColor } from './contrast.mjs';
import { scan, walk } from './discover.mjs';
import { AXES, patternLibrary, patternsFor, recipeDesign, screenArchetype } from './explore.mjs';
import { findSource } from './refine.mjs';
import { PHONE_GUTTER, PHONE_QUERY, PHONE_TAP, declarations, phoneDeclarations } from './tokens-css.mjs';

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const toPosix = (p) => p.split(path.sep).join('/');

export const FORMATS = ['tailwind-v4', 'tailwind-v3', 'shadcn', 'css', 'json'];
const MARK = 'vitrina:start';
const MARK_END = 'vitrina:end';

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function readText(file) {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return null;
  }
}

const sha = (text) => (text === null ? null : createHash('sha256').update(text).digest('hex'));
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ---------------------------------------------------------------------------
// Pick and lineage
// ---------------------------------------------------------------------------

/** Every pick from the explore run to this one, oldest first: run, command, picked direction, action, notes. */
export function history(root, runId) {
  const rows = [];
  const seen = new Set();
  for (let id = runId; id && !seen.has(id); ) {
    seen.add(id);
    const dir = path.join(root, '.vitrina', 'runs', id);
    const run = readJson(path.join(dir, 'run.json')) ?? {};
    const choice = readJson(path.join(dir, 'choice.json'));
    const entry = (run.directions ?? []).find((d) => d?.id === choice?.direction);
    const tokens = choice ? readJson(path.join(dir, choice.direction, 'tokens.json')) : null;
    rows.push({
      run: id,
      command: run.command ?? /^\d+-(\w+)/.exec(id)?.[1] ?? null,
      direction: choice?.direction ?? null,
      letter: choice?.letter ?? null,
      name: tokens?.name ?? choice?.name ?? null,
      action: choice?.action ?? null,
      notes: String(choice?.notes ?? '').trim(),
      adaptations: Array.isArray(entry?.adaptations) ? entry.adaptations : [],
    });
    id = run.parent ?? null;
  }
  return rows.reverse();
}

/** The recipe file's parts DESIGN.md quotes: who it is for, best fit, signature and build notes. */
export function recipeNotes(id) {
  const md = readText(path.join(SKILL, 'reference', 'directions', `${id}.md`));
  if (!md) return null;
  const section = (title) => new RegExp(`## ${title}\\n\\n([\\s\\S]*?)(?=\\n## |$)`).exec(md)?.[1].trim() ?? null;
  return {
    name: /^# (.+)$/m.exec(md)?.[1] ?? id,
    intro: /^# .+\n\n([^\n|#-][^\n]*)/m.exec(md)?.[1].trim() ?? null,
    fit: /- \*\*Best fit:\*\* ([^\n]+)/.exec(md)?.[1].trim() ?? null,
    signature: section('Signature'),
    notes: (section('Build notes') ?? '').split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2)),
    tokens: (() => {
      try {
        return JSON.parse(/```json\n([\s\S]*?)\n```/.exec(md)[1]);
      } catch {
        return null;
      }
    })(),
  };
}

// ---------------------------------------------------------------------------
// Format and target
// ---------------------------------------------------------------------------

/** The format and file to write, from the scan of the project (or forced with --format and --out). */
export function detectTarget(root, info, { format = null, out = null } = {}) {
  const tw = info.stack.tailwind;
  const major = tw?.major ?? null;
  let f = format;
  if (!f) {
    if (info.stack.shadcn) f = 'shadcn';
    else if (info.tokens.format === 'tailwind-v4-theme' || major === 4) f = 'tailwind-v4';
    else if (info.tokens.format === 'tailwind-v3-config' || major === 3) f = 'tailwind-v3';
    else if (info.tokens.format === 'tokens-json') f = 'json';
    else if (info.tokens.format === 'css-variables' || info.stack.styling.some((s) => s !== 'css-modules')) f = 'css';
    else f = 'json';
  }
  if (!FORMATS.includes(f)) throw new Error(`Unknown format "${f}": ${FORMATS.join(', ')}`);
  const tailwindCss = info.stack.shadcn?.css ?? tw?.css ?? null;
  let file = null;
  if (out) {
    const rel = path.relative(root, path.resolve(root, out));
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) throw new Error(`--out must name a file inside the project: ${out}`);
    file = rel;
  }
  if (!file) {
    if (f === 'json') file = info.tokens.files.find((p) => p.endsWith('.json')) ?? 'tokens.json';
    else if (f === 'css') file = info.tokens.files.find((p) => /\.css$/.test(p)) ?? tailwindCss ?? (existsSync(path.join(root, 'src')) ? 'src/styles/tokens.css' : 'styles/tokens.css');
    else file = tailwindCss;
  }
  if (!file) throw new Error(`No CSS file imports Tailwind, so there is nowhere to write the ${f} tokens: pass --out <css file>, or --format css.`);
  const v4 = f === 'tailwind-v4' || (f === 'shadcn' && (major === 4 || /@import\s+['"]tailwindcss['"]/.test(readText(path.join(root, file)) ?? '')));
  return { format: f, file: toPosix(file), tailwind: f === 'json' || f === 'css' ? null : v4 ? 4 : 3, config: tw?.config ?? null };
}

// ---------------------------------------------------------------------------
// CSS: where the project declares its tokens
// ---------------------------------------------------------------------------

const SCOPES = [
  [/@theme\b[^{;]*\{/g, 'light'],
  [/(^|[\s,}])(:root|html)\s*\{/g, 'light'],
  [/(\.dark|\[data-theme=["']?dark["']?\]|:root\.dark|html\.dark|\[data-mode=["']?dark["']?\])\s*\{/g, 'dark'],
  [/@media\s*\(\s*prefers-color-scheme\s*:\s*dark\s*\)\s*\{/g, 'dark'],
];

function matchBrace(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}' && --depth === 0) return i;
  }
  return text.length;
}

/** At-rules whose blocks only apply sometimes (print, a breakpoint, a feature): token blocks inside them are not the theme. */
const CONDITIONS = /@(media|supports|container)\b[^{;]*\{/g;

/**
 * Token blocks of a stylesheet, light (`@theme`, `:root`) or dark (dark selectors and media).
 * Blocks inside a condition, such as `@media print { .dark { … } }`, are left out; with
 * `nested: true` they come back marked `nested`, with the condition in `within`.
 */
export function cssBlocks(css, { nested = false } = {}) {
  const blocks = [];
  for (const [regex, mode] of SCOPES) {
    for (const m of css.matchAll(regex)) {
      const open = m.index + m[0].length - 1;
      blocks.push({ mode, open, close: matchBrace(css, open), selector: m[0].slice(0, -1).replace(/^[\s,}]+/, '').trim() });
    }
  }
  const conditions = [...css.matchAll(CONDITIONS)]
    .filter((m) => !/^@media\s*\(\s*prefers-color-scheme\s*:\s*dark\s*\)\s*\{$/.test(m[0]))
    .map((m) => ({ open: m.index + m[0].length - 1, close: matchBrace(css, m.index + m[0].length - 1), text: m[0].slice(0, -1).trim() }));
  const dark = blocks.filter((b) => b.mode === 'dark');
  return blocks
    .filter((b) => !(b.mode === 'light' && dark.some((d) => b.open > d.open && b.close < d.close)))
    .map((b) => {
      const within = conditions.find((c) => b.open > c.open && b.close < c.close);
      return { ...b, nested: Boolean(within), within: within?.text ?? null };
    })
    .filter((b) => nested || !b.nested);
}

/** Every custom property declared in a token block: name → [{ mode, value, start, end }]. */
export function cssDeclarations(css) {
  const found = new Map();
  for (const block of cssBlocks(css)) {
    const body = css.slice(block.open + 1, block.close);
    for (const m of body.matchAll(/(^|[\s;{])(--[\w-]+)(\s*:\s*)([^;{}]*[^;{}\s])/g)) {
      const start = block.open + 1 + m.index + m[1].length + m[2].length + m[3].length;
      const list = found.get(m[2]) ?? [];
      // `lead`: the space between the colon and the value, which may hold a line break.
      list.push({ mode: block.mode, value: m[4].trim(), start, end: start + m[4].length, lead: m[3].slice(m[3].indexOf(':') + 1) });
      found.set(m[2], list);
    }
  }
  return found;
}

function findRegion(text, { open, close }) {
  const start = text.indexOf(open);
  if (start === -1) return null;
  const endMark = text.indexOf(close, start);
  if (endMark === -1) return null;
  const lineStart = text.lastIndexOf('\n', start) + 1;
  let end = text.indexOf('\n', endMark + close.length);
  end = end === -1 ? text.length : end + 1;
  return { start: lineStart, end };
}

const CSS_MARKS = { open: `/* ${MARK}`, close: `/* ${MARK_END} */` };
const MD_MARKS = { open: `<!-- ${MARK}`, close: `<!-- ${MARK_END} -->` };

/** Puts a region into a file: replaces the previous one, or appends it after a blank line. */
export function putRegion(text, region, marks) {
  if (text === null) return region;
  const at = findRegion(text, marks);
  if (at) return text.slice(0, at.start) + region + text.slice(at.end);
  return `${text.replace(/\s*$/, '')}\n\n${region}`;
}

// ---------------------------------------------------------------------------
// Names and values
// ---------------------------------------------------------------------------

/** shadcn/ui variables each token fills when the project declares them. */
export const SHADCN = {
  '--color-bg': ['--background'],
  '--color-text': ['--foreground', '--card-foreground', '--popover-foreground', '--secondary-foreground', '--accent-foreground', '--sidebar-foreground', '--sidebar-accent-foreground'],
  '--color-surface': ['--card', '--sidebar'],
  '--color-overlay': ['--popover'],
  '--color-surface-2': ['--secondary', '--muted'],
  '--color-text-muted': ['--muted-foreground'],
  '--color-accent': ['--primary', '--sidebar-primary'],
  '--color-on-accent': ['--primary-foreground', '--sidebar-primary-foreground'],
  '--color-accent-soft': ['--accent', '--sidebar-accent'],
  '--color-danger': ['--destructive'],
  '--color-on-danger': ['--destructive-foreground'],
  '--color-border': ['--border', '--sidebar-border'],
  '--color-border-strong': ['--input'],
  '--color-focus': ['--ring', '--sidebar-ring'],
  '--radius-lg': ['--radius'],
};

/** Common names for the same roles outside shadcn, tried when the token's own name is not declared. */
const ALIASES = {
  '--color-bg': ['--color-background', '--background-color', '--bg'],
  '--color-text': ['--color-foreground', '--text-color', '--fg'],
  '--color-surface': ['--color-card', '--color-surface-1'],
  '--color-accent': ['--color-primary', '--color-brand', '--primary-color', '--brand-color'],
  '--color-on-accent': ['--color-primary-foreground', '--color-on-primary'],
  '--color-danger': ['--color-destructive', '--color-error'],
  '--color-focus': ['--color-ring'],
  '--font-display': ['--font-heading', '--font-headings', '--font-title'],
};

/** The project's names for one token: --map first, then shadcn names, aliases, its own name. */
export function namesFor(name, declared, map = {}) {
  if (Object.hasOwn(map, name)) return map[name] === null ? [] : [].concat(map[name]);
  const shadcn = (SHADCN[name] ?? []).filter((n) => declared.has(n));
  if (shadcn.length) return shadcn;
  if (declared.has(name)) return [name];
  const alias = (ALIASES[name] ?? []).find((n) => declared.has(n));
  return [alias ?? name];
}

/** Follows `--a: var(--b)` to the variable that holds the value, when this file declares it. */
function follow(name, declared, depth = 0) {
  const list = declared.get(name);
  const ref = list?.length && list.every((d) => /^var\(\s*(--[\w-]+)\s*\)$/.test(d.value)) ? /^var\(\s*(--[\w-]+)\s*\)$/.exec(list[0].value)[1] : null;
  if (!ref || depth > 3) return { name, external: null };
  if (!declared.has(ref)) return { name, external: ref };
  return follow(ref, declared, depth + 1);
}

/** How a token is named in the project: 0 --map, 1 shadcn, 2 its own name, 3 an alias. A lower rank wins a shared name. */
function rankOf(name, project, map) {
  if (Object.hasOwn(map, name)) return 0;
  if ((SHADCN[name] ?? []).includes(project)) return 1;
  return project === name ? 2 : 3;
}

/** 'color', 'size' or null (anything else: font stacks, shadows, references). */
export function kindOf(value) {
  const v = String(value ?? '').trim();
  if (!v || /^var\(/.test(v)) return null;
  if (HSL_CHANNELS.test(v) || RGB_CHANNELS.test(v) || /^(#[0-9a-f]{3,8}|(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(.*\))$/i.test(v) || parseColor(v)) return 'color';
  if (/^(-?[\d.]+[a-z%]*|calc\(.*\))$/i.test(v)) return 'size';
  return null;
}

/** A declared color, channel lists included ("222 47% 11%", "29 78 216"), or null. */
function colorOf(value) {
  const v = String(value ?? '').trim();
  return parseColor(HSL_CHANNELS.test(v) ? `hsl(${v})` : RGB_CHANNELS.test(v) ? `rgb(${v})` : v);
}

/** Two declared values that are the same color, however each is written. */
function sameColor(a, b) {
  const x = colorOf(a);
  const y = colorOf(b);
  return Boolean(x && y) && ['r', 'g', 'b', 'alpha'].every((k) => Math.abs((x[k] ?? 1) - (y[k] ?? 1)) < 0.002);
}

/** Surfaces text sits on in a shadcn-style stylesheet, besides the names a direction's surface tokens were mapped onto. */
const SURFACE_NAMES = ['--background', '--card', '--popover', '--muted', '--secondary', '--sidebar'];
/** Foregrounds that run on every surface, not only on the one they are named after. */
const RUNNING_TEXT = new Set(['--foreground', '--muted-foreground']);
const TEXT_MIN = 4.5;

/**
 * Project text colors under 4.5:1 on the surfaces they sit on, per mode, once apply has written the stylesheet:
 * [{ mode, text, surfaces: [{ name, ratio }], fix }]. `--x-foreground` sits on `--x` when the stylesheet has that color;
 * `--foreground`, `--muted-foreground`, other foregrounds and the project names a direction text token was mapped onto
 * sit on every surface. A pair is judged only when apply wrote one of its two colors. `fix` is the same hue and chroma
 * at the nearest lightness that reaches 4.5:1 on every surface the text sits on, or null.
 */
export function textContrast(css, { mapping = [], written = [] } = {}) {
  const declared = cssDeclarations(css ?? '');
  const raw = (name, mode) => {
    const list = declared.get(name) ?? [];
    return (list.find((d) => d.mode === mode) ?? list.find((d) => d.mode === 'light'))?.value;
  };
  const color = (name, mode, depth = 0) => {
    const value = raw(name, mode);
    const ref = /^var\(\s*(--[\w-]+)\s*\)$/.exec(String(value ?? '').trim())?.[1];
    return ref ? (depth < 4 ? color(ref, mode, depth + 1) : null) : colorOf(value);
  };
  const alias = (name) => /^var\(/.test(String(raw(name, 'light') ?? '').trim());
  const mappedFrom = (token) => mapping.filter(([t]) => token.test(t)).map(([, holder]) => holder);
  const surfaces = [...new Set([...SURFACE_NAMES, ...mappedFrom(/^--color-(bg|surface[\w-]*|overlay)$/)])].filter((n) => declared.has(n) && !alias(n));
  const texts = [...new Set([
    ...[...declared.keys()].filter((n) => /-foreground$/.test(n)),
    ...mappedFrom(/^--color-text(-[\w]+)?$/).filter((n) => /(foreground|fg|ink|text)\b/.test(n)),
  ])].filter((n) => !alias(n));
  const wrote = new Set(written);
  const modes = [...new Set([...declared.values()].flat().map((d) => d.mode))];
  const found = [];
  for (const mode of modes) {
    const page = color('--background', mode) ?? { r: 1, g: 1, b: 1, alpha: 1 };
    for (const text of texts) {
      const fg = color(text, mode);
      if (!fg) continue;
      const own = text.replace(/-foreground$/, '');
      const on = !RUNNING_TEXT.has(text) && own !== text && color(own, mode) ? [own] : surfaces.filter((s) => s !== text);
      // A pair the dark block does not touch is the light pair again: judged once, in light.
      const ownIn = (name) => (declared.get(name) ?? []).some((d) => d.mode === mode);
      const judged = on.filter((s) => (wrote.has(text) || wrote.has(s)) && (mode === 'light' || ownIn(text) || ownIn(s)));
      const pairs = judged.map((s) => ({ name: s, bg: color(s, mode) })).filter((p) => p.bg);
      const ratio = (f, bg) => contrastRatio(f, bg, page);
      const low = pairs.filter((p) => ratio(fg, p.bg) < TEXT_MIN);
      if (!low.length) continue;
      found.push({ mode, text, surfaces: low.map((p) => ({ name: p.name, ratio: Number(ratio(fg, p.bg).toFixed(2)) })), fix: nearestReadable(fg, pairs.map((p) => p.bg), page) });
    }
  }
  return found;
}

/** One contrast finding in words: "--faint-foreground (light) is 3.56:1 on --muted: oklch(0.54 0.01 250) reaches 4.5:1 on every surface it sits on." */
export function contrastLine({ mode, text, surfaces, fix }) {
  const where = surfaces.map((s) => `${s.ratio}:1 on ${s.name}`).join(', ');
  return `${text} (${mode}) is ${where}${fix ? `: ${fix} reaches ${TEXT_MIN}:1 on every surface it sits on` : ''}.`;
}

/** The same hue and chroma at the nearest lightness that reaches 4.5:1 on every one of `backs`, as oklch(), or null. */
function nearestReadable(fg, backs, page) {
  const { l, c, h } = oklchOf(fg);
  const at = (L) => parseColor(`oklch(${L.toFixed(2)} ${c.toFixed(3)} ${(h ?? 0).toFixed(1)})`);
  const ok = (L) => backs.every((bg) => contrastRatio({ ...at(L), alpha: fg.alpha ?? 1 }, bg, page) >= TEXT_MIN);
  for (let step = 1; step <= 100; step++) {
    for (const L of [l - step / 100, l + step / 100]) {
      if (L >= 0 && L <= 1 && ok(L)) return `oklch(${Number(L.toFixed(2))} ${Number(c.toFixed(3))} ${Number((h ?? 0).toFixed(1))})`;
    }
  }
  return null;
}

const round = (n, d = 1) => Number(n.toFixed(d));

function toHsl({ r, g, b }) {
  const [R, G, B] = [r, g, b].map((c) => Math.min(1, Math.max(0, c)));
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === R ? (G - B) / d + (G < B ? 6 : 0) : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
    h *= 60;
  }
  return { h: round(h), s: round(s * 100), l: round(l * 100) };
}

const HSL_CHANNELS = /^-?[\d.]+(deg)?\s+[\d.]+%\s+[\d.]+%(\s*\/\s*[\d.]+%?)?$/;
const RGB_CHANNELS = /^\d{1,3}\s+\d{1,3}\s+\d{1,3}(\s*\/\s*[\d.]+%?)?$/;

/** A color written the way the project writes the value it replaces: HSL or RGB channels, hsl(), hex, else as is. */
export function formatLike(existing, value) {
  const c = parseColor(value);
  if (!c || !existing) return value;
  const alpha = c.alpha < 1 ? ` / ${round(c.alpha, 3)}` : '';
  const ch = (x) => Math.round(Math.min(1, Math.max(0, x)) * 255);
  if (HSL_CHANNELS.test(existing)) {
    const { h, s, l } = toHsl(c);
    return `${h} ${s}% ${l}%${alpha}`;
  }
  if (RGB_CHANNELS.test(existing)) return `${ch(c.r)} ${ch(c.g)} ${ch(c.b)}${alpha}`;
  if (/^hsla?\(/i.test(existing)) {
    const { h, s, l } = toHsl(c);
    return `hsl(${h} ${s}% ${l}%${alpha})`;
  }
  if (/^#[0-9a-f]{3,8}$/i.test(existing)) {
    const hex = [c.r, c.g, c.b].map((x) => ch(x).toString(16).padStart(2, '0')).join('');
    return `#${hex}${c.alpha < 1 ? ch(c.alpha).toString(16).padStart(2, '0') : ''}`;
  }
  return value;
}

// ---------------------------------------------------------------------------
// Tokens into a stylesheet
// ---------------------------------------------------------------------------

/** Variables Tailwind v4 reads from @theme to make utilities. */
const THEME_NAMESPACE = /^--(color|font|text|leading|tracking|radius|shadow|ease)-/;

function darkSelectorOf(css, info, brief) {
  for (const b of cssBlocks(css ?? '')) if (b.mode === 'dark' && !b.selector.startsWith('@media')) return { selector: b.selector };
  if (/@media\s*\(\s*prefers-color-scheme\s*:\s*dark/.test(css ?? '') || info.stack.darkMode === 'media') return { media: true };
  if (info.stack.darkMode === 'class') return { selector: '.dark' };
  if ((brief?.constraints?.modes ?? []).includes('dark')) return { selector: '.dark', missing: true };
  return null;
}

/**
 * Maps the direction's tokens onto one stylesheet. Declared names get their value in place;
 * the rest go into the Vitrina block. `applied` holds the values the last write put there
 * ("<mode> <name>": value): one the project has changed since, in place or inside the block, keeps
 * the project's value. With no record, a block that names this same direction and run was written
 * with the direction's values, so those stand in for the record.
 * Returns { text, mapping, todo, values, kept, … }, where values are the ones to record once written.
 */
export function stylesheetFor(css, tokens, target, { info, brief = null, map = {}, label, applied = {} }) {
  const before = css ?? '';
  // The previous Vitrina block is set aside behind a placeholder, so its names do not count as the project's.
  const old = findRegion(before, CSS_MARKS);
  const HOLE = '\u0000vitrina\u0000';
  const base = old ? before.slice(0, old.start) + HOLE + before.slice(old.end) : before;
  const declared = cssDeclarations(base);
  const names = new Set(declared.keys());
  // What the previous block holds, and whether it holds this same direction from this same run.
  const oldBlock = old ? cssDeclarations(before.slice(old.start, old.end)) : new Map();
  const oldLabel = old ? /^\/\*\s*vitrina:start:\s*(.*?)\.\s+Written by/.exec(before.slice(old.start, old.end))?.[1] : null;
  const assumed = !Object.keys(applied).length && oldLabel === label;
  const { light, dark } = declarations(tokens);
  const tailwind = target.tailwind;
  const skip = (name) => tailwind && /^--space-/.test(name);
  const edits = [];
  const add = { light: [], dark: [] };
  const mapping = [];
  const todo = [];
  const skipped = new Set();
  const darkAt = darkSelectorOf(base, info, brief);
  const fonts = new Set((info.fonts ?? []).flatMap((f) => [f.family, faceOf(f)]).map((f) => f.toLowerCase()));

  // A value that points at another token, written under a project name, takes that token's value:
  // the project may not declare the name it points at.
  const own = new Map(light);
  const literal = (value, depth = 0) => {
    const ref = /^var\(\s*(--[\w-]+)\s*\)$/.exec(String(value).trim())?.[1];
    return ref && own.has(ref) && depth < 4 ? literal(own.get(ref), depth + 1) : value;
  };

  // Every place a token could go, then one token per project variable and mode.
  const candidates = [];
  for (const [mode, list] of [['light', light], ['dark', dark]]) {
    if (mode === 'dark' && !darkAt) continue;
    for (const [name, given] of list) {
      if (skip(name)) continue;
      const value = /^--font-/.test(name) ? withLoadedFace(given, info.fonts) : given;
      for (const project of namesFor(name, names, map)) {
        const { name: holder, external } = follow(project, declared);
        if (external) {
          const loadedFont = /^--font-/.test(name) && fonts.has(first(value).toLowerCase());
          if (mode === 'light' && !loadedFont) todo.push(`\`${holder}\` takes its value from \`${external}\`, which is set outside ${target.file}: make it ${value}.`);
          continue;
        }
        const resolved = holder === name ? value : literal(value);
        candidates.push({ mode, name, holder, value: /^--font-/.test(name) ? withLoadedFace(resolved, info.fonts) : resolved, rank: rankOf(name, project, map) });
      }
    }
  }
  const winners = new Map();
  for (const c of [...candidates].sort((a, b) => a.rank - b.rank)) {
    const theirs = declared.get(c.holder) ?? [];
    const was = (theirs.find((d) => d.mode === c.mode) ?? theirs[0])?.value;
    const clash = was !== undefined && kindOf(was) && kindOf(c.value) && kindOf(was) !== kindOf(c.value);
    const key = `${c.mode} ${c.holder}`;
    if (clash) {
      skipped.add(c.name);
      if (c.mode === 'light') todo.push(`\`${c.holder}\` keeps the project's ${kindOf(was)} (${was}): the direction's \`${c.name}\` is a ${kindOf(c.value)} (${c.value}). To write it too, give it a name of its own with --map, e.g. {"${c.name}": "${c.name}-${kindOf(c.value) === 'size' ? 'size' : 'color'}"}.`);
    } else if (winners.has(key)) {
      if (c.mode === 'light') todo.push(`\`${c.holder}\` takes \`${winners.get(key).name}\`, so \`${c.name}\` is not written there.`);
    } else winners.set(key, c);
  }

  const written = new Set();
  const values = {};
  const kept = [];
  const same = (a, b) => String(a).replace(/\s+/g, ' ').trim().toLowerCase() === String(b).replace(/\s+/g, ' ').trim().toLowerCase();
  for (const c of candidates) {
    const key = `${c.mode} ${c.holder}`;
    if (winners.get(key) !== c) continue;
    const mine = (declared.get(c.holder) ?? []).filter((d) => d.mode === c.mode);
    const value = formatLike(mine[0]?.value ?? (declared.get(c.holder) ?? [])[0]?.value, c.value);
    // Changed by the project since apply wrote it, in place or inside the old block: the project's value stays.
    const wrote = applied[key] ?? (assumed ? value : undefined);
    const held = mine.length ? undefined : (oldBlock.get(c.holder) ?? []).find((d) => d.mode === c.mode);
    const inBlock = held?.value;
    const theirs = mine.length ? mine[0].value : inBlock;
    if (theirs !== undefined && wrote !== undefined && !same(theirs, wrote) && !same(theirs, value)) {
      kept.push({ mode: c.mode, name: c.holder, project: theirs, wrote, direction: value });
      values[key] = wrote;
      if (!mine.length) add[c.mode].push([c.holder, inBlock, held.lead]);
      written.add(c.holder);
      if (c.holder !== c.name && c.mode === 'light') mapping.push([c.name, c.holder]);
      continue;
    }
    values[key] = value;
    // The same value written another way (Prettier split it over lines) keeps the project's text.
    if (mine.length) {
      for (const d of mine) if (!same(d.value, value)) edits.push({ start: d.start, end: d.end, value: formatLike(d.value, c.value) });
    } else add[c.mode].push(inBlock !== undefined && same(inBlock, value) ? [c.holder, inBlock, held.lead] : [c.holder, value]);
    written.add(c.holder);
    if (c.holder !== c.name && c.mode === 'light') mapping.push([c.name, c.holder]);
  }

  // Project colors no token reaches keep the old palette: say which, and the role a color likely
  // shares when, in every mode, it held the same value as a variable apply fills.
  const left = [...declared].filter(([n, list]) => !written.has(n) && list.some((d) => kindOf(d.value) === 'color')).map(([n]) => n);
  if (left.length) {
    const roles = new Map();
    for (const n of left) {
      const modes = [...new Set(declared.get(n).map((d) => d.mode))];
      const shared = [...winners.values()].filter((w) => modes.every((m) => {
        const mine = declared.get(n).find((d) => d.mode === m)?.value;
        const theirs = (declared.get(w.holder) ?? []).find((d) => d.mode === m)?.value;
        return theirs !== undefined && sameColor(mine, theirs) && winners.get(`${m} ${w.holder}`)?.name === w.name;
      }));
      if (shared.length) roles.set(n, shared[0]);
    }
    const list = (ns) => {
      const shown = ns.slice(0, 12).map((n) => `\`${n}\``).join(', ');
      return `${shown}${ns.length > 12 ? `, and ${ns.length - 12} more` : ''}`;
    };
    const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
    if (roles.size) {
      const suggested = {};
      for (const [n, w] of roles) (suggested[w.name] ??= namesFor(w.name, names, map)).push(n);
      const pairs = [...roles].map(([n, w]) => `\`${n}\` as \`${w.holder}\``).join(', ');
      const rest = left.filter((n) => !roles.has(n));
      todo.push(`${plural(left.length, 'project color')} no token maps to keep the old palette. ${roles.size === 1 ? 'One' : roles.size} held the same value${roles.size === 1 ? '' : 's'} as a variable apply fills, so ${roles.size === 1 ? 'it likely shares its' : 'they likely share their'} role: ${pairs}. To move ${roles.size === 1 ? 'it' : 'them'} along, run again with --map ${JSON.stringify(suggested)} (each list names every variable the token fills).${rest.length ? ` Set the rest by hand or map them too: ${list(rest)}.` : ''}`);
    } else {
      const accent = [...namesFor('--color-accent', names, map), left[0]];
      todo.push(`${plural(left.length, 'project color')} no token maps to keep the old palette: ${list(left)}. Give each a role with --map, which takes every name a token fills, e.g. ${JSON.stringify({ '--color-accent': accent })}, or set them by hand.`);
    }
  }
  // Phone values of the density tokens (reference/layout.md), on the names that hold them. Left out where the
  // project sets its own under a max-width query, and named where the project's value comes after the block.
  const blockAt = old ? base.indexOf(HOLE) : base.length;
  const nestedLight = cssBlocks(base, { nested: true }).filter((b) => b.nested && b.mode === 'light');
  const setsIn = (b) => [...base.slice(b.open + 1, b.close).matchAll(/(?:^|[\s;{])(--[\w-]+)\s*:/g)].map((m) => m[1]);
  const phone = [];
  const phoneHolders = new Set();
  for (const [name, value] of phoneDeclarations(tokens)) {
    const w = [...winners.values()].find((c) => c.mode === 'light' && c.name === name);
    if (!w || skipped.has(name)) continue;
    phoneHolders.add(w.holder);
    if (nestedLight.some((b) => /max-width/i.test(b.within) && setsIn(b).includes(w.holder))) continue;
    if ((declared.get(w.holder) ?? []).some((d) => d.mode === 'light' && d.start > blockAt)) {
      todo.push(`\`${w.holder}\` is set after the Vitrina block in ${target.file}, so a phone value inside the block would lose: below 768 px make it ${value}.`);
      continue;
    }
    phone.push([w.holder, value]);
  }

  // Theme blocks inside a condition (print, a breakpoint) are the project's own overrides: left as they were.
  // A phone query that sets only phone sizes is the project's own phone value, which apply keeps without a note.
  const ownPhone = (b) => /max-width/i.test(b.within) && setsIn(b).filter((n) => written.has(n)).every((n) => phoneHolders.has(n));
  const overrides = cssBlocks(base, { nested: true }).filter((b) => b.nested && [...base.slice(b.open, b.close).matchAll(/(--[\w-]+)\s*:/g)].some((m) => written.has(m[1])) && !ownPhone(b));
  for (const within of new Set(overrides.map((b) => b.within))) {
    const selectors = [...new Set(overrides.filter((b) => b.within === within).map((b) => b.selector))].join(', ');
    todo.push(`\`${within}\` sets its own ${selectors} values, left as they were: check they still fit the direction.`);
  }

  let text = base;
  for (const e of edits.sort((a, b) => b.start - a.start)) text = text.slice(0, e.start) + e.value + text.slice(e.end);

  const lines = (list, indent) => list.map(([n, v, lead]) => `${indent}${n}:${lead?.includes('\n') ? lead : ' '}${v};`).join('\n');
  const parts = [];
  // In Tailwind v4, text-<step> also sets line height, tracking and weight when @theme gives them.
  const themed = tailwind === 4 ? add.light.filter(([n]) => THEME_NAMESPACE.test(n)) : [];
  const lightTheme = themed.flatMap((d) => {
    const step = /^--text-([\w-]+)$/.exec(d[0])?.[1];
    const t = step && tokens.text?.[step];
    return t ? [d, [`--text-${step}--line-height`, `${t.line}px`], [`--text-${step}--letter-spacing`, `${t.tracking}em`], [`--text-${step}--font-weight`, String(t.weight)]] : [d];
  });
  const lightRoot = add.light.filter((d) => !themed.includes(d));
  const layered = tailwind !== null;
  const ind = layered ? '    ' : '  ';
  if (lightTheme.length) parts.push(`@theme {\n${lines(lightTheme, '  ')}\n}`);
  const baseBlocks = [];
  if (lightRoot.length && tailwind !== 4) baseBlocks.push(`:root {\n${lines(lightRoot, ind)}\n${ind.slice(2)}}`);
  if (lightRoot.length && tailwind === 4) parts.push(`:root {\n${lines(lightRoot, '  ')}\n}`);
  if (phone.length && tailwind !== 4) baseBlocks.push(`@media ${PHONE_QUERY} {\n${ind}:root {\n${lines(phone, `${ind}  `)}\n${ind}}\n${ind.slice(2)}}`);
  if (phone.length && tailwind === 4) parts.push(`@media ${PHONE_QUERY} {\n  :root {\n${lines(phone, '    ')}\n  }\n}`);
  if (add.dark.length) {
    if (darkAt.media) baseBlocks.push(`@media (prefers-color-scheme: dark) {\n${ind}:root {\n${lines(add.dark, `${ind}  `)}\n${ind}}\n${ind.slice(2)}}`);
    else baseBlocks.push(`${darkAt.selector} {\n${lines(add.dark, ind)}\n${ind.slice(2)}}`);
  }
  if (baseBlocks.length) {
    if (layered) parts.push(`@layer base {\n${baseBlocks.map((b) => `  ${b}`).join('\n\n')}\n}`);
    else parts.push(...baseBlocks);
  }
  const region = parts.length ? `${CSS_MARKS.open}: ${label}. Written by Vitrina's apply, which replaces this block when it runs again. */\n${parts.join('\n\n')}\n${CSS_MARKS.close}\n` : '';
  if (old) text = text.replace(HOLE, region);
  else if (region) text = putRegion(css === null ? null : text, region, CSS_MARKS);
  if (darkAt?.missing) todo.push(`The brief lists dark mode but the project has no switch for it: toggle the class "dark" on <html> to show the dark values.`);
  if (kept.length && assumed) todo.push(`apply has no record of its last write (\`.vitrina/applied.json\` starts with this one), but the block in ${target.file} says it holds ${label}: values that differ from that direction count as the project's.`);
  if (kept.length) {
    const each = kept.map((k) => `\`${k.name}\`${k.mode === 'dark' ? ' (dark)' : ''} keeps ${k.project}, where apply wrote ${k.wrote}${same(k.wrote, k.direction) ? '' : ` and the direction now has ${k.direction}`}`);
    todo.push(`${kept.length === 1 ? 'One value was' : `${kept.length} values were`} changed in the project after apply wrote ${kept.length === 1 ? 'it' : 'them'}, so ${kept.length === 1 ? 'it stays' : 'they stay'}: ${each.join('; ')}. To take the direction's value, set it by hand.`);
  }
  return { text, mapping, todo, skipped, written: [...written], added: add.light.length + add.dark.length, replaced: edits.length, values, kept };
}

// ---------------------------------------------------------------------------
// Tailwind v3 preset and JSON tokens
// ---------------------------------------------------------------------------

const objectLiteral = (value, indent = '') => {
  if (Array.isArray(value)) return `[${value.map((v) => objectLiteral(v, indent)).join(', ')}]`;
  if (value && typeof value === 'object') {
    const inner = `${indent}  `;
    const keys = Object.entries(value).map(([k, v]) => `${inner}${/^[a-z_$][\w$]*$/i.test(k) ? k : `'${k}'`}: ${objectLiteral(v, inner)},`);
    return `{\n${keys.join('\n')}\n${indent}}`;
  }
  return `'${String(value).replace(/'/g, "\\'")}'`;
};

/** A Tailwind v3 preset whose theme reads the Vitrina variables the project did not already have. */
export function tailwindPreset(tokens, mapping, { esm, label }) {
  const mapped = new Set(mapping.map(([name]) => name));
  const v = (name) => `var(${name})`;
  const own = (name) => !mapped.has(name);
  const extend = {
    colors: Object.fromEntries(Object.keys(tokens.modes.light.color).filter((r) => own(`--color-${r}`)).map((r) => [r, v(`--color-${r}`)])),
    fontFamily: Object.fromEntries(['sans', 'display', 'mono'].filter((f) => own(`--font-${f}`)).map((f) => [f, [v(`--font-${f}`)]])),
    fontSize: Object.fromEntries(Object.keys(tokens.text ?? {}).map((s) => [s, [v(`--text-${s}`), { lineHeight: v(`--leading-${s}`), letterSpacing: v(`--tracking-${s}`), fontWeight: v(`--weight-${s}`) }]])),
    borderRadius: Object.fromEntries(Object.keys(tokens.radius ?? {}).filter((k) => own(`--radius-${k}`)).map((k) => [k, v(`--radius-${k}`)])),
    boxShadow: Object.fromEntries(Object.keys(tokens.modes.light.shadow ?? {}).map((k) => [k, v(`--shadow-${k}`)])),
    spacing: Object.fromEntries(Object.keys(tokens.density ?? {}).map((k) => [k, v(`--${k}`)])),
    transitionDuration: Object.fromEntries(Object.entries(tokens.motion ?? {}).filter(([, x]) => typeof x === 'number').map(([k]) => [k, v(`--duration-${k}`)])),
    transitionTimingFunction: Object.fromEntries(Object.entries(tokens.motion ?? {}).filter(([, x]) => typeof x === 'string').map(([k]) => [k.replace(/^ease-/, ''), v(`--${k}`)])),
  };
  const body = objectLiteral({ theme: { extend } });
  return `// ${MARK}: ${label}. Written by Vitrina's apply, which replaces this file when it runs again.\n${esm ? 'export default' : 'module.exports ='} ${body};\n`;
}

const cubic = (value) => {
  const m = /^cubic-bezier\(([^)]+)\)$/.exec(String(value));
  return m ? m[1].split(',').map((x) => Number(x.trim())) : null;
};

/** The tokens in the Design Tokens Community Group format, both modes. */
export function tokensJson(tokens, { label }) {
  const dim = (n) => ({ $type: 'dimension', $value: `${n}px` });
  const colors = (mode) => Object.fromEntries(Object.entries(tokens.modes[mode].color).map(([r, value]) => [r, { $type: 'color', $value: value }]));
  const shadows = (mode) => Object.fromEntries(Object.entries(tokens.modes[mode].shadow ?? {}).map(([k, value]) => [k, { $type: 'shadow', $value: value }]));
  const out = {
    $description: `${MARK}: ${label}. Written by Vitrina's apply, which replaces this file when it runs again.`,
    font: Object.fromEntries(['sans', 'display', 'mono'].filter((f) => tokens.font?.[f]).map((f) => [f, { $type: 'fontFamily', $value: tokens.font[f].split(',').map((s) => s.trim().replace(/^"|"$/g, '')) }])),
    text: Object.fromEntries(Object.entries(tokens.text ?? {}).map(([s, t]) => [s, { $type: 'typography', $value: { fontFamily: `{font.${t.family ?? 'sans'}}`, fontSize: `${t.size}px`, lineHeight: `${t.line}px`, letterSpacing: `${t.tracking}em`, fontWeight: t.weight } }])),
    space: Object.fromEntries((tokens.space ?? []).map((n) => [String(n), dim(n)])),
    density: Object.fromEntries(Object.entries(tokens.density ?? {}).map(([k, n]) => [k, dim(n)])),
    radius: Object.fromEntries(Object.entries(tokens.radius ?? {}).map(([k, n]) => [k, dim(n)])),
    'border-width': dim(tokens['border-width'] ?? 1),
    motion: Object.fromEntries(Object.entries(tokens.motion ?? {}).map(([k, x]) => [k, typeof x === 'number' ? { $type: 'duration', $value: `${x}ms` } : cubic(x) ? { $type: 'cubicBezier', $value: cubic(x) } : { $value: x }])),
    color: { light: colors('light'), dark: colors('dark') },
    shadow: { light: shadows('light'), dark: shadows('dark') },
  };
  return `${JSON.stringify(out, null, 2)}\n`;
}

// ---------------------------------------------------------------------------
// DESIGN.md
// ---------------------------------------------------------------------------

const ROLE_USE = {
  bg: 'page background',
  surface: 'cards, panels, table body',
  'surface-2': 'nested areas, table header, hover fill on neutral controls',
  overlay: 'menus, popovers, dialogs',
  text: 'primary text and icons',
  'text-muted': 'secondary text: descriptions, metadata, column headers',
  'text-subtle': 'disabled text, decorative icons',
  border: 'dividers and surface edges',
  'border-strong': 'form control boundaries',
  accent: 'primary buttons, selected controls, progress',
  'accent-hover': 'hover fill of accent',
  'accent-soft': 'selected rows, active nav items, soft badges',
  'accent-text': 'links and accent text on bg and surface',
  'on-accent': 'text and icons on accent',
  focus: 'focus ring',
  success: 'status text and icons',
  warning: 'status text and icons',
  danger: 'status text and icons, destructive actions',
  info: 'status text and icons',
  'success-soft': 'status backgrounds',
  'warning-soft': 'status backgrounds',
  'danger-soft': 'status backgrounds',
  'info-soft': 'status backgrounds',
  'on-danger': 'text on a solid danger button',
};

const DENSITY_USE = {
  'control-h': 'buttons, inputs, selects',
  'control-px': 'side padding of controls',
  'row-h': 'table and list rows',
  'gap-item': 'between items of a group',
  'gap-group': 'between groups',
  'gap-section': 'between page sections',
  'pad-card': 'inside cards and panels',
  'pad-page': 'page edges',
  icon: 'icon size next to text',
  sidebar: 'sidebar width',
  topbar: 'top bar height',
};

const first = (stack) => String(stack ?? '').split(',')[0].trim().replace(/^["']|["']$/g, '');

/** The font-family name a loaded font registers: Fontsource's variable packages add " Variable" ("Geist Variable"). */
export const faceOf = (font) => (/^@fontsource-variable\//.test(font?.source ?? '') ? `${font.family} Variable` : font.family);

/** A font stack led by the name the project's loaded font registers, the direction's name kept after it as a fallback. */
export function withLoadedFace(stack, fonts = []) {
  const family = first(stack).toLowerCase();
  const same = (fonts ?? []).filter((f) => f.family.toLowerCase() === family);
  if (!same.length || same.some((f) => faceOf(f).toLowerCase() === family)) return stack;
  return `"${faceOf(same[0])}", ${stack}`;
}
const importedFamilies = (tokens) => (String(tokens.font?.import ?? '').split('?')[1] ?? '').split('&').filter((p) => p.startsWith('family=')).map((p) => decodeURIComponent(p.slice(7).split(':')[0].replace(/\+/g, ' ')));
const loadedMono = (tokens) => importedFamilies(tokens).includes(first(tokens.font?.mono)) || Object.values(tokens.text ?? {}).some((s) => s.family === 'mono');

/** Rules that follow from the direction's values, measurable so later work can be checked against them. */
export function rulesFor(tokens, nameOf) {
  const d = tokens.density ?? {};
  const a = tokens.axes ?? {};
  const t = tokens.text ?? {};
  const m = tokens.motion ?? {};
  const n = (role) => `\`${nameOf(`--color-${role}`)}\``;
  const smallest = Math.min(...Object.values(t).map((s) => s.size));
  const headings = Object.entries(t).filter(([s]) => !['xs', 'sm', 'base'].includes(s)).map(([s, v]) => `${s} ${v.size}`).join(', ');
  const doRules = [
    `Take every color from a role (${n('bg')}, ${n('surface')}, ${n('text')}, ${n('accent')} and the rest of the table); status colors only for status.`,
    `Controls ${d['control-h']} px high with ${d['control-px']} px side padding; table rows ${d['row-h']} px.`,
    `Space inside a group ${d['gap-item']} px, between groups ${d['gap-group']} px, between sections ${d['gap-section']} px; cards pad ${d['pad-card']} px, pages ${d['pad-page']} px.`,
    `Below 768 px, controls and rows are at least ${PHONE_TAP} px high and pages pad ${PHONE_GUTTER} px.`,
    `Body text ${t.base?.size}/${t.base?.line} px; headings use the steps (${headings} px), never sizes in between.`,
  ];
  const dont = [
    'No raw hex, rgb() or palette classes (`bg-blue-500`) in components; add a role if one is missing.',
    `No text below ${smallest} px.`,
    `No opacity tricks for selection or hover: use ${n('accent-soft')} and ${n('accent-hover')}.`,
  ];
  if (a.typography === 'single-sans') doRules.push(`One family, ${first(tokens.font?.sans)}: hierarchy from size, weight and color only.`);
  else if (a.typography === 'sans-accent') {
    if (tokens.font?.display) doRules.push(`${first(tokens.font.display)} only for page titles and the largest figure; everything else in ${first(tokens.font?.sans)}.`);
    else doRules.push(`${first(tokens.font?.mono)} with tabular-nums for figures (amounts, dates, IDs) and at most one more role; everything else in ${first(tokens.font?.sans)}.`);
  } else if (a.typography === 'serif-display') {
    doRules.push(`${first(tokens.font?.display)} for headings from xl up; ${first(tokens.font?.sans)} for everything below.`);
    dont.push(`No ${first(tokens.font?.display)} below the xl step.`);
  }
  if (a.depth === 'borders') {
    doRules.push(`Separate in-page surfaces with ${tokens['border-width'] ?? 1} px ${n('border')}; shadows only on overlays (shadow-2, shadow-3).`);
    dont.push('No shadow on cards or panels.');
  } else if (a.depth === 'one-shadow') doRules.push('Cards and panels take shadow-1, overlays shadow-2 or shadow-3; nothing else casts a shadow.');
  else doRules.push('Raise surfaces by level: cards shadow-1, popovers shadow-2, dialogs shadow-3.');
  if (a.expressiveness === 'restrained') {
    doRules.push(`Accent only on the primary action, links, focus and selection; at most one ${n('accent')}-filled button per view.`);
    dont.push('No accent on headings, icons or borders for decoration.');
  } else if (a.expressiveness === 'signature') doRules.push(`Accent on primary actions, selection and the signature element; at most one ${n('accent')}-filled button per view.`);
  else doRules.push(`The accent may fill large areas where the signature calls for it; text on it is always ${n('on-accent')}.`);
  if (a.theme === 'dark') doRules.push('Dark is the default mode; check every screen in dark first.');
  doRules.push(`Every interactive element has hover, active, focus-visible (2 px ${n('focus')} ring) and disabled states; every data screen has loading, empty and error states.`);
  doRules.push(`Transitions ${m.fast}–${m.slow} ms with ease-out; under prefers-reduced-motion only opacity and color change, in ${m.fast} ms.`);
  if (m['ease-spring']) doRules.push('The spring easing only on elements the user moves or opens; never on page loads.');
  dont.push('No gradients, glows or glass panels unless the signature calls for them.');
  return { do: doRules, dont };
}

const AXIS_MEASURE = {
  theme: (t) => `light background ${t.modes.light.color.bg}; dark background ${t.modes.dark.color.bg}; designed in ${t.axes.theme === 'dark' ? 'dark' : 'light'} first`,
  density: (t) => `controls ${t.density['control-h']} px, rows ${t.density['row-h']} px, card padding ${t.density['pad-card']} px`,
  typography: (t) => [first(t.font.sans), t.font.display && first(t.font.display), loadedMono(t) ? `${first(t.font.mono)} (mono)` : null].filter(Boolean).join(' + '),
  depth: (t) => `shadow-1 ${String(t.modes.light.shadow?.['1'] ?? 'none')}`,
  expressiveness: (t) => `accent ${t.modes.light.color.accent}`,
};

/** DESIGN.md's Vitrina block: the system with its values, why it fits, the rules, where the tokens live. */
export function designDoc({ tokens, source, steps, brief, recipe, target, mapping, nameOf, components = null, screens = [] }) {
  const t = tokens;
  const out = [];
  const push = (...lines) => out.push(...lines);
  const project = brief?.project?.name ?? 'this project';
  push(`# Design system: ${t.name}`, '');
  if (recipe?.intro) push(recipe.intro, '');
  push(`Chosen with Vitrina: ${source.letter} · ${t.name} in run ${source.runId}. Change it by editing the tokens in \`${target.file}\` and this file together, or by running Vitrina again.`, '');

  push('## Character', '', '| Axis | Position | Measured by |', '| --- | --- | --- |');
  for (const axis of AXES) push(`| ${axis} | ${t.axes[axis]} | ${AXIS_MEASURE[axis](t)} |`);
  push('', `**Signature.** ${t.signature}`);
  if (recipe?.signature && recipe.tokens?.signature === t.signature) push('', recipe.signature);
  push('');

  push(`## Why it fits ${project}`, '');
  if (brief?.project?.description) push(`- ${project}: ${brief.project.description}`);
  if (brief?.product?.length) push(`- Product: ${brief.product.map((p) => `\`${p}\``).join(', ')}.${recipe?.fit ? ` The ${recipe.name} recipe is made for ${recipe.fit.replace(/\.$/, '')}.` : ''}`);
  const notes = steps.filter((s) => s.notes);
  for (const s of notes) push(`- Notes when picking ${s.letter} · ${s.name} in ${s.run}: "${s.notes}"`);
  const adaptations = steps.flatMap((s) => s.adaptations);
  if (adaptations.length) push('- Adapted to the project:', ...adaptations.map((x) => `  - ${x}`));
  push('');
  if (steps.length) {
    push('Rounds:', '', '| Run | Picked | Action | Notes |', '| --- | --- | --- | --- |');
    for (const s of steps) push(`| ${s.run} | ${s.letter ?? '?'} · ${s.name ?? s.direction ?? '?'} | ${s.action ?? ''} | ${s.notes ? s.notes.replace(/\|/g, '\\|') : ''} |`);
    push('');
  }

  push('## Color', '', `Both modes define every role. In code, use the name in the third column.`, '', '| Role | Light | Dark | In code | Use |', '| --- | --- | --- | --- | --- |');
  for (const role of Object.keys(t.modes.light.color)) push(`| ${role} | \`${t.modes.light.color[role]}\` | \`${t.modes.dark.color[role]}\` | \`${nameOf(`--color-${role}`)}\` | ${ROLE_USE[role] ?? ''} |`);
  push('');

  push('## Type', '');
  push(`- Interface: ${t.font.sans}`);
  if (t.font.display) push(`- Display: ${t.font.display}`);
  push(`- Mono: ${t.font.mono}`);
  if (t.font.import) push(`- Loaded from: ${t.font.import}`);
  push('', '| Step | Size | Line | Tracking | Weight | Family |', '| --- | --- | --- | --- | --- | --- |');
  for (const [step, s] of Object.entries(t.text)) push(`| ${step} | ${s.size} px | ${s.line} px | ${s.tracking} em | ${s.weight} | ${s.family ?? 'sans'} |`);
  push('');

  push('## Space and density', '', `Spacing scale (px): ${(t.space ?? []).join(', ')}.`, '', '| Token | px | Use |', '| --- | --- | --- |');
  for (const [k, v] of Object.entries(t.density ?? {})) push(`| ${k} | ${v} | ${DENSITY_USE[k] ?? ''} |`);
  push('');

  push('## Shape and depth', '', `Radius: ${Object.entries(t.radius ?? {}).map(([k, v]) => `${k} ${v} px`).join(', ')}. Border width ${t['border-width'] ?? 1} px.`, '', '| Shadow | Light | Dark |', '| --- | --- | --- |');
  for (const level of Object.keys(t.modes.light.shadow ?? {})) push(`| ${level} | \`${t.modes.light.shadow[level]}\` | \`${t.modes.dark.shadow?.[level] ?? ''}\` |`);
  push('');

  push('## Motion', '', `Durations: ${Object.entries(t.motion ?? {}).filter(([, v]) => typeof v === 'number').map(([k, v]) => `${k} ${v} ms`).join(', ')}.`, '');
  for (const [k, v] of Object.entries(t.motion ?? {})) if (typeof v === 'string') push(`- ${k}: \`${v}\``);
  push('');

  const rules = rulesFor(t, nameOf);
  push('## Rules', '', '### Do', '', ...rules.do.map((r) => `- ${r}`), '', "### Don't", '', ...rules.dont.map((r) => `- ${r}`), '');
  if (recipe?.notes.length) {
    const moved = recipe.tokens ? AXES.filter((a) => recipe.tokens.axes?.[a] !== t.axes[a]) : [];
    push(`### From the ${recipe.name} recipe`, '');
    if (moved.length) push(`This direction moved ${moved.join(' and ')} away from the recipe: where a number below disagrees with the tables above, the tables win.`, '');
    push(...recipe.notes.map((n) => `- ${n}`), '');
  }

  if (components?.recipes.length) {
    push('## Components', '', components.tailwind
      ? "The classes each of the project's components takes, on this project's names. Change a component's classes, not its structure or props."
      : "The CSS each of the project's components takes, on this project's names.", '');
    for (const r of components.recipes) {
      push(`### ${r.name}`, '');
      for (const [part, values] of r.parts) push(`- ${part}: \`${recipeText(values, components.tailwind)}\``);
      push('');
    }
    if (components.craft?.length) push('### Craft', '', `The details that make the components ${t.name}'s own:`, '', ...components.craft.map((c) => `- ${c}`), '');
  }

  if (screens.length) {
    const cell = (s) => String(s ?? '').replace(/\|/g, '\\|');
    push('## Screens', '', 'Each key screen keeps its layout and leads with one hero moment, built from its own records.', '', '| Screen | File | Layout | Hero moment |', '| --- | --- | --- | --- |');
    for (const s of screens) push(`| ${cell(s.name)} | ${s.file ? `\`${s.file}\`` : ''} | ${cell(s.layout)} | ${cell(s.hero)} |`);
    const library = new Map(patternLibrary().map((p) => [p.id, p]));
    const used = [...new Set(screens.flatMap((s) => s.patterns))].map((id) => library.get(id)).filter(Boolean);
    if (used.length) push('', 'The patterns the hero moments are built on:', '', ...used.map((p) => `- **${p.name}:** ${p.use}`));
    push('');
  }

  push('## Tokens in code', '', `- Format: ${target.format}, in \`${target.file}\`${target.format === 'json' ? '' : `; the values Vitrina added sit between the \`${MARK}\` and \`${MARK_END}\` comments`}.`);
  if (mapping.length) {
    push('- Written onto the names the project already had:', '', '| Token | Project name |', '| --- | --- |');
    for (const [token, project] of mapping) push(`| \`${token}\` | \`${project}\` |`);
  }
  push('');
  return `${MD_MARKS.open}: written by Vitrina's apply, which replaces this block when it runs again -->\n${out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n${MD_MARKS.close}\n`;
}

// ---------------------------------------------------------------------------
// Hard-coded values left in the project
// ---------------------------------------------------------------------------

const SOURCE_FILE = /\.(css|scss|sass|less|tsx|jsx|ts|js|mjs|vue|svelte|astro|html)$/;
const TEST_FILE = /(^|\/)(tests?|__tests__|e2e|cypress|playwright|stories)\/|\.(test|spec|stories|d)\.[cm]?[jt]sx?$/;
// Copy in other languages: a sample reference such as "Candidate #A7F3" is text, not a color.
const COPY_FILE = /(^|\/)(i18n|locales?|langs?|translations?)\//;
// A line that is only a comment: a hex there is an example, not a value.
const COMMENT_LINE = /^\s*(\/\/|\/\*|\*|<!--)/;
const HEX = /(^|[\s'"`:(,[=])#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})(?![\w-])/g;
const COLOR_FN = /\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(\s*(?!var\()[\d.]/g;
const PALETTE = /\b(?:bg|text|border|ring|fill|stroke|from|via|to|divide|outline|placeholder|accent|caret|decoration|shadow)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b/g;
// Arbitrary values in px or rem; em stays out, since tracking and offsets in em follow the font on purpose.
const ARBITRARY = /\b(?:bg|text|border|ring|fill|stroke|from|via|to|shadow|outline|decoration|p[xytrbl]?|m[xytrbl]?|gap|rounded|h|w|leading|tracking|size|min-h|min-w|max-h|max-w)-\[(?:#|rgba?\(|hsla?\(|oklch\(|(?:\d+(?:\.\d+)?|\.\d+)(?:px|rem))/g;

// The 16 px floor that keeps Safari on an iPhone from zooming into a field is the platform's value, not a design one.
const FIELD_FLOOR_CLASS = /\b(?:max-(?:sm|md)|pointer-coarse):text-\[(?:16px|1rem)\]/g;

/** The raw colors, palette classes and arbitrary values in one source file: { file, count, kinds, lines }, or null. */
export function hardcodedIn(text, rel) {
  if (!text || !SOURCE_FILE.test(rel) || TEST_FILE.test(rel) || COPY_FILE.test(rel) || /(^|\/)tailwind\.config\./.test(rel)) return null;
  const region = findRegion(text, CSS_MARKS);
  const body = region ? text.slice(0, region.start) + '\n'.repeat(text.slice(region.start, region.end).split('\n').length - 1) + text.slice(region.end) : text;
  const style = /\.(css|scss|sass|less)$/.test(rel);
  const kinds = { color: 0, palette: 0, arbitrary: 0 };
  const lines = [];
  body.split('\n').forEach((line, i) => {
    if ((style && /^\s*--[\w-]+\s*:/.test(line)) || COMMENT_LINE.test(line)) return;
    const color = (line.match(HEX)?.length ?? 0) + (line.match(COLOR_FN)?.length ?? 0);
    const palette = style ? 0 : line.match(PALETTE)?.length ?? 0;
    const arbitrary = style ? 0 : line.replace(FIELD_FLOOR_CLASS, '').match(ARBITRARY)?.length ?? 0;
    if (color + palette + arbitrary === 0) return;
    kinds.color += color;
    kinds.palette += palette;
    kinds.arbitrary += arbitrary;
    lines.push(i + 1);
  });
  const count = kinds.color + kinds.palette + kinds.arbitrary;
  return count ? { file: rel, count, kinds, lines: lines.slice(0, 5) } : null;
}

/** Files whose components still hard-code colors or sizes instead of the tokens, most first. */
export function findHardcoded(root, { exclude = [] } = {}) {
  const skip = new Set(exclude.map(toPosix));
  const results = [];
  for (const f of walk(root).files) {
    if (!SOURCE_FILE.test(f.rel) || skip.has(f.rel) || f.size > 1_000_000) continue;
    const found = hardcodedIn(readText(path.join(root, f.rel)), f.rel);
    if (found) results.push(found);
  }
  results.sort((a, b) => b.count - a.count || (a.file < b.file ? -1 : 1));
  return { total: results.reduce((s, r) => s + r.count, 0), files: results };
}

// ---------------------------------------------------------------------------
// Diff
// ---------------------------------------------------------------------------

/** A unified diff of two texts (null = no file), with 3 lines of context. Returns { text, added, removed }. */
export function unifiedDiff(before, after, file, context = 3) {
  const split = (s) => (s === null || s === '' ? [] : s.replace(/\n$/, '').split('\n'));
  const a = split(before);
  const b = split(after);
  let pre = 0;
  while (pre < a.length && pre < b.length && a[pre] === b[pre]) pre++;
  let suf = 0;
  while (suf < a.length - pre && suf < b.length - pre && a[a.length - 1 - suf] === b[b.length - 1 - suf]) suf++;
  const am = a.slice(pre, a.length - suf);
  const bm = b.slice(pre, b.length - suf);
  const ops = a.slice(0, pre).map((l) => [' ', l]);
  if (am.length * bm.length <= 4_000_000) {
    const w = bm.length + 1;
    const lcs = new Uint32Array((am.length + 1) * w);
    for (let i = am.length - 1; i >= 0; i--) for (let j = bm.length - 1; j >= 0; j--) lcs[i * w + j] = am[i] === bm[j] ? lcs[(i + 1) * w + j + 1] + 1 : Math.max(lcs[(i + 1) * w + j], lcs[i * w + j + 1]);
    let i = 0;
    let j = 0;
    while (i < am.length || j < bm.length) {
      if (i < am.length && j < bm.length && am[i] === bm[j]) { ops.push([' ', am[i]]); i++; j++; }
      else if (i < am.length && (j === bm.length || lcs[(i + 1) * w + j] >= lcs[i * w + j + 1])) ops.push(['-', am[i++]]);
      else ops.push(['+', bm[j++]]);
    }
  } else {
    ops.push(...am.map((l) => ['-', l]), ...bm.map((l) => ['+', l]));
  }
  ops.push(...a.slice(a.length - suf).map((l) => [' ', l]));
  const added = ops.filter((o) => o[0] === '+').length;
  const removed = ops.filter((o) => o[0] === '-').length;
  if (!added && !removed) return { text: '', added, removed };

  const hunks = [];
  let ai = 0;
  let bi = 0;
  let current = null;
  let lastChange = -Infinity;
  ops.forEach(([kind, line], k) => {
    const change = kind !== ' ';
    const nextChange = ops.findIndex((o, x) => x >= k && o[0] !== ' ');
    const near = change || k - lastChange <= context || (nextChange !== -1 && nextChange - k <= context);
    if (near) {
      if (!current) current = { aStart: ai, bStart: bi, aLen: 0, bLen: 0, lines: [] };
      current.lines.push(`${kind}${line}`);
      if (kind !== '+') current.aLen++;
      if (kind !== '-') current.bLen++;
    } else if (current) {
      hunks.push(current);
      current = null;
    }
    if (change) lastChange = k;
    if (kind !== '+') ai++;
    if (kind !== '-') bi++;
  });
  if (current) hunks.push(current);
  const range = (start, len) => `${len === 0 ? start : start + 1}${len === 1 ? '' : `,${len}`}`;
  const text = [
    `--- ${before === null ? '/dev/null' : `a/${file}`}`,
    `+++ b/${file}`,
    ...hunks.flatMap((h) => [`@@ -${range(h.aStart, h.aLen)} +${range(h.bStart, h.bLen)} @@`, ...h.lines]),
  ].join('\n');
  return { text, added, removed };
}

// ---------------------------------------------------------------------------
// Plan, stage, write
// ---------------------------------------------------------------------------

const eolOf = (text) => (text && /\r\n/.test(text) ? '\r\n' : '\n');
const withEol = (text, eol) => (eol === '\n' ? text : text.replace(/\r?\n/g, eol));
const normalize = (text) => (text === null ? null : text.replace(/\r\n/g, '\n'));

/** Weights (and italics) the direction's font import asks for, per family: { 'IBM Plex Sans': ['400', '500', '400-italic'] }. */
export function importedWeights(tokens) {
  const out = {};
  for (const part of (String(tokens.font?.import ?? '').split('?')[1] ?? '').split('&')) {
    if (!part.startsWith('family=')) continue;
    const [family, spec = ''] = decodeURIComponent(part.slice(7).replace(/\+/g, ' ')).split(':');
    const [axes, tuples = ''] = spec.split('@');
    const names = axes.split(',');
    const w = names.indexOf('wght');
    const i = names.indexOf('ital');
    // A variable range (400..700) becomes the static weights inside it, in steps of 100.
    out[family] = w === -1 ? [] : tuples.split(';').filter(Boolean).flatMap((t) => {
      const values = t.split(',');
      const [lo, hi = lo] = values[w].split('..').map(Number);
      const steps = Array.from({ length: Math.floor((hi - lo) / 100) + 1 }, (_, k) => lo + k * 100);
      return steps.map((s) => `${s}${i !== -1 && values[i] === '1' ? '-italic' : ''}`);
    });
  }
  return out;
}

/** What to do about the direction's fonts, told in the way the project already loads fonts. `css` is the stylesheet after apply. */
export function fontTodo(tokens, info, css = '') {
  const fonts = info.fonts ?? [];
  const loaded = new Set(fonts.flatMap((f) => [f.family, faceOf(f)]).map((f) => f.toLowerCase()));
  const imported = importedFamilies(tokens);
  const missing = ['sans', 'display', 'mono'].map((k) => [k, first(tokens.font?.[k])]).filter(([, f]) => f && imported.includes(f) && !loaded.has(f.toLowerCase()));
  const families = [...new Set(missing.map(([, f]) => f))];
  const fontsource = fonts.filter((f) => /^@fontsource/.test(f.source ?? ''));
  const todo = [];
  if (families.length && fontsource.length) {
    // Fontsource self-hosts Google's families under the same name: no link to an outside server.
    const weights = importedWeights(tokens);
    const pkg = (family) => `@fontsource/${family.toLowerCase().replace(/\s+/g, '-')}`;
    const imports = families.flatMap((f) => (weights[f]?.length ? weights[f] : [null]).map((w) => `@import "${pkg(f)}${w ? `/${w}.css` : ''}";`));
    todo.push(`Load ${families.join(', ')} the way the project loads its other fonts: add ${families.map(pkg).join(', ')} to the dependencies, and next to the current @fontsource imports put ${imports.join(' ')}`);
  } else if (families.length) {
    const how = info.stack.framework === 'next' ? 'with next/font/google in the root layout' : `with <link rel="stylesheet" href="${tokens.font.import}"> in the document head, or the project's font loader`;
    todo.push(`Load ${families.join(', ')} ${how}, and point ${missing.map(([k]) => `--font-${k}`).join(', ')} at ${families.length === 1 ? 'it' : 'them'}.`);
  }
  // Fontsource packages no --font-* variable names any more.
  const stacks = [...String(css).matchAll(/--font-[\w-]+\s*:\s*([^;{}]+)/g)].map((m) => m[1].toLowerCase()).join(' ');
  const unused = [...new Set(fontsource.filter((f) => !stacks.includes(faceOf(f).toLowerCase())).map((f) => f.source))];
  if (unused.length && css) todo.push(`No --font-* variable names ${unused.join(', ')} any more: drop ${unused.length === 1 ? 'its import and package' : 'their imports and packages'} once nothing else uses ${unused.length === 1 ? 'it' : 'them'}.`);
  return todo;
}

/** Everything apply would write, computed without touching the project. */
export function planApply(root, { from = null, direction = null, format = null, out = null, map = {} } = {}) {
  const source = findSource(root, { from, direction, action: 'choose' });
  const brief = readJson(path.join(root, '.vitrina', 'brief.json'));
  const info = scan(root);
  const target = detectTarget(root, info, { format, out });
  const steps = history(root, source.runId);
  const last = steps.at(-1);
  if (last && last.direction !== source.id) {
    const entry = (source.run.directions ?? []).find((d) => d?.id === source.id);
    steps[steps.length - 1] = { ...last, direction: source.id, letter: source.letter, name: source.tokens.name, action: 'choose', notes: source.notes, adaptations: Array.isArray(entry?.adaptations) ? entry.adaptations : [] };
  }
  const recipe = recipeNotes(source.recipe);
  const label = `${source.tokens.name} (${source.runId}/${source.id})`;
  const files = [];
  const todo = [];
  let mapping = [];
  // What earlier writes put in the project: what the project changed since stays as it is.
  const applied = readApplied(root);
  let tokenValues = null;

  const current = (rel) => readText(path.join(root, rel));
  const stage = (rel, after, extra = {}) => {
    const raw = current(rel);
    const text = withEol(after, eolOf(raw));
    if (raw === text) return;
    files.push({ path: rel, kind: raw === null ? 'create' : 'edit', before: raw, after: text, ...extra });
  };
  const ownedBy = (text) => text === null || text.includes(MARK);
  // The files apply writes itself; the port may not replace them.
  const own = new Set([target.file, 'DESIGN.md']);
  let skipped = new Set();
  let contrast = [];

  if (target.format === 'json') {
    const existing = current(target.file);
    if (!ownedBy(existing) && !out) throw new Error(`${target.file} exists and Vitrina did not write it: pass --out <file> to write the tokens elsewhere, or --out ${target.file} to replace it (the diff shows every change).`);
    stage(target.file, tokensJson(source.tokens, { label }));
    todo.push(`${target.file} follows the Design Tokens Community Group format: build platform files from it with the project's token tool.`);
  } else {
    const css = normalize(current(target.file));
    const sheet = stylesheetFor(css, source.tokens, target, { info, brief, map, label, applied: applied.tokens[target.file] ?? {} });
    tokenValues = { file: target.file, values: sheet.values };
    mapping = sheet.mapping;
    skipped = sheet.skipped;
    contrast = textContrast(sheet.text, { mapping: sheet.mapping, written: sheet.written });
    stage(target.file, sheet.text);
    todo.push(...sheet.todo);
    if (css === null) todo.push(`Import ${target.file} once, before the app's other styles.`);
    if (target.tailwind === 3) {
      const config = target.config;
      const esm = config ? /\.(mjs|ts|mts)$/.test(config) || (/\.js$/.test(config) && readJson(path.join(root, 'package.json'))?.type === 'module') : false;
      const preset = `tailwind.vitrina.${esm ? 'mjs' : 'cjs'}`;
      const existing = current(preset);
      if (!ownedBy(existing)) throw new Error(`${preset} exists and Vitrina did not write it: move it, then run apply again.`);
      own.add(preset);
      stage(preset, tailwindPreset(source.tokens, mapping, { esm, label }));
      const configText = config ? current(config) ?? '' : '';
      if (!configText.includes('tailwind.vitrina')) todo.push(`Add the preset to ${config ?? 'the Tailwind config'}: ${esm ? `import vitrina from './${preset}'` : `const vitrina = require('./${preset}')`} and \`presets: [vitrina]\`. Colors read var(), so opacity modifiers such as bg-accent/50 do not apply: use the soft roles.`);
    }
  }
  const nameOf = (token) => mapping.find(([t]) => t === token)?.[1] ?? token;
  const namesOf = (token) => mapping.filter(([t]) => t === token).map(([, p]) => p);
  const vocab = vocabulary(source.tokens, { tailwind: target.tailwind, nameOf, namesOf, skipped });
  const monoFigures = source.tokens.axes.typography === 'sans-accent' && !source.tokens.font?.display && loadedMono(source.tokens);
  const looks = recipeLooks(source.recipe);
  const screens = (brief?.screens ?? []).map((s) => {
    const { archetype } = screenArchetype(s);
    const hero = looks?.heroes[archetype] ?? null;
    return { id: s.id, name: s.name ?? s.id, file: s.file ?? null, archetype, layout: looks?.composition[archetype] ?? null, hero, patterns: hero ? patternsFor(hero) : [] };
  });
  const components = { tailwind: target.tailwind, recipes: componentRecipes(source.tokens, vocab, { monoFigures }), craft: looks?.craft ?? [] };
  const design = designDoc({ tokens: source.tokens, source, steps, brief, recipe, target, mapping, nameOf, components, screens });
  stage('DESIGN.md', putRegion(normalize(current('DESIGN.md')), design, MD_MARKS));
  todo.push(...fontTodo(source.tokens, info, files.find((f) => f.path === target.file)?.after ?? null));
  // Only when the project does not open in dark already; worded as a condition when nothing in it says.
  const opensIn = info.stack.defaultMode ?? null;
  if (source.tokens.axes.theme === 'dark' && opensIn !== 'dark') {
    todo.push(opensIn ? 'The direction is designed dark first: make dark the default mode, light the alternative.' : 'The direction is designed dark first: if dark is not the default yet, make it the default; light is the alternative.');
  }

  // The port: the direction in the project's stack, written by the agent at each file's path in the project.
  const portDir = path.join(source.dir, 'port');
  const port = new Map();
  const ownLower = new Set([...own].map((p) => p.toLowerCase()));
  // No file record, but the stylesheet's block holds this same direction from this same run: the port was
  // written for that earlier apply, so a project file newer than its port copy was changed since.
  const blockLabel = /\/\*\s*vitrina:start:\s*(.*?)\.\s+Written by/.exec(current(target.file) ?? '')?.[1];
  const unrecorded = !Object.keys(applied.files).length && blockLabel === label;
  const mtime = (file) => {
    try {
      return statSync(file).mtimeMs;
    } catch {
      return 0;
    }
  };
  // With a record, its file's time is the last write: a port file from before it that apply did not write then
  // was left out or matched the project, and if the project file differs now, the project moved on since.
  const lastWrite = Object.keys(applied.files).length ? mtime(appliedFile(root)) : 0;
  for (const f of existsSync(portDir) ? walk(portDir).files.sort((a, b) => (a.rel < b.rel ? -1 : 1)) : []) {
    if (ownLower.has(f.rel.toLowerCase())) throw new Error(`${toPosix(path.relative(root, portDir))}/${f.rel} would replace a file apply writes itself: change the direction's tokens instead, and leave ${f.rel} to apply.`);
    const text = readText(path.join(portDir, ...f.rel.split('/')));
    if (text === null) continue;
    // A port file apply already wrote, whose project file has changed since: writing it again would undo that work.
    const now = current(f.rel);
    const wrote = applied.files[f.rel];
    if (wrote && now !== null && sha(now) !== wrote && sha(withEol(normalize(text), eolOf(now))) === wrote) {
      todo.push(`${toPosix(path.relative(root, portDir))}/${f.rel} is what apply wrote before, and the project has changed ${f.rel} since, so it is left out. To port it again, copy the current file into the port and change it there.`);
      continue;
    }
    const portTime = mtime(path.join(portDir, ...f.rel.split('/')));
    if (!wrote && lastWrite && now !== null && normalize(now) !== normalize(text) && portTime < lastWrite) {
      todo.push(`${toPosix(path.relative(root, portDir))}/${f.rel} was in the port when apply last wrote and was not written then, and ${f.rel} differs from it now, so it is left out. To port it again, copy the current file into the port and change it there.`);
      continue;
    }
    if (unrecorded && now !== null && normalize(now) !== normalize(text) && mtime(path.join(root, ...f.rel.split('/'))) > portTime) {
      todo.push(`${toPosix(path.relative(root, portDir))}/${f.rel} is older than ${f.rel}, which the project has changed since this direction was last applied (before .vitrina/applied.json kept a record), so it is left out. To port it again, copy the current file into the port and change it there.`);
      continue;
    }
    port.set(f.rel, text);
    stage(f.rel, normalize(text), { port: true });
  }
  const portFiles = [...port].map(([rel, text]) => ({ path: rel, kind: current(rel) === null ? 'create' : 'edit', hardcoded: hardcodedIn(text, rel) }));

  // Each component the project has, measured as the port leaves it, or as it is.
  const projectFiles = [...new Set([...walk(root).files.map((f) => f.rel), ...port.keys()])];
  const found = findComponents(projectFiles);
  const measured = Object.entries(found).map(([kind, file]) => {
    const ported = port.has(file);
    const text = ported ? port.get(file) : current(file) ?? '';
    return { kind, file, ported, findings: checkComponent(kind, text, { tokens: source.tokens, vocab, monoFigures }) };
  });
  // Where the project uses a control with a fixed height of its own, the control height never reaches it.
  const sized = findSizedControls(projectFiles, (rel) => (port.has(rel) ? port.get(rel) : current(rel) ?? ''), found);

  for (const s of screens) {
    if (!s.layout || (s.file && port.has(s.file))) continue;
    todo.push(`Lay out ${s.name}${s.file ? ` (${s.file})` : ''} as its preview does, ${looks ? `the ${recipe?.name ?? source.tokens.name} ${s.archetype} layout` : 'the recipe\'s layout'}: ${s.layout}.${s.hero ? ` Lead with its hero moment: ${s.hero}.` : ''}`);
  }

  const gate = readJson(path.join(root, '.vitrina', 'gate', source.runId, 'gate.json'));
  const gated = gate?.directions?.find((d) => d.id === source.id);
  const notes = [];
  if (!gated) notes.push(`The gate has no report for ${source.id} in ${source.runId}.`);
  else if (gated.status !== 'pass') notes.push(`The gate's last report fails ${source.id} (${gated.blocks} block, ${gated.openWarnings} open warn).`);

  const hardcoded = findHardcoded(root, { exclude: [target.file, ...files.map((f) => f.path)] });
  return {
    source,
    target,
    label,
    tokens: tokenValues,
    files: files.map((f) => ({ ...f, diff: unifiedDiff(normalize(f.before), normalize(f.after), f.path) })),
    mapping,
    contrast,
    todo,
    notes,
    hardcoded,
    sized,
    components: measured,
    port: { dir: toPosix(path.relative(root, portDir)), files: portFiles },
    screens,
  };
}

/** The recipe's Composition, Hero moments and Craft, or null for a recipe Vitrina does not ship. */
function recipeLooks(id) {
  try {
    return recipeDesign(id);
  } catch {
    return null;
  }
}

const applyDir = (root) => path.join(root, '.vitrina', 'apply');
const appliedFile = (root) => path.join(root, '.vitrina', 'applied.json');

/** What apply has written into the project: token values by stylesheet ("<mode> <name>") and file hashes. */
export function readApplied(root) {
  const record = readJson(appliedFile(root));
  return { version: 1, tokens: record?.tokens ?? {}, files: record?.files ?? {} };
}

/** Saves the plan's files under .vitrina/apply/ with the hash of each target as it was diffed. */
export function stagePlan(root, plan) {
  const dir = applyDir(root);
  rmSync(dir, { recursive: true, force: true });
  if (!plan.files.length) return null;
  for (const f of plan.files) {
    const staged = path.join(dir, 'files', ...f.path.split('/'));
    mkdirSync(path.dirname(staged), { recursive: true });
    writeFileSync(staged, f.after);
  }
  const record = {
    version: 1,
    run: plan.source.runId,
    direction: plan.source.id,
    format: plan.target.format,
    files: plan.files.map((f) => ({ path: f.path, kind: f.kind, before: sha(f.before), after: sha(f.after) })),
    tokens: plan.tokens ?? null,
  };
  writeFileSync(path.join(dir, 'plan.json'), `${JSON.stringify(record, null, 2)}\n`);
  return dir;
}

/** Writes the staged files, only if every target is still what the diff showed. Returns the paths written. */
export function writeStaged(root) {
  const dir = applyDir(root);
  const plan = readJson(path.join(dir, 'plan.json'));
  if (!plan) throw new Error('Nothing is staged: run apply without --write first and show the diff.');
  if (plan.written) throw new Error(`The staged plan was already written: run apply again for a new diff.`);
  const changed = [];
  const staged = [];
  for (const f of plan.files) {
    const target = path.join(root, ...f.path.split('/'));
    if (sha(readText(target)) !== f.before) changed.push(f.path);
    const text = readText(path.join(dir, 'files', ...f.path.split('/')));
    if (text === null || sha(text) !== f.after) throw new Error(`The staged copy of ${f.path} is missing or changed: run apply again.`);
    staged.push([target, text]);
  }
  if (changed.length) throw new Error(`Changed since the diff was shown: ${changed.join(', ')}. Run apply again and show the new diff.`);
  for (const [target, text] of staged) {
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, text);
  }
  writeFileSync(path.join(dir, 'plan.json'), `${JSON.stringify({ ...plan, written: true }, null, 2)}\n`);
  // Remember what was written, so the next apply can tell the project's own changes from its own.
  const record = readApplied(root);
  for (const f of plan.files) record.files[f.path] = f.after;
  if (plan.tokens) record.tokens[plan.tokens.file] = { ...record.tokens[plan.tokens.file], ...plan.tokens.values };
  writeFileSync(appliedFile(root), `${JSON.stringify(record, null, 2)}\n`);
  return plan.files.map((f) => f.path);
}

// ---------------------------------------------------------------------------
// Command line
// ---------------------------------------------------------------------------

function parseArgs(args) {
  const opts = { root: null, from: null, direction: null, format: null, out: null, map: null, write: false, json: false };
  const takes = { '--from': 'from', '--direction': 'direction', '--format': 'format', '--out': 'out', '--map': 'map' };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--write') opts.write = true;
    else if (a === '--json') opts.json = true;
    else if (takes[a]) {
      if (args[i + 1] === undefined || args[i + 1].startsWith('--')) return { error: `${a} needs a value` };
      opts[takes[a]] = args[++i];
    } else if (a.startsWith('--')) return { error: `Unknown option ${a}` };
    else if (opts.root === null) opts.root = a;
    else return { error: `Unexpected argument ${a}` };
  }
  if (opts.format && !FORMATS.includes(opts.format)) return { error: `--format is one of ${FORMATS.join(', ')}` };
  return opts;
}

const USAGE = 'Usage: node scripts/apply.mjs [project-dir] [--from <run>] [--direction <id>] [--format tailwind-v4|tailwind-v3|shadcn|css|json] [--out <file>] [--map <map.json>] [--json]\n       node scripts/apply.mjs [project-dir] --write';

export function main(args, { log = console.log, error = console.error, cwd = process.cwd() } = {}) {
  const opts = parseArgs(args);
  if (opts.error) {
    error(`${opts.error}\n${USAGE}`);
    return 1;
  }
  const root = path.resolve(cwd, opts.root ?? '.');
  if (opts.write) {
    try {
      const written = writeStaged(root);
      if (opts.json) log(JSON.stringify({ written }, null, 2));
      else log(written.length ? `Wrote ${written.join(', ')}.` : 'Nothing to write: the project already matches.');
      return 0;
    } catch (err) {
      error(err.message);
      return 1;
    }
  }
  let plan;
  try {
    let map = {};
    if (opts.map) {
      map = readJson(path.resolve(cwd, opts.map));
      if (!map || typeof map !== 'object' || Array.isArray(map)) throw new Error(`${opts.map} is not a JSON object of token → project name`);
    }
    plan = planApply(root, { from: opts.from, direction: opts.direction, format: opts.format, out: opts.out, map });
  } catch (err) {
    error(err.message);
    return 1;
  }
  const dir = stagePlan(root, plan);
  if (opts.json) {
    log(JSON.stringify({
      source: { run: plan.source.runId, direction: plan.source.id, letter: plan.source.letter, name: plan.source.tokens.name },
      target: plan.target,
      files: plan.files.map((f) => ({ path: f.path, kind: f.kind, added: f.diff.added, removed: f.diff.removed, diff: f.diff.text })),
      mapping: plan.mapping,
      contrast: plan.contrast,
      todo: plan.todo,
      notes: plan.notes,
      hardcoded: plan.hardcoded,
      sized: plan.sized,
      components: plan.components,
      port: plan.port,
      screens: plan.screens,
      staged: dir ? toPosix(path.relative(root, dir)) : null,
    }, null, 2));
    return 0;
  }
  log(`Applying ${plan.source.letter} · ${plan.source.tokens.name} from ${plan.source.runId}.`);
  log(`Format: ${plan.target.format}, in ${plan.target.file}.`);
  if (plan.mapping.length) log(`Onto the project's names: ${plan.mapping.map(([t, p]) => `${t} → ${p}`).join(', ')}.`);
  for (const n of plan.notes) log(`Note: ${n}`);
  if (plan.contrast.length) {
    log('\nText under 4.5:1 on the surfaces it sits on: fix each before the user confirms (another --map target, or the value):');
    for (const c of plan.contrast) log(`  - ${contrastLine(c)}`);
  }
  if (!plan.files.length) {
    log('\nNothing to change: the project already matches this direction.');
  } else {
    log('\nFiles:');
    for (const f of plan.files) log(`  ${f.kind.padEnd(6)} ${f.path}  +${f.diff.added} -${f.diff.removed}${f.port ? '  (port)' : ''}`);
    log('');
    for (const f of plan.files) log(`${f.diff.text}\n`);
  }
  if (plan.components.length) {
    log(plan.target.tailwind ? 'Components, measured against the direction:' : 'Components (no Tailwind classes to measure: port them by the CSS in DESIGN.md):');
    for (const c of plan.components) {
      const state = c.findings.length ? `${c.findings.length} to change` : plan.target.tailwind ? 'matches' : '';
      log(`  ${c.kind.padEnd(8)} ${c.file}${c.ported ? '  (port)' : ''}${state ? `  ${state}` : ''}`);
      for (const f of c.findings) log(`    - ${f.check}: ${f.detail} → ${f.fix}`);
    }
  }
  for (const p of plan.port.files.filter((x) => x.hardcoded)) log(`  ${p.path}  (port) ${p.hardcoded.count} hard-coded value${p.hardcoded.count === 1 ? '' : 's'}, lines ${p.hardcoded.lines.join(', ')}`);
  const open = plan.components.some((c) => c.findings.length) || plan.port.files.some((x) => x.hardcoded);
  if (open || (!plan.port.files.length && (plan.components.length || plan.screens.some((s) => s.hero)))) {
    log(`\nComponent pass: write each component that changes and each screen's hero moment in ${plan.port.dir}/, at its path in the project (reference/apply.md), then run apply again.`);
  }
  if (plan.components.length || plan.port.files.length) log('');
  if (plan.todo.length) {
    log('To do after writing:');
    for (const t of plan.todo) log(`  - ${t}`);
  }
  const h = plan.hardcoded;
  if (h.total) {
    log(`\nHard-coded values that bypass the tokens: ${h.total} in ${h.files.length} file${h.files.length === 1 ? '' : 's'}.`);
    for (const f of h.files.slice(0, 15)) log(`  ${f.file}  ${f.count} (${Object.entries(f.kinds).filter(([, n]) => n).map(([k, n]) => `${k} ${n}`).join(', ')}) lines ${f.lines.join(', ')}`);
    if (h.files.length > 15) log(`  … and ${h.files.length - 15} more files.`);
  }
  if (plan.sized.length) {
    log(`\nControls sized by hand where they are used, so the control height does not reach them: ${plan.sized.length}.`);
    for (const s of plan.sized.slice(0, 15)) log(`  ${s.file}:${s.line}  ${s.component} ${s.classes.join(' ')}`);
    if (plan.sized.length > 15) log(`  … and ${plan.sized.length - 15} more.`);
  }
  if (dir) log(`\nStaged in ${toPosix(path.relative(cwd, dir)) || dir}. Show the diff to the user; once they confirm, run again with --write.`);
  return 0;
}

function invokedDirectly() {
  if (!process.argv[1]) return false;
  const self = fileURLToPath(import.meta.url);
  const invoked = path.resolve(process.argv[1]);
  return process.platform === 'win32' ? self.toLowerCase() === invoked.toLowerCase() : self === invoked;
}

if (invokedDirectly()) process.exitCode = main(process.argv.slice(2));
