import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseCss } from '../skills/vitrina/scripts/slop-check.mjs';
import { fontLink, main, phoneDeclarations, tokensStylesheet, tokensToCss } from '../skills/vitrina/scripts/tokens-css.mjs';
import { recipe } from './helpers/preview.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const directions = path.join(here, '..', 'skills', 'vitrina', 'reference', 'directions');
const ids = readdirSync(directions).filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => f.replace(/\.md$/, ''));

const block = (css, selector) => {
  const start = css.indexOf(`${selector} {`);
  return css.slice(start, css.indexOf('}', start));
};
const names = (text) => [...text.matchAll(/^ {2}(--[\w-]+):/gm)].map((m) => m[1]);

describe('tokensToCss', () => {
  it('writes the light values on :root and the dark ones on [data-theme="dark"]', () => {
    const tokens = recipe('ledger');
    const css = tokensToCss(tokens);
    const light = block(css, ':root');
    const dark = block(css, '[data-theme="dark"]');
    assert.ok(light.includes(`--color-accent: ${tokens.modes.light.color.accent};`));
    assert.ok(dark.includes(`--color-accent: ${tokens.modes.dark.color.accent};`));
    assert.ok(light.includes(`--space-${tokens.space[3]}: ${tokens.space[3]}px;`));
    assert.ok(light.includes(`--text-base: ${tokens.text.base.size}px;`));
    assert.ok(light.includes(`--radius-md: ${tokens.radius.md}px;`));
    assert.ok(!names(dark).some((n) => !n.startsWith('--color-') && !n.startsWith('--shadow-')), 'dark only swaps colors and shadows');
  });

  it('gives both modes the same color roles in every recipe', () => {
    assert.ok(ids.length >= 12);
    for (const id of ids) {
      const css = tokensToCss(recipe(id));
      const roles = (sel) => names(block(css, sel)).filter((n) => n.startsWith('--color-')).sort();
      assert.deepEqual(roles('[data-theme="dark"]'), roles(':root'), id);
      assert.ok(!css.includes('undefined') && !css.includes('NaN'), id);
    }
  });

  it('raises controls and rows to 44 px and narrows the gutter to 16 px below 768 px, only where the density needs it', () => {
    const at = (density) => phoneDeclarations({ density });
    assert.deepEqual(at({ 'control-h': 32, 'row-h': 36, 'pad-page': 24 }), [['--control-h', '44px'], ['--row-h', '44px'], ['--pad-page', '16px']]);
    assert.deepEqual(at({ 'control-h': 44, 'row-h': 56, 'pad-page': 16 }), []);
    const css = tokensToCss(recipe('ledger'));
    assert.ok(css.endsWith('\n@media (max-width: 767px) {\n  :root {\n    --control-h: 44px;\n    --row-h: 44px;\n    --pad-page: 16px;\n  }\n}\n'));
    assert.ok(block(css, ':root').includes('  --control-h: 32px;'), 'the desktop value stays in the first :root');
    for (const id of ids) {
      const d = recipe(id).density;
      const phone = new Map(phoneDeclarations(recipe(id)));
      assert.equal(phone.has('--control-h'), d['control-h'] < 44, id);
      assert.equal(phone.has('--pad-page'), d['pad-page'] > 16, id);
    }
  });

  it('links web fonts only when the recipe imports them', () => {
    assert.equal(fontLink({ font: { sans: 'system-ui' } }), '');
    assert.equal(fontLink({ font: { import: 'https://fonts.example/css?family=X' } }), '<link rel="stylesheet" href="https://fonts.example/css?family=X">');
  });
});

describe('tokensStylesheet', () => {
  it('imports the fonts first, then the token blocks and a base layer built only from variables', () => {
    const tokens = recipe('pop');
    const css = tokensStylesheet(tokens);
    assert.match(css, /^\/\* tokens\.css for Pop: generated/);
    assert.equal(css.split('\n')[1], `@import url("${tokens.font.import}");`);
    assert.ok(css.includes(tokensToCss(tokens)));
    const base = css.slice(css.indexOf('/* Base */'));
    assert.ok(base.includes(':focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }'));
    assert.ok(base.includes('@media (prefers-reduced-motion: reduce)'));
    assert.doesNotMatch(base, /#[0-9a-f]{3,8}\b|\b\d+ms\b|oklch\(/i);
    assert.ok(parseCss(css).rules.length > 10);
    const plain = { ...tokens, font: { ...tokens.font, import: null } };
    assert.doesNotMatch(tokensStylesheet(plain), /@import/, 'a system font stack imports nothing');
  });
});

describe('command line', () => {
  it('prints the stylesheet, writes it with --write, and fails without a file', () => {
    const out = [];
    const err = [];
    const dir = mkdtempSync(path.join(os.tmpdir(), 'vitrina-tokens-css-'));
    try {
      writeFileSync(path.join(dir, 'tokens.json'), JSON.stringify(recipe('ledger')));
      const io = { log: (m) => out.push(m), error: (m) => err.push(m), cwd: dir };
      assert.equal(main(['missing.json'], io), 1);
      assert.equal(main([], io), 1);
      assert.match(err.at(-1), /Usage/);
      assert.equal(main(['tokens.json'], io), 0);
      assert.match(out[0], /^\/\* tokens\.css for Ledger/);
      assert.equal(main(['tokens.json', '--write'], io), 0);
      assert.equal(out.at(-1), 'wrote tokens.css');
      assert.equal(readFileSync(path.join(dir, 'tokens.css'), 'utf8'), out[0]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
