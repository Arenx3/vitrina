#!/usr/bin/env node
/**
 * Turns a direction's tokens.json into tokens.css, the stylesheet every
 * preview of the direction links first: the web font import, the `:root`
 * (light) and `[data-theme="dark"]` blocks named as in reference/tokens.md,
 * the phone values of the density tokens below 768 px, and a base layer (box sizing, body text, fields at 16 px or more on phones,
 * focus ring, reduced motion).
 *
 * Usage:
 *   node scripts/tokens-css.mjs <tokens.json>            prints it
 *   node scripts/tokens-css.mjs <tokens.json> --write    writes tokens.css next to tokens.json
 *
 * Node 18+, no dependencies.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

/**
 * Every custom property of one tokens.json object, named as in reference/tokens.md:
 * { light: [[name, value]], dark: [[name, value]] }. Light holds every token; dark only
 * the colors and shadows that change with the mode.
 */
export function declarations(tokens) {
  const light = [];
  const dark = [];
  const add = (list, name, value) => {
    if (value !== undefined && value !== null) list.push([name, String(value)]);
  };
  add(light, '--font-sans', tokens.font?.sans);
  add(light, '--font-display', tokens.font?.display ?? 'var(--font-sans)');
  add(light, '--font-mono', tokens.font?.mono);
  for (const [step, t] of Object.entries(tokens.text ?? {})) {
    add(light, `--text-${step}`, `${t.size}px`);
    add(light, `--leading-${step}`, `${t.line}px`);
    add(light, `--tracking-${step}`, `${t.tracking}em`);
    add(light, `--weight-${step}`, t.weight);
    if (t.family) add(light, `--family-${step}`, `var(--font-${t.family})`);
  }
  add(light, '--border-width', tokens['border-width'] !== undefined ? `${tokens['border-width']}px` : undefined);
  for (const n of tokens.space ?? []) add(light, `--space-${n}`, `${n}px`);
  for (const [key, value] of Object.entries(tokens.density ?? {})) add(light, `--${key}`, `${value}px`);
  for (const [key, value] of Object.entries(tokens.radius ?? {})) add(light, `--radius-${key}`, `${value}px`);
  for (const [key, value] of Object.entries(tokens.motion ?? {})) {
    if (typeof value === 'number') add(light, `--duration-${key}`, `${value}ms`);
    else add(light, `--${key}`, value);
  }
  for (const [mode, list] of [['light', light], ['dark', dark]]) {
    for (const [role, value] of Object.entries(tokens.modes?.[mode]?.color ?? {})) add(list, `--color-${role}`, value);
    for (const [level, value] of Object.entries(tokens.modes?.[mode]?.shadow ?? {})) add(list, `--shadow-${level}`, value);
  }
  return { light, dark };
}

/** Below this width the page is a phone's (reference/layout.md). */
export const PHONE_QUERY = '(max-width: 767px)';
/** On a phone, controls and rows people tap reach 44 px and the page gutter is 16 px, whatever the density. */
export const PHONE_TAP = 44;
export const PHONE_GUTTER = 16;

/** The density tokens a phone overrides, as [[name, value]]: only those the direction leaves out of range. */
export function phoneDeclarations(tokens) {
  const d = tokens.density ?? {};
  const out = [];
  for (const key of ['control-h', 'row-h']) if (typeof d[key] === 'number' && d[key] < PHONE_TAP) out.push([`--${key}`, `${PHONE_TAP}px`]);
  if (typeof d['pad-page'] === 'number' && d['pad-page'] > PHONE_GUTTER) out.push(['--pad-page', `${PHONE_GUTTER}px`]);
  return out;
}

/** CSS custom properties for one tokens.json object. */
export function tokensToCss(tokens) {
  const { light, dark } = declarations(tokens);
  const block = (list, indent = '  ') => list.map(([name, value]) => `${indent}${name}: ${value};`).join('\n');
  const phone = phoneDeclarations(tokens);
  const small = phone.length ? `\n@media ${PHONE_QUERY} {\n  :root {\n${block(phone, '    ')}\n  }\n}\n` : '';
  return `:root {\n${block(light)}\n}\n\n[data-theme="dark"] {\n${block(dark)}\n}\n${small}`;
}

/** Rules every preview shares. Values come only from the variables above. */
const BASE = `*, *::before, *::after { box-sizing: border-box; }
html { color-scheme: light; }
html[data-theme="dark"] { color-scheme: dark; }
body { margin: 0; background: var(--color-bg); color: var(--color-text); font-family: var(--font-sans); font-size: var(--text-base); line-height: var(--leading-base); letter-spacing: var(--tracking-base); font-weight: var(--weight-base); }
h1, h2, h3, h4, h5, h6, p, ul, ol, dl, dd, figure, blockquote { margin: 0; }
button, input, select, textarea { font: inherit; color: inherit; letter-spacing: inherit; }
@media (max-width: 767px) { input, select, textarea { font-size: max(1rem, 1em); } }
img { max-width: 100%; height: auto; }
:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
.visually-hidden { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition-property: opacity, color, background-color, border-color !important; transition-duration: var(--duration-fast) !important; scroll-behavior: auto !important; }
}
`;

/** The whole tokens.css for one tokens.json: font import, token blocks, base layer. */
export function tokensStylesheet(tokens) {
  const head = `/* tokens.css for ${tokens.name ?? tokens.id ?? 'this direction'}: generated from tokens.json by scripts/tokens-css.mjs. Do not edit; change tokens.json and run it again with --write. */
`;
  const font = tokens.font?.import ? `@import url("${tokens.font.import}");
` : '';
  return `${head}${font}
${tokensToCss(tokens)}
/* Base */
${BASE}`;
}

/** The stylesheet link for the direction's web fonts, or an empty string. */
export function fontLink(tokens) {
  return tokens.font?.import ? `<link rel="stylesheet" href="${tokens.font.import}">` : '';
}

export function main(args, { log = console.log, error = console.error, cwd = process.cwd() } = {}) {
  const file = args.find((a) => !a.startsWith('--'));
  if (!file) {
    error('Usage: node scripts/tokens-css.mjs <tokens.json> [--write]');
    return 1;
  }
  try {
    const source = path.resolve(cwd, file);
    const css = tokensStylesheet(JSON.parse(readFileSync(source, 'utf8')));
    if (args.includes('--write')) {
      const out = path.join(path.dirname(source), 'tokens.css');
      writeFileSync(out, css);
      log(`wrote ${path.relative(cwd, out).split(path.sep).join('/')}`);
    } else log(css);
    return 0;
  } catch (err) {
    error(err.message);
    return 1;
  }
}

function invokedDirectly() {
  if (!process.argv[1]) return false;
  const self = fileURLToPath(import.meta.url);
  const invoked = path.resolve(process.argv[1]);
  return process.platform === 'win32' ? self.toLowerCase() === invoked.toLowerCase() : self === invoked;
}

if (invokedDirectly()) process.exitCode = main(process.argv.slice(2));
