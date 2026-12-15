#!/usr/bin/env node
/**
 * Plans and starts a refine run from the user's pick (choice.json): three
 * variations of the chosen direction, each a copy of its built previews
 * with tokens.json changed by measurable steps (reference/refine.md):
 *   subtle  same axis positions, values adjusted: type, chroma, hue, radius, space
 *   medium  one axis moved one position
 *   bold    two axes moved, or the signature element replaced
 *
 * Usage:
 *   node scripts/refine.mjs [project-dir] [--from <run>] [--direction <id>]
 *        [--subtle op,op] [--medium axis=position] [--bold axis=position,axis=position]
 *        [--signature "new signature"] [--navigation sidebar] [--start] [--json]
 *
 * Without --start it prints the pick, the round and every legal move.
 * Node 18+, no dependencies.
 */

import { copyFileSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { POSITIONS, applySubtle, checkAxes, checkVariation, moveAxis, parseSubtle, positionSteps } from './axes.mjs';
import { checkTokens } from './contrast.mjs';
import { AXES, nextRunId, previewFiles, recipeDesign } from './explore.mjs';
import { latestRunId } from './serve.mjs';
import { tokensStylesheet } from './tokens-css.mjs';

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const toPosix = (p) => p.split(path.sep).join('/');
export const VARIATIONS = ['subtle', 'medium', 'bold'];
/** Rounds after which refine stops proposing more rounds and suggests apply. */
export const ROUNDS = 3;

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

const runsDir = (root) => path.join(root, '.vitrina', 'runs');

// ---------------------------------------------------------------------------
// Source and lineage
// ---------------------------------------------------------------------------

/**
 * The picked direction: the pick in choice.json of the latest run, or of --from, or --direction.
 * `action` is what the caller does with it, refine or choose (apply); a pick made for the other one
 * is refused unless the run or the direction is named.
 */
export function findSource(root, { from = null, direction = null, action = 'refine' } = {}) {
  const runId = from ?? latestRunId(root);
  if (!runId) throw new Error('No runs in .vitrina/runs yet: run explore first.');
  const runDir = path.join(runsDir(root), runId);
  const run = readJson(path.join(runDir, 'run.json'));
  if (!run) throw new Error(`No run.json in .vitrina/runs/${runId}.`);
  const choice = readJson(path.join(runDir, 'choice.json'));
  if (!direction && !choice) throw new Error(`Nobody has picked in ${runId} yet: wait for choice.json (runs.md), or pass --direction <id>.`);
  if (!direction && !from && action === 'refine' && choice.action === 'choose') throw new Error(`The pick in ${runId} (${choice.letter} · ${choice.name}) is final: run apply. Pass --from ${runId} to refine it anyway.`);
  if (!direction && !from && action === 'choose' && choice.action === 'refine') throw new Error(`The pick in ${runId} (${choice.letter} · ${choice.name}) is to refine: run refine. Pass --from ${runId} to apply it anyway.`);
  const id = direction ?? choice.direction;
  const entries = Array.isArray(run.directions) ? run.directions : [];
  const index = entries.findIndex((d) => d?.id === id);
  if (index === -1) throw new Error(`${runId} has no direction "${id}": ${entries.map((d) => d?.id).join(', ')}.`);
  const tokens = readJson(path.join(runDir, id, 'tokens.json'));
  if (!tokens) throw new Error(`No tokens.json in .vitrina/runs/${runId}/${id}.`);
  return {
    runId,
    runDir,
    run,
    id,
    dir: path.join(runDir, id),
    letter: String.fromCharCode(65 + index),
    recipe: entries[index].recipe ?? tokens.id,
    tokens,
    notes: direction && choice?.direction !== id ? '' : String(choice?.notes ?? '').trim(),
  };
}

/** Which refine round a new run from this source would be: 1 after explore, 2 after one refine, … */
export function roundOf(root, runId) {
  let round = 1;
  const seen = new Set();
  for (let id = runId; id && !seen.has(id); ) {
    seen.add(id);
    const run = readJson(path.join(runsDir(root), id, 'run.json'));
    if (run?.command === 'refine') round++;
    id = run?.parent ?? null;
  }
  return round;
}

/** Every legal move from a direction: one-step neighbours per axis, and every position per axis. */
export function movesFrom(tokens) {
  return Object.fromEntries(AXES.map((axis) => {
    const at = tokens.axes[axis];
    return [axis, { at, oneStep: POSITIONS[axis].filter((p) => positionSteps(axis, at, p) === 1), any: POSITIONS[axis].filter((p) => p !== at) }];
  }));
}

// ---------------------------------------------------------------------------
// Variations
// ---------------------------------------------------------------------------

function parseMoves(text) {
  return String(text ?? '').split(',').map((x) => x.trim()).filter(Boolean).map((pair) => {
    const m = /^([a-z]+)=([a-z-]+)$/.exec(pair);
    if (!m || !AXES.includes(m[1])) throw new Error(`"${pair}" is not a move: write axis=position, with axis one of ${AXES.join(', ')}`);
    return { axis: m[1], to: m[2] };
  });
}

const baseName = (name) => String(name ?? '').replace(/ · (subtle|medium|bold)$/, '');

/**
 * Builds the three variations. Options: subtle (list of ops), medium (one move), bold (moves),
 * signature (new signature text for bold). Throws with a readable message when a choice breaks the rules.
 */
export function planVariations(source, { subtle = [], medium = [], bold = [], signature = null } = {}) {
  const t = source.tokens;
  const errors = [];
  if (!subtle.length) errors.push('--subtle needs at least one adjustment, e.g. --subtle chroma:-0.02');
  if (medium.length !== 1) errors.push('--medium takes exactly one move, e.g. --medium density=regular');
  if (bold.length < 2 && !signature) errors.push('--bold takes two moves, e.g. --bold depth=layered,theme=dark, or one move or none plus --signature "…"');
  for (const [name, moves] of [['medium', medium], ['bold', bold]]) {
    const axes = moves.map((m) => m.axis);
    if (new Set(axes).size !== axes.length) errors.push(`--${name} moves the same axis twice`);
    for (const m of moves) {
      if (!POSITIONS[m.axis].includes(m.to)) errors.push(`--${name}: ${m.axis} has no position "${m.to}" (${POSITIONS[m.axis].join(', ')})`);
      else if (t.axes[m.axis] === m.to) errors.push(`--${name}: ${m.axis} is already ${m.to}`);
      else if (name === 'medium' && positionSteps(m.axis, t.axes[m.axis], m.to) !== 1) errors.push(`--medium moves ${m.axis} one position: from ${t.axes[m.axis]} that is ${movesFrom(t)[m.axis].oneStep.join(' or ')}`);
    }
  }
  if (errors.length) throw new Error(errors.join('\n'));

  const base = baseName(t.name);
  const make = (variation, tokens, changes, todo) => {
    const out = structuredClone(tokens);
    out.id = `${source.recipe}-${variation}`;
    out.name = `${base} · ${variation}`;
    const axes = checkAxes(out);
    if (axes.length) throw new Error(`The ${variation} variation leaves its axis positions: ${axes.map((a) => `${a.axis}: ${a.detail}`).join('; ')}. Choose another adjustment.`);
    const rule = checkVariation(t, out, variation);
    if (rule.length) throw new Error(`The ${variation} variation breaks its rule: ${rule.join('; ')}.`);
    const contrast = checkTokens(out).failures;
    const fix = contrast.length ? [`Fix the contrast pairs that fail in tokens.json, then rebuild tokens.css (build.md, Changing tokens): ${contrast.map((f) => `${f.mode}: ${f.detail}`).join('; ')}.`] : [];
    return { id: out.id, variation, tokens: out, adaptations: changes, todo: [...todo, ...fix], contrast };
  };

  const s = applySubtle(t, subtle);
  const subtleV = make('subtle', s.tokens, s.changes, ['Only values changed: the layout, components and signature stay as they are.']);

  const m = moveAxis(t, medium[0].axis, medium[0].to);
  const mediumV = make('medium', m.tokens, m.changes, m.todo);

  let b = { tokens: t, changes: [], todo: [] };
  for (const move of bold) {
    const r = moveAxis(b.tokens, move.axis, move.to);
    b = { tokens: r.tokens, changes: [...b.changes, ...r.changes], todo: [...b.todo, ...r.todo] };
  }
  if (signature) {
    b.tokens = { ...structuredClone(b.tokens), signature };
    b.changes.push(`signature: ${t.signature} → ${signature}`);
    b.todo.push(`Replace the signature element "${t.signature}" with "${signature}": visible on every default screen without scrolling.`);
  }
  const boldV = make('bold', b.tokens, b.changes, b.todo);
  return [subtleV, mediumV, boldV];
}

function copyBuild(from, to) {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) {
    if (name === 'tokens.json' || name === 'tokens.css') continue;
    const src = path.join(from, name);
    const dst = path.join(to, name);
    if (statSync(src).isDirectory()) copyBuild(src, dst);
    else copyFileSync(src, dst);
  }
}

/** Writes the refine run: run.json with its lineage, and per variation a copy of the source build with new tokens. */
export function startRefine(root, source, variations) {
  const runId = nextRunId(root, 'refine');
  const runDir = path.join(runsDir(root), runId);
  mkdirSync(runDir, { recursive: true });
  for (const v of variations) {
    const dir = path.join(runDir, v.id);
    copyBuild(source.dir, dir);
    writeFileSync(path.join(dir, 'tokens.json'), `${JSON.stringify(v.tokens, null, 2)}\n`);
    writeFileSync(path.join(dir, 'tokens.css'), tokensStylesheet(v.tokens));
  }
  const run = {
    version: 1,
    command: 'refine',
    parent: source.runId,
    from: source.id,
    notes: source.notes,
    ...(source.navigation ? { navigation: source.navigation.to } : {}),
    screens: Array.isArray(source.run.screens) ? source.run.screens : [],
    directions: variations.map((v) => ({ id: v.id, recipe: source.recipe, variation: v.variation, adaptations: v.adaptations })),
  };
  writeFileSync(path.join(runDir, 'run.json'), `${JSON.stringify(run, null, 2)}\n`);
  return { runId, runDir };
}

// A note that asks for side navigation ("sidebar instead of top bar", "barra lateral").
const SIDEBAR_NOTE = /\b(side ?bar|barra lateral|men[uú] lateral|navegaci[oó]n lateral|panel lateral|navigation on the (?:left|side))\b/i;

/**
 * The navigation change the user asked for, from --navigation sidebar or the notes: the recipe's sidebar form
 * (layout.md, Navigation), a composition change kept apart from the token variations. Null when none was asked
 * for, or when the recipe already lays out a sidebar.
 */
export function navigationChange(source, asked = null) {
  if (asked !== 'sidebar' && !(asked === null && SIDEBAR_NOTE.test(source.notes ?? ''))) return null;
  let form = null;
  try {
    form = recipeDesign(source.recipe).sidebarForm;
  } catch {
    // a recipe the library does not hold has no sidebar form to give
  }
  return form ? { to: 'sidebar', form, from: asked ? '--navigation' : 'notes' } : null;
}

const RULES = {
  subtle: 'same axis positions, values adjusted within one step',
  medium: 'one axis moved one position',
  bold: 'two axes moved, or the signature replaced',
};

/** One task per variation, written to be handed to a subagent as is. */
export function refineTasks(root, runId, source, variations) {
  const abs = (...p) => toPosix(path.resolve(...p));
  const screens = (source.run.screens ?? []).map((s) => s.id);
  const files = previewFiles({ screens: screens.map((id) => ({ id })) });
  return variations.map((v, i) => {
    const dir = abs(root, '.vitrina', 'runs', runId, v.id);
    const letter = String.fromCharCode(65 + i);
    const text = [
      `Refine variation ${letter} (${v.variation}) of ${source.letter} · ${baseName(source.tokens.name)} for the Vitrina run ${runId}.`,
      `- Folder: ${dir}/ holds a copy of ${abs(source.dir)}/ with tokens.json and tokens.css already changed.`,
      `- Rule: ${v.variation}, ${RULES[v.variation]}.`,
      `- Already applied to tokens.json: ${v.adaptations.join('; ')}.`,
      `- Update styles.css and the previews for this: ${v.todo.join(' ')}`,
      source.notes ? `- The user's notes, for every variation: "${source.notes}".` : '- The user left no notes.',
      ...(source.navigation ? [`- Navigation, as the user asked: lay out the recipe's sidebar form in every variation: ${source.navigation.form}. It is a composition change, apart from the ${v.variation} rule on the tokens; every area keeps its row.`] : []),
      `- Keep the screens, the content and the four states of every screen: ${files.join(', ')}. Add no people, dates, figures or labels the source screens do not hold.`,
      `- Follow ${abs(SKILL, 'reference', 'build.md')}, section Variations. When done, run node ${abs(SKILL, 'scripts', 'slop-check.mjs')} ${dir} and fix every finding.`,
      '- Do not edit run.json. Reply with one line: letter, variation, what changed on screen, each warning you kept with its reason, and each inference you kept, or "no inferences".',
    ].join('\n');
    return { id: v.id, letter, variation: v.variation, folder: dir, text };
  });
}

// ---------------------------------------------------------------------------
// Command line
// ---------------------------------------------------------------------------

function parseArgs(args) {
  const opts = { root: null, from: null, direction: null, subtle: null, medium: null, bold: null, signature: null, navigation: null, start: false, json: false };
  const takes = { '--from': 'from', '--direction': 'direction', '--subtle': 'subtle', '--medium': 'medium', '--bold': 'bold', '--signature': 'signature', '--navigation': 'navigation' };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--start') opts.start = true;
    else if (a === '--json') opts.json = true;
    else if (takes[a]) {
      if (args[i + 1] === undefined || args[i + 1].startsWith('--')) return { error: `${a} needs a value` };
      opts[takes[a]] = args[++i];
    } else if (a.startsWith('--')) return { error: `Unknown option ${a}` };
    else if (opts.root === null) opts.root = a;
    else return { error: `Unexpected argument ${a}` };
  }
  if (opts.navigation !== null && opts.navigation !== 'sidebar') return { error: '--navigation takes sidebar' };
  return opts;
}

const USAGE = 'Usage: node scripts/refine.mjs [project-dir] [--from <run>] [--direction <id>] [--subtle op,op] [--medium axis=position] [--bold axis=position,axis=position] [--signature "…"] [--navigation sidebar] [--start] [--json]';

export function main(args, { log = console.log, error = console.error, cwd = process.cwd() } = {}) {
  const opts = parseArgs(args);
  if (opts.error) {
    error(`${opts.error}\n${USAGE}`);
    return 1;
  }
  const root = path.resolve(cwd, opts.root ?? '.');
  let source;
  let variations = null;
  try {
    source = findSource(root, { from: opts.from, direction: opts.direction });
    source.navigation = navigationChange(source, opts.navigation);
    const chosen = opts.subtle !== null || opts.medium !== null || opts.bold !== null || opts.signature !== null;
    if (chosen || opts.start) {
      variations = planVariations(source, {
        subtle: String(opts.subtle ?? '').split(',').map((x) => x.trim()).filter(Boolean).map(parseSubtle),
        medium: parseMoves(opts.medium),
        bold: parseMoves(opts.bold),
        signature: opts.signature?.trim() || null,
      });
    }
  } catch (err) {
    error(err.message);
    return 1;
  }
  const round = roundOf(root, source.runId);
  const moves = movesFrom(source.tokens);
  const started = opts.start ? startRefine(root, source, variations) : null;
  const tasks = started ? refineTasks(root, started.runId, source, variations) : [];

  if (opts.json) {
    log(JSON.stringify({
      source: { run: source.runId, direction: source.id, letter: source.letter, name: source.tokens.name, axes: source.tokens.axes, signature: source.tokens.signature, notes: source.notes, navigation: source.navigation?.to ?? null },
      round,
      moves,
      variations: variations?.map(({ tokens, ...v }) => ({ ...v, axes: tokens.axes })) ?? null,
      run: started ? { id: started.runId, dir: toPosix(path.relative(root, started.runDir)) } : null,
      tasks,
    }, null, 2));
    return 0;
  }

  const pace = round < ROUNDS ? ` of at most ${ROUNDS}` : round === ROUNDS ? ', the last one: after it, suggest apply' : `, past the ${ROUNDS} that usually converge: suggest apply, or explore again if no direction fits`;
  log(`Refining ${source.letter} · ${source.tokens.name} from ${source.runId}: round ${round}${pace}.`);
  log(`Notes: ${source.notes ? `"${source.notes}"` : 'none'}`);
  if (source.navigation) log(`Navigation: the recipe's sidebar form, from ${source.navigation.from === 'notes' ? 'the notes' : '--navigation'}, in every variation.`);
  else if (opts.navigation) log('Navigation: the recipe already lays out a sidebar; nothing to change.');
  log(`Axes: ${AXES.map((a) => source.tokens.axes[a]).join(' · ')}`);
  log(`Signature: ${source.tokens.signature}`);
  if (!variations) {
    log('\nSubtle, values only: type:+1|-1  chroma:±0.01…0.03  hue:±1…15  radius:±1|±2  space:+1|-1');
    log('Medium, one axis one position:');
    for (const axis of AXES) log(`  ${axis.padEnd(15)} ${moves[axis].at} → ${moves[axis].oneStep.join(' | ')}`);
    log('Bold: two axes to any other position, or --signature "…" with at most one move.');
    log('\nChoose each so it answers the notes, then run, for example:');
    const [a1, a2] = AXES.filter((a) => moves[a].oneStep.length);
    log(`  node scripts/refine.mjs --subtle chroma:-0.02 --medium ${a1}=${moves[a1].oneStep[0]} --bold ${a1}=${moves[a1].oneStep[0]},${a2}=${moves[a2].oneStep[0]} --start`);
    return 0;
  }
  for (const v of variations) {
    log(`\n${v.variation}: ${AXES.map((a) => v.tokens.axes[a]).join(' · ')}`);
    for (const c of v.adaptations) log(`  ${c}`);
    if (v.contrast.length) log(`  Note: ${v.contrast.length} contrast failure${v.contrast.length === 1 ? '' : 's'} left; fix them in tokens.json.`);
  }
  if (!started) {
    log('\nRun again with --start to create the run.');
    return 0;
  }
  log(`\nStarted ${toPosix(path.relative(cwd, started.runDir)) || started.runDir}. Tasks, one per variation:`);
  for (const t of tasks) log(`\n--- ${t.letter} · ${t.variation}\n${t.text}`);
  return 0;
}

function invokedDirectly() {
  if (!process.argv[1]) return false;
  const self = fileURLToPath(import.meta.url);
  const invoked = path.resolve(process.argv[1]);
  return process.platform === 'win32' ? self.toLowerCase() === invoked.toLowerCase() : self === invoked;
}

if (invokedDirectly()) process.exitCode = main(process.argv.slice(2));
