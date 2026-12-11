import assert from 'node:assert/strict';
import { readdirSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { findBrowser } from '../skills/vitrina/scripts/capture.mjs';
import { ARCHETYPES } from '../skills/vitrina/scripts/discover.mjs';
import { buildTasks, patternLibrary, patternsFor, planExplore, recipeDesign } from '../skills/vitrina/scripts/explore.mjs';
import { runGate } from '../skills/vitrina/scripts/gate.mjs';
import { PATTERN_IDS as IDS, pattern, writePatternsRun } from './helpers/patterns.mjs';

const SKILL = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'vitrina');
const RECIPES = readdirSync(path.join(SKILL, 'reference', 'directions')).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)).sort();

const tmp = [];
after(() => {
  for (const dir of tmp) rmSync(dir, { recursive: true, force: true });
});

describe('pattern library', () => {
  it('indexes every pattern file and nothing else', () => {
    assert.deepEqual(patternLibrary().map((p) => p.id).sort(), IDS);
    assert.equal(IDS.length, 10);
  });

  it('gives every pattern known archetypes and match words', () => {
    for (const p of patternLibrary()) {
      assert.ok(p.archetypes.length, p.id);
      for (const a of p.archetypes) assert.ok(ARCHETYPES.includes(a), `${p.id}: ${a}`);
      assert.ok(p.matches.length >= 3, p.id);
    }
  });

  for (const id of IDS) {
    it(`${id} has use, anatomy, states, accessibility and one HTML and CSS block`, () => {
      const { md, section, html, css } = pattern(id);
      assert.match(md, /^# \S/, id);
      assert.match(md, /^- \*\*Use:\*\* \S/m, id);
      assert.match(md, /^- \*\*Archetypes:\*\* \S/m, id);
      const rows = section('Anatomy').split('\n').filter((l) => /^\| (?!Part |---)/.test(l));
      assert.ok(rows.length >= 5, `${id}: ${rows.length} anatomy rows`);
      for (const row of rows) assert.match(row, /\d|`[a-z0-9-]+`/, `${id}: unmeasured row ${row}`);
      const states = section('States').split('\n').filter((l) => l.startsWith('- **')).map((l) => /^- \*\*([^:*]+)/.exec(l)[1]);
      // The empty illustration is itself an empty state; the command bar's empty form is its no-results list.
      const required = id === 'empty-illustration' ? ['First run', 'Filtered to nothing'] : ['Loading', id === 'command-bar' ? 'No results' : 'Empty', 'Error'];
      for (const state of required) assert.ok(states.some((name) => name.startsWith(state)), `${id}: no ${state} state in ${states.join(', ')}`);
      assert.ok(section('Accessibility').split('\n').filter((l) => l.startsWith('- ')).length >= 3, `${id}: accessibility`);
      assert.equal(html.length, 1, `${id}: HTML blocks`);
      assert.equal(css.length, 1, `${id}: CSS blocks`);
    });
  }

  it('keeps each pattern in its own class names', () => {
    const owner = new Map();
    for (const id of IDS) {
      for (const [, cls] of pattern(id).css[0].matchAll(/\.([a-z][a-z0-9-]*)(?=[^a-z0-9-]|$)/gm)) {
        const block = cls.split(/__|--/)[0];
        if (block.startsWith('is-') || block === 'visually-hidden') continue;
        if (owner.has(block)) assert.equal(owner.get(block), id, `.${block} is styled by ${owner.get(block)} and ${id}`);
        else owner.set(block, id);
      }
    }
  });

  it('writes no raw color, duration or font size in the CSS', () => {
    for (const id of IDS) {
      const css = pattern(id).css[0];
      assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|oklch|oklab|lab|lch)a?\(/i, `${id}: raw color`);
      assert.doesNotMatch(css, /(?<![\w-])\d*\.?\d+m?s\b/, `${id}: raw duration`);
      assert.doesNotMatch(css, /font-size:\s*\d/, `${id}: raw font size`);
    }
  });

  it('points hero moments to patterns and the build task names them', () => {
    assert.deepEqual(patternsFor('The stage strip: one segmented bar across the page'), ['stage-strip']);
    assert.deepEqual(patternsFor('Each KPI cell holds its figure at `3xl` mono, a 32 px sparkline and a delta chip'), ['kpi-strip']);
    assert.deepEqual(patternsFor('a scorecard in the facts column'), ['score-ring']);
    assert.deepEqual(patternsFor('The cover headline with one word in italic'), []);
    const hero = recipeDesign('ledger').heroes.board;
    assert.deepEqual(patternsFor(hero), ['stage-strip']);

    const brief = { version: 1, product: ['b2b-saas', 'data-dense'], constraints: { locale: 'en' }, stack: { fonts: [] }, screens: [{ id: 'pipeline', name: 'Pipeline', archetype: 'board' }] };
    const plan = planExplore(brief, { only: ['ledger', 'nocturne', 'harbor'] });
    const ledger = buildTasks(os.tmpdir(), '001-explore', brief, plan).find((t) => t.id === 'ledger');
    assert.match(ledger.text, /\(board\): .+ Hero moment: .+\. Patterns: stage-strip\./);
    assert.match(ledger.text, /^- Patterns: .+\/reference\/patterns\/<id>\.md /m);
  });
});

const summary = (d) => d.findings.map((f) => `${f.check} (${f.level}) ${f.file ?? ''}: ${f.detail}`).join('\n');

describe('patterns in the gate', () => {
  it('pass the static gate with every recipe', async () => {
    const { root, runId } = writePatternsRun(RECIPES, tmp);
    const report = await runGate(root, runId, { capture: false });
    assert.equal(report.directions.length, RECIPES.length);
    for (const d of report.directions) assert.deepEqual(d.findings, [], `${d.id}:\n${summary(d)}`);
  });

  const executable = findBrowser();
  it('pass the rendered gate with every recipe, in both modes and at both widths', { skip: executable ? false : 'no Chromium-based browser found', timeout: 600000 }, async () => {
    const { root, runId } = writePatternsRun(RECIPES, tmp);
    const report = await runGate(root, runId, { executable });
    assert.ok(report.browser, report.note);
    // One page stacks every pattern, so its first accent button sits screens down: that is not a screen's layout.
    const onScreen = (f) => f.check !== 'Primary action out of reach';
    for (const d of report.directions) assert.deepEqual(d.findings.filter(onScreen), [], `${d.id}:\n${summary(d)}`);
  });
});
