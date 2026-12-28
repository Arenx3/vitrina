#!/usr/bin/env node
/**
 * Static checks for Vitrina previews: the patterns in reference/anti-slop.md
 * that can be read from HTML and CSS without a browser, plus the preview
 * rules from tokens.md, motion.md and states.md.
 *
 * Usage:
 *   node scripts/slop-check.mjs <run dir | direction dir | preview.html>... [--brief <brief.json>] [--json]
 *
 * Exits 1 when any block finding remains. Node 18+, no dependencies.
 * Checks that need layout (centering, weight, hierarchy, spacing, target
 * size, overflow, rendered contrast) run in scripts/capture.mjs.
 */

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { NAMED_COLORS, oklchOf, parseColor } from './contrast.mjs';

export const RENDERED_CHECKS = ['Everything centered', 'Everything bold', 'Flat hierarchy', 'Uniform spacing', 'Tiny targets', 'Horizontal overflow', 'Clipped text', 'Hidden columns', 'Cut-off chrome', 'Field zoom', 'Small tap size', 'Uneven control row', 'Primary action out of reach', 'Repeated heading', 'Text contrast', 'Text on loud color', 'Weak type contrast', 'Hero moment', 'Job below the fold', 'Oversized hero', 'Single surface', 'Template fingerprint', 'Same structure', 'Crowded top bar'];
export const VARIANTS = ['default', 'loading', 'empty', 'error'];

// ---------------------------------------------------------------------------
// HTML
// ---------------------------------------------------------------------------

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style', 'textarea', 'title']);
const CLOSES_P = new Set(['address', 'article', 'aside', 'blockquote', 'div', 'dl', 'fieldset', 'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'main', 'nav', 'ol', 'p', 'pre', 'section', 'table', 'ul']);
const SIBLING_CLOSE = { li: ['li'], dt: ['dt', 'dd'], dd: ['dt', 'dd'], tr: ['tr', 'td', 'th'], td: ['td', 'th'], th: ['td', 'th'], option: ['option'] };
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', hellip: '…', middot: '·', times: '×', copy: '©', reg: '®', laquo: '«', raquo: '»', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', bull: '•', larr: '←', rarr: '→', check: '✓' };

function decode(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

function lineIndex(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
  return (offset) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= offset) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
}

/** A forgiving HTML parser: enough structure for the checks, not a browser. */
export function parseHtml(html) {
  const lineAt = lineIndex(html);
  const lower = html.toLowerCase();
  const root = { type: 'element', tag: '#root', attrs: {}, children: [], parent: null, line: 1 };
  let current = root;
  const addText = (text, offset) => {
    if (text) current.children.push({ type: 'text', text: decode(text), parent: current, line: lineAt(offset) });
  };
  const closeTo = (tag) => {
    for (let node = current; node && node !== root; node = node.parent) {
      if (node.tag === tag) {
        current = node.parent;
        return;
      }
    }
  };
  let i = 0;
  while (i < html.length) {
    const lt = html.indexOf('<', i);
    if (lt === -1) {
      addText(html.slice(i), i);
      break;
    }
    addText(html.slice(i, lt), i);
    if (html.startsWith('<!--', lt)) {
      const close = html.indexOf('-->', lt + 4);
      i = close === -1 ? html.length : close + 3;
      continue;
    }
    if (html[lt + 1] === '!' || html[lt + 1] === '?') {
      const close = html.indexOf('>', lt);
      i = close === -1 ? html.length : close + 1;
      continue;
    }
    const endTag = /^<\/([a-zA-Z][\w:-]*)\s*>/.exec(html.slice(lt, lt + 80));
    if (endTag) {
      closeTo(endTag[1].toLowerCase());
      i = lt + endTag[0].length;
      continue;
    }
    const startTag = /^<([a-zA-Z][\w:-]*)/.exec(html.slice(lt, lt + 80));
    if (!startTag) {
      addText('<', lt);
      i = lt + 1;
      continue;
    }
    let j = lt + startTag[0].length;
    const attrs = {};
    let selfClose = false;
    while (j < html.length) {
      while (j < html.length && /\s/.test(html[j])) j++;
      if (html[j] === '>') {
        j++;
        break;
      }
      if (html[j] === '/' && html[j + 1] === '>') {
        selfClose = true;
        j += 2;
        break;
      }
      const name = /^[^\s"'>/=]+/.exec(html.slice(j, j + 200));
      if (!name) {
        j++;
        continue;
      }
      j += name[0].length;
      while (j < html.length && /\s/.test(html[j])) j++;
      let value = '';
      if (html[j] === '=') {
        j++;
        while (j < html.length && /\s/.test(html[j])) j++;
        const quote = html[j];
        if (quote === '"' || quote === "'") {
          const close = html.indexOf(quote, j + 1);
          value = html.slice(j + 1, close === -1 ? html.length : close);
          j = close === -1 ? html.length : close + 1;
        } else {
          value = /^[^\s>]*/.exec(html.slice(j, j + 2000))[0];
          j += value.length;
        }
      }
      attrs[name[0].toLowerCase()] = decode(value);
    }
    const tag = startTag[1].toLowerCase();
    if (SIBLING_CLOSE[tag]) {
      while (SIBLING_CLOSE[tag].includes(current.tag)) current = current.parent;
    }
    if (CLOSES_P.has(tag) && current.tag === 'p') current = current.parent;
    const node = { type: 'element', tag, attrs, children: [], parent: current, line: lineAt(lt) };
    current.children.push(node);
    if (RAW.has(tag) && !selfClose) {
      const close = lower.indexOf(`</${tag}`, j);
      const end = close === -1 ? html.length : close;
      node.raw = html.slice(j, end);
      node.rawLine = lineAt(j);
      if (tag === 'title' || tag === 'textarea') node.children.push({ type: 'text', text: decode(node.raw), parent: node, line: node.rawLine });
      i = close === -1 ? html.length : html.indexOf('>', close) + 1;
      continue;
    }
    if (!VOID.has(tag) && !selfClose) current = node;
    i = j;
  }
  return root;
}

export function walk(node, visit) {
  visit(node);
  if (node.children) for (const child of node.children) walk(child, visit);
}

const SKIP_TEXT = new Set(['script', 'style', 'template', 'noscript']);

export function textOf(node) {
  if (node.type === 'text') return node.text;
  if (SKIP_TEXT.has(node.tag)) return '';
  if (node.tag === 'img') return node.attrs.alt ?? '';
  return node.children.map(textOf).join('');
}

const classesOf = (node) => (node.attrs?.class ?? '').split(/\s+/).filter(Boolean);
const ancestors = (node) => {
  const out = [];
  for (let n = node.parent; n; n = n.parent) out.push(n);
  return out;
};

// ---------------------------------------------------------------------------
// CSS
// ---------------------------------------------------------------------------

/** Splits on a separator outside parentheses, brackets and strings. */
export function splitTop(text, separator = ',') {
  const parts = [];
  let depth = 0;
  let quote = null;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === '\\') i++;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    else if (depth === 0 && (separator === ' ' ? /\s/.test(ch) : ch === separator)) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.map((p) => p.trim()).filter(Boolean);
}

const CONDITIONAL = new Set(['media', 'supports', 'layer', 'container', 'scope', 'document']);

/**
 * Parses CSS into flat rules: { selectors, decls: [{ prop, value, line }], media: [preludes], line }.
 * Handles nesting, @media/@supports/@layer, and skips @keyframes and @font-face bodies.
 */
export function parseCss(css, baseLine = 1) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  const lineAt = lineIndex(text);
  const sheet = { rules: [], fontFaces: [], keyframes: [] };
  const line = (offset) => baseLine + lineAt(offset) - 1;

  const matching = (from) => {
    let depth = 0;
    let quote = null;
    for (let i = from; i < text.length; i++) {
      const ch = text[i];
      if (quote) {
        if (ch === '\\') i++;
        else if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '{') depth++;
      else if (ch === '}' && --depth === 0) return i;
    }
    return text.length;
  };

  const declaration = (segment, offset, rule) => {
    const colon = segment.indexOf(':');
    if (colon < 1 || !rule) return;
    const rawProp = segment.slice(0, colon).trim();
    const prop = rawProp.startsWith('--') ? rawProp : rawProp.toLowerCase();
    let value = segment.slice(colon + 1).trim();
    const important = /!\s*important\s*$/i.test(value);
    if (important) value = value.replace(/!\s*important\s*$/i, '').trim();
    const lead = segment.length - segment.trimStart().length;
    rule.decls.push({ prop, value, important, line: line(offset + lead) });
  };

  const scan = (from, to, media, parents, rule) => {
    let i = from;
    let start = from;
    let paren = 0;
    let quote = null;
    while (i < to) {
      const ch = text[i];
      if (quote) {
        if (ch === '\\') i++;
        else if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") quote = ch;
      else if (ch === '(') paren++;
      else if (ch === ')') paren--;
      else if (paren === 0 && ch === ';') {
        const segment = text.slice(start, i);
        if (segment.trim() && !segment.trim().startsWith('@')) declaration(segment, start, rule);
        start = i + 1;
      } else if (paren === 0 && ch === '{') {
        const close = matching(i);
        const prelude = text.slice(start, i).trim();
        const preludeLine = line(start + (text.slice(start, i).length - text.slice(start, i).trimStart().length));
        if (prelude.startsWith('@')) {
          const name = /^@([\w-]+)/.exec(prelude)?.[1]?.toLowerCase() ?? '';
          if (CONDITIONAL.has(name)) scan(i + 1, close, [...media, prelude], parents, rule);
          else if (name.endsWith('keyframes')) sheet.keyframes.push({ name: prelude.split(/\s+/)[1], line: preludeLine });
          else if (name === 'font-face') {
            const face = { selectors: ['@font-face'], decls: [], media, line: preludeLine };
            scan(i + 1, close, media, null, face);
            sheet.fontFaces.push(face);
          }
        } else {
          const own = splitTop(prelude);
          const selectors = parents
            ? parents.flatMap((p) => own.map((c) => (c.includes('&') ? c.replaceAll('&', p) : `${p} ${c}`)))
            : own;
          const child = { selectors, decls: [], media, line: preludeLine };
          sheet.rules.push(child);
          scan(i + 1, close, media, selectors, child);
        }
        i = close + 1;
        start = i;
        continue;
      }
      i++;
    }
    const tail = text.slice(start, to);
    if (tail.trim() && !tail.trim().startsWith('@')) declaration(tail, start, rule);
  };

  scan(0, text.length, [], null, null);
  return sheet;
}

/** Replaces var(--x, fallback) with values from the given map, recursively. */
export function resolveVars(value, props, depth = 0) {
  if (depth > 20 || !value.includes('var(')) return value;
  let out = '';
  let i = 0;
  while (i < value.length) {
    const at = value.indexOf('var(', i);
    if (at === -1) {
      out += value.slice(i);
      break;
    }
    out += value.slice(i, at);
    let depthParen = 0;
    let end = at + 3;
    for (; end < value.length; end++) {
      if (value[end] === '(') depthParen++;
      else if (value[end] === ')' && --depthParen === 0) break;
    }
    const inner = value.slice(at + 4, end);
    const [name, ...rest] = splitTop(inner);
    const fallback = rest.length ? inner.slice(inner.indexOf(',') + 1).trim() : null;
    const replacement = props.get(name?.trim()) ?? fallback ?? '';
    out += resolveVars(replacement, props, depth + 1);
    i = end + 1;
  }
  return out;
}

const ROOT_SELECTOR = /^(:root|html)$/i;
const DARK_SELECTOR = /^(:root|html)?\[data-theme=["']?dark["']?\]$/i;
const isThemeRule = (rule) => rule.selectors.length > 0 && rule.selectors.every((s) => ROOT_SELECTOR.test(s.trim()) || DARK_SELECTOR.test(s.trim()));

function customProps(rules, test) {
  const props = new Map();
  for (const rule of rules) {
    if (!test(rule)) continue;
    for (const d of rule.decls) if (d.prop.startsWith('--')) props.set(d.prop, d.value);
  }
  return props;
}

const COLOR_TOKEN = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|color)\([^()]*\)/gi;

function colorsIn(value) {
  const found = [...value.replace(/url\([^)]*\)/gi, '').matchAll(COLOR_TOKEN)].map((m) => m[0]);
  for (const word of value.toLowerCase().split(/[^a-z]+/)) if (NAMED_COLORS.includes(word) && word !== 'transparent') found.push(word);
  return found;
}

function toPx(token) {
  const m = /^(-?\d*\.?\d+)(px|rem|em)?$/.exec(token);
  if (!m) return null;
  const n = parseFloat(m[1]);
  return m[2] === 'rem' || m[2] === 'em' ? n * 16 : n;
}

/** Shadow layers of a box-shadow value or drop-shadow() arguments: [{ blur, color }]. */
function shadowLayers(value) {
  return splitTop(value).map((layer) => {
    const parts = splitTop(layer, ' ');
    const lengths = parts.map(toPx).filter((n) => n !== null);
    const colorToken = parts.find((p) => parseColor(p));
    return { blur: lengths[2] ?? 0, color: colorToken ? oklchOf(colorToken) : null, inset: parts.includes('inset') };
  });
}

/** Last compound selector, without pseudo-classes and pseudo-elements: { tag, id, classes, attrs }. */
function subjectOf(selector) {
  const compounds = selector.split(/\s*[>+~]\s*|\s+/).filter(Boolean);
  const last = (compounds.at(-1) ?? '').replace(/::?[\w-]+(\([^)]*\))?/g, '');
  return {
    tag: /^[a-z][\w-]*/i.exec(last)?.[0]?.toLowerCase() ?? null,
    id: /#([\w-]+)/.exec(last)?.[1] ?? null,
    classes: [...last.matchAll(/\.([\w-]+)/g)].map((m) => m[1]),
    attrs: [...last.matchAll(/\[([\w-]+)(?:[~|^$*]?=["']?([^"'\]]*)["']?)?\]/g)].map((m) => [m[1].toLowerCase(), m[2] ?? null]),
  };
}

function matchesSubject(node, subject) {
  if (node.type !== 'element' || node.tag === '#root') return false;
  if (subject.tag && subject.tag !== '*' && subject.tag !== node.tag) return false;
  if (subject.id && node.attrs.id !== subject.id) return false;
  const classes = classesOf(node);
  if (!subject.classes.every((c) => classes.includes(c))) return false;
  return subject.attrs.every(([name, value]) => name in node.attrs && (value === null || node.attrs[name] === value));
}

const stripState = (selector) => selector.replace(/:(hover|focus-visible|focus-within|focus|active|visited)(?![\w-])/g, '').trim();

// ---------------------------------------------------------------------------
// Preview
// ---------------------------------------------------------------------------

/** Reads one preview: its DOM, its CSS (inline, <style> and local stylesheets) and its custom properties. */
export function loadPreview(file) {
  const html = readFileSync(file, 'utf8');
  const doc = parseHtml(html);
  const rules = [];
  const fontFaces = [];
  let hasReducedMotion = false;
  const add = (css, baseLine, inlineNode = null) => {
    const sheet = parseCss(css, baseLine);
    for (const rule of sheet.rules) {
      if (inlineNode) rule.inline = inlineNode;
      rules.push(rule);
    }
    fontFaces.push(...sheet.fontFaces);
    if (/prefers-reduced-motion\s*:\s*reduce/i.test(css)) hasReducedMotion = true;
  };
  walk(doc, (node) => {
    if (node.type !== 'element') return;
    if (node.tag === 'style') add(node.raw ?? '', node.rawLine ?? node.line);
    else if (node.tag === 'link' && /\bstylesheet\b/i.test(node.attrs.rel ?? '') && node.attrs.href && !/^([a-z]+:|\/\/)/i.test(node.attrs.href)) {
      const local = path.resolve(path.dirname(file), node.attrs.href.split(/[?#]/)[0]);
      if (local.startsWith(path.dirname(file)) && existsSync(local)) add(readFileSync(local, 'utf8'), 1);
    }
    if (node.attrs.style) add(`[data-inline]{${node.attrs.style}}`, node.line, node);
  });
  const light = customProps(rules, (r) => r.selectors.every((s) => ROOT_SELECTOR.test(s.trim())) && !r.media.length);
  const dark = new Map([...light, ...customProps(rules, (r) => r.selectors.every((s) => DARK_SELECTOR.test(s.trim())))]);
  const all = new Map([...customProps(rules, () => true), ...light]);
  return { file, html, doc, rules, fontFaces, hasReducedMotion, props: { light, dark, all, darkDefined: dark.size > light.size || [...dark].some(([k, v]) => light.get(k) !== v) } };
}

const finding = (check, level, file, line, detail) => ({ check, level, file, line, detail });

const PLACEHOLDER_TEXT = /\b(lorem|ipsum)\b|dolor sit|\bplaceholder\b|sample text/i;
const PLACEHOLDER_ENTITY = /\b(john|jane) doe\b|\bacme\b|example corp|\bexample\.(com|org|net)\b|123 main st|\byour company\b/i;
const JUNK_TEXT = /^(foo|bar|baz|qux)$/i;
const HYPE = /\b(unlock|supercharge[sd]?|seamless(ly)?|effortless(ly)?|revolutioni[sz]e[sd]?|elevate[sd]?|empower[sd]?|next-level|game[- ]changer|all-in-one)\b/i;
const GREETING = /\bwelcome back\b|\bbienvenid[oa]s? de nuevo\b|\bbem-vind[oa] de volta\b/i;
const TREND = /^[+\-−–]\s?\d+(?:[.,]\d+)?\s?%$/;
const VANITY = /^(\d+x|99[.,]9+\s?%)$/i;
const EMOJI = /\p{Extended_Pictographic}/u;
const NOT_EMOJI = new Set(['©', '®', '™']);
const ICON_HOSTS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'button', 'a', 'label', 'nav', 'li', 'th', 'summary', 'option', 'legend', 'dt']);
const ICON_ROLES = /^(button|tab|menuitem|link|option)$/;
const OVERLAY_SELECTOR = /dialog|modal|overlay|popover|menu|dropdown|toast|sheet|drawer|tooltip|header|nav|top-?bar|toolbar|sticky|backdrop|command|palette|combobox|listbox/i;

function isEmojiIcon(text) {
  for (const ch of text) {
    if (NOT_EMOJI.has(ch) || !EMOJI.test(ch)) continue;
    const cp = ch.codePointAt(0);
    if (cp >= 0x1f000 || (cp >= 0x2600 && cp <= 0x27bf) || text.includes('️')) return ch;
  }
  return null;
}

function accessibleName(node) {
  for (const attr of ['aria-label', 'aria-labelledby']) if ((node.attrs[attr] ?? '').trim()) return node.attrs[attr];
  let name = '';
  walk(node, (n) => {
    if (n.type === 'text' && !(n.parent?.tag === 'title' && n.parent.parent?.tag !== 'svg') && !SKIP_TEXT.has(n.parent?.tag)) name += n.text;
    else if (n.type === 'element' && n !== node && (n.attrs['aria-label'] ?? '').trim()) name += n.attrs['aria-label'];
    else if (n.type === 'element' && n.tag === 'img') name += n.attrs.alt ?? '';
  });
  return name.trim();
}

function structureOf(node) {
  if (node.type !== 'element') return '';
  return `${node.tag}(${node.children.filter((c) => c.type === 'element').map(structureOf).join(',')})`;
}

const hasIcon = (node) => {
  let found = false;
  walk(node, (n) => {
    if (n.type === 'element' && (n.tag === 'svg' || n.tag === 'img' || n.tag === 'i' || classesOf(n).some((c) => /icon/i.test(c)))) found = true;
  });
  return found;
};
const hasTag = (node, tags) => {
  let found = false;
  walk(node, (n) => {
    if (n.type === 'element' && tags.includes(n.tag)) found = true;
  });
  return found;
};

const COLOR_PROPS = /^(color|background(-color|-image)?|border(-(top|right|bottom|left|block|inline)(-(start|end))?)?(-color)?|outline(-color)?|fill|stroke|box-shadow|text-shadow|caret-color|accent-color|text-decoration(-color)?|column-rule(-color)?|filter)$/;
const TOKEN_SIZE_PROPS = /^(margin|padding|gap|row-gap|column-gap|font-size|font|line-height|letter-spacing|border-radius|border-(top|bottom)-(left|right)-radius|border-(start|end)-(start|end)-radius|box-shadow|text-shadow|(margin|padding)-(top|right|bottom|left|block|inline)(-(start|end))?|border(-(top|right|bottom|left|block|inline))?(-width)?|outline(-width|-offset)?)$/;
const ALLOWED_PX = new Set([0, 1, -1, 2, -2]);

/**
 * Checks one preview file. `context`: { variant, axes, brief, marketing }.
 * Returns findings: { check, level: 'block' | 'warn', file, line, detail }.
 */
export function checkPreview(preview, context = {}) {
  const findings = [];
  const file = context.name ?? path.basename(preview.file);
  const add = (check, level, line, detail) => findings.push(finding(check, level, file, line, detail));
  const { doc, rules, props } = preview;

  // Content
  const texts = [];
  walk(doc, (node) => {
    if (node.type === 'text' && !SKIP_TEXT.has(node.parent?.tag) && node.text.trim()) texts.push(node);
    if (node.type === 'element') {
      for (const attr of ['alt', 'title', 'aria-label', 'placeholder', 'value']) {
        if (node.attrs[attr]) texts.push({ type: 'attr', text: node.attrs[attr], parent: node, line: node.line });
      }
    }
  });
  const once = new Set();
  const flag = (check, level, line, detail) => {
    if (once.has(check)) return;
    once.add(check);
    add(check, level, line, detail);
  };
  let trends = 0;
  for (const t of texts) {
    const value = t.text.trim();
    if (PLACEHOLDER_TEXT.test(value)) flag('Placeholder text', 'block', t.line, `"${value.slice(0, 60)}"`);
    if (PLACEHOLDER_ENTITY.test(value) || JUNK_TEXT.test(value)) flag('Placeholder entities', 'block', t.line, `"${value.slice(0, 60)}"`);
    if (HYPE.test(value)) flag('Hype copy', 'warn', t.line, `"${HYPE.exec(value)[0]}" in "${value.slice(0, 60)}"`);
    if (GREETING.test(value)) flag('Generic greeting', 'warn', t.line, `"${value.slice(0, 60)}": use the page's job as its title`);
    if (VANITY.test(value)) flag('Invented metrics', 'warn', t.line, `"${value}" is a vanity number; use figures from the data`);
    if (t.type === 'text' && TREND.test(value)) trends++;
    if (t.type === 'text') {
      const host = [t.parent, ...ancestors(t.parent)].find((n) => n.type === 'element' && (ICON_HOSTS.has(n.tag) || ICON_ROLES.test(n.attrs.role ?? '')));
      const emoji = host && isEmojiIcon(value);
      if (emoji) flag('Emoji as icons', 'block', t.line, `${emoji} inside <${host.tag}>`);
    }
  }
  if (trends >= 3) add('Invented metrics', 'warn', null, `${trends} trend chips; show a trend only where the data has a comparison period`);
  for (const rule of rules) {
    for (const d of rule.decls) {
      if (d.prop === 'content' || d.prop === 'list-style-type' || d.prop === 'list-style') {
        const emoji = isEmojiIcon(d.value);
        if (emoji) flag('Emoji as icons', 'block', d.line, `${emoji} in ${d.prop} of ${rule.selectors.join(', ')}`);
      }
    }
  }

  // Accessibility from the DOM
  walk(doc, (node) => {
    if (node.type !== 'element') return;
    const interactive = node.tag === 'button' || (node.tag === 'a' && 'href' in node.attrs) || node.attrs.role === 'button';
    if (interactive && !accessibleName(node)) add('Silent icon button', 'block', node.line, `<${node.tag}${node.attrs.class ? ` class="${node.attrs.class}"` : ''}> has no text, aria-label or aria-labelledby`);
  });

  // Structure
  if (!context.marketing) {
    // An <ol> is a sequence of steps, its order the content; a run of 5 or more same-shaped siblings is a list of
    // records (a column of candidate cards). A feature trio is a run of 3 or 4.
    walk(doc, (node) => {
      if (node.type !== 'element' || node.tag === 'ol') return;
      const kids = node.children.filter((c) => c.type === 'element');
      for (let k = 0; k + 2 < kids.length; k++) {
        const trio = kids.slice(k, k + 3);
        const shape = structureOf(trio[0]);
        if (!trio.every((c) => structureOf(c) === shape && hasIcon(c) && hasTag(c, ['h2', 'h3', 'h4', 'h5', 'h6']) && hasTag(c, ['p']))) continue;
        let end = k + 3;
        while (end < kids.length && structureOf(kids[end]) === shape) end++;
        if (end - k <= 4) {
          flag('Feature trio', 'warn', trio[0].line, `${end - k} sibling cards with the same icon, heading and paragraph`);
          return;
        }
        k = end - 1;
      }
    });
  }
  // Without a browser, a card is told by its class: a block (`card`, `job-card`) or its modifier (`card--compact`),
  // never a part (`card-top`, `card__body`). Approximate: the gate measures rendered boxes instead (capture.mjs).
  const isCard = (n) => n.type === 'element' && classesOf(n).some((c) => /^(card|panel|tile)$|^card--|[-_]card$/i.test(c));
  walk(doc, (node) => {
    if (isCard(node) && ancestors(node).some(isCard)) flag('Card soup', 'warn', node.line, 'a card nested inside a card, judged from class names (approximate: the gate measures the rendered boxes)');
  });

  // CSS
  const hardCoded = [];
  const radii = new Set();
  const modes = props.darkDefined ? ['light', 'dark'] : ['light'];
  const resolve = (value, mode) => resolveVars(value, mode === 'dark' ? props.dark : new Map([...props.all, ...props.light]));
  for (const rule of rules) {
    const selector = rule.selectors.join(', ');
    const theme = isThemeRule(rule);
    const decls = Object.fromEntries(rule.decls.map((d) => [d.prop, d]));
    for (const d of rule.decls) {
      for (const mode of modes) {
        const value = resolve(d.value, mode);
        if (/gradient\(/i.test(value)) {
          const stops = colorsIn(value).map(oklchOf).filter((o) => o && o.c >= 0.03);
          const hues = stops.map((o) => o.h);
          if (hues.some((h) => h >= 250 && h <= 330) && hueSpan(hues) > 40) flag('Violet-blue gradient', 'block', d.line, `${selector}: ${d.prop} spans hues ${hues.map(Math.round).join(', ')}`);
          if (/radial-gradient/i.test(value) && stops.some((o) => o.c >= 0.05) && /::?(before|after)|\b(body|html|main)\b|hero|blob|glow|decor|backdrop|bg\b/i.test(selector)) flag('Decorative blobs', 'block', d.line, `${selector}: colored radial gradient behind content`);
        }
        if (d.prop === 'box-shadow' || (d.prop === 'filter' && /drop-shadow/i.test(value))) {
          const shadowValue = d.prop === 'filter' ? [...value.matchAll(/drop-shadow\(([^()]*(?:\([^()]*\)[^()]*)*)\)/gi)].map((m) => m[1]).join(', ') : value;
          const glow = shadowLayers(shadowValue).find((l) => l.color && l.color.c > 0.05 && l.color.alpha > 0 && l.blur >= 16);
          if (glow) flag('Glow', 'block', d.line, `${selector}: ${d.prop} with chroma ${glow.color.c.toFixed(2)} and ${glow.blur}px blur`);
        }
      }
      const value = resolve(d.value, 'light');
      if (d.prop === 'filter' || d.prop === '-webkit-filter') {
        const blur = /blur\(\s*([\d.]+)(px|rem)?\s*\)/i.exec(value);
        if (blur && toPx(`${blur[1]}${blur[2] ?? 'px'}`) >= 40) flag('Decorative blobs', 'block', d.line, `${selector}: filter blur ${blur[1]}${blur[2] ?? 'px'}`);
      }
      if ((d.prop === 'backdrop-filter' || d.prop === '-webkit-backdrop-filter') && /blur\(\s*[1-9]/.test(value) && !OVERLAY_SELECTOR.test(selector) && !rule.inline) flag('Glass by default', 'warn', d.line, `${selector}: backdrop blur on an in-page surface`);
      if (/^border-radius$|radius$/.test(d.prop) && !d.prop.startsWith('--')) {
        for (const part of splitTop(value, ' ')) {
          const px = toPx(part);
          if (px === null ? !/^(50%|100%|inherit|initial|unset)$/.test(part) : px > 0 && px < 999) radii.add(px === null ? part : `${px}px`);
        }
      }
      if (!theme) {
        const raw = [];
        if (d.prop.startsWith('--') || COLOR_PROPS.test(d.prop)) raw.push(...colorsIn(d.value));
        if (/^(transition|animation)/.test(d.prop)) raw.push(...(d.value.match(/(?<![\w-])\d*\.?\d+m?s\b/g) ?? []).filter((t) => parseFloat(t) !== 0));
        if (d.prop.startsWith('--') || TOKEN_SIZE_PROPS.test(d.prop)) raw.push(...(d.value.match(/-?\d*\.?\d+px\b/g) ?? []).filter((t) => !ALLOWED_PX.has(parseFloat(t))));
        for (const r of raw) hardCoded.push({ line: d.line, text: `${d.prop}: ${r}` });
      }
    }
    const clip = decls['background-clip'] ?? decls['-webkit-background-clip'];
    const background = decls.background ?? decls['background-image'];
    if (clip && /\btext\b/.test(clip.value) && background && /gradient\(/i.test(background.value)) flag('Gradient text', 'block', clip.line, `${selector}: background-clip: text with a gradient`);
    const stripe = ['border-left', 'border-inline-start', 'border-left-width', 'border-inline-start-width'].map((p) => decls[p]).find(Boolean);
    if (stripe) {
      const v = resolve(stripe.value, 'light');
      const width = Math.max(0, ...splitTop(v, ' ').map(toPx).filter((n) => n !== null));
      const colorDecl = decls['border-left-color'] ?? decls['border-inline-start-color'];
      const color = colorsIn(colorDecl ? resolve(colorDecl.value, 'light') : v).map(oklchOf).find(Boolean);
      const colored = (color && color.c >= 0.04) || /--color-(accent|success|warning|danger|info)/.test(stripe.value + (colorDecl?.value ?? ''));
      if (width >= 2 && colored) {
        const count = rule.selectors.reduce((sum, s) => {
          const subject = subjectOf(s);
          let n = 0;
          walk(doc, (node) => {
            if (matchesSubject(node, subject)) n++;
          });
          return sum + n;
        }, 0);
        if (count >= 3) flag('Stripe cards', 'warn', stripe.line, `${selector}: ${width}px colored leading border on ${count} elements`);
      }
    }
  }
  if (hardCoded.length) add('Hard-coded values', 'block', hardCoded[0].line, `${hardCoded.length} raw value${hardCoded.length === 1 ? '' : 's'} outside the token blocks, e.g. ${hardCoded.slice(0, 3).map((h) => `line ${h.line} ${h.text}`).join('; ')}`);
  if (radii.size > 3) add('Round everything', 'warn', null, `${radii.size} radius values on one screen: ${[...radii].join(', ')}`);

  // Focus and hover
  const removesOutline = (rule) => rule.decls.some((d) => (d.prop === 'outline' && /^(none|0(px)?)\b/.test(d.value)) || (d.prop === 'outline-style' && d.value === 'none') || (d.prop === 'outline-width' && /^0(px)?$/.test(d.value)));
  const focusVisible = rules.filter((r) => r.selectors.some((s) => s.includes(':focus-visible')) && r.decls.some((d) => /^(outline|box-shadow|border)/.test(d.prop) && !/^(none|0)/.test(d.value)));
  for (const rule of rules) {
    if (!removesOutline(rule)) continue;
    for (const s of rule.selectors) {
      if (s.includes(':focus-visible') && rule.decls.some((d) => /^(box-shadow|border)/.test(d.prop))) continue;
      const base = stripState(s);
      const replaced = focusVisible.some((r) => r.selectors.some((f) => /^(\*|:where\([^)]*\)|)?:focus-visible$/.test(f.trim()) || stripState(f) === base || (base === '' && f.includes(':focus-visible'))));
      if (!replaced) flag('Removed focus', 'block', rule.decls.find((d) => /^outline/.test(d.prop))?.line ?? rule.line, `${s}: outline removed with no :focus-visible ring`);
    }
  }
  const shows = (rule) => rule.decls.some((d) => (d.prop === 'opacity' && parseFloat(d.value) > 0) || (d.prop === 'visibility' && d.value === 'visible') || (d.prop === 'display' && d.value !== 'none'));
  const hides = (rule) => rule.decls.some((d) => (d.prop === 'opacity' && parseFloat(d.value) === 0) || (d.prop === 'visibility' && d.value === 'hidden') || (d.prop === 'display' && d.value === 'none'));
  for (const rule of rules) {
    if (!shows(rule)) continue;
    for (const s of rule.selectors) {
      const hover = /:hover\b/.exec(s);
      if (!hover) continue;
      const after = s.slice(hover.index + 6).trim();
      if (!after) continue;
      const target = subjectOf(s);
      const sameTarget = (sel) => JSON.stringify(subjectOf(sel)) === JSON.stringify(target);
      const hiddenAtRest = rules.some((r) => hides(r) && !r.media.length && r.selectors.some((x) => !/:(hover|focus)/.test(x) && sameTarget(x)));
      const otherPath = rules.some((r) => shows(r) && r.selectors.some((x) => /:focus-within|:focus-visible|:focus\b/.test(x) && sameTarget(x))) || rules.some((r) => r.media.some((m) => /hover\s*:\s*none|pointer\s*:\s*coarse/.test(m)) && r.selectors.some(sameTarget));
      if (hiddenAtRest && !otherPath) flag('Hover-only action', 'block', rule.line, `${s}: shown only on hover`);
    }
  }

  // Preview rules
  if (!preview.hasReducedMotion) add('Reduced motion', 'block', null, 'no @media (prefers-reduced-motion: reduce) block');
  let viewport = null;
  walk(doc, (n) => {
    if (n.type === 'element' && n.tag === 'meta' && n.attrs.name?.toLowerCase() === 'viewport') viewport = n;
  });
  if (!/width\s*=\s*device-width/i.test(viewport?.attrs.content ?? '')) add('Missing viewport', 'block', viewport?.line ?? null, 'no <meta name="viewport" content="width=device-width, initial-scale=1">: phones lay the page out at 980px');
  const htmlNode = doc.children.find((n) => n.type === 'element' && n.tag === 'html');
  const lang = htmlNode?.attrs.lang;
  const want = context.brief?.constraints?.locale;
  if (!lang) add('Language', 'warn', htmlNode?.line ?? 1, '<html> has no lang attribute');
  else if (want && lang.split('-')[0].toLowerCase() !== want.split('-')[0].toLowerCase()) add('Language', 'warn', htmlNode.line, `lang="${lang}" but the brief's locale is ${want}`);
  if (context.variant === 'loading' && !/aria-busy\s*=\s*["']?true/i.test(preview.html)) add('Loading state', 'warn', null, 'no aria-busy="true" on the loading region');
  if (context.variant === 'error') {
    let button = false;
    walk(doc, (n) => {
      if (n.type === 'element' && (n.tag === 'button' || n.attrs.role === 'button')) button = true;
    });
    if (!button) add('Error state', 'warn', null, 'no retry or recovery action');
  }
  return findings;
}

function hueSpan(hues) {
  if (hues.length < 2) return 0;
  const sorted = [...hues].sort((a, b) => a - b);
  let gap = 360 - sorted.at(-1) + sorted[0];
  for (let i = 1; i < sorted.length; i++) gap = Math.max(gap, sorted[i] - sorted[i - 1]);
  return 360 - gap;
}

// ---------------------------------------------------------------------------
// Direction
// ---------------------------------------------------------------------------

const DEFAULT_FONTS = ['inter', 'roboto', 'arial', 'helvetica', 'open sans', 'poppins', 'montserrat', 'system-ui', '-apple-system', 'sans-serif'];
const primaryFamily = (stack) => (typeof stack === 'string' ? stack.split(',')[0].trim().replace(/^["']|["']$/g, '').toLowerCase() : null);
const STATUS_PROP = /^--color-(success|warning|danger|info|on-)/;
const DATA_PROP = /^--(chart|series|data|viz|cat)/;

/** Checks the direction's tokens against its preview: sync, fonts, radius family, accent hues, dark mode. */
export function checkTokensUse(tokens, preview, name) {
  const findings = [];
  const add = (check, level, line, detail) => findings.push(finding(check, level, name, line, detail));
  const norm = (v) => String(v ?? '').replace(/\s+/g, ' ').replace(/\s*([(),/])\s*/g, '$1').trim().toLowerCase();
  const missing = [];
  const differ = [];
  for (const [mode, map] of [['light', preview.props.light], ['dark', preview.props.dark]]) {
    const roles = tokens?.modes?.[mode]?.color ?? {};
    for (const [role, value] of Object.entries(roles)) {
      const declared = map.get(`--color-${role}`);
      if (declared === undefined) missing.push(`${mode} --color-${role}`);
      else if (norm(resolveVars(declared, map)) !== norm(value)) differ.push(`${mode} --color-${role}`);
    }
  }
  if (!preview.props.darkDefined) add('Tokens out of sync', 'block', null, 'no [data-theme="dark"] block');
  if (missing.length) add('Tokens out of sync', 'block', null, `${missing.length} color roles not declared, e.g. ${missing.slice(0, 3).join(', ')}`);
  if (differ.length) add('Tokens out of sync', 'block', null, `${differ.length} color roles differ from tokens.json, e.g. ${differ.slice(0, 3).join(', ')}`);

  const accentHues = [];
  for (const [prop, value] of preview.props.light) {
    if (STATUS_PROP.test(prop) || DATA_PROP.test(prop) || prop.startsWith('--shadow')) continue;
    for (const c of colorsIn(resolveVars(value, preview.props.light))) {
      const o = oklchOf(c);
      if (o && o.c >= 0.08) accentHues.push(o.h);
    }
  }
  const clusters = [];
  for (const h of accentHues) if (!clusters.some((c) => Math.min(Math.abs(c - h), 360 - Math.abs(c - h)) <= 30)) clusters.push(h);
  if (['restrained', 'signature'].includes(tokens?.axes?.expressiveness) && clusters.length > 1) add('Accent sprawl', 'warn', null, `${clusters.length} saturated hues (${clusters.map(Math.round).join(', ')}) in a ${tokens.axes.expressiveness} direction`);
  return findings;
}

export function checkDirectionTokens(tokens, brief, name) {
  const findings = [];
  const add = (check, level, detail) => findings.push(finding(check, level, name, null, detail));
  // Mono counts as a family when a text step is set in it or the font import loads it (a sans-accent pairing),
  // not when it only shows code in the system mono.
  const loaded = (String(tokens?.font?.import ?? '').split('?')[1] ?? '').split('&').filter((p) => p.startsWith('family=')).map((p) => p.slice(7).split(':')[0].replace(/\+/g, ' ').toLowerCase());
  const mono = primaryFamily(tokens?.font?.mono);
  const monoAccent = Object.values(tokens?.text ?? {}).some((t) => t?.family === 'mono') || loaded.includes(mono);
  const families = [primaryFamily(tokens?.font?.sans), primaryFamily(tokens?.font?.display), monoAccent ? mono : null].filter(Boolean);
  const own = new Set([...(brief?.stack?.fonts ?? []), ...(brief?.constraints?.brand?.fonts ?? [])].map((f) => (typeof f === 'string' ? f : f?.family ?? '').toLowerCase()));
  if (new Set(families).size === 1 && DEFAULT_FONTS.includes(families[0]) && !own.has(families[0])) add('Default font only', 'warn', `${families[0]} is the only family and the project does not use it`);
  const radius = tokens?.radius ?? {};
  if (radius.md >= 12 && !(radius.sm >= 6)) add('Round everything', 'warn', `radius-md ${radius.md}px outside the round family`);
  const dark = tokens?.modes?.dark?.color;
  const bg = dark && oklchOf(dark.bg);
  const text = dark && oklchOf(dark.text);
  if (bg && text && bg.l < 0.05 && text.l > 0.99) add('Harsh dark mode', 'warn', `dark bg L ${bg.l.toFixed(3)} with text L ${text.l.toFixed(3)}`);
  return findings;
}

const PREVIEW_FILE = /^([a-z0-9][a-z0-9-]*?)(?:\.(loading|empty|error))?\.html$/;

/** All static checks for one direction folder. `screens`: screen ids that must have every variant. */
export function checkDirection(dir, { brief = null, screens = null } = {}) {
  const tokensFile = path.join(dir, 'tokens.json');
  const tokens = existsSync(tokensFile) ? JSON.parse(readFileSync(tokensFile, 'utf8')) : null;
  const findings = [];
  const id = path.basename(dir);
  if (!tokens) findings.push(finding('Tokens out of sync', 'block', 'tokens.json', null, 'tokens.json is missing'));
  else findings.push(...checkDirectionTokens(tokens, brief, 'tokens.json'));
  const files = readdirSync(dir).filter((f) => PREVIEW_FILE.test(f)).sort();
  const found = {};
  for (const f of files) {
    const [, screen, variant = 'default'] = PREVIEW_FILE.exec(f);
    (found[screen] ??= new Set()).add(variant);
  }
  for (const screen of screens ?? Object.keys(found)) {
    const absent = VARIANTS.filter((v) => !found[screen]?.has(v));
    if (absent.length) findings.push(finding('Missing states', 'block', `${screen}.html`, null, `${screen} has no ${absent.join(', ')} variant${absent.length === 1 ? '' : 's'}`));
  }
  const marketing = (brief?.product ?? []).includes('marketing');
  for (const f of files) {
    const [, , variant = 'default'] = PREVIEW_FILE.exec(f);
    const preview = loadPreview(path.join(dir, f));
    findings.push(...checkPreview(preview, { name: f, variant, axes: tokens?.axes, brief, marketing }));
    if (tokens && variant === 'default') findings.push(...checkTokensUse(tokens, preview, f));
    if (variant === 'default') {
      let hero = 0;
      let job = 0;
      walk(preview.doc, (n) => {
        if (n.type === 'element' && 'data-hero' in n.attrs) hero++;
        if (n.type === 'element' && 'data-primary' in n.attrs) job++;
      });
      if (!hero) findings.push(finding('No hero moment', 'block', f, null, 'no element carries data-hero: mark the one element the screen leads with (build.md)'));
      else if (hero > 1) findings.push(finding('No hero moment', 'block', f, null, `${hero} elements carry data-hero; a screen leads with one`));
      if (!job) findings.push(finding('No primary region', 'block', f, null, 'no element carries data-primary: mark the region that does the screen\'s job, the grid, plans, fields or record (build.md, Hero and job)'));
      else if (job > 1) findings.push(finding('No primary region', 'block', f, null, `${job} elements carry data-primary; a screen has one job`));
    }
  }
  return { id, findings };
}

// ---------------------------------------------------------------------------
// Command line
// ---------------------------------------------------------------------------

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

/** Finds the brief by walking up from a path to the folder that holds .vitrina. */
export function findBrief(from) {
  for (let dir = path.resolve(from); ; dir = path.dirname(dir)) {
    const candidate = path.basename(dir) === '.vitrina' ? path.join(dir, 'brief.json') : path.join(dir, '.vitrina', 'brief.json');
    if (existsSync(candidate)) return readJson(candidate);
    if (path.dirname(dir) === dir) return null;
  }
}

/** Direction folders under a path: the folder itself if it has previews or tokens, else its subfolders that do. */
export function directionDirs(target) {
  const isDirection = (d) => existsSync(path.join(d, 'tokens.json')) || readdirSync(d).some((f) => PREVIEW_FILE.test(f));
  if (isDirection(target)) return [target];
  return readdirSync(target, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('.') && isDirection(path.join(target, e.name)))
    .map((e) => path.join(target, e.name))
    .sort();
}

export function main(args, { log = console.log, error = console.error, cwd = process.cwd() } = {}) {
  const json = args.includes('--json');
  const briefAt = args.indexOf('--brief');
  const targets = args.filter((a, i) => !a.startsWith('--') && (briefAt === -1 || i !== briefAt + 1));
  if (!targets.length) {
    error('Usage: node scripts/slop-check.mjs <run dir | direction dir | preview.html>... [--brief <brief.json>] [--json]');
    return 1;
  }
  const results = [];
  for (const target of targets.map((t) => path.resolve(cwd, t))) {
    if (!existsSync(target)) {
      error(`Not found: ${target}`);
      return 1;
    }
    const brief = briefAt !== -1 ? readJson(path.resolve(cwd, args[briefAt + 1])) : findBrief(target);
    if (statSync(target).isFile()) {
      const variant = PREVIEW_FILE.exec(path.basename(target))?.[2] ?? 'default';
      results.push({ id: path.basename(target), findings: checkPreview(loadPreview(target), { variant, brief, marketing: (brief?.product ?? []).includes('marketing') }) });
    } else {
      const run = readJson(path.join(target, 'run.json'));
      const screens = Array.isArray(run?.screens) ? run.screens.map((s) => (typeof s === 'string' ? s : s.id)) : null;
      for (const dir of directionDirs(target)) results.push(checkDirection(dir, { brief, screens }));
    }
  }
  if (json) log(JSON.stringify(results, null, 2));
  else {
    for (const r of results) {
      const blocks = r.findings.filter((f) => f.level === 'block').length;
      log(`${blocks ? 'FAIL' : 'ok  '} ${r.id}: ${blocks} block, ${r.findings.length - blocks} warn`);
      for (const f of r.findings) log(`     ${f.level.padEnd(5)} ${f.check} · ${f.file}${f.line ? `:${f.line}` : ''} · ${f.detail}`);
    }
    log(`Not checked without a browser: ${RENDERED_CHECKS.join(', ')}. Run scripts/gate.mjs for those.`);
  }
  return results.some((r) => r.findings.some((f) => f.level === 'block')) ? 1 : 0;
}

function invokedDirectly() {
  if (!process.argv[1]) return false;
  const self = fileURLToPath(import.meta.url);
  const invoked = path.resolve(process.argv[1]);
  return process.platform === 'win32' ? self.toLowerCase() === invoked.toLowerCase() : self === invoked;
}

if (invokedDirectly()) process.exitCode = main(process.argv.slice(2));
