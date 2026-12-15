import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseSubtle } from '../skills/vitrina/scripts/axes.mjs';
import { planExplore, startRun } from '../skills/vitrina/scripts/explore.mjs';
import { runGate } from '../skills/vitrina/scripts/gate.mjs';
import { findSource, main, movesFrom, navigationChange, planVariations, refineTasks, roundOf, startRefine } from '../skills/vitrina/scripts/refine.mjs';
import { readRun } from '../skills/vitrina/scripts/serve.mjs';
import { PREVIEW_CSS, linkedPreview, recipe } from './helpers/preview.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const script = path.join(here, '..', 'skills', 'vitrina', 'scripts', 'refine.mjs');

function exampleBrief() {
  const md = readFileSync(path.join(here, '..', 'skills', 'vitrina', 'reference', 'discovery.md'), 'utf8');
  const brief = JSON.parse(/## Brief format[\s\S]*?```json\n([\s\S]*?)\n```/.exec(md)[1]);
  brief.screens = brief.screens.slice(0, 2);
  return brief;
}

let sandbox;
let counter = 0;
before(() => { sandbox = mkdtempSync(path.join(os.tmpdir(), 'vitrina-refine-')); });
after(() => rmSync(sandbox, { recursive: true, force: true }));

const readJson = (...p) => JSON.parse(readFileSync(path.join(...p), 'utf8'));
const writeJson = (value, ...p) => writeFileSync(path.join(...p), JSON.stringify(value, null, 2));

/** A project with a built explore run, every direction previewed the way build.md says. */
function explored({ pick = { direction: 'ledger', action: 'refine', notes: 'Menos color en los botones' } } = {}) {
  const root = path.join(sandbox, `p${++counter}`);
  mkdirSync(path.join(root, '.vitrina'), { recursive: true });
  const brief = exampleBrief();
  writeJson(brief, root, '.vitrina', 'brief.json');
  const plan = planExplore(brief, { only: ['ledger', 'nocturne', 'harbor'] });
  const { runId, runDir } = startRun(root, brief, plan);
  for (const d of plan.directions) build(path.join(runDir, d.id), brief, d.name);
  mkdirSync(path.join(runDir, 'ledger', 'fonts'), { recursive: true });
  writeFileSync(path.join(runDir, 'ledger', 'fonts', 'brand.woff2'), 'font bytes');
  if (pick) writeChoice(root, runId, plan.directions.findIndex((d) => d.id === pick.direction), pick);
  return { root, runId, runDir, plan, brief };
}

function build(dir, brief, name) {
  writeFileSync(path.join(dir, 'styles.css'), PREVIEW_CSS);
  for (const s of brief.screens) {
    for (const v of ['default', 'loading', 'empty', 'error']) {
      writeFileSync(path.join(dir, v === 'default' ? `${s.id}.html` : `${s.id}.${v}.html`), linkedPreview(v, { title: `${s.name} · ${name}` }));
    }
  }
}

function writeChoice(root, runId, index, { direction, action, notes = '' }) {
  writeJson({ version: 1, run: runId, direction, letter: String.fromCharCode(65 + index), name: direction, action, notes, context: {}, at: '2026-12-07T10:00:00.000Z' }, root, '.vitrina', 'runs', runId, 'choice.json');
}

const CHOICES = { subtle: [parseSubtle('chroma:-0.02')], medium: [{ axis: 'density', to: 'regular' }], bold: [{ axis: 'depth', to: 'borders' }, { axis: 'typography', to: 'serif-display' }] };

describe('findSource', () => {
  it('reads the pick and the notes of the latest run', () => {
    const { root, runId } = explored();
    const source = findSource(root);
    assert.equal(source.runId, runId);
    assert.equal(source.id, 'ledger');
    assert.equal(source.letter, 'A');
    assert.equal(source.recipe, 'ledger');
    assert.equal(source.notes, 'Menos color en los botones');
    assert.equal(source.tokens.id, 'ledger');
  });

  it('takes another direction of the run, without the notes meant for the pick', () => {
    const { root, plan } = explored();
    const other = plan.directions[1].id;
    const source = findSource(root, { direction: other });
    assert.equal(source.id, other);
    assert.equal(source.letter, 'B');
    assert.equal(source.notes, '');
  });

  it('stops when there is nothing to refine', () => {
    const empty = path.join(sandbox, `empty${++counter}`);
    mkdirSync(empty, { recursive: true });
    assert.throws(() => findSource(empty), /No runs in \.vitrina\/runs yet/);
    const { root, runId } = explored({ pick: null });
    assert.throws(() => findSource(root), new RegExp(`Nobody has picked in ${runId} yet`));
    assert.throws(() => findSource(root, { direction: 'nope' }), /has no direction "nope"/);
  });

  it('treats a final pick as apply unless the run is named', () => {
    const { root, runId } = explored({ pick: { direction: 'ledger', action: 'choose' } });
    assert.throws(() => findSource(root), /is final: run apply\. Pass --from 001-explore/);
    assert.equal(findSource(root, { from: runId }).id, 'ledger');
  });
});

describe('planVariations', () => {
  it('builds subtle, medium and bold from the picked direction', () => {
    const { root } = explored();
    const source = findSource(root);
    const [subtle, medium, bold] = planVariations(source, CHOICES);
    assert.deepEqual([subtle.id, medium.id, bold.id], ['ledger-subtle', 'ledger-medium', 'ledger-bold']);
    assert.deepEqual([subtle.tokens.name, bold.tokens.name], ['Ledger · subtle', 'Ledger · bold']);
    assert.deepEqual(subtle.tokens.axes, source.tokens.axes);
    assert.equal(medium.tokens.axes.density, 'regular');
    assert.deepEqual([bold.tokens.axes.depth, bold.tokens.axes.typography], ['borders', 'serif-display']);
    assert.match(subtle.adaptations[0], /^accent chroma -0\.02/);
    assert.ok(medium.todo.some((t) => /Rows per table/.test(t)));
    for (const v of [subtle, medium, bold]) assert.deepEqual(v.contrast, [], v.id);
  });

  it('replaces the signature in a bold variation with one move or none', () => {
    const { root } = explored();
    const source = findSource(root);
    const signature = 'Totals sit in a full-width band under every table';
    const [, , bold] = planVariations(source, { ...CHOICES, bold: [], signature });
    assert.equal(bold.tokens.signature, signature);
    assert.deepEqual(bold.tokens.axes, source.tokens.axes);
    assert.ok(bold.todo.some((t) => t.includes(signature)));
  });

  it('lists every rule a choice breaks at once', () => {
    const { root } = explored();
    const source = findSource(root);
    assert.throws(() => planVariations(source, {}), (err) => {
      assert.match(err.message, /--subtle needs at least one adjustment/);
      assert.match(err.message, /--medium takes exactly one move/);
      assert.match(err.message, /--bold takes two moves/);
      return true;
    });
    assert.throws(() => planVariations(source, { ...CHOICES, medium: [{ axis: 'density', to: 'spacious' }] }), /--medium moves density one position: from compact that is regular/);
    assert.throws(() => planVariations(source, { ...CHOICES, medium: [{ axis: 'density', to: 'compact' }] }), /--medium: density is already compact/);
    assert.throws(() => planVariations(source, { ...CHOICES, bold: [{ axis: 'depth', to: 'borders' }, { axis: 'depth', to: 'layered' }] }), /--bold moves the same axis twice/);
    assert.throws(() => planVariations(source, { ...CHOICES, bold: [{ axis: 'depth', to: 'flat' }, { axis: 'theme', to: 'dark' }] }), /--bold: depth has no position "flat"/);
  });

  it('refuses a subtle adjustment that leaves the axis positions', () => {
    const source = { recipe: 'console', tokens: recipe('console') };
    assert.throws(
      () => planVariations(source, { subtle: [parseSubtle('hue:-15')], medium: [{ axis: 'density', to: 'regular' }], bold: [{ axis: 'theme', to: 'light-neutral' }, { axis: 'depth', to: 'layered' }] }),
      /The subtle variation leaves its axis positions: expressiveness: accent chroma .* is outside 0\.16–0\.26 for bold\. Choose another adjustment\./,
    );
  });
});

describe('lineage', () => {
  it('counts rounds along the parent chain', () => {
    const { root, runId } = explored();
    assert.equal(roundOf(root, runId), 1);
    const first = startRefine(root, findSource(root), planVariations(findSource(root), CHOICES));
    assert.equal(first.runId, '002-refine');
    assert.equal(roundOf(root, first.runId), 2);
    writeChoice(root, first.runId, 1, { direction: 'ledger-medium', action: 'refine' });
    const second = findSource(root);
    assert.equal(second.recipe, 'ledger');
    const [subtle] = planVariations(second, { ...CHOICES, medium: [{ axis: 'density', to: 'spacious' }] });
    assert.equal(subtle.tokens.name, 'Ledger · subtle', 'names do not pile up variations');
    const next = startRefine(root, second, planVariations(second, { ...CHOICES, medium: [{ axis: 'density', to: 'spacious' }] }));
    assert.equal(next.runId, '003-refine');
    assert.equal(roundOf(root, next.runId), 3);
    assert.deepEqual(readJson(next.runDir, 'run.json').parent, '002-refine');
  });

  it('lists the one-step moves of every axis', () => {
    const moves = movesFrom(recipe('ledger'));
    assert.deepEqual(moves.density, { at: 'compact', oneStep: ['regular'], any: ['regular', 'spacious'] });
    assert.deepEqual(moves.typography.oneStep, ['single-sans', 'serif-display']);
    assert.deepEqual(moves.theme.oneStep, ['light-tinted']);
  });
});

describe('startRefine', () => {
  it('copies the build, writes new tokens and records the lineage', () => {
    const { root, runId, runDir, brief } = explored();
    const source = findSource(root);
    const variations = planVariations(source, CHOICES);
    const { runId: id, runDir: dir } = startRefine(root, source, variations);
    const run = readJson(dir, 'run.json');
    assert.deepEqual(
      { command: run.command, parent: run.parent, from: run.from, notes: run.notes, screens: run.screens.map((s) => s.id) },
      { command: 'refine', parent: runId, from: 'ledger', notes: 'Menos color en los botones', screens: brief.screens.map((s) => s.id) },
    );
    assert.deepEqual(run.directions.map((d) => [d.id, d.recipe, d.variation]), [['ledger-subtle', 'ledger', 'subtle'], ['ledger-medium', 'ledger', 'medium'], ['ledger-bold', 'ledger', 'bold']]);
    for (const v of variations) {
      const folder = path.join(dir, v.id);
      assert.equal(readFileSync(path.join(folder, 'styles.css'), 'utf8'), readFileSync(path.join(runDir, 'ledger', 'styles.css'), 'utf8'));
      assert.ok(existsSync(path.join(folder, `${brief.screens[0].id}.error.html`)));
      assert.equal(readFileSync(path.join(folder, 'fonts', 'brand.woff2'), 'utf8'), 'font bytes');
      assert.deepEqual(readJson(folder, 'tokens.json'), v.tokens);
      assert.notEqual(readFileSync(path.join(folder, 'tokens.css'), 'utf8'), readFileSync(path.join(runDir, 'ledger', 'tokens.css'), 'utf8'));
    }
    assert.match(readFileSync(path.join(dir, 'ledger-bold', 'tokens.css'), 'utf8'), /Fraunces|Instrument\+Serif|Young\+Serif|Gloock/);

    const tasks = refineTasks(root, id, source, variations);
    assert.deepEqual(tasks.map((t) => [t.letter, t.variation]), [['A', 'subtle'], ['B', 'medium'], ['C', 'bold']]);
    assert.match(tasks[0].text, /^Refine variation A \(subtle\) of A · Ledger for the Vitrina run 002-refine\./);
    assert.match(tasks[1].text, /The user's notes, for every variation: "Menos color en los botones"/);
    assert.match(tasks[2].text, /section Variations/);
    assert.ok(!tasks.some((t) => /^- Navigation/m.test(t.text)), 'no navigation change was asked for');
    const sidebar = navigationChange({ recipe: 'prism', notes: 'Me gusta todo, pero quiero barra lateral en vez de la barra de arriba' });
    const moved = refineTasks(root, id, { ...source, navigation: sidebar }, variations);
    for (const t of moved) assert.match(t.text, new RegExp(`^- Navigation, as the user asked: lay out the recipe's sidebar form in every variation: a \`sidebar\` 240 px .*apart from the ${t.variation} rule on the tokens`, 'm'));
    for (const task of tasks) {
      assert.match(task.text, /Add no people, dates, figures or labels the source screens do not hold\./);
      assert.match(task.text, /each inference you kept, or "no inferences"\.$/m);
    }

    const shown = readRun(root, id);
    assert.equal(shown.parent, runId);
    assert.deepEqual(shown.directions.map((d) => [d.letter, d.name, d.variation]), [['A', 'Ledger · subtle', 'subtle'], ['B', 'Ledger · medium', 'medium'], ['C', 'Ledger · bold', 'bold']]);
  });
});

describe('gate on a refine run', () => {
  it('passes every variation, and blocks one that breaks its rule', async () => {
    const { root } = explored();
    const source = findSource(root);
    const { runId, runDir } = startRefine(root, source, planVariations(source, CHOICES));
    const report = await runGate(root, runId, { capture: false });
    assert.deepEqual(report.directions.map((d) => [d.id, d.status, d.findings.map((f) => `${f.check}: ${f.detail}`)]), [
      ['ledger-subtle', 'pass', []],
      ['ledger-medium', 'pass', []],
      ['ledger-bold', 'pass', []],
    ]);

    const medium = readJson(runDir, 'ledger-medium', 'tokens.json');
    const bold = readJson(runDir, 'ledger-bold', 'tokens.json');
    writeJson({ ...bold, id: 'ledger-medium', name: 'Ledger · medium' }, runDir, 'ledger-medium', 'tokens.json');
    let again = await runGate(root, runId, { capture: false });
    let findings = again.directions.find((d) => d.id === 'ledger-medium').findings.filter((f) => f.check === 'Variation rule');
    assert.match(findings[0]?.detail ?? '', /^medium moves exactly one axis, but typography, depth moved/);
    writeJson(medium, runDir, 'ledger-medium', 'tokens.json');

    const run = readJson(runDir, 'run.json');
    writeJson({ ...run, from: undefined }, runDir, 'run.json');
    again = await runGate(root, runId, { capture: false });
    findings = again.directions.find((d) => d.id === 'ledger-subtle').findings;
    assert.equal(findings[0].check, 'Variation rule');
    assert.match(findings[0].detail, /the direction it refines was not found: run\.json needs parent and from/);
  });
});

describe('command line', () => {
  const run = (args, cwd) => spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' });

  it('prints the pick and its moves, then starts the run with --start', () => {
    const { root } = explored();
    let r = run([], root);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^Refining A · Ledger from 001-explore: round 1 of at most 3\.$/m);
    assert.match(r.stdout, /^Notes: "Menos color en los botones"$/m);
    assert.match(r.stdout, /^ {2}density {9}compact → regular$/m);
    assert.ok(!existsSync(path.join(root, '.vitrina', 'runs', '002-refine')));

    const choices = ['--subtle', 'chroma:-0.02,radius:-2', '--medium', 'density=regular', '--bold', 'depth=borders,typography=serif-display'];
    r = run([root, ...choices], sandbox);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^medium: light-neutral · regular · sans-accent · one-shadow · restrained$/m);
    assert.match(r.stdout, /Run again with --start/);
    r = run([root, ...choices, '--start'], sandbox);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /--- C · bold\nRefine variation C \(bold\)/);
    assert.ok(existsSync(path.join(root, '.vitrina', 'runs', '002-refine', 'ledger-bold', 'tokens.css')));

    writeChoice(root, '002-refine', 0, { direction: 'ledger-subtle', action: 'refine' });
    r = run(['--json'], root);
    const out = JSON.parse(r.stdout);
    assert.deepEqual([out.source.run, out.source.direction, out.round, out.variations, out.run], ['002-refine', 'ledger-subtle', 2, null, null]);
    r = run(['--from', '002-refine', '--direction', 'ledger-subtle', ...choices, '--json'], root);
    assert.equal(r.status, 0, r.stderr);
    const planned = JSON.parse(r.stdout);
    assert.deepEqual(planned.variations.map((v) => v.id), ['ledger-subtle', 'ledger-medium', 'ledger-bold']);
    assert.equal(planned.variations[0].tokens, undefined);
  });

  it('suggests apply after the third round', () => {
    const { root } = explored();
    for (let i = 0; i < 3; i++) {
      const source = findSource(root);
      const { runId } = startRefine(root, source, planVariations(source, CHOICES));
      writeChoice(root, runId, 0, { direction: 'ledger-subtle', action: 'refine' });
    }
    const lines = [];
    assert.equal(main([root], { log: (l) => lines.push(l), error: (l) => lines.push(l) }), 0);
    assert.match(lines[0], /round 4, past the 3 that usually converge: suggest apply/);
  });

  it('refuses bad options with the usage, and bad choices with the reason', () => {
    const { root } = explored();
    let r = run(['--fast'], root);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /Unknown option --fast\nUsage/);
    r = run(['--subtle'], root);
    assert.match(r.stderr, /--subtle needs a value/);
    r = run(['--subtle', 'type:+3', '--medium', 'density=regular', '--bold', 'depth=borders,theme=dark'], root);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /type moves by at most 1/);
    r = run(['--subtle', 'type:+1', '--medium', 'density', '--bold', 'depth=borders,theme=dark'], root);
    assert.match(r.stderr, /"density" is not a move: write axis=position/);
    r = run(['--start'], root);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /--subtle needs at least one adjustment/);
  });
});

describe('navigationChange', () => {
  it('reads a sidebar request from the notes or --navigation, for a recipe with a top bar only', () => {
    const prism = (notes) => navigationChange({ recipe: 'prism', notes });
    assert.equal(prism('Sidebar instead of the top bar, please').to, 'sidebar');
    assert.equal(prism('Quiero un menú lateral').from, 'notes');
    assert.match(prism('barra lateral').form, /^a `sidebar` 240 px on `surface` topped by the 4 px ramp rule/);
    assert.equal(prism('Menos color en los botones'), null);
    assert.equal(prism(''), null);
    assert.equal(navigationChange({ recipe: 'prism', notes: '' }, 'sidebar').from, '--navigation');
    assert.equal(navigationChange({ recipe: 'ledger', notes: 'barra lateral' }), null, 'Ledger already has one');
    assert.equal(navigationChange({ recipe: 'not-a-recipe', notes: 'sidebar' }), null);
  });
});
