import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  checkTokens,
  contrastPairs,
  contrastRatio,
  inGamut,
  oklchOf,
  parseColor,
  recipeTokens,
  srgbToOklch,
} from '../skills/vitrina/scripts/contrast.mjs';
import { recipe } from './helpers/preview.mjs';

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'vitrina', 'scripts', 'contrast.mjs');
const close = (actual, expected, tolerance = 0.005) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);
const ratio = (fg, bg) => contrastRatio(parseColor(fg), parseColor(bg));

describe('parseColor', () => {
  const cases = {
    '#fff': [1, 1, 1, 1],
    '#00000080': [0, 0, 0, 128 / 255],
    '#f00c': [1, 0, 0, 0.8],
    'rgb(255, 0, 0)': [1, 0, 0, 1],
    'rgb(255 0 0 / 50%)': [1, 0, 0, 0.5],
    'rgba(0, 0, 255, 0.25)': [0, 0, 1, 0.25],
    'rgb(100% 50% 0%)': [1, 0.5, 0, 1],
    'hsl(120 100% 25%)': [0, 0.5, 0, 1],
    'hsla(0, 0%, 100%, .5)': [1, 1, 1, 0.5],
    'oklch(1 0 0)': [1, 1, 1, 1],
    'oklch(0% 0 none)': [0, 0, 0, 1],
    'oklch(0.627955 0.257683 29.2339deg / 0.4)': [1, 0, 0, 0.4],
    'oklab(1 0 0)': [1, 1, 1, 1],
    'color(srgb 0.5 0.25 1)': [0.5, 0.25, 1, 1],
    white: [1, 1, 1, 1],
    transparent: [0, 0, 0, 0],
  };
  for (const [input, [r, g, b, alpha]] of Object.entries(cases)) {
    it(`reads ${input}`, () => {
      const c = parseColor(input);
      close(c.r, r, 0.003);
      close(c.g, g, 0.003);
      close(c.b, b, 0.003);
      close(c.alpha, alpha, 0.003);
    });
  }

  it('returns null for what it cannot read', () => {
    for (const input of ['var(--x)', 'currentColor', 'color(display-p3 1 0 0)', 'linear-gradient(red, blue)', '#12', 'nonsense', '']) assert.equal(parseColor(input), null, input);
  });
});

describe('color math', () => {
  it('round-trips sRGB through OKLCH', () => {
    const red = srgbToOklch(1, 0, 0);
    close(red.l, 0.628, 0.001);
    close(red.c, 0.2577, 0.001);
    close(red.h, 29.23, 0.05);
    assert.equal(oklchOf('#808080').c < 0.001, true);
  });

  it('computes WCAG ratios', () => {
    close(ratio('#000', '#fff'), 21, 0.001);
    close(ratio('#777777', '#ffffff'), 4.48, 0.01);
    close(ratio('#ffffff', '#767676'), 4.54, 0.01);
  });

  it('paints translucent colors over their background', () => {
    close(ratio('rgb(0 0 0 / 0.5)', '#fff'), ratio('rgb(127.5 127.5 127.5)', '#fff'), 0.01);
    close(contrastRatio(parseColor('#000'), parseColor('rgb(255 255 255 / 0)'), parseColor('#000')), 1, 0.001);
  });

  it('tells colors inside sRGB from colors outside', () => {
    assert.equal(inGamut(parseColor('oklch(0.55 0.1 250)')), true);
    assert.equal(inGamut(parseColor('oklch(0.7 0.3 150)')), false);
    assert.equal(inGamut(parseColor('oklch(0.95 0.1 262)')), false);
  });
});

describe('contrast pairs', () => {
  it('reads every pair from the table in color.md', () => {
    const pairs = contrastPairs();
    assert.equal(pairs.length, 35);
    const has = (fg, bg, min) => pairs.some((p) => p.fg === fg && p.bg === bg && p.min === min);
    assert.ok(has('text', 'accent-soft', 7));
    assert.ok(has('text-muted', 'surface-2', 4.5));
    assert.ok(has('success', 'success-soft', 4.5));
    assert.ok(has('border-strong', 'surface-2', 3));
    assert.ok(pairs.filter((p) => p.fg === 'accent').every((p) => p.lightAccentExempt));
  });
});

describe('checkTokens', () => {
  it('passes every recipe in the direction library', () => {
    for (const { name, tokens } of recipeTokens()) {
      const result = checkTokens(tokens, name);
      assert.deepEqual(result.failures, [], name);
      assert.ok(result.checked >= 66, name);
    }
  });

  const broken = (change) => {
    const tokens = structuredClone(recipe('ledger'));
    change(tokens);
    return checkTokens(tokens).failures;
  };

  it('reports a pair below its minimum', () => {
    const failures = broken((t) => { t.modes.light.color['text-muted'] = 'oklch(0.72 0.01 250)'; });
    assert.ok(failures.some((f) => f.kind === 'contrast' && f.fg === 'text-muted' && f.min === 4.5 && f.mode === 'light'));
  });

  it('reports translucent text, colors outside sRGB and missing roles or modes', () => {
    assert.ok(broken((t) => { t.modes.dark.color.text = 'oklch(0.95 0 0 / 0.8)'; }).some((f) => f.kind === 'alpha'));
    assert.ok(broken((t) => { t.modes.light.color.accent = 'oklch(0.7 0.3 150)'; }).some((f) => f.kind === 'gamut'));
    assert.ok(broken((t) => { delete t.modes.light.color.focus; }).some((f) => f.kind === 'missing'));
    assert.ok(broken((t) => { delete t.modes.dark; }).some((f) => f.kind === 'missing' && f.mode === 'dark'));
  });

  it('exempts light accents from the 3:1 accent rule', () => {
    const failures = broken((t) => {
      t.modes.light.color.accent = 'oklch(0.85 0.15 90)';
      t.modes.light.color['accent-hover'] = 'oklch(0.8 0.15 90)';
      t.modes.light.color['on-accent'] = 'oklch(0.2 0.02 90)';
    });
    assert.ok(!failures.some((f) => f.fg === 'accent' && (f.bg === 'bg' || f.bg === 'surface')));
  });
});

describe('command line', () => {
  it('checks the recipes', () => {
    const r = spawnSync(process.execPath, [script, '--recipes'], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(r.stdout.trim().split('\n').length, 16);
  });

  it('exits 1 and names the failing pair', () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'vitrina-contrast-'));
    const tokens = structuredClone(recipe('ledger'));
    tokens.modes.dark.color['text-subtle'] = tokens.modes.dark.color.surface;
    writeFileSync(path.join(dir, 'tokens.json'), JSON.stringify(tokens));
    const r = spawnSync(process.execPath, [script, dir], { encoding: 'utf8' });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /FAIL .*tokens\.json/);
    assert.match(r.stdout, /dark\s+text-subtle on surface/);
    const json = spawnSync(process.execPath, [script, path.join(dir, 'tokens.json'), '--json'], { encoding: 'utf8' });
    assert.ok(JSON.parse(json.stdout)[0].failures.length > 0);
  });

  it('prints usage without targets', () => {
    assert.equal(spawnSync(process.execPath, [script], { encoding: 'utf8' }).status, 1);
  });
});
