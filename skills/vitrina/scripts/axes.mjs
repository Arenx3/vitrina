/**
 * The five axes as numbers. What each position means in tokens.json, a
 * check that a direction's tokens match the positions it declares, the
 * moves that shift a direction one position along an axis, and the value
 * adjustments a subtle variation may make (reference/refine.md).
 * Node 18+, no dependencies.
 */

import { oklchOf } from './contrast.mjs';
import { ACCENT_CHROMA, AXES, STATUS_GAP, accentChroma, accentHue, fitChroma, fixContrast, hueDistance, recolorAccent, separateStatus, setRole } from './explore.mjs';

export const POSITIONS = {
  theme: ['light-neutral', 'light-tinted', 'dark'],
  density: ['compact', 'regular', 'spacious'],
  typography: ['single-sans', 'sans-accent', 'serif-display'],
  depth: ['borders', 'one-shadow', 'layered'],
  expressiveness: ['restrained', 'signature', 'bold'],
};

/** How many positions apart two positions of an axis are. */
export const positionSteps = (axis, from, to) => Math.abs(POSITIONS[axis].indexOf(from) - POSITIONS[axis].indexOf(to));

const CONTROL_H = { compact: [28, 32], regular: [36, 40], spacious: [44, 48] };
const ROW_H = { compact: [32, 36], regular: [40, 48], spacious: [52, 60] };
const ACCENT_C = ACCENT_CHROMA;
const BG_C = { 'light-neutral': [0, 0.008], 'light-tinted': [0.01, 0.03] };

/** Density blocks inside the ranges of layout.md, keeping its proximity rule. */
export const DENSITY = {
  compact: { 'control-h': 32, 'control-px': 10, 'row-h': 36, 'gap-item': 8, 'gap-group': 16, 'gap-section': 32, 'pad-card': 16, 'pad-page': 24, icon: 16, sidebar: 224, topbar: 48 },
  regular: { 'control-h': 40, 'control-px': 16, 'row-h': 48, 'gap-item': 12, 'gap-group': 24, 'gap-section': 48, 'pad-card': 20, 'pad-page': 24, icon: 18, sidebar: 240, topbar: 56 },
  spacious: { 'control-h': 44, 'control-px': 16, 'row-h': 56, 'gap-item': 12, 'gap-group': 32, 'gap-section': 64, 'pad-card': 24, 'pad-page': 40, icon: 20, sidebar: 264, topbar: 64 },
};

/** Type scale presets of typography.md: [size, line] in px. */
const TYPE = {
  compact: { xs: [11, 16], sm: [12, 16], base: [13, 20], lg: [15, 20], xl: [18, 24], '2xl': [22, 28], '3xl': [28, 34] },
  regular: { xs: [12, 16], sm: [13, 20], base: [14, 20], lg: [16, 24], xl: [20, 26], '2xl': [24, 30], '3xl': [30, 36], display: [40, 44] },
  spacious: { xs: [12, 16], sm: [14, 20], base: [16, 24], lg: [18, 26], xl: [22, 28], '2xl': [28, 34], '3xl': [36, 42], display: [48, 52] },
};
const STEPS = ['xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl', 'display'];
const HEADINGS = ['xl', '2xl', '3xl', 'display'];
export const SPACE = [0, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96];
/** Font sizes a type step may take; one subtle step moves one place along it. */
export const LADDER = [11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 26, 28, 30, 32, 36, 40, 44, 48, 52, 56, 60, 64, 72];
const GAPS = ['gap-item', 'gap-group', 'gap-section', 'pad-card', 'pad-page'];
const FIXED = ['control-h', 'control-px', 'row-h', 'icon', 'sidebar', 'topbar'];
const SPRING = 'linear(0, 0.058, 0.192, 0.357, 0.522, 0.67, 0.792, 0.885, 0.952, 0.997, 1.023, 1.036, 1.04, 1.038, 1.033, 1.026, 1.019, 1.014, 1.009, 1.005, 1)';
const SERIF_DISPLAY = [['Fraunces', 'wght@400..700'], ['Instrument Serif', ''], ['Young Serif', ''], ['Gloock', '']];
const MONO = [['JetBrains Mono', 'wght@400;500'], ['IBM Plex Mono', 'wght@400;500'], ['DM Mono', 'wght@400;500']];
const SYSTEM_MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';
const ACCENT_FAMILY = ['accent', 'accent-hover', 'accent-text', 'focus'];

const lch = (v) => oklchOf(v);
const even = (n) => Math.max(2, Math.round(n / 2) * 2);
const nearestIndex = (list, value) => list.reduce((best, v, i) => (Math.abs(v - value) < Math.abs(list[best] - value) ? i : best), 0);
const firstFamily = (stack) => String(stack ?? '').split(',')[0].replace(/["']/g, '').trim();
const isSystem = (stack) => /^(ui-|system-ui|-apple-system|sans-serif|serif|monospace|sfmono|menlo)/i.test(firstFamily(stack));
const r3 = (n) => Math.round(n * 1000) / 1000;

function importFamilies(tokens) {
  const query = String(tokens.font?.import ?? '').split('?')[1] ?? '';
  return query.split('&').filter((p) => p.startsWith('family=')).map((p) => p.slice(7).split(':')[0].replace(/\+/g, ' '));
}

/** Adds and removes families in a Google Fonts css2 import. */
function editImport(tokens, { add = [], remove = [] }) {
  const [base, query = ''] = String(tokens.font.import ?? 'https://fonts.googleapis.com/css2').split('?');
  let params = query.split('&').filter(Boolean);
  params = params.filter((p) => !(p.startsWith('family=') && remove.includes(p.slice(7).split(':')[0].replace(/\+/g, ' '))));
  const display = params.filter((p) => p.startsWith('display='));
  params = params.filter((p) => !p.startsWith('display='));
  for (const [family, axes] of add) params.push(`family=${family.replace(/ /g, '+')}${axes ? `:${axes}` : ''}`);
  tokens.font.import = params.length ? `${base}?${[...params, ...(display.length ? display : ['display=swap'])].join('&')}` : null;
}

/** True when the direction loads a second face: a display face, a step set in another family, or a loaded mono. */
function secondFace(tokens) {
  if (tokens.font?.display) return true;
  if (Object.values(tokens.text ?? {}).some((t) => t?.family)) return true;
  return !isSystem(tokens.font?.mono) && importFamilies(tokens).includes(firstFamily(tokens.font?.mono));
}

/** Shadows drawn as hard offsets (blur 0), a signature that replaces the two-layer model (depth.md). */
const hardOffset = (tokens) => Object.values(tokens.modes?.light?.shadow ?? {}).some((v) => /^-?\d+px -?\d+px 0(px)? /.test(String(v)));


// ---------------------------------------------------------------------------
// Check
// ---------------------------------------------------------------------------

/** Where the tokens contradict the axis positions they declare. Returns [{ axis, detail }]. */
export function checkAxes(tokens) {
  const out = [];
  const axes = tokens?.axes ?? {};
  const add = (axis, detail) => out.push({ axis, detail });
  for (const axis of AXES) if (!POSITIONS[axis].includes(axes[axis])) add(axis, `"${axes[axis]}" is not a ${axis} position (${POSITIONS[axis].join(', ')})`);
  if (out.length) return out;

  const [hMin, hMax] = CONTROL_H[axes.density];
  const [rMin, rMax] = ROW_H[axes.density];
  const ch = tokens.density?.['control-h'];
  const rh = tokens.density?.['row-h'];
  if (!(ch >= hMin && ch <= hMax)) add('density', `control-h ${ch} is outside ${hMin}–${hMax} for ${axes.density}`);
  if (!(rh >= rMin && rh <= rMax)) add('density', `row-h ${rh} is outside ${rMin}–${rMax} for ${axes.density}`);

  if (BG_C[axes.theme]) {
    const c = lch(tokens.modes.light.color.bg).c;
    const [lo, hi] = BG_C[axes.theme];
    if (c < lo - 0.002 || c > hi + 0.002) add('theme', `light bg chroma ${r3(c)} is outside ${lo}–${hi} for ${axes.theme}`);
  }

  const light1 = String(tokens.modes.light.shadow?.['1'] ?? 'none').trim();
  const dark1 = String(tokens.modes.dark.shadow?.['1'] ?? 'none').trim();
  if (axes.depth === 'borders' && (light1 !== 'none' || dark1 !== 'none')) add('depth', 'borders: shadow-1 must be none in both modes, so no in-page surface casts a shadow');
  if (axes.depth !== 'borders' && light1 === 'none') add('depth', `${axes.depth}: light shadow-1 is none, so cards cannot lift`);
  if (!hardOffset(tokens) && axes.depth === 'one-shadow' && /^inset/.test(dark1)) add('depth', 'one-shadow: dark shadow-1 is the layered top highlight');
  if (!hardOffset(tokens) && axes.depth === 'layered' && !/^inset/.test(dark1)) add('depth', 'layered: dark shadow-1 must be the inset top highlight from depth.md');

  const [cMin, cMax] = ACCENT_C[axes.expressiveness];
  const c = accentChroma(tokens);
  if (c < cMin - 0.005 || c > cMax + 0.005) add('expressiveness', `accent chroma ${r3(c)} is outside ${cMin}–${cMax} for ${axes.expressiveness}`);
  if (axes.expressiveness !== 'bold' && tokens.motion?.['ease-spring']) add('expressiveness', 'ease-spring is for bold directions only');

  const second = secondFace(tokens);
  if (axes.typography === 'single-sans' && second) add('typography', 'single-sans loads a second face (display, a step family or a loaded mono)');
  if (axes.typography !== 'single-sans' && !second) add('typography', `${axes.typography} needs a second face: a display face or a loaded mono`);
  if (axes.typography === 'serif-display' && !HEADINGS.some((s) => tokens.text?.[s]?.family === 'display')) add('typography', 'serif-display sets no heading step in the display face');
  return out;
}

// ---------------------------------------------------------------------------
// Axis moves
// ---------------------------------------------------------------------------

/** Scales heading steps above lg by a ratio per step, with line heights for headings (typography.md). */
function scaleHeadings(text, ratio, displayRatio = 1.333) {
  let prev = text.lg?.size;
  for (const step of HEADINGS) {
    const t = text[step];
    if (!t || !prev) continue;
    t.size = Math.round(prev * (step === 'display' ? displayRatio : ratio));
    t.line = even(t.size * (t.size >= 40 ? 1.1 : 1.2));
    prev = t.size;
  }
}

/** Applies a density preset's type sizes, keeping a display face's own scale above lg. */
function applyTypePreset(t, density) {
  const preset = TYPE[density];
  const before = structuredClone(t.text);
  const displayHeadings = HEADINGS.some((s) => t.text[s]?.family === 'display');
  let prevStep = null;
  for (const step of STEPS) {
    const cur = t.text[step];
    if (!cur) continue;
    const useRatio = (displayHeadings && HEADINGS.includes(step)) || !preset[step];
    if (!useRatio) [cur.size, cur.line] = preset[step];
    else if (prevStep) {
      cur.size = Math.round(t.text[prevStep].size * (before[step].size / before[prevStep].size));
      cur.line = even(cur.size * (before[step].line / before[step].size));
    }
    prevStep = step;
  }
}

function moveDensity(t, to) {
  const from = t.axes.density;
  const before = { ...t.density };
  const baseBefore = t.text.base?.size;
  t.density = { ...t.density, ...DENSITY[to] };
  applyTypePreset(t, to);
  const keys = ['control-h', 'row-h', 'gap-group', 'pad-card'];
  return {
    changes: [`density ${from} → ${to}: ${keys.map((k) => `${k} ${before[k]} → ${t.density[k]}`).join(', ')}, text base ${baseBefore} → ${t.text.base?.size}px`],
    todo: [`Rows per table and cards per screen follow the new density (build.md: compact 12, regular 8, spacious 6 rows).`],
  };
}

function moveDepth(t, to) {
  const from = t.axes.depth;
  const light = t.modes.light;
  const dark = t.modes.dark;
  const text = lch(light.color.text);
  const hue = Math.round(text.c >= 0.003 ? text.h : accentHue(t));
  const S = (a) => `oklch(0.25 0.02 ${hue} / ${a})`;
  const hard = hardOffset(t);
  if (hard) {
    if (to === 'borders') {
      light.shadow['1'] = 'none';
      dark.shadow['1'] = 'none';
    }
  } else {
    light.shadow = {
      1: to === 'borders' ? 'none' : `0 1px 2px ${S(0.06)}, 0 2px 4px ${S(0.04)}`,
      2: `0 2px 4px ${S(0.06)}, 0 8px 16px -2px ${S(0.1)}`,
      3: `0 4px 8px ${S(0.06)}, 0 20px 40px -8px ${S(0.18)}`,
    };
    dark.shadow = {
      1: to === 'layered' ? 'inset 0 1px 0 oklch(1 0 0 / 0.05)' : 'none',
      2: '0 2px 4px oklch(0 0 0 / 0.3), 0 8px 16px -2px oklch(0 0 0 / 0.5)',
      3: '0 4px 8px oklch(0 0 0 / 0.3), 0 20px 40px -8px oklch(0 0 0 / 0.6)',
    };
  }
  const todo = {
    borders: 'In-page surfaces lose every shadow: cards, panels and table containers separate with a border (depth.md, borders column).',
    'one-shadow': 'In-page surfaces use shadow-1 and nothing stronger; overlays keep shadow-2 and dialogs shadow-3.',
    layered: 'In-page surfaces use at least two levels: cards on shadow-1, raised or selected items on shadow-2; in dark mode higher levels are lighter.',
  }[to];
  return { changes: [`depth ${from} → ${to}: shadows rewritten from depth.md${hard ? ' (hard offset shadows kept)' : ''}`], todo: [todo] };
}

function moveTheme(t, to) {
  const from = t.axes.theme;
  if (to === 'dark') {
    return { changes: [`theme ${from} → dark: the direction is designed in dark and opens in dark`], todo: ['Judge every screen in dark first; the light mode stays as it is.'] };
  }
  const roles = t.modes.light.color;
  const bg = lch(roles.bg);
  const tintHue = Math.round(bg.c >= 0.004 ? bg.h : accentHue(t));
  const hue = to === 'light-tinted' ? tintHue : Math.round(bg.h);
  const target = to === 'light-tinted'
    ? { bg: 0.02, surface: 0.012, 'surface-2': 0.02, text: 0.018, 'text-muted': 0.018, 'text-subtle': 0.015, 'border-strong': 0.015, border: 0.018 }
    : { bg: 0.003, surface: 0.003, 'surface-2': 0.003, text: 0.012, 'text-muted': 0.012, 'text-subtle': 0.01, 'border-strong': 0.01, border: 0.012 };
  for (const [role, c] of Object.entries(target)) {
    const o = lch(roles[role]);
    if (!o) continue;
    const l = role === 'bg' && to === 'light-tinted' ? Math.min(o.l, 0.97) : o.l;
    setRole(roles, role, l, c, hue, o.alpha);
  }
  fixContrast(t);
  const how = to === 'light-tinted' ? `light surfaces tinted at hue ${hue}, chroma ${lch(roles.bg).c.toFixed(3)}` : 'light surfaces neutral, chroma ≤ 0.008';
  return { changes: [`theme ${from} → ${to}: ${how}`], todo: [to === 'light-tinted' ? 'The light background now reads as tinted paper; keep accent and status colors as they are.' : 'Light surfaces are neutral grey-white now.'] };
}

function moveExpressiveness(t, to) {
  const from = t.axes.expressiveness;
  const [lo, hi] = ACCENT_C[to];
  const wanted = (lo + hi) / 2;
  const before = accentChroma(t);
  for (const mode of ['light', 'dark']) {
    const roles = t.modes[mode].color;
    for (const role of ACCENT_FAMILY) {
      const o = lch(roles[role]);
      if (o && o.c >= 0.02) setRole(roles, role, o.l, wanted, o.h);
    }
  }
  const changes = [];
  if (accentChroma(t) < lo - 0.005) {
    const reach = (h) => ['light', 'dark'].every((mode) => fitChroma(lch(t.modes[mode].color.accent).l, lo, h) >= lo - 0.005);
    const status = [lch(t.modes.light.color.success).h, lch(t.modes.light.color.danger).h];
    const start = Math.round(accentHue(t));
    let hue = null;
    for (let d = 1; d <= 180 && hue === null; d++) {
      for (const h of [(start + d) % 360, (start - d + 360) % 360]) {
        if (reach(h) && status.every((x) => hueDistance(x, h) >= STATUS_GAP)) {
          hue = h;
          break;
        }
      }
    }
    if (hue !== null) {
      Object.assign(t, recolorAccent(t, hue).tokens);
      for (const mode of ['light', 'dark']) {
        const roles = t.modes[mode].color;
        for (const role of ACCENT_FAMILY) {
          const o = lch(roles[role]);
          if (o && o.c >= 0.02) setRole(roles, role, o.l, wanted, o.h);
        }
      }
      changes.push(`accent hue ${start} → ${hue}, because hue ${start} cannot hold chroma ${lo} inside sRGB`);
    }
  }
  if (to === 'bold' && !t.motion['ease-spring']) {
    t.motion['ease-spring'] = SPRING;
    changes.push('motion adds ease-spring');
  }
  if (to !== 'bold' && t.motion['ease-spring']) {
    delete t.motion['ease-spring'];
    changes.push('motion drops ease-spring');
  }
  fixContrast(t);
  const share = { restrained: 'at most 5%', signature: '5–15%', bold: '15–40%' }[to];
  return {
    changes: [`expressiveness ${from} → ${to}: accent chroma ${r3(before)} → ${r3(accentChroma(t))}`, ...changes],
    todo: [`Accent covers ${share} of each screen; motion follows the ${to} budget in motion.md.`],
  };
}

function moveTypography(t, to) {
  const from = t.axes.typography;
  const changes = [];
  const todo = [];
  if (to === 'single-sans') {
    const remove = [firstFamily(t.font.display), ...(isSystem(t.font.mono) ? [] : [firstFamily(t.font.mono)])].filter(Boolean);
    t.font.display = null;
    if (!isSystem(t.font.mono)) t.font.mono = SYSTEM_MONO;
    for (const step of Object.values(t.text)) delete step.family;
    editImport(t, { remove });
    applyTypePreset(t, t.axes.density);
    changes.push(`typography ${from} → single-sans: one family, ${firstFamily(t.font.sans)}; ${remove.join(' and ')} removed`);
    todo.push('Hierarchy comes from size, weight and color only; mono stays for code.');
  } else if (to === 'sans-accent' && from === 'serif-display') {
    for (const step of ['xl', '2xl']) if (t.text[step]) delete t.text[step].family;
    applyTypePreset(t, t.axes.density);
    for (const step of ['3xl', 'display']) if (t.text[step]) t.text[step].family = 'display';
    changes.push(`typography serif-display → sans-accent: ${firstFamily(t.font.display)} only for 3xl and display; xl and 2xl back to ${firstFamily(t.font.sans)}`);
    todo.push('The display face appears in at most two roles: page titles and the largest figure.');
  } else if (to === 'sans-accent') {
    const [family, axes] = MONO.find(([f]) => f !== firstFamily(t.font.sans));
    t.font.mono = `"${family}", ${SYSTEM_MONO}`;
    editImport(t, { add: [[family, axes]] });
    changes.push(`typography single-sans → sans-accent: ${family} as the accent face`);
    todo.push(`Set figures (tables, metrics, dates) in var(--font-mono) with tabular-nums, and at most one more role.`);
  } else {
    const current = firstFamily(t.font.display);
    const [family, axes] = SERIF_DISPLAY.find(([f]) => f !== current);
    const remove = current && current !== firstFamily(t.font.sans) ? [current] : [];
    t.font.display = `"${family}", ui-serif, Georgia, serif`;
    editImport(t, { add: [[family, axes]], remove });
    for (const step of HEADINGS) if (t.text[step]) t.text[step].family = 'display';
    scaleHeadings(t.text, 1.25);
    changes.push(`typography ${from} → serif-display: ${family} for xl and above, headings rescaled ×1.25 per step`);
    todo.push('Headings from xl up use their var(--family-<step>); never the display face below xl.');
  }
  return { changes, todo };
}

const MOVES = { density: moveDensity, depth: moveDepth, theme: moveTheme, expressiveness: moveExpressiveness, typography: moveTypography };

/** Moves a direction to another position on one axis. Returns { tokens, changes, todo }. */
export function moveAxis(tokens, axis, to) {
  if (!POSITIONS[axis]?.includes(to)) throw new Error(`${axis} has no position "${to}" (${POSITIONS[axis]?.join(', ') ?? 'unknown axis'})`);
  if (tokens.axes[axis] === to) throw new Error(`${axis} is already ${to}`);
  const t = structuredClone(tokens);
  const result = MOVES[axis](t, to);
  t.axes = { ...t.axes, [axis]: to };
  return { tokens: t, ...result };
}

// ---------------------------------------------------------------------------
// Subtle adjustments
// ---------------------------------------------------------------------------

export const SUBTLE_LIMITS = { type: 1, chroma: 0.03, hue: 15, radius: 2, space: 1 };

/** Parses "type:+1", "chroma:-0.02", "hue:+10", "radius:-2", "space:+1". */
export function parseSubtle(op) {
  const m = /^(type|chroma|hue|radius|space):([+-]?\d*\.?\d+)$/.exec(String(op).trim());
  if (!m) throw new Error(`"${op}" is not a subtle adjustment: type:±1, chroma:±0.01–0.03, hue:±1–15, radius:±1–2, space:±1`);
  const amount = Number(m[2]);
  if (amount === 0 || Math.abs(amount) > SUBTLE_LIMITS[m[1]] + 1e-9) throw new Error(`${m[1]} moves by at most ${SUBTLE_LIMITS[m[1]]} in a subtle variation`);
  if (['type', 'radius', 'space', 'hue'].includes(m[1]) && !Number.isInteger(amount)) throw new Error(`${m[1]} takes whole steps`);
  return { kind: m[1], amount };
}

/** Applies subtle adjustments in order. Returns { tokens, changes }. */
export function applySubtle(tokens, ops) {
  let t = structuredClone(tokens);
  const changes = [];
  for (const { kind, amount } of ops) {
    const sign = amount > 0 ? `+${amount}` : String(amount);
    if (kind === 'type') {
      const before = t.text.base?.size;
      for (const step of Object.values(t.text)) {
        const ratio = step.line / step.size;
        const i = Math.min(LADDER.length - 1, Math.max(0, nearestIndex(LADDER, step.size) + amount));
        step.size = Math.max(11, LADDER[i]);
        step.line = Math.max(even(step.size * ratio), even(step.size + 2));
      }
      changes.push(`type ${sign} step: every text step one place ${amount > 0 ? 'up' : 'down'} the scale, base ${before} → ${t.text.base?.size}px`);
    } else if (kind === 'chroma') {
      const before = accentChroma(t);
      const [lo, hi] = ACCENT_C[t.axes.expressiveness] ?? [0.02, 0.3];
      for (const mode of ['light', 'dark']) {
        const roles = t.modes[mode].color;
        for (const role of ACCENT_FAMILY) {
          const o = lch(roles[role]);
          if (o && o.c >= 0.02) setRole(roles, role, o.l, Math.min(hi, Math.max(o.c + amount, Math.min(o.c, lo), 0.02)), o.h);
        }
      }
      fixContrast(t);
      const after = accentChroma(t);
      const kept = Math.abs(after - before - amount) > 0.006 ? ` (kept inside ${lo}–${hi} for ${t.axes.expressiveness} or the gamut)` : '';
      changes.push(`accent chroma ${sign}: ${r3(before)} → ${r3(after)}${kept}`);
    } else if (kind === 'hue') {
      const before = accentHue(t);
      const hue = (before + amount + 360) % 360;
      t = separateStatus(recolorAccent(t, hue).tokens, hue).tokens;
      changes.push(`accent hue ${sign}°: ${Math.round(before)} → ${Math.round(hue)}`);
    } else if (kind === 'radius') {
      const before = ['sm', 'md', 'lg'].map((k) => t.radius[k]);
      for (const k of ['sm', 'md', 'lg']) if (typeof t.radius[k] === 'number') t.radius[k] = Math.max(0, t.radius[k] + amount);
      changes.push(`radius ${sign}px: sm/md/lg ${before.join('/')} → ${['sm', 'md', 'lg'].map((k) => t.radius[k]).join('/')}`);
    } else if (kind === 'space') {
      const before = GAPS.map((k) => t.density[k]);
      for (const k of GAPS) {
        if (typeof t.density[k] !== 'number') continue;
        const i = Math.min(SPACE.length - 1, Math.max(1, nearestIndex(SPACE, t.density[k]) + amount));
        t.density[k] = SPACE[i];
      }
      changes.push(`spacing ${sign} step: ${GAPS.join('/')} ${before.join('/')} → ${GAPS.map((k) => t.density[k]).join('/')}`);
    }
  }
  return { tokens: t, changes };
}

// ---------------------------------------------------------------------------
// Variation rule
// ---------------------------------------------------------------------------

/** Where a variation breaks the rule of its kind, compared with the direction it came from. Returns detail strings. */
export function checkVariation(source, tokens, variation) {
  const out = [];
  const moved = AXES.filter((a) => source.axes?.[a] !== tokens.axes?.[a]);
  const signatureChanged = String(source.signature ?? '').trim() !== String(tokens.signature ?? '').trim();
  if (variation === 'subtle') {
    if (moved.length) out.push(`subtle keeps every axis position, but ${moved.map((a) => `${a} moved ${source.axes[a]} → ${tokens.axes[a]}`).join(', ')}`);
    for (const [step, t] of Object.entries(tokens.text ?? {})) {
      const s = source.text?.[step];
      if (s && Math.abs(nearestIndex(LADDER, t.size) - nearestIndex(LADDER, s.size)) > 1) out.push(`text ${step} ${s.size} → ${t.size}px is more than one step`);
    }
    for (const mode of ['light', 'dark']) {
      const a = lch(source.modes[mode].color.accent);
      const b = lch(tokens.modes[mode].color.accent);
      if (Math.abs(a.c - b.c) > SUBTLE_LIMITS.chroma + 0.005) out.push(`${mode} accent chroma ${r3(a.c)} → ${r3(b.c)} moves more than ${SUBTLE_LIMITS.chroma}`);
      if (a.c >= 0.02 && b.c >= 0.02 && Math.min(Math.abs(a.h - b.h), 360 - Math.abs(a.h - b.h)) > SUBTLE_LIMITS.hue + 1) out.push(`${mode} accent hue ${Math.round(a.h)} → ${Math.round(b.h)} moves more than ${SUBTLE_LIMITS.hue}°`);
    }
    for (const k of ['sm', 'md', 'lg']) {
      if (Math.abs((tokens.radius?.[k] ?? 0) - (source.radius?.[k] ?? 0)) > SUBTLE_LIMITS.radius) out.push(`radius-${k} ${source.radius?.[k]} → ${tokens.radius?.[k]} moves more than ${SUBTLE_LIMITS.radius}px`);
    }
    for (const k of GAPS) {
      const a = source.density?.[k];
      const b = tokens.density?.[k];
      if (typeof a === 'number' && typeof b === 'number' && Math.abs(nearestIndex(SPACE, a) - nearestIndex(SPACE, b)) > 1) out.push(`${k} ${a} → ${b} is more than one spacing step`);
    }
    for (const k of FIXED) if (source.density?.[k] !== tokens.density?.[k]) out.push(`${k} ${source.density?.[k]} → ${tokens.density?.[k]}: control and layout sizes belong to the density axis`);
  } else if (variation === 'medium') {
    if (moved.length !== 1) out.push(`medium moves exactly one axis, but ${moved.length ? moved.join(', ') : 'none'} moved`);
    else if (positionSteps(moved[0], source.axes[moved[0]], tokens.axes[moved[0]]) !== 1) out.push(`medium moves ${moved[0]} one position, but it went ${source.axes[moved[0]]} → ${tokens.axes[moved[0]]}`);
  } else if (variation === 'bold') {
    if (moved.length < 2 && !signatureChanged) out.push(`bold moves two axes or replaces the signature, but ${moved.length ? `only ${moved[0]} moved` : 'nothing moved'} and the signature is the same`);
  } else {
    out.push(`variation "${variation}" is not subtle, medium or bold`);
  }
  return out;
}
