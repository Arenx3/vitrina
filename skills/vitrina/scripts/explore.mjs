#!/usr/bin/env node
/**
 * Plans and starts an explore run, following reference/directions.md:
 * excludes and scores the recipes for the brief, picks 3 or 4, gives the
 * brand hue and the project's font to direction A, keeps accent hues 40°
 * apart, then writes the run folder with each direction's tokens.json and
 * tokens.css and prints one build task per direction (reference/build.md).
 *
 * Usage:
 *   node scripts/explore.mjs [project-dir] [--density compact|regular|spacious]
 *                            [--count 3|4] [--only id,id,id] [--start] [--json]
 *
 * Without --start it only prints the plan. Node 18+, no dependencies.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { checkTokens, oklabToSrgb, oklchOf, recipeTokens } from './contrast.mjs';
import { ARCHETYPES, MAX_TOP_BAR_AREAS, checkBrief, loadSectors } from './discover.mjs';
import { tokensStylesheet } from './tokens-css.mjs';

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REFERENCE = path.join(SKILL, 'reference');
const toPosix = (p) => p.split(path.sep).join('/');

export const AXES = ['theme', 'density', 'typography', 'depth', 'expressiveness'];
export const DENSITIES = ['compact', 'regular', 'spacious'];
const LETTERS = ['A', 'B', 'C', 'D'];
/** Minimum hue distance between the accents of one run, and between an accent and success or danger. */
export const ACCENT_GAP = 40;
export const STATUS_GAP = 30;

// ---------------------------------------------------------------------------
// Library
// ---------------------------------------------------------------------------

const list = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);
let libraryCache = null;

/** The recipes of reference/directions.md in table order: id, name, axes, signature, bestFit, avoid, tokens. */
export function loadLibrary() {
  if (libraryCache) return libraryCache;
  const md = readFileSync(path.join(REFERENCE, 'directions.md'), 'utf8');
  const fit = new Map();
  for (const m of md.matchAll(/^\| ([A-Z][\w ]*?) \| ([a-z0-9, -]+) \| ([a-z0-9, -]+) \|$/gm)) fit.set(m[1], { bestFit: list(m[2]), avoid: list(m[3]) });
  const tokens = new Map(recipeTokens().map((r) => [r.name, r.tokens]));
  const library = [];
  for (const m of md.matchAll(/^\| \[([^\]]+)\]\(directions\/([a-z0-9-]+)\.md\) \|(.+)\|$/gm)) {
    const cells = m[3].split('|').map((c) => c.trim());
    library.push({
      id: m[2],
      name: m[1],
      axes: Object.fromEntries(AXES.map((a, i) => [a, cells[i]])),
      signature: cells[5],
      ...(fit.get(m[1]) ?? { bestFit: [], avoid: [] }),
      tokens: tokens.get(m[2]),
    });
  }
  libraryCache = library;
  return library;
}

/** A recipe's Composition and Hero moments tables, by archetype, and its Craft bullets. */
export function recipeDesign(id) {
  const md = readFileSync(path.join(REFERENCE, 'directions', `${id}.md`), 'utf8').replace(/\r\n/g, '\n');
  const section = (title) => new RegExp(`^## ${title}\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm').exec(md)?.[1] ?? '';
  const table = (title) => Object.fromEntries(section(title).split('\n').map((l) => /^\| ([a-z]+) \| (.+) \|$/.exec(l)).filter(Boolean).map((m) => [m[1], m[2]]));
  const composition = table('Composition');
  // A top-bar recipe ends its navigation row with the form it takes past MAX_TOP_BAR_AREAS (layout.md).
  const [navigation, sidebarForm = null] = (composition.navigation ?? '').split(/\. Sidebar form, past \d+ areas: /);
  return {
    composition: { ...composition, navigation },
    sidebarForm,
    heroes: table('Hero moments'),
    craft: section('Craft').split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2)),
  };
}

let patternCache = null;

/** The pattern library of reference/patterns.md: id, name, use, archetypes and the words that point a hero moment to it. */
export function patternLibrary() {
  if (patternCache) return patternCache;
  const md = readFileSync(path.join(REFERENCE, 'patterns.md'), 'utf8').replace(/\r\n/g, '\n');
  const ticks = (cell) => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1].toLowerCase());
  patternCache = md.split('\n')
    .map((l) => /^\| \[([^\]]+)\]\(patterns\/([a-z0-9-]+)\.md\) \| (.+?) \| (.+?) \| (.+?) \|$/.exec(l))
    .filter(Boolean)
    .map((m) => ({ id: m[2], name: m[1], use: m[3], archetypes: /every archetype/i.test(m[4]) ? [...ARCHETYPES] : ticks(m[4]), matches: ticks(m[5]) }));
  return patternCache;
}

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The patterns a hero moment names, in library order: a match word starts a word of the text. */
export function patternsFor(text) {
  const words = String(text ?? '').replace(/`/g, '').toLowerCase();
  return patternLibrary().filter((p) => p.matches.some((w) => new RegExp(`(?<![\\w-])${escapeRegExp(w)}`).test(words))).map((p) => p.id);
}

// ---------------------------------------------------------------------------
// Archetype of each key screen
// ---------------------------------------------------------------------------

// Most specific first: on a tie the earlier archetype wins. English and Spanish, as briefs come in both.
const ARCHETYPE_SIGNALS = {
  comparison: /\b(compar(?:e[sd]?|ing|isons?|ar|aci[oó]n|ativ[ao]s?)|side[- ]by[- ]side|lado a lado|versus|vs\.|matrix|matriz|pricing|plans|planes|precios)(?!\w)/gi,
  board: /\b(boards?|kanban|swimlanes?|pipelines?|tableros?)\b/gi,
  dashboard: /\b(dashboards?|overview|kpis?|metrics|analytics|reports?|charts?|resumen|métricas|reportes?)\b/gi,
  form: /\b(forms?|wizards?|checkout|sign[- ]?up|onboarding|booking|steps?|formularios?|registro|pasos?)\b/gi,
  landing: /\b(landing|hero|marketing|launch|home ?page|portada)\b/gi,
  detail: /\b(details?|profiles?|records?|articles?|posts?|product pages?|perfil|ficha|detalle|artículo)\b/gi,
  table: /\b(tables?|lists?|logs?|inbox(?:es)?|queues?|grids?|rows|feeds?|catalog(?:ue)?s?|cat[aá]logos?|collections?|colecci[oó]n(?:es)?|cole[cç][aã]o|tablas?|listas?|filas|bandeja)\b/gi,
};

/**
 * The archetype of one screen, which picks the recipe's Composition and Hero moment for it:
 * brief.screens[].archetype when given, otherwise the words of its name (weight 2), its regions'
 * labels before the colon (weight 3) and the rest of its regions (weight 1).
 */
export function screenArchetype(screen) {
  if (ARCHETYPES.includes(screen?.archetype)) return { archetype: screen.archetype, signal: 'brief' };
  const parts = [[screen?.name, 2]];
  for (const r of Array.isArray(screen?.regions) ? screen.regions.map(String) : []) {
    const colon = r.indexOf(':');
    if (colon > 0) parts.push([r.slice(0, colon), 3], [r.slice(colon + 1), 1]);
    else parts.push([r, 1]);
  }
  const score = Object.fromEntries(Object.keys(ARCHETYPE_SIGNALS).map((a) => [a, 0]));
  const words = Object.fromEntries(Object.keys(ARCHETYPE_SIGNALS).map((a) => [a, new Set()]));
  for (const [text, weight] of parts) {
    if (!text) continue;
    for (const [a, re] of Object.entries(ARCHETYPE_SIGNALS)) {
      const hits = [...String(text).matchAll(re)].map((m) => m[0].toLowerCase());
      if (!hits.length) continue;
      score[a] += weight;
      for (const h of hits) words[a].add(h);
    }
  }
  const best = Object.keys(score).reduce((a, b) => (score[b] > score[a] ? b : a));
  if (!score[best]) return { archetype: 'table', signal: 'no signal' };
  return { archetype: best, signal: [...words[best]].join(', ') };
}

// ---------------------------------------------------------------------------
// Density of the key screens
// ---------------------------------------------------------------------------

const SIGNALS = {
  compact: /\b(logs?|spreadsheets?|terminals?|traces?)\b/gi,
  regular: /\b(dashboards?|lists?|inbox(?:es)?|boards?|kanban|tables?|settings|calendars?|feeds?|charts?|queues?|grids?|cards?|timelines?)\b/gi,
  spacious: /\b(forms?|wizards?|onboarding|checkout|sign[- ]?up|landing|hero|articles?|posts?|reading|docs|documentation|product pages?|booking|steps?)\b/gi,
};

/** The density one screen calls for, from the words of its name and regions (directions.md, step 2). */
export function screenDensity(screen) {
  const regions = Array.isArray(screen?.regions) ? screen.regions.map(String) : [];
  for (const r of regions) {
    const table = /\btable\b[^:]*:\s*(.+)$/i.exec(r);
    const columns = table ? table[1].split(',').length : 0;
    if (columns >= 8) return { density: 'compact', signal: `table with ${columns} columns` };
    const rows = /(\d+)\+?\s+(?:visible\s+)?rows\b/i.exec(r);
    if (rows && Number(rows[1]) >= 25) return { density: 'compact', signal: `${rows[1]} rows` };
  }
  const text = [screen?.name, ...regions].filter(Boolean).join(' ; ');
  const hits = Object.fromEntries(DENSITIES.map((d) => [d, [...new Set([...text.matchAll(SIGNALS[d])].map((m) => m[0].toLowerCase()))]]));
  if (hits.compact.length) return { density: 'compact', signal: hits.compact.join(', ') };
  if (hits.spacious.length > hits.regular.length) return { density: 'spacious', signal: hits.spacious.join(', ') };
  if (hits.regular.length) return { density: 'regular', signal: hits.regular.join(', ') };
  return { density: 'regular', signal: 'no signal' };
}

/** The density of the brief's key screens: the first screen counts double; ties go to the first screen. */
export function briefDensity(brief) {
  const screens = Array.isArray(brief?.screens) ? brief.screens : [];
  if (!screens.length) return { density: 'regular', screens: [] };
  const per = screens.map((s) => ({ id: s.id, ...screenDensity(s) }));
  const weight = Object.fromEntries(DENSITIES.map((d) => [d, 0]));
  per.forEach((p, i) => { weight[p.density] += i === 0 ? 2 : 1; });
  const top = Math.max(...Object.values(weight));
  const tied = DENSITIES.filter((d) => weight[d] === top);
  return { density: tied.includes(per[0].density) ? per[0].density : tied[0], screens: per };
}

// ---------------------------------------------------------------------------
// Scoring and picking
// ---------------------------------------------------------------------------

/** Points a recipe gains when the brief's sector lists it as a fit, and loses when it lists it as an avoid (sectors.md). */
export const SECTOR_POINTS = 3;

/** The brief's sector from reference/sectors.md, or null when the brief has none. */
export function briefSector(brief, sectors = loadSectors()) {
  return sectors.find((s) => s.id === brief?.sector?.id) ?? null;
}

/**
 * Every recipe scored for the brief: +2 per brief tag in its best fit, +1 when its density matches,
 * SECTOR_POINTS more when the brief's sector fits it, and SECTOR_POINTS fewer when the sector avoids it.
 */
export function scoreRecipes(brief, density, library = loadLibrary(), sector = briefSector(brief)) {
  const tags = Array.isArray(brief?.product) ? brief.product : [];
  return library.map((r, order) => {
    const fit = tags.filter((t) => r.bestFit.includes(t));
    const densityMatch = r.axes.density === density;
    const sectorFit = Boolean(sector?.fits.includes(r.id));
    const sectorAvoid = Boolean(sector?.avoid.includes(r.id));
    return {
      id: r.id,
      name: r.name,
      order,
      score: 2 * fit.length + (densityMatch ? 1 : 0) + (sectorFit ? SECTOR_POINTS : 0) - (sectorAvoid ? SECTOR_POINTS : 0),
      fit,
      densityMatch,
      sectorFit,
      sectorAvoid,
      avoided: tags.filter((t) => r.avoid.includes(t)),
      firstTag: tags.length > 0 && r.bestFit.includes(tags[0]),
      dark: r.axes.theme === 'dark',
      bold: r.axes.expressiveness === 'bold',
      axes: r.axes,
    };
  });
}

const rank = (a, b) => b.score - a.score || Number(b.firstTag) - Number(a.firstTag) || a.order - b.order;

/** How many of the five axes two recipes (or scored recipes) differ on. */
export const axisDistance = (a, b) => AXES.filter((x) => a.axes[x] !== b.axes[x]).length;
/** True when every pair of the set differs on at least 3 axes, the distance rule of a run. */
const spaced = (set) => set.every((a, i) => set.every((b, j) => j <= i || axisDistance(a, b) >= 3));

/** Chooses 3–4 recipes. Options: density (else from the screens), count, only (recipe ids to use as given). */
export function pickRecipes(brief, { density, count, only, library = loadLibrary() } = {}) {
  const dens = density ? { density, screens: [], forced: true } : briefDensity(brief);
  const scores = scoreRecipes(brief, dens.density, library);
  const notes = [];
  let chosen;
  if (only?.length) {
    const unknown = only.filter((id) => !scores.some((s) => s.id === id));
    if (unknown.length) throw new Error(`Unknown recipe ${unknown.join(', ')}. Recipes: ${library.map((r) => r.id).join(', ')}`);
    if (only.length < 3 || only.length > 4 || new Set(only).size !== only.length) throw new Error('--only takes 3 or 4 different recipe ids');
    chosen = only.map((id) => scores.find((s) => s.id === id));
    for (const [i, a] of chosen.entries()) {
      for (const b of chosen.slice(i + 1)) {
        const d = axisDistance(a, b);
        if (d < 3) throw new Error(`--only: ${a.id} and ${b.id} differ on ${d} of 5 axes; directions in one run differ on at least 3`);
      }
    }
    for (const s of chosen) if (s.avoided.length) notes.push(`${s.name} is meant to be avoided for ${s.avoided.join(', ')}; kept because it was asked for.`);
  } else {
    const eligible = scores.filter((s) => !s.avoided.length).sort(rank);
    let pool = eligible;
    if (eligible.length < 3) {
      const extra = scores.filter((s) => s.avoided.length).sort((a, b) => a.avoided.length - b.avoided.length || rank(a, b)).slice(0, 3 - eligible.length);
      pool = [...eligible, ...extra];
      notes.push(`Only ${eligible.length} recipes avoid every product tag; added ${extra.map((s) => `${s.name} (avoid: ${s.avoided.join(', ')})`).join(', ')}.`);
    }
    const n = Math.min(pool.length, count ?? (eligible.filter((s) => s.score >= 2).length >= 4 ? 4 : 3));
    // In rank order, skipping any recipe closer than 3 axes to one already chosen.
    chosen = [];
    for (const s of pool) if (chosen.length < n && spaced([...chosen, s])) chosen.push(s);
    const lastAt = pool.indexOf(chosen.at(-1));
    for (const s of pool.slice(0, lastAt).filter((x) => !chosen.includes(x))) {
      const near = chosen.find((c) => axisDistance(c, s) < 3);
      notes.push(`${s.name} (score ${s.score}) is skipped: it differs from ${near.name} on ${axisDistance(near, s)} of 5 axes.`);
    }
    for (const s of pool) if (chosen.length < Math.min(n, 3) && !chosen.includes(s)) {
      chosen.push(s);
      notes.push(`${s.name} is closer than 3 axes to another direction; no recipe left keeps the distance. Pick another with --only.`);
    }
    const modes = brief?.constraints?.modes;
    const allowsDark = !Array.isArray(modes) || modes.includes('dark');
    /** The first replacement, in rank order, that keeps the run spaced and passes keep(next). */
    const replacement = (intoOk, outOk, keep = () => true) => {
      for (const into of pool.filter((s) => !chosen.includes(s) && intoOk(s))) {
        for (const out of [...chosen].reverse().filter(outOk)) {
          const next = chosen.map((s) => (s === out ? into : s));
          if (spaced(next) && keep(next)) return { into, out, next };
        }
      }
      return null;
    };
    const swap = (want, why) => {
      const last = chosen.at(-1).score;
      const found = replacement((s) => s.score === last && want(s), (s) => s.score === last && !want(s));
      if (!found) return false;
      chosen = found.next.sort(rank);
      notes.push(`${found.into.name} replaces ${found.out.name} at the same score ${why}.`);
      return true;
    };
    if (allowsDark) {
      if (chosen.every((s) => s.dark)) swap((s) => !s.dark, 'so the run has a light-first direction');
      else if (!chosen.some((s) => s.dark)) swap((s) => s.dark, 'so the run has a dark-first direction');
    } else {
      for (let i = 0; i < 4 && chosen.some((s) => s.dark); i++) if (!swap((s) => !s.dark, 'because the product has no dark mode')) break;
    }
    // One loud option: a bold recipe that fits the brief replaces the lowest-ranked choice (never A).
    if (!chosen.some((s) => s.bold)) {
      const balanced = chosen.some((s) => s.dark) && chosen.some((s) => !s.dark);
      const keep = (next) => (allowsDark ? !balanced || (next.some((s) => s.dark) && next.some((s) => !s.dark)) : next.every((s) => !s.dark));
      const found = replacement((s) => s.bold && s.fit.length > 0, (s) => s !== chosen[0], keep);
      if (found) {
        chosen = found.next.sort(rank);
        notes.push(`${found.into.name} replaces ${found.out.name} so the run has one bold direction.`);
      }
    }
  }
  return { density: dens, sector: briefSector(brief), scores: [...scores].sort(rank), chosen, notes };
}

// ---------------------------------------------------------------------------
// Color adaptation
// ---------------------------------------------------------------------------

const ACCENT_ROLES = ['accent', 'accent-hover', 'accent-soft', 'accent-text', 'on-accent', 'focus'];

export const hueDistance = (a, b) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

/** Highest chroma inside sRGB at a lightness and hue. */
export function maxChroma(l, h) {
  const rad = (h * Math.PI) / 180;
  let lo = 0;
  let hi = 0.4;
  for (let i = 0; i < 24; i++) {
    const c = (lo + hi) / 2;
    if (oklabToSrgb(l, c * Math.cos(rad), c * Math.sin(rad)).every((v) => v >= 0 && v <= 1)) lo = c;
    else hi = c;
  }
  return lo;
}

/** The chroma to use: the wanted one, or 0.005 under the gamut limit (color.md). */
export const fitChroma = (l, c, h) => Math.max(0, Math.min(c, Math.floor((maxChroma(l, h) - 0.005) * 1000) / 1000));
const num = (n, digits) => String(Number(n.toFixed(digits)));
export const formatOklch = (l, c, h, alpha = 1) => `oklch(${num(l, 3)} ${num(c, 3)} ${num(c < 0.0005 ? 0 : h, 1)}${alpha < 1 ? ` / ${num(alpha, 2)}` : ''})`;

const lch = (value) => oklchOf(value);
export const accentHue = (tokens) => lch(tokens.modes.light.color.accent).h;

/** Accent chroma per expressiveness position (color.md), checked on the stronger of the two modes. */
export const ACCENT_CHROMA = { restrained: [0.08, 0.15], signature: [0.12, 0.2], bold: [0.16, 0.26] };
export const accentChroma = (tokens) => Math.max(lch(tokens.modes.light.color.accent).c, lch(tokens.modes.dark.color.accent).c);
/** True when the accent still reaches the chroma floor of the direction's expressiveness position. */
export const holdsExpressiveness = (tokens) => {
  const range = ACCENT_CHROMA[tokens?.axes?.expressiveness];
  return !range || accentChroma(tokens) >= range[0] - 0.005;
};
const isLightForm = (tokens) => lch(tokens.modes.light.color['on-accent']).l < 0.5;
const inLightBand = (h) => h >= 60 && h <= 220;

/** Writes a role as OKLCH with its chroma fitted to the gamut. */
export function setRole(roles, role, l, c, h, alpha = 1) {
  roles[role] = formatOklch(l, fitChroma(l, c, h), h, alpha);
}

function nudge(roles, role, delta) {
  const o = lch(roles[role]);
  const l = Math.min(1, Math.max(0, o.l + delta));
  setRole(roles, role, l, o.c, o.h, o.alpha);
}

const NUDGED = /^(accent|accent-text|focus|text|text-muted|text-subtle|border-strong|success|warning|danger|info)$/;

/** Moves failing roles in lightness, away from what they sit on, until color.md's minimums pass. Returns the failures left. */
export function fixContrast(tokens) {
  for (let round = 0; round < 15; round++) {
    const failures = checkTokens(tokens).failures.filter((f) => f.kind === 'contrast');
    if (!failures.length) return [];
    const done = new Set();
    for (const f of failures) {
      const roles = tokens.modes[f.mode].color;
      const away = f.mode === 'light' ? -0.02 : 0.02;
      let role = null;
      let delta = away;
      if (NUDGED.test(f.fg)) role = f.fg;
      else if (f.fg === 'on-accent') {
        role = f.bg;
        delta = lch(roles['on-accent']).l > lch(roles[f.bg]).l ? -0.02 : 0.02;
      }
      if (!role || done.has(`${f.mode}|${role}`)) continue;
      done.add(`${f.mode}|${role}`);
      nudge(roles, role, delta);
      if (role === 'accent') nudge(roles, 'accent-hover', delta);
    }
    if (!done.size) return failures;
  }
  return checkTokens(tokens).failures.filter((f) => f.kind === 'contrast');
}

/**
 * Gives a direction a new accent hue: every accent role in both modes takes the hue and keeps its
 * lightness and chroma within gamut. Outside 60–220 a light accent becomes the usual dark one; with
 * allowFormChange, a hue in 60–220 that cannot hold the chroma at L 0.48 becomes a light accent.
 */
export function recolorAccent(tokens, hue, { allowFormChange = false } = {}) {
  const t = structuredClone(tokens);
  const light = t.modes.light.color;
  const dark = t.modes.dark.color;
  const orig = lch(light.accent);
  const origDark = lch(dark.accent);
  let form = null;
  if (isLightForm(t) && !inLightBand(hue)) form = 'dark';
  else if (!isLightForm(t) && inLightBand(hue) && allowFormChange && fitChroma(0.48, orig.c, hue) < 0.8 * orig.c && fitChroma(0.84, orig.c, hue) > fitChroma(0.48, orig.c, hue)) form = 'light';

  for (const roles of [light, dark]) {
    for (const role of ACCENT_ROLES) {
      const o = lch(roles[role]);
      if (!o || (role === 'on-accent' && o.c < 0.005)) continue;
      setRole(roles, role, o.l, o.c, hue, o.alpha);
    }
  }
  if (form === 'dark') {
    setRole(light, 'accent', 0.48, orig.c, hue);
    setRole(light, 'accent-hover', 0.44, orig.c, hue);
    light['on-accent'] = 'oklch(1 0 0)';
    light['accent-text'] = light.accent;
    light.focus = light.accent;
    setRole(dark, 'accent', 0.74, origDark.c, hue);
    setRole(dark, 'accent-hover', 0.78, origDark.c, hue);
    dark['accent-text'] = dark.accent;
    dark.focus = dark.accent;
  } else if (form === 'light') {
    setRole(light, 'accent', 0.84, orig.c, hue);
    setRole(light, 'accent-hover', 0.8, orig.c, hue);
    light['on-accent'] = formatOklch(0.2, 0.03, hue);
    setRole(light, 'accent-text', 0.46, orig.c, hue);
    light.focus = light['accent-text'];
    dark['on-accent'] = formatOklch(0.2, 0.03, hue);
  }
  const left = fixContrast(t);
  return { tokens: t, form, failures: left };
}

/** Moves success or danger to the far end of its range when the accent hue sits within 30° of it. */
export function separateStatus(tokens, hue) {
  const t = structuredClone(tokens);
  const changes = [];
  const conflicts = [];
  for (const [role, range] of [['success', [140, 160]], ['danger', [20, 30]]]) {
    const current = lch(t.modes.light.color[role]).h;
    if (hueDistance(current, hue) >= STATUS_GAP) continue;
    const far = range.reduce((best, h) => (hueDistance(h, hue) > hueDistance(best, hue) ? h : best));
    if (hueDistance(far, hue) < STATUS_GAP) {
      conflicts.push(`accent hue ${num(hue, 1)} is within ${STATUS_GAP}° of ${role} at both ends of its range: give ${role} an icon and a label everywhere so color is not the only signal`);
      continue;
    }
    for (const mode of ['light', 'dark']) {
      for (const r of [role, `${role}-soft`, ...(role === 'danger' ? ['on-danger'] : [])]) {
        const o = lch(t.modes[mode].color[r]);
        if (o && o.c >= 0.005) setRole(t.modes[mode].color, r, o.l, o.c, far, o.alpha);
      }
    }
    changes.push(`${role} hue ${Math.round(current)} → ${far}, ${STATUS_GAP}° clear of the accent`);
  }
  fixContrast(t);
  return { tokens: t, changes, conflicts };
}

/** The nearest hue to rotate an accent to: 40° from the placed accents, 30° from success and danger, chroma kept. */
export function rotationTarget(tokens, placed) {
  const light = tokens.modes.light.color;
  const a = lch(light.accent);
  const d = lch(tokens.modes.dark.color.accent);
  const status = [lch(light.success).h, lch(light.danger).h];
  const lightForm = isLightForm(tokens);
  const floor = ACCENT_CHROMA[tokens.axes?.expressiveness]?.[0];
  const ok = (h) => placed.every((p) => hueDistance(p, h) >= ACCENT_GAP)
    && status.every((s) => hueDistance(s, h) >= STATUS_GAP)
    && (!lightForm || inLightBand(h))
    && fitChroma(a.l, a.c, h) >= 0.8 * a.c
    && fitChroma(d.l, d.c, h) >= 0.8 * d.c
    && (!floor || Math.max(fitChroma(a.l, a.c, h), fitChroma(d.l, d.c, h)) >= floor - 0.005);
  const start = Math.round(a.h);
  for (let step = 1; step <= 180; step++) {
    for (const h of [(start + step) % 360, (start - step + 360) % 360]) if (ok(h)) return h;
  }
  return null;
}

/** What the user rejects in the current look (brief.rejected): their words, the accent as OKLCH, the fonts lowercased. Null without it. */
export function rejectedLook(brief) {
  const r = brief?.rejected;
  if (!r || typeof r.why !== 'string' || !r.why.trim()) return null;
  const accent = r.accent ? lch(String(r.accent)) : null;
  return {
    why: r.why.trim(),
    accent: accent && accent.c >= 0.04 ? { value: String(r.accent), ...accent } : null,
    fonts: (Array.isArray(r.fonts) ? r.fonts : []).map((x) => firstFamily(x).toLowerCase()).filter(Boolean),
  };
}

/** The brand color the brief names first, as OKLCH, or null. */
export function brandColor(brief) {
  const first = (brief?.constraints?.brand?.colors ?? []).find((c) => c && lch(String(c.value ?? '')));
  if (!first) return null;
  return { name: first.name ?? 'brand', value: first.value, ...lch(String(first.value)) };
}

// ---------------------------------------------------------------------------
// Fonts
// ---------------------------------------------------------------------------

const GENERIC_FONT = /^(system-ui|ui-sans-serif|ui-serif|ui-monospace|ui-rounded|sans-serif|serif|monospace|cursive|fantasy|-apple-system|blinkmacsystemfont|segoe ui|arial|helvetica( neue)?|times( new roman)?|georgia|verdana|tahoma|courier( new)?|inherit)$/i;
const NOT_TEXT_FONT = /mono|code|icons?\b|symbols?|awesome|emoji/i;
const firstFamily = (stack) => String(stack ?? '').split(',')[0].replace(/["']/g, '').trim();

/** The project's own text font from the brief (brand fonts first), or null. */
export function projectFont(brief) {
  for (const f of [...(brief?.constraints?.brand?.fonts ?? []), ...(brief?.stack?.fonts ?? [])]) {
    const family = String(typeof f === 'string' ? f : f?.family ?? '').replace(/["']/g, '').trim();
    if (!family || GENERIC_FONT.test(family) || NOT_TEXT_FONT.test(family)) continue;
    return { family, source: typeof f === 'string' ? '' : String(f?.source ?? '') };
  }
  return null;
}

/** Swaps a direction's primary family for the project's font, keeping the display face and the fallbacks. */
export function adaptFont(tokens, font) {
  const t = structuredClone(tokens);
  const old = firstFamily(t.font.sans);
  const fallback = String(t.font.sans).split(',').slice(1).join(',').trim() || 'system-ui, sans-serif';
  t.font.sans = `"${font.family}", ${fallback}`;
  const google = /google|fontsource/i.test(font.source);
  if (t.font.import) {
    const [base, query = ''] = t.font.import.split('?');
    const keepOld = firstFamily(t.font.display) === old;
    const params = query.split('&').filter((p) => p && !(!keepOld && p.startsWith('family=') && p.slice(7).split(':')[0].replace(/\+/g, ' ') === old));
    if (google) params.unshift(`family=${font.family.replace(/ /g, '+')}:wght@400..700`);
    t.font.import = params.some((p) => p.startsWith('family=')) ? `${base}?${params.join('&')}` : null;
  } else if (google) {
    t.font.import = `https://fonts.googleapis.com/css2?family=${font.family.replace(/ /g, '+')}:wght@400..700&display=swap`;
  }
  return { tokens: t, old, google };
}

// ---------------------------------------------------------------------------
// Plan
// ---------------------------------------------------------------------------

/** The whole explore plan: picked directions in display order, each with adapted tokens and its adaptations. */
export function planExplore(brief, options = {}) {
  const library = loadLibrary();
  const pick = pickRecipes(brief, { ...options, library });
  const notes = [...pick.notes];
  const directions = pick.chosen.map((s, i) => {
    const recipe = library[s.order];
    return { id: recipe.id, letter: LETTERS[i], name: recipe.name, recipe: recipe.id, axes: recipe.axes, signature: recipe.signature, score: s.score, fit: s.fit, densityMatch: s.densityMatch, sectorFit: s.sectorFit, sectorAvoid: s.sectorAvoid, tokens: structuredClone(recipe.tokens), adaptations: [] };
  });

  const recolor = (d, hue, why, allowFormChange) => {
    const before = Math.round(accentHue(d.tokens));
    const result = recolorAccent(d.tokens, hue, { allowFormChange });
    d.tokens = result.tokens;
    d.adaptations.push(`accent hue ${before} → ${num(hue, 1)} ${why}`);
    if (result.form === 'dark') d.adaptations.push(`accent form light → dark: accent L 0.48 with white on-accent, because hue ${num(hue, 1)} is outside the light-accent band 60–220`);
    if (result.form === 'light') d.adaptations.push(`accent form dark → light: accent L 0.84 with dark on-accent and accent-text L 0.46, because hue ${num(hue, 1)} cannot hold its chroma at L 0.48`);
    const status = separateStatus(d.tokens, hue);
    d.tokens = status.tokens;
    d.adaptations.push(...status.changes);
    notes.push(...status.conflicts.map((c) => `${d.letter} · ${d.name}: ${c}.`));
    const left = checkTokens(d.tokens).failures;
    if (left.length) notes.push(`${d.letter} · ${d.name}: ${left.length} contrast failure${left.length === 1 ? '' : 's'} left after the new accent (${left.slice(0, 2).map((f) => `${f.mode} ${f.detail}`).join('; ')}); fix them in tokens.json.`);
  };

  const rejected = rejectedLook(brief);
  const brand = brandColor(brief);
  let branded = null;
  if (brand && directions.length) {
    if (brand.c < 0.04) notes.push(`The brand color ${brand.value} is neutral; accents keep their recipe hues.`);
    else if (rejected?.accent && hueDistance(brand.h, rejected.accent.h) < ACCENT_GAP) notes.push(`The brand color ${brand.value} is the accent the user rejects; no direction takes its hue.`);
    else {
      branded = directions.find((d) => holdsExpressiveness(recolorAccent(d.tokens, brand.h, { allowFormChange: true }).tokens)) ?? directions[0];
      if (branded !== directions[0]) notes.push(`${directions[0].letter} · ${directions[0].name} cannot hold its ${directions[0].axes.expressiveness} accent chroma at the brand hue, so ${branded.letter} · ${branded.name} takes it.`);
      recolor(branded, brand.h, `to match the brand color "${brand.name}" (${brand.value})`, true);
    }
  }

  const font = projectFont(brief);
  if (font && rejected?.fonts.includes(font.family.toLowerCase())) notes.push(`The project's font, ${font.family}, is part of the look the user rejects; directions keep their own.`);
  else if (font && directions.length) {
    const uses = directions.find((d) => [d.tokens.font.sans, d.tokens.font.display].some((s) => firstFamily(s).toLowerCase() === font.family.toLowerCase()));
    if (uses) notes.push(`${uses.letter} · ${uses.name} already uses the project's font, ${font.family}.`);
    else {
      const d = directions[0];
      const result = adaptFont(d.tokens, font);
      d.tokens = result.tokens;
      d.adaptations.push(`font.sans ${result.old} → ${font.family}, the project's font${result.google ? '' : `; it is not on Google Fonts, so copy its files from the project into the direction folder and load them with @font-face (build.md)`}`);
    }
  }

  // Accents keep 40° from each other and from the accent the user rejects; the branded direction keeps its hue.
  const order = branded ? [branded, ...directions.filter((d) => d !== branded)] : directions;
  for (let i = branded ? 1 : 0; i < order.length; i++) {
    const d = order[i];
    const placed = order.slice(0, i);
    const hue = accentHue(d.tokens);
    const close = placed.filter((p) => hueDistance(accentHue(p.tokens), hue) < ACCENT_GAP).map((p) => p.letter);
    const nearRejected = rejected?.accent && hueDistance(rejected.accent.h, hue) < ACCENT_GAP;
    if (!close.length && !nearRejected) continue;
    const target = rotationTarget(d.tokens, [...placed.map((p) => accentHue(p.tokens)), ...(rejected?.accent ? [rejected.accent.h] : [])]);
    const from = [...close, ...(nearRejected ? [`the rejected accent ${rejected.accent.value}`] : [])].join(' and ');
    if (target === null) notes.push(`${d.letter} · ${d.name}: no hue keeps ${ACCENT_GAP}° from ${from} with its chroma; pick another recipe with --only.`);
    else recolor(d, target, `to stay ${ACCENT_GAP}° from ${from}`, false);
  }

  return { density: pick.density, sector: pick.sector, scores: pick.scores, directions, notes };
}

/** Distance findings for the directions of an explore run: axes (3 of 5) and accent hues (40°). Map(id → findings). */
export function checkDistance(directions) {
  const out = new Map(directions.map((d) => [d.id, []]));
  for (let j = 1; j < directions.length; j++) {
    for (let i = 0; i < j; i++) {
      const a = directions[i];
      const b = directions[j];
      const label = `${a.letter} · ${a.name}`;
      if (a.axes && b.axes) {
        const diff = AXES.filter((x) => a.axes[x] !== b.axes[x]);
        if (diff.length < 3) out.get(b.id).push({ check: 'Too close', level: 'block', file: 'tokens.json', line: null, detail: `differs from ${label} on ${diff.length} of 5 axes${diff.length ? ` (${diff.join(', ')})` : ''}; directions shown together differ on at least 3` });
      }
      const ha = a.accent;
      const hb = b.accent;
      if (ha && hb && ha.c >= 0.04 && hb.c >= 0.04 && hueDistance(ha.h, hb.h) < ACCENT_GAP) {
        out.get(b.id).push({ check: 'Accent clash', level: 'block', file: 'tokens.json', line: null, detail: `accent hue ${Math.round(hb.h)} is ${Math.round(hueDistance(ha.h, hb.h))}° from ${label}'s ${Math.round(ha.h)}; accents in one run are at least ${ACCENT_GAP}° apart` });
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

/** The next run id: the highest number in .vitrina/runs plus one, then the command. */
export function nextRunId(root, command) {
  const dir = path.join(root, '.vitrina', 'runs');
  let max = 0;
  if (existsSync(dir)) {
    for (const name of readdirSync(dir)) {
      const m = /^(\d{3})-/.exec(name);
      if (m) max = Math.max(max, Number(m[1]));
    }
  }
  return `${String(max + 1).padStart(3, '0')}-${command}`;
}

export const previewFiles = (brief) => (brief.screens ?? []).flatMap((s) => [`${s.id}.html`, `${s.id}.loading.html`, `${s.id}.empty.html`, `${s.id}.error.html`]);

/** Writes the run folder: run.json, and per direction tokens.json and tokens.css. Returns { runId, runDir }. */
export function startRun(root, brief, plan) {
  const runId = nextRunId(root, 'explore');
  const runDir = path.join(root, '.vitrina', 'runs', runId);
  mkdirSync(runDir, { recursive: true });
  for (const d of plan.directions) {
    const dir = path.join(runDir, d.id);
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, 'tokens.json'), `${JSON.stringify(d.tokens, null, 2)}\n`);
    writeFileSync(path.join(dir, 'tokens.css'), tokensStylesheet(d.tokens));
  }
  const run = {
    version: 1,
    command: 'explore',
    parent: null,
    screens: (brief.screens ?? []).map((s) => ({ id: s.id, name: s.name })),
    directions: plan.directions.map((d) => ({ id: d.id, recipe: d.recipe, adaptations: d.adaptations })),
  };
  writeFileSync(path.join(runDir, 'run.json'), `${JSON.stringify(run, null, 2)}\n`);
  return { runId, runDir };
}

/** True when an expressive direction serves a dense product: tagged data-dense or analytics, or compact key screens. */
export function quietData(brief, plan, direction) {
  if (direction.axes.expressiveness === 'restrained') return false;
  const tags = Array.isArray(brief?.product) ? brief.product : [];
  return tags.includes('data-dense') || tags.includes('analytics') || plan?.density?.density === 'compact';
}

/** One build task per direction, written to be handed to a subagent as is. */
/** The task's navigation line: the recipe's own, or its sidebar form when the brief has more areas than a top bar holds. */
export function navigationLine(design, brief) {
  const areas = Array.isArray(brief.areas) ? brief.areas.length : 0;
  if (design.sidebarForm && areas > MAX_TOP_BAR_AREAS) {
    return `- Navigation: the brief has ${areas} areas, past the ${MAX_TOP_BAR_AREAS} a top bar holds, so use the recipe's sidebar form: ${design.sidebarForm}. Every area gets a row; an overflow menu holds only secondary items.`;
  }
  return `- Navigation: ${design.composition.navigation}.`;
}

export function buildTasks(root, runId, brief, plan) {
  const abs = (...p) => toPosix(path.resolve(...p));
  const runDir = path.join(root, '.vitrina', 'runs', runId);
  const files = ['styles.css', ...previewFiles(brief)];
  return plan.directions.map((d) => {
    const dir = abs(runDir, d.id);
    const design = recipeDesign(d.recipe);
    const screens = (brief.screens ?? []).map((s) => {
      const { archetype } = screenArchetype(s);
      const hero = design.heroes[archetype];
      const patterns = patternsFor(hero);
      return `  - ${s.id}.html, "${s.name}" (${archetype}): ${design.composition[archetype]}. Hero moment: ${hero}.${patterns.length ? ` Patterns: ${patterns.join(', ')}.` : ''}`;
    });
    const text = [
      `Build direction ${d.letter}, "${d.name}", of the Vitrina run ${runId}.`,
      `- Folder: ${dir}/ (tokens.json and tokens.css are there already; never edit tokens.css by hand).`,
      `- Recipe: ${abs(REFERENCE, 'directions', `${d.recipe}.md`)}. Signature: ${d.signature}.`,
      `- Axes: ${AXES.map((a) => d.axes[a]).join(' · ')}.`,
      d.adaptations.length ? `- Already applied to tokens.json: ${d.adaptations.join('; ')}.` : '- No adaptations: tokens.json is the recipe as written.',
      `- Brief: ${abs(root, '.vitrina', 'brief.json')} (screens, regions, content, locale).`,
      ...(rejectedLook(brief) ? [`- The user rejects the current look: "${rejectedLook(brief).why}". Nothing on screen should read as it: not its accent, its surfaces or its type.`] : []),
      `- Write: ${files.join(', ')}.`,
      navigationLine(design, brief),
      '- Screens. The regions in the brief are the content; the recipe composes the layout; mark each hero moment with data-hero and the region that does the screen\'s job with data-primary. On table, board and comparison screens the hero takes 40% of the first screen or less and the job starts in it (build.md, Hero and job):',
      ...screens,
      '- Content: use only the brief\'s records and copy. When a layout needs more than the brief holds, build the closest form its records support and name what you left out in the reply. Never add people, owners, avatars, dates, times, scores, rankings or labels the brief does not hold.',
      `- Craft: all ${design.craft.length} bullets of the recipe's Craft section, to the number.`,
      `- Patterns: ${abs(REFERENCE, 'patterns')}/<id>.md has the measured HTML and CSS of each pattern named above; copy it, keep its anatomy and accessibility, swap in the brief's records and restyle it by the Craft bullets.`,
      ...(plan.sector ? [`- Sector: ${plan.sector.name}. ${abs(REFERENCE, plan.sector.note)} gives the imagery (or its stand-in when the project has no photos), materials, motifs, copy and palette moves, to the number, inside this recipe's tokens; nothing from its Slop list. With the logo removed, every screen still reads as ${plan.sector.name.toLowerCase()}.`] : []),
      ...(quietData(brief, plan, d) ? [`- Loud chrome, quiet data (${abs(REFERENCE, 'directions.md')}): this product is dense, so the ${d.axes.expressiveness} expression goes in navigation, page headers, empty states and the hero moment; rows, cells, figures, fields and chart axes stay in neutrals and status colors.`] : []),
      `- Follow ${abs(REFERENCE, 'build.md')}, critique pass included. When done, run node ${abs(SKILL, 'scripts', 'slop-check.mjs')} ${dir} and fix every finding.`,
      '- Do not edit run.json. Reply with one line: letter, name, axis positions, signature, critique scores, each warning you kept with its reason, and each inference you kept (a record, label or figure the brief does not state), or "no inferences".',
    ].join('\n');
    return { id: d.id, letter: d.letter, name: d.name, folder: dir, files, text };
  });
}

// ---------------------------------------------------------------------------
// Command line
// ---------------------------------------------------------------------------

function parseArgs(args) {
  const opts = { root: null, density: null, count: null, only: null, start: false, json: false };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--start') opts.start = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--density') opts.density = args[++i];
    else if (a === '--count') opts.count = Number(args[++i]);
    else if (a === '--only') opts.only = list(args[++i] ?? '');
    else if (a.startsWith('--')) return { error: `Unknown option ${a}` };
    else if (opts.root === null) opts.root = a;
    else return { error: `Unexpected argument ${a}` };
  }
  if (opts.density !== null && !DENSITIES.includes(opts.density)) return { error: `--density takes ${DENSITIES.join(', ')}` };
  if (opts.count !== null && ![3, 4].includes(opts.count)) return { error: '--count takes 3 or 4' };
  return opts;
}

const USAGE = 'Usage: node scripts/explore.mjs [project-dir] [--density compact|regular|spacious] [--count 3|4] [--only id,id,id] [--start] [--json]';

export function main(args, { log = console.log, error = console.error, cwd = process.cwd() } = {}) {
  const opts = parseArgs(args);
  if (opts.error) {
    error(`${opts.error}\n${USAGE}`);
    return 1;
  }
  const root = path.resolve(cwd, opts.root ?? '.');
  const briefFile = path.join(root, '.vitrina', 'brief.json');
  let brief;
  try {
    brief = JSON.parse(readFileSync(briefFile, 'utf8'));
  } catch {
    error(`No readable brief at ${toPosix(path.relative(cwd, briefFile)) || briefFile}. Write it first (reference/discovery.md).`);
    return 1;
  }
  const problems = checkBrief(brief);
  if (problems.length) {
    error(`The brief has ${problems.length} problem${problems.length === 1 ? '' : 's'}; fix them first:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
    return 1;
  }
  let plan;
  try {
    plan = planExplore(brief, { density: opts.density ?? undefined, count: opts.count ?? undefined, only: opts.only ?? undefined });
  } catch (err) {
    error(err.message);
    return 1;
  }
  const started = opts.start ? startRun(root, brief, plan) : null;
  const tasks = started ? buildTasks(root, started.runId, brief, plan) : [];

  const archetypes = (brief.screens ?? []).map((s) => ({ id: s.id, ...screenArchetype(s) }));
  if (opts.json) {
    log(JSON.stringify({
      density: plan.density,
      sector: plan.sector ? { id: plan.sector.id, name: plan.sector.name, note: `reference/${plan.sector.note}` } : null,
      screens: archetypes,
      directions: plan.directions.map(({ tokens, ...d }) => d),
      excluded: plan.scores.filter((s) => s.avoided.length && !plan.directions.some((d) => d.id === s.id)).map((s) => ({ id: s.id, avoided: s.avoided })),
      notes: plan.notes,
      run: started ? { id: started.runId, dir: toPosix(path.relative(root, started.runDir)) } : null,
      tasks,
    }, null, 2));
    return 0;
  }

  const d = plan.density;
  log(`Density: ${d.density}${d.forced ? ' (--density)' : ` (${d.screens.map((s) => `${s.id}: ${s.signal}`).join('; ')})`}`);
  log(`Screens: ${archetypes.map((s) => `${s.id} ${s.archetype} (${s.signal})`).join('; ')}`);
  log(plan.sector ? `Sector: ${plan.sector.name} (reference/${plan.sector.note})` : 'Sector: none in the brief');
  log('Directions:');
  for (const dir of plan.directions) {
    const why = [...dir.fit, ...(dir.densityMatch ? [`${d.density} density`] : []), ...(dir.sectorFit ? [`${plan.sector.id} sector`] : []), ...(dir.sectorAvoid ? [`avoided by ${plan.sector.id}`] : [])].join(', ') || 'no fit';
    log(`  ${dir.letter}  ${dir.name.padEnd(9)} score ${dir.score} (${why}) · ${AXES.map((a) => dir.axes[a]).join(' · ')}`);
    for (const a of dir.adaptations) log(`       ${a}`);
  }
  const rest = plan.scores.filter((s) => !plan.directions.some((x) => x.id === s.id));
  const next = rest.filter((s) => !s.avoided.length).slice(0, 3);
  if (next.length) log(`Next in line: ${next.map((s) => `${s.id} ${s.score}`).join(', ')}`);
  const excluded = rest.filter((s) => s.avoided.length);
  if (excluded.length) log(`Excluded: ${excluded.map((s) => `${s.id} (${s.avoided.join(', ')})`).join(', ')}`);
  for (const n of plan.notes) log(`Note: ${n}`);
  if (!started) {
    log('Run again with --start to create the run.');
    return 0;
  }
  log(`\nStarted ${toPosix(path.relative(cwd, started.runDir)) || started.runDir}. Build tasks, one per direction:`);
  for (const t of tasks) log(`\n--- ${t.letter} · ${t.name}\n${t.text}`);
  return 0;
}

function invokedDirectly() {
  if (!process.argv[1]) return false;
  const self = fileURLToPath(import.meta.url);
  const invoked = path.resolve(process.argv[1]);
  return process.platform === 'win32' ? self.toLowerCase() === invoked.toLowerCase() : self === invoked;
}

if (invokedDirectly()) process.exitCode = main(process.argv.slice(2));
