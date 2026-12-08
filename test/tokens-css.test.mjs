import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { fontLink, main, tokensToCss } from '../skills/vitrina/scripts/tokens-css.mjs';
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

  it('links web fonts only when the recipe imports them', () => {
    assert.equal(fontLink({ font: { sans: 'system-ui' } }), '');
    assert.equal(fontLink({ font: { import: 'https://fonts.example/css?family=X' } }), '<link rel="stylesheet" href="https://fonts.example/css?family=X">');
  });
});

describe('command line', () => {
  it('prints the blocks for a tokens file and fails without one', () => {
    const out = [];
    const err = [];
    const io = { log: (m) => out.push(m), error: (m) => err.push(m), cwd: here };
    assert.equal(main(['missing.json'], io), 1);
    assert.equal(main([], io), 1);
    assert.match(err.at(-1), /Usage/);
    assert.equal(main([path.join('..', 'package.json')], io), 0);
    assert.match(out[0], /^:root \{/);
  });
});
