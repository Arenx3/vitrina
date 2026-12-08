#!/usr/bin/env node
/**
 * Color math and the contrast check for Vitrina tokens.
 *
 * Converts CSS colors (oklch, oklab, rgb, hsl, hex, color(srgb)) to sRGB,
 * composites alpha, and checks every pair in the "Contrast minimums" table
 * of reference/color.md, in both modes, plus gamut and opaque text.
 *
 * Usage:
 *   node scripts/contrast.mjs <tokens.json | direction dir | run dir>...   [--json]
 *   node scripts/contrast.mjs --recipes                                     checks the direction library
 *
 * Exits 1 when any pair fails. Node 18+, no dependencies.
 */

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const REFERENCE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'reference');

// ---------------------------------------------------------------------------
// Color math
// ---------------------------------------------------------------------------

const toLinear = (c) => (Math.abs(c) <= 0.04045 ? c / 12.92 : Math.sign(c) * ((Math.abs(c) + 0.055) / 1.055) ** 2.4);
const toGamma = (c) => (Math.abs(c) <= 0.0031308 ? c * 12.92 : Math.sign(c) * (1.055 * Math.abs(c) ** (1 / 2.4) - 0.055));

export function oklabToSrgb(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    toGamma(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    toGamma(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    toGamma(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
}

export function srgbToOklch(r, g, b) {
  const [lr, lg, lb] = [r, g, b].map(toLinear);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.hypot(A, B);
  const H = C < 1e-4 ? 0 : (Math.atan2(B, A) * 180 / Math.PI + 360) % 360;
  return { l: L, c: C, h: H };
}

const NAMED = {
  transparent: [0, 0, 0, 0], black: [0, 0, 0, 1], white: [1, 1, 1, 1], gray: [0.502, 0.502, 0.502, 1], grey: [0.502, 0.502, 0.502, 1],
  silver: [0.753, 0.753, 0.753, 1], red: [1, 0, 0, 1], green: [0, 0.502, 0, 1], blue: [0, 0, 1, 1], yellow: [1, 1, 0, 1],
  orange: [1, 0.647, 0, 1], purple: [0.502, 0, 0.502, 1], pink: [1, 0.753, 0.796, 1], navy: [0, 0, 0.502, 1], teal: [0, 0.502, 0.502, 1],
  maroon: [0.502, 0, 0, 1], olive: [0.502, 0.502, 0, 1], lime: [0, 1, 0, 1], aqua: [0, 1, 1, 1], cyan: [0, 1, 1, 1], fuchsia: [1, 0, 1, 1],
  magenta: [1, 0, 1, 1], indigo: [0.294, 0, 0.51, 1], violet: [0.933, 0.51, 0.933, 1], gold: [1, 0.843, 0, 1],
};
export const NAMED_COLORS = Object.keys(NAMED);

function num(token, percentScale = 1) {
  if (token === undefined) return NaN;
  if (token === 'none') return 0;
  if (token.endsWith('%')) return (parseFloat(token) / 100) * percentScale;
  return parseFloat(token);
}

function hue(token) {
  if (token === 'none') return 0;
  const v = parseFloat(token);
  if (token.endsWith('rad')) return (v * 180) / Math.PI;
  if (token.endsWith('turn')) return v * 360;
  if (token.endsWith('grad')) return v * 0.9;
  return v;
}

function hslToSrgb(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0), f(8), f(4)];
}

/**
 * Parses a CSS color into gamma-encoded sRGB channels, unclamped so gamut can be checked.
 * Returns { r, g, b, alpha } or null for anything it cannot read (var(), currentColor, unknown spaces).
 */
export function parseColor(input) {
  if (typeof input !== 'string') return null;
  const value = input.trim().toLowerCase();
  if (NAMED[value]) {
    const [r, g, b, alpha] = NAMED[value];
    return { r, g, b, alpha };
  }
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(value);
  if (hex) {
    let h = hex[1];
    if (h.length <= 4) h = [...h].map((c) => c + c).join('');
    const n = (i) => parseInt(h.slice(i, i + 2), 16) / 255;
    return { r: n(0), g: n(2), b: n(4), alpha: h.length === 8 ? n(6) : 1 };
  }
  const fn = /^([a-z-]+)\(\s*(.*?)\s*\)$/.exec(value);
  if (!fn) return null;
  const [, name, body] = fn;
  const [main, alphaPart] = body.split('/').map((s) => s.trim());
  const parts = main.split(/[\s,]+/).filter(Boolean);
  const alphaToken = alphaPart ?? (parts.length === 4 && /^(rgba?|hsla?)$/.test(name) ? parts.pop() : undefined);
  const alpha = alphaToken === undefined ? 1 : num(alphaToken);
  let rgb;
  if (name === 'rgb' || name === 'rgba') rgb = parts.slice(0, 3).map((p) => num(p, 255) / 255);
  else if (name === 'hsl' || name === 'hsla') rgb = hslToSrgb(hue(parts[0]), num(parts[1].endsWith('%') ? parts[1] : `${parts[1]}%`), num(parts[2].endsWith('%') ? parts[2] : `${parts[2]}%`));
  else if (name === 'oklch') {
    const L = num(parts[0]);
    const C = num(parts[1], 0.4);
    const H = (hue(parts[2]) * Math.PI) / 180;
    rgb = oklabToSrgb(L, C * Math.cos(H), C * Math.sin(H));
  } else if (name === 'oklab') rgb = oklabToSrgb(num(parts[0]), num(parts[1], 0.4), num(parts[2], 0.4));
  else if (name === 'color' && (parts[0] === 'srgb' || parts[0] === 'srgb-linear')) {
    rgb = parts.slice(1, 4).map((p) => num(p));
    if (parts[0] === 'srgb-linear') rgb = rgb.map(toGamma);
  } else return null;
  if (rgb.some((c) => !Number.isFinite(c)) || !Number.isFinite(alpha)) return null;
  return { r: rgb[0], g: rgb[1], b: rgb[2], alpha: Math.min(1, Math.max(0, alpha)) };
}

/** OKLCH of a parsed or textual color, or null. */
export function oklchOf(color) {
  const c = typeof color === 'string' ? parseColor(color) : color;
  if (!c) return null;
  return { ...srgbToOklch(...[c.r, c.g, c.b].map((x) => Math.min(1, Math.max(0, x)))), alpha: c.alpha };
}

/** True when the color is inside sRGB, with a tolerance for 3-decimal rounding. */
export function inGamut(color, tolerance = 0.002) {
  return [color.r, color.g, color.b].every((v) => v >= -tolerance && v <= 1 + tolerance);
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** Paints a translucent color over an opaque one, in gamma-encoded sRGB as browsers do. */
export function composite(top, bottom) {
  const a = top.alpha;
  return {
    r: a * clamp01(top.r) + (1 - a) * clamp01(bottom.r),
    g: a * clamp01(top.g) + (1 - a) * clamp01(bottom.g),
    b: a * clamp01(top.b) + (1 - a) * clamp01(bottom.b),
    alpha: a + bottom.alpha * (1 - a),
  };
}

export function luminance(color) {
  const [r, g, b] = [color.r, color.g, color.b].map((c) => toLinear(clamp01(c)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast of fg on bg; translucent colors are painted over `base` (white unless given). */
export function contrastRatio(fg, bg, base = { r: 1, g: 1, b: 1, alpha: 1 }) {
  const back = bg.alpha < 1 ? composite(bg, base) : bg;
  const front = fg.alpha < 1 ? composite(fg, back) : fg;
  const [hi, lo] = [luminance(front), luminance(back)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// ---------------------------------------------------------------------------
// Pairs from color.md
// ---------------------------------------------------------------------------

let pairCache = null;

/** The "Contrast minimums" table of reference/color.md as { fg, bg, min } pairs. */
export function contrastPairs() {
  if (pairCache) return pairCache;
  const text = readFileSync(path.join(REFERENCE, 'color.md'), 'utf8');
  const section = text.split('## Contrast minimums')[1]?.split('\n## ')[0] ?? '';
  const pairs = [];
  for (const line of section.split('\n')) {
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    if (cells.length !== 3 || !/\d:1/.test(cells[2])) continue;
    const fgs = [...cells[0].matchAll(/`([a-z0-9*-]+)`/g)].map((m) => m[1]);
    const bgs = [...cells[1].matchAll(/`([a-z0-9*-]+)`/g)].map((m) => m[1]);
    const min = parseFloat(/(\d+(?:\.\d+)?):1/.exec(cells[2])[1]);
    for (const fg of fgs) for (const bg of bgs) pairs.push({ fg, bg: bg === '*-soft' ? `${fg}-soft` : bg, min, lightAccentExempt: /light accents/.test(cells[2]) });
  }
  pairCache = pairs;
  return pairs;
}

const TEXT_ROLES = ['text', 'text-muted', 'text-subtle', 'accent-text', 'on-accent', 'on-danger', 'success', 'warning', 'danger', 'info'];

/** A light accent (hue 60–220 at L ≥ 0.70) carries dark text and is exempt from the 3:1 accent rule. */
function isLightAccent(color) {
  const o = oklchOf(color);
  return Boolean(o && o.l >= 0.7 && o.h >= 60 && o.h <= 220 && o.c >= 0.04);
}

/** Checks one tokens.json object. Returns { name, failures, checked } with failures as readable records. */
export function checkTokens(tokens, name = tokens?.id ?? 'tokens') {
  const failures = [];
  let checked = 0;
  for (const mode of ['light', 'dark']) {
    const roles = tokens?.modes?.[mode]?.color;
    if (!roles) {
      failures.push({ mode, kind: 'missing', detail: `no ${mode} mode` });
      continue;
    }
    const parsed = {};
    for (const [role, value] of Object.entries(roles)) {
      const color = parseColor(value);
      if (!color) {
        failures.push({ mode, kind: 'unreadable', role, detail: `${role}: cannot read "${value}"` });
        continue;
      }
      parsed[role] = color;
      if (!inGamut(color)) failures.push({ mode, kind: 'gamut', role, detail: `${role} ${value} is outside sRGB` });
      if (TEXT_ROLES.includes(role) && color.alpha < 1) failures.push({ mode, kind: 'alpha', role, detail: `${role} is text and must be opaque` });
    }
    const base = parsed.bg && parsed.bg.alpha === 1 ? parsed.bg : { r: mode === 'dark' ? 0 : 1, g: mode === 'dark' ? 0 : 1, b: mode === 'dark' ? 0 : 1, alpha: 1 };
    for (const pair of contrastPairs()) {
      const fg = parsed[pair.fg];
      const bg = parsed[pair.bg];
      if (!fg || !bg) {
        if (!(pair.fg in roles) || !(pair.bg in roles)) failures.push({ mode, kind: 'missing', detail: `missing role ${!(pair.fg in roles) ? pair.fg : pair.bg}` });
        continue;
      }
      if (pair.lightAccentExempt && isLightAccent(fg)) continue;
      checked++;
      const ratio = contrastRatio(fg, bg, base);
      if (ratio + 1e-9 < pair.min) failures.push({ mode, kind: 'contrast', fg: pair.fg, bg: pair.bg, ratio: Math.round(ratio * 100) / 100, min: pair.min, detail: `${pair.fg} on ${pair.bg}: ${ratio.toFixed(2)}:1, needs ${pair.min}:1` });
    }
  }
  const unique = [...new Map(failures.map((f) => [`${f.mode}|${f.detail}`, f])).values()];
  return { name, failures: unique, checked };
}

// ---------------------------------------------------------------------------
// Command line
// ---------------------------------------------------------------------------

function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

/** tokens.json files under a path: the file itself, a direction folder, or a run folder. */
export function tokenFiles(target) {
  const stat = statSync(target);
  if (stat.isFile()) return [target];
  if (existsSync(path.join(target, 'tokens.json'))) return [path.join(target, 'tokens.json')];
  return readdirSync(target, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(path.join(target, e.name, 'tokens.json')))
    .map((e) => path.join(target, e.name, 'tokens.json'))
    .sort();
}

/** The tokens block of every recipe in reference/directions/. */
export function recipeTokens() {
  const dir = path.join(REFERENCE, 'directions');
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((f) => {
      const block = /```json\n([\s\S]*?)\n```/.exec(readFileSync(path.join(dir, f), 'utf8'));
      return { name: f.replace(/\.md$/, ''), tokens: block ? JSON.parse(block[1]) : null };
    });
}

export function main(args, { log = console.log, error = console.error, cwd = process.cwd() } = {}) {
  const json = args.includes('--json');
  const targets = args.filter((a) => !a.startsWith('--'));
  let subjects;
  try {
    if (args.includes('--recipes')) subjects = recipeTokens();
    else if (!targets.length) {
      error('Usage: node scripts/contrast.mjs <tokens.json | direction dir | run dir>... [--json]\n       node scripts/contrast.mjs --recipes');
      return 1;
    } else {
      subjects = targets.flatMap((t) => tokenFiles(path.resolve(cwd, t))).map((file) => ({ name: path.relative(cwd, file).split(path.sep).join('/'), tokens: readJson(file) }));
    }
  } catch (err) {
    error(err.message);
    return 1;
  }
  const results = subjects.map(({ name, tokens }) => checkTokens(tokens, name));
  if (json) log(JSON.stringify(results, null, 2));
  else {
    for (const r of results) {
      log(`${r.failures.length ? 'FAIL' : 'ok  '} ${r.name} (${r.checked} pairs)`);
      for (const f of r.failures) log(`     ${f.mode.padEnd(5)} ${f.detail}`);
    }
  }
  return results.some((r) => r.failures.length) ? 1 : 0;
}

function invokedDirectly() {
  if (!process.argv[1]) return false;
  const self = fileURLToPath(import.meta.url);
  const invoked = path.resolve(process.argv[1]);
  return process.platform === 'win32' ? self.toLowerCase() === invoked.toLowerCase() : self === invoked;
}

if (invokedDirectly()) process.exitCode = main(process.argv.slice(2));
