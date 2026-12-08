#!/usr/bin/env node
/**
 * Prints a direction's tokens as the two CSS blocks every preview starts
 * with: `:root` (light) and `[data-theme="dark"]`, named as in
 * reference/tokens.md. Paste them at the top of the preview's <style>.
 *
 * Usage:
 *   node scripts/tokens-css.mjs <tokens.json>
 *
 * Node 18+, no dependencies.
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

/** CSS custom properties for one tokens.json object. */
export function tokensToCss(tokens) {
  const root = [];
  const dark = [];
  const add = (list, name, value) => {
    if (value !== undefined && value !== null) list.push(`  ${name}: ${value};`);
  };
  add(root, '--font-sans', tokens.font?.sans);
  add(root, '--font-display', tokens.font?.display ?? 'var(--font-sans)');
  add(root, '--font-mono', tokens.font?.mono);
  for (const [step, t] of Object.entries(tokens.text ?? {})) {
    add(root, `--text-${step}`, `${t.size}px`);
    add(root, `--leading-${step}`, `${t.line}px`);
    add(root, `--tracking-${step}`, `${t.tracking}em`);
    add(root, `--weight-${step}`, t.weight);
    if (t.family) add(root, `--family-${step}`, `var(--font-${t.family})`);
  }
  add(root, '--border-width', tokens['border-width'] !== undefined ? `${tokens['border-width']}px` : undefined);
  for (const n of tokens.space ?? []) add(root, `--space-${n}`, `${n}px`);
  for (const [key, value] of Object.entries(tokens.density ?? {})) add(root, `--${key}`, `${value}px`);
  for (const [key, value] of Object.entries(tokens.radius ?? {})) add(root, `--radius-${key}`, `${value}px`);
  for (const [key, value] of Object.entries(tokens.motion ?? {})) {
    if (typeof value === 'number') add(root, `--duration-${key}`, `${value}ms`);
    else add(root, `--${key}`, value);
  }
  for (const [mode, list] of [['light', root], ['dark', dark]]) {
    for (const [role, value] of Object.entries(tokens.modes?.[mode]?.color ?? {})) add(list, `--color-${role}`, value);
    for (const [level, value] of Object.entries(tokens.modes?.[mode]?.shadow ?? {})) add(list, `--shadow-${level}`, value);
  }
  return `:root {\n${root.join('\n')}\n}\n\n[data-theme="dark"] {\n${dark.join('\n')}\n}\n`;
}

/** The stylesheet link for the direction's web fonts, or an empty string. */
export function fontLink(tokens) {
  return tokens.font?.import ? `<link rel="stylesheet" href="${tokens.font.import}">` : '';
}

export function main(args, { log = console.log, error = console.error, cwd = process.cwd() } = {}) {
  const file = args.find((a) => !a.startsWith('--'));
  if (!file) {
    error('Usage: node scripts/tokens-css.mjs <tokens.json>');
    return 1;
  }
  try {
    log(tokensToCss(JSON.parse(readFileSync(path.resolve(cwd, file), 'utf8'))));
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
