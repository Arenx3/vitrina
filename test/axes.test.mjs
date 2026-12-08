import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  DENSITY,
  LADDER,
  POSITIONS,
  applySubtle,
  checkAxes,
  checkVariation,
  moveAxis,
  parseSubtle,
  positionSteps,
} from '../skills/vitrina/scripts/axes.mjs';
import { checkTokens, oklchOf } from '../skills/vitrina/scripts/contrast.mjs';
import { AXES, accentChroma, accentHue, loadLibrary } from '../skills/vitrina/scripts/explore.mjs';
import { recipe } from './helpers/preview.mjs';

const library = loadLibrary();
const axesOf = (findings) => findings.map((f) => f.axis);

describe('positions', () => {
  it('gives every axis three positions in order', () => {
    assert.deepEqual(Object.keys(POSITIONS), AXES);
    for (const axis of AXES) assert.equal(POSITIONS[axis].length, 3);
    assert.equal(positionSteps('density', 'compact', 'regular'), 1);
    assert.equal(positionSteps('density', 'compact', 'spacious'), 2);
    assert.equal(positionSteps('theme', 'dark', 'light-neutral'), 2);
  });

  it('keeps the density presets inside their axis ranges', () => {
    for (const [density, values] of Object.entries(DENSITY)) {
      const tokens = structuredClone(recipe('ledger'));
      tokens.axes.density = density;
      tokens.density = { ...tokens.density, ...values };
      assert.deepEqual(checkAxes(tokens).filter((f) => f.axis === 'density'), [], density);
    }
  });
});

describe('checkAxes', () => {
  it('passes every recipe in the library', () => {
    for (const r of library) assert.deepEqual(checkAxes(r.tokens), [], r.id);
  });

  it('rejects an unknown position before measuring', () => {
    const tokens = structuredClone(recipe('ledger'));
    tokens.axes.depth = 'flat';
    assert.deepEqual(checkAxes(tokens), [{ axis: 'depth', detail: '"flat" is not a depth position (borders, one-shadow, layered)' }]);
  });

  it('measures density by control and row height', () => {
    const tokens = structuredClone(recipe('ledger'));
    tokens.axes.density = 'spacious';
    assert.deepEqual(axesOf(checkAxes(tokens)), ['density', 'density']);
  });

  it('measures theme by the chroma of the light background', () => {
    const tokens = structuredClone(recipe('ledger'));
    tokens.axes.theme = 'light-tinted';
    assert.match(checkAxes(tokens)[0].detail, /^light bg chroma .* is outside 0\.01–0\.03 for light-tinted$/);
  });

  it('measures depth by the shadow levels', () => {
    const tokens = structuredClone(recipe('ledger'));
    tokens.axes.depth = 'borders';
    assert.deepEqual(axesOf(checkAxes(tokens)), ['depth']);
    tokens.axes.depth = 'layered';
    assert.match(checkAxes(tokens)[0].detail, /inset top highlight/);
  });

  it('measures expressiveness by accent chroma and the spring easing', () => {
    const tokens = structuredClone(recipe('ledger'));
    tokens.axes.expressiveness = 'bold';
    assert.match(checkAxes(tokens)[0].detail, /^accent chroma .* is outside 0\.16–0\.26 for bold$/);
    const calm = structuredClone(recipe('ledger'));
    calm.motion['ease-spring'] = 'linear(0, 1.1, 1)';
    assert.equal(checkAxes(calm)[0].detail, 'ease-spring is for bold directions only');
  });

  it('measures typography by the faces loaded', () => {
    const tokens = structuredClone(recipe('ledger'));
    tokens.axes.typography = 'single-sans';
    assert.deepEqual(axesOf(checkAxes(tokens)), ['typography']);
    tokens.axes.typography = 'serif-display';
    assert.match(checkAxes(tokens)[0].detail, /no heading step in the display face/);
  });
});

describe('moveAxis', () => {
  it('moves every recipe to every other position and keeps tokens valid', () => {
    for (const r of library) {
      for (const axis of AXES) {
        for (const to of POSITIONS[axis].filter((p) => p !== r.tokens.axes[axis])) {
          const label = `${r.id} ${axis} → ${to}`;
          const moved = moveAxis(r.tokens, axis, to);
          assert.equal(moved.tokens.axes[axis], to, label);
          assert.deepEqual(AXES.filter((a) => moved.tokens.axes[a] !== r.tokens.axes[a]), [axis], label);
          assert.deepEqual(checkAxes(moved.tokens), [], label);
          assert.deepEqual(checkTokens(moved.tokens).failures, [], label);
          assert.ok(moved.changes.length >= 1, label);
        }
      }
    }
  });

  it('leaves the source untouched', () => {
    const tokens = recipe('ledger');
    const before = JSON.stringify(tokens);
    moveAxis(tokens, 'density', 'regular');
    assert.equal(JSON.stringify(tokens), before);
  });

  it('writes the density preset and the type scale', () => {
    const { tokens, changes } = moveAxis(recipe('ledger'), 'density', 'regular');
    assert.equal(tokens.density['control-h'], DENSITY.regular['control-h']);
    assert.equal(tokens.density['row-h'], DENSITY.regular['row-h']);
    assert.equal(tokens.text.base.size, 14);
    assert.match(changes[0], /^density compact → regular: control-h 32 → 40, row-h 36 → 48/);
  });

  it('adds a serif display face for xl and above', () => {
    const { tokens } = moveAxis(recipe('ledger'), 'typography', 'serif-display');
    assert.match(tokens.font.display, /^"(Fraunces|Instrument Serif|Young Serif|Gloock)"/);
    for (const step of ['xl', '2xl', '3xl']) if (tokens.text[step]) assert.equal(tokens.text[step].family, 'display', step);
    assert.equal(tokens.text.base.family, undefined);
  });

  it('raises accent chroma into the new expressiveness range in both modes', () => {
    const { tokens } = moveAxis(recipe('ledger'), 'expressiveness', 'signature');
    const c = accentChroma(tokens);
    assert.ok(c >= 0.12 && c <= 0.2, String(c));
  });

  it('rejects a position the axis does not have, or the one it is at', () => {
    assert.throws(() => moveAxis(recipe('ledger'), 'density', 'cozy'), /density has no position "cozy"/);
    assert.throws(() => moveAxis(recipe('ledger'), 'density', 'compact'), /density is already compact/);
  });
});

describe('subtle adjustments', () => {
  it('parses each kind within its limit', () => {
    assert.deepEqual(parseSubtle('type:+1'), { kind: 'type', amount: 1 });
    assert.deepEqual(parseSubtle('chroma:-0.02'), { kind: 'chroma', amount: -0.02 });
    assert.deepEqual(parseSubtle(' hue:15 '), { kind: 'hue', amount: 15 });
    assert.deepEqual(parseSubtle('radius:-2'), { kind: 'radius', amount: -2 });
    assert.deepEqual(parseSubtle('space:+1'), { kind: 'space', amount: 1 });
  });

  it('rejects what a subtle variation cannot do', () => {
    assert.throws(() => parseSubtle('type:+2'), /type moves by at most 1/);
    assert.throws(() => parseSubtle('chroma:0.05'), /chroma moves by at most 0.03/);
    assert.throws(() => parseSubtle('hue:+20'), /hue moves by at most 15/);
    assert.throws(() => parseSubtle('radius:1.5'), /radius takes whole steps/);
    assert.throws(() => parseSubtle('space:0'), /space moves by at most 1/);
    assert.throws(() => parseSubtle('weight:+1'), /is not a subtle adjustment/);
  });

  it('moves every text step one place on the ladder', () => {
    const source = recipe('ledger');
    const { tokens, changes } = applySubtle(source, [parseSubtle('type:+1')]);
    for (const [step, s] of Object.entries(source.text)) {
      assert.equal(LADDER.indexOf(tokens.text[step].size), LADDER.indexOf(s.size) + 1, step);
      assert.equal(tokens.text[step].line % 2, 0, step);
    }
    assert.match(changes[0], /^type \+1 step: .* base 13 → 14px$/);
  });

  it('keeps accent chroma inside the expressiveness range', () => {
    const source = recipe('ledger');
    const { tokens, changes } = applySubtle(source, [parseSubtle('chroma:-0.03')]);
    assert.ok(accentChroma(tokens) >= 0.08 - 0.005, String(accentChroma(tokens)));
    assert.match(changes[0], /kept inside 0\.08–0\.15 for restrained/);
    assert.deepEqual(checkAxes(tokens), []);
  });

  it('turns the accent hue and keeps contrast', () => {
    const source = recipe('ledger');
    const { tokens } = applySubtle(source, [parseSubtle('hue:+10')]);
    assert.equal(Math.round(accentHue(tokens)), Math.round((accentHue(source) + 10) % 360));
    assert.deepEqual(checkTokens(tokens).failures, []);
  });

  it('changes radius and gaps but never control sizes', () => {
    const source = recipe('ledger');
    const { tokens } = applySubtle(source, [parseSubtle('radius:+2'), parseSubtle('space:+1')]);
    assert.deepEqual(['sm', 'md', 'lg'].map((k) => tokens.radius[k]), ['sm', 'md', 'lg'].map((k) => source.radius[k] + 2));
    assert.equal(tokens.radius.full, source.radius.full);
    assert.ok(tokens.density['gap-group'] > source.density['gap-group']);
    for (const k of ['control-h', 'row-h', 'icon', 'sidebar', 'topbar']) assert.equal(tokens.density[k], source.density[k], k);
    assert.deepEqual(checkVariation(source, tokens, 'subtle'), []);
  });

  it('every op on every recipe stays a valid subtle variation', () => {
    const ops = ['type:+1', 'type:-1', 'chroma:+0.03', 'chroma:-0.03', 'hue:+15', 'radius:+2', 'radius:-2', 'space:+1', 'space:-1'];
    for (const r of library) {
      for (const op of ops) {
        const { tokens } = applySubtle(r.tokens, [parseSubtle(op)]);
        assert.deepEqual(checkVariation(r.tokens, tokens, 'subtle'), [], `${r.id} ${op}`);
        assert.deepEqual(checkTokens(tokens).failures, [], `${r.id} ${op}`);
      }
    }
  });
});

describe('checkVariation', () => {
  const source = recipe('ledger');

  it('subtle: no axis moves, control sizes stay', () => {
    const moved = moveAxis(source, 'depth', 'borders').tokens;
    assert.match(checkVariation(source, moved, 'subtle')[0], /^subtle keeps every axis position, but depth moved one-shadow → borders/);
    const taller = structuredClone(source);
    taller.density['control-h'] = 30;
    assert.match(checkVariation(source, taller, 'subtle')[0], /^control-h 32 → 30: control and layout sizes belong to the density axis/);
  });

  it('subtle: values move one step at most', () => {
    const t = structuredClone(source);
    t.text.base.size = 16;
    t.radius.md = source.radius.md + 4;
    const out = checkVariation(source, t, 'subtle');
    assert.ok(out.some((d) => d.startsWith('text base 13 → 16px is more than one step')), out.join('\n'));
    assert.ok(out.some((d) => d.startsWith('radius-md')), out.join('\n'));
  });

  it('medium: exactly one axis, exactly one position', () => {
    const one = moveAxis(source, 'density', 'regular').tokens;
    assert.deepEqual(checkVariation(source, one, 'medium'), []);
    const far = moveAxis(source, 'density', 'spacious').tokens;
    assert.match(checkVariation(source, far, 'medium')[0], /went compact → spacious/);
    const two = moveAxis(one, 'depth', 'borders').tokens;
    assert.match(checkVariation(source, two, 'medium')[0], /^medium moves exactly one axis, but density, depth moved/);
    assert.match(checkVariation(source, source, 'medium')[0], /but none moved/);
  });

  it('bold: two axes, or a new signature', () => {
    const one = moveAxis(source, 'density', 'spacious').tokens;
    assert.match(checkVariation(source, one, 'bold')[0], /only density moved and the signature is the same/);
    assert.deepEqual(checkVariation(source, moveAxis(one, 'depth', 'layered').tokens, 'bold'), []);
    assert.deepEqual(checkVariation(source, { ...one, signature: 'Totals in a dark band across the table foot' }, 'bold'), []);
  });

  it('names an unknown variation', () => {
    assert.deepEqual(checkVariation(source, source, 'wild'), ['variation "wild" is not subtle, medium or bold']);
  });

  it('measures chroma in both modes', () => {
    const t = structuredClone(source);
    const o = oklchOf(t.modes.dark.color.accent);
    t.modes.dark.color.accent = `oklch(${o.l} ${(o.c + 0.06).toFixed(3)} ${o.h})`;
    assert.match(checkVariation(source, t, 'subtle')[0], /^dark accent chroma .* moves more than 0\.03/);
  });
});
