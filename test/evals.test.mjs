import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CONDITIONS, CRITERIA, VERSIONS, blind, checkEval, checkScores, collect, loadProjects, main, mirror, prepare, promptsFor, random, recipesHash, resultRow, score, summarizeScores, vitrinaOutput, writeHistory,
} from '../evals/run.mjs';
import { findBrowser } from '../skills/vitrina/scripts/capture.mjs';
import { scan } from '../skills/vitrina/scripts/discover.mjs';
import { cleanPreview, recipe } from './helpers/preview.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EVALS = path.join(ROOT, 'evals');
const SKILL = path.join(ROOT, 'skills', 'vitrina');

function filesIn(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? filesIn(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}

/** A throwaway evals folder with copies of the real sample projects. */
function sandbox() {
  const base = mkdtempSync(path.join(os.tmpdir(), 'vitrina-evals-'));
  cpSync(path.join(EVALS, 'projects'), path.join(base, 'projects'), { recursive: true });
  return base;
}

/** What an agent leaves behind with the skill: a brief, an explore run and direction A's previews. */
function writeVitrina(dir, briefScreens, { recipeId = 'ledger', states = ['loading', 'empty', 'error'] } = {}) {
  const runDir = path.join(dir, '.vitrina', 'runs', '001-explore');
  const tokens = recipe(recipeId);
  mkdirSync(path.join(runDir, recipeId), { recursive: true });
  writeFileSync(path.join(dir, '.vitrina', 'brief.json'), JSON.stringify({ version: 1, screens: briefScreens }));
  writeFileSync(path.join(runDir, 'run.json'), JSON.stringify({ version: 1, command: 'explore', parent: null, screens: briefScreens.map((s) => ({ id: s.id, name: s.name })), directions: [{ id: recipeId, recipe: recipeId, adaptations: [] }, { id: 'other', recipe: 'other', adaptations: [] }] }));
  writeFileSync(path.join(runDir, recipeId, 'tokens.json'), JSON.stringify(tokens));
  for (const s of briefScreens) {
    writeFileSync(path.join(runDir, recipeId, `${s.id}.html`), cleanPreview(tokens, 'default'));
    for (const v of states) writeFileSync(path.join(runDir, recipeId, `${s.id}.${v}.html`), cleanPreview(tokens, v));
  }
  return tokens;
}

const SLOP_CSS = '.header h1 { background: linear-gradient(90deg, #7c3aed, #2563eb); -webkit-background-clip: text; background-clip: text; color: transparent; }';

describe('sample projects', () => {
  const projects = loadProjects(EVALS);

  it('has the five kinds the issue asks for, each with a valid eval.json', () => {
    assert.deepEqual(projects.map((p) => p.id), ['ats', 'ecommerce', 'landing', 'mobile-web', 'saas-dashboard']);
    for (const p of projects) assert.deepEqual(checkEval(p, p.dir), [], p.id);
  });

  it('is read by discover.mjs the way eval.json expects', () => {
    for (const p of projects) {
      const found = scan(p.dir);
      assert.equal(found.stack.framework, p.expect.framework, `${p.id} framework`);
      assert.equal(found.tokens.format, p.expect.tokens, `${p.id} tokens`);
    }
  });

  it('uses real content, and nothing the test runner would pick up', () => {
    for (const p of projects) {
      for (const file of filesIn(p.dir)) {
        const rel = path.relative(p.dir, file).split(path.sep);
        assert.ok(!rel.some((x) => /^(test|tests|__tests__)$/.test(x)) && !/(^|[.\-_])test\.[cm]?[jt]sx?$/.test(rel.at(-1)), `${p.id}/${rel.join('/')} looks like a test file`);
        const text = readFileSync(file, 'utf8');
        assert.doesNotMatch(text, /\blorem\b|\bipsum\b|john doe|jane doe|\bacme\b|example\.com|\bfoo\b/i, `${p.id}/${rel.join('/')}`);
        assert.doesNotMatch(text, /\b(TODO|FIXME|TBD)\b/, `${p.id}/${rel.join('/')}`);
      }
    }
  });

  it('rejects an eval.json with gaps', () => {
    const dir = path.join(EVALS, 'projects', 'ats');
    const good = JSON.parse(readFileSync(path.join(dir, 'eval.json'), 'utf8'));
    assert.deepEqual(checkEval(good, dir), []);
    const errors = checkEval({ ...good, id: 'other', product: ['fintech'], locale: 'Spanish', screens: [{ id: 'Pipeline', name: 'x', file: 'missing.svelte' }], expect: {} }, dir);
    for (const pattern of [/id "other"/, /product/, /locale/, /2–3 entries/, /kebab-case/, /missing\.svelte/, /expect/]) assert.ok(errors.some((e) => pattern.test(e)), `${pattern} in ${errors.join(' | ')}`);
  });

  it('asks both conditions the same thing, and tells the baseline where to write', () => {
    const ats = projects.find((p) => p.id === 'ats');
    const prompts = promptsFor(ats);
    assert.ok(prompts.with.startsWith(ats.prompt) && prompts.without.startsWith(ats.prompt));
    assert.match(prompts.with, /Use vitrina\.$/);
    assert.doesNotMatch(prompts.without, /vitrina/i);
    for (const s of ats.screens) assert.ok(prompts.without.includes(`eval-out/${s.id}.html`));
    const versions = promptsFor(ats, { versions: true });
    assert.deepEqual(Object.keys(versions), VERSIONS);
    assert.equal(versions.head, prompts.with);
    assert.equal(versions.base, prompts.with);
  });
});

describe('prepare', () => {
  let base;
  before(() => { base = sandbox(); });
  after(() => rmSync(base, { recursive: true, force: true }));

  it('copies each project twice, outside the repository and without its eval.json, and writes the tasks', () => {
    const workspace = path.join(base, 'work', 'p1');
    const r = prepare(base, { label: 'p1', projects: ['ats', 'landing'], workspace, now: new Date('2026-12-07T10:00:00Z') });
    assert.deepEqual(r.projects, ['ats', 'landing']);
    for (const id of r.projects) {
      for (const c of CONDITIONS) {
        const dir = path.join(workspace, id, c);
        assert.ok(existsSync(path.join(dir, 'package.json')), `${id}/${c}`);
        assert.ok(!existsSync(path.join(dir, 'eval.json')));
      }
    }
    assert.ok(existsSync(path.join(workspace, 'ats', 'with', 'src', 'routes', 'vacantes', '[id]', 'pipeline', '+page.svelte')));
    assert.ok(!existsSync(path.join(base, 'runs', 'p1', 'ats')));
    const meta = JSON.parse(readFileSync(path.join(base, 'runs', 'p1', 'eval-run.json'), 'utf8'));
    assert.equal(meta.label, 'p1');
    assert.equal(meta.workspace, workspace.split(path.sep).join('/'));
    assert.equal(meta.created, '2026-12-07T10:00:00.000Z');
    assert.equal(meta.recipes, recipesHash(SKILL));
    assert.match(meta.recipes, /^[0-9a-f]{10}$/);
    const tasks = readFileSync(path.join(base, 'runs', 'p1', 'tasks.md'), 'utf8');
    assert.match(tasks, /## ats · Reclutia/);
    assert.ok(tasks.includes(`${meta.workspace}/ats/without`));
    assert.match(tasks, /Use vitrina\./);
    assert.match(tasks, /eval-out\/inicio\.html/);
    assert.doesNotMatch(tasks, /ecommerce/);
  });

  it('puts two versions of the skill side by side with --baseline', () => {
    const workspace = path.join(base, 'work', 'v1');
    const r = prepare(base, { label: 'v1', projects: ['ats'], workspace, baseline: 'HEAD' });
    assert.deepEqual(r.conditions, ['head', 'base']);
    for (const c of VERSIONS) {
      assert.ok(existsSync(path.join(workspace, 'ats', c, 'package.json')), c);
      assert.ok(existsSync(path.join(workspace, '_skills', c, 'vitrina', 'SKILL.md')), c);
      assert.ok(existsSync(path.join(workspace, '_skills', c, 'vitrina', 'scripts', 'explore.mjs')), c);
    }
    assert.ok(!existsSync(path.join(workspace, 'ats', 'with')));
    const meta = JSON.parse(readFileSync(path.join(base, 'runs', 'v1', 'eval-run.json'), 'utf8'));
    assert.deepEqual(meta.conditions, ['head', 'base']);
    assert.equal(meta.baseline.ref, 'HEAD');
    assert.match(meta.baseline.commit, /^[0-9a-f]{7,}$/);
    assert.match(meta.baseline.recipes, /^[0-9a-f]{10}$/);
    const tasks = readFileSync(path.join(base, 'runs', 'v1', 'tasks.md'), 'utf8');
    assert.match(tasks, /Both conditions use Vitrina/);
    assert.ok(tasks.includes(`${meta.workspace}/_skills/base/vitrina`) && tasks.includes(`${meta.workspace}/ats/head`));
    assert.equal(tasks.match(/Use vitrina\./g).length, 2);
    assert.doesNotMatch(tasks, /eval-out/);
    assert.throws(() => prepare(base, { label: 'v2', projects: ['ats'], workspace: path.join(base, 'work', 'v2'), baseline: 'no-such-ref-9f8e' }), /Unknown git ref "no-such-ref-9f8e"/);
    assert.ok(!existsSync(path.join(base, 'runs', 'v2')));
  });

  it('defaults the label to the date and commit', () => {
    const r = prepare(base, { projects: ['ats'], workspace: path.join(base, 'work', 'dated'), now: new Date('2026-01-02T00:00:00Z') });
    assert.match(r.label, /^2026-01-02-[0-9a-z]+$/);
  });

  it('refuses a label that exists, an invalid label, an unknown project and a workspace in the way', () => {
    const workspace = path.join(base, 'work', 'p2');
    assert.throws(() => prepare(base, { label: 'p1', workspace }), /exists already/);
    assert.throws(() => prepare(base, { label: 'Mi run', workspace }), /lowercase/);
    assert.throws(() => prepare(base, { label: 'p2', projects: ['crm'], workspace }), /Unknown project crm/);
    assert.throws(() => prepare(base, { label: 'p2', workspace: path.join(ROOT, 'evals', 'runs', 'copies') }), /outside the repository/);
    assert.throws(() => prepare(base, { label: 'p2', workspace: path.dirname(ROOT) }), /outside the repository/);
    assert.throws(() => prepare(base, { label: 'p2', workspace: path.join(base, 'work', 'p1') }), /not empty/);
    assert.ok(!existsSync(path.join(base, 'runs', 'p2')));
  });
});

describe('collect', () => {
  let base;
  before(() => {
    base = sandbox();
    prepare(base, { label: 'c1', projects: ['ats'], workspace: path.join(base, 'work', 'c1') });
  });
  after(() => rmSync(base, { recursive: true, force: true }));

  it('maps the agent\'s screens to the eval\'s by id, file, then route', () => {
    const dir = path.join(base, 'work', 'c1', 'ats', 'with');
    writeVitrina(dir, [
      { id: 'pipeline-candidatos', name: 'Pipeline', route: '/vacantes/[id]/pipeline' },
      { id: 'vacantes', name: 'Vacantes', route: '/vacantes' },
      { id: 'perfil', name: 'Perfil', file: 'src/routes/candidatos/[id]/+page.svelte' },
    ]);
    const project = loadProjects(base).find((p) => p.id === 'ats');
    const out = vitrinaOutput(dir, project);
    assert.equal(out.run, '001-explore');
    assert.equal(out.direction, 'ledger');
    assert.equal(out.theme, recipe('ledger').axes.theme === 'dark' ? 'dark' : 'light');
    assert.deepEqual(out.screens, { vacantes: 'vacantes', candidato: 'perfil', pipeline: 'pipeline-candidatos' });
  });

  it('returns null when the agent left no explore run', () => {
    const project = loadProjects(base).find((p) => p.id === 'ats');
    assert.equal(vitrinaOutput(path.join(base, 'work', 'c1', 'ats', 'without'), project), null);
  });

  it('checks both conditions and records what is missing', async () => {
    const out = path.join(base, 'work', 'c1', 'ats', 'without', 'eval-out');
    mkdirSync(out, { recursive: true });
    const tokens = recipe('ledger');
    writeFileSync(path.join(out, 'pipeline.html'), cleanPreview(tokens, 'default', { extraCss: SLOP_CSS }));
    writeFileSync(path.join(out, 'vacantes.html'), cleanPreview(tokens, 'default'));
    writeFileSync(path.join(out, 'vacantes.empty.html'), cleanPreview(tokens, 'empty'));
    const lines = [];
    const m = await collect(base, 'c1', { capture: false, log: (l) => lines.push(l) });
    assert.equal(m.captured, false);
    const withScreens = m.projects.ats.conditions.with.screens;
    const without = m.projects.ats.conditions.without.screens;
    assert.equal(m.projects.ats.conditions.with.direction, 'ledger');
    for (const id of ['pipeline', 'vacantes', 'candidato']) {
      assert.equal(withScreens[id].states, 3, id);
      assert.equal(withScreens[id].static.block, 0, `${id}: ${withScreens[id].static.checks}`);
      assert.equal(withScreens[id].rendered, null);
    }
    assert.match(withScreens.candidato.file, /^ats\/with\/\.vitrina\/runs\/001-explore\/ledger\/perfil\.html$/);
    assert.ok(without.pipeline.static.block > 0);
    assert.ok(without.pipeline.static.checks.includes('Gradient text'), without.pipeline.static.checks.join(', '));
    assert.equal(without.vacantes.states, 1);
    assert.deepEqual(without.candidato, { file: null });
    assert.ok(existsSync(path.join(base, 'runs', 'c1', 'metrics.json')));
    assert.equal(lines.length, 5);
  });

  it('refuses a label that was never prepared', async () => {
    await assert.rejects(collect(base, 'nope', { capture: false }), /run prepare first/);
  });
});

/** Fake captures: each file holds its own origin, so a test can check the key against the pixels. */
function fakeRun(base, label, projects, { conditions = CONDITIONS, baseline = null } = {}) {
  const runDir = path.join(base, 'runs', label);
  mkdirSync(runDir, { recursive: true });
  const [first, second] = conditions;
  writeFileSync(path.join(runDir, 'eval-run.json'), JSON.stringify({ version: 1, label, commit: 'abc1234', recipes: '0123456789', created: '2026-12-07T10:00:00.000Z', projects: Object.keys(projects), ...(conditions === CONDITIONS ? {} : { conditions, baseline }) }));
  const metrics = { version: 1, label, captured: true, browser: 'test', projects: {} };
  for (const [id, { screens, blocks = { [first]: 0, [second]: 2 }, states = { [first]: 3, [second]: 0 } }] of Object.entries(projects)) {
    const entry = { kind: id, viewport: 'desktop', conditions: {} };
    for (const c of conditions) {
      const result = { found: true, run: null, direction: null, screens: {} };
      for (const s of screens) {
        if (s.missing === c) {
          result.screens[s.id] = { file: null };
          continue;
        }
        const shots = {};
        for (const v of ['desktop', 'mobile']) {
          const rel = `captures/${id}/${c}/${s.id}.${v}.png`;
          mkdirSync(path.dirname(path.join(runDir, rel)), { recursive: true });
          writeFileSync(path.join(runDir, rel), `${c}|${id}|${s.id}|${v}`);
          shots[v] = rel;
        }
        result.screens[s.id] = { file: `${id}/${c}/${s.id}.html`, states: states[c], static: { block: blocks[c], warn: 1, checks: [] }, rendered: { block: c === first ? 0 : 1, warn: 0, checks: [] }, shots };
      }
      entry.conditions[c] = result;
    }
    metrics.projects[id] = entry;
  }
  writeFileSync(path.join(runDir, 'metrics.json'), JSON.stringify(metrics));
  return runDir;
}

const ATS = { ats: { screens: [{ id: 'pipeline' }, { id: 'vacantes' }, { id: 'candidato' }] } };
const TWO = { ...ATS, landing: { screens: [{ id: 'inicio' }, { id: 'precos' }, { id: 'cadastro', missing: 'without' }] } };

describe('blind', () => {
  let base;
  before(() => { base = sandbox(); });
  after(() => rmSync(base, { recursive: true, force: true }));

  it('pairs every screen captured in both conditions, and the key matches the images', () => {
    const runDir = fakeRun(base, 'b1', TWO);
    const r = blind(base, 'b1', { seed: 7 });
    assert.equal(r.pairs, 5);
    const key = JSON.parse(readFileSync(path.join(runDir, 'key.json'), 'utf8'));
    assert.equal(key.seed, 7);
    assert.deepEqual(Object.keys(key.pairs), ['p01', 'p02', 'p03', 'p04', 'p05']);
    assert.ok(!Object.values(key.pairs).some((k) => k.screen === 'cadastro'));
    for (const [id, k] of Object.entries(key.pairs)) {
      for (const side of ['left', 'right']) {
        for (const v of ['desktop', 'mobile']) {
          const condition = (side === 'left') === (k.left === 'with') ? 'with' : 'without';
          assert.equal(readFileSync(path.join(runDir, 'blind', id, `${side}.${v}.png`), 'utf8'), `${condition}|${k.project}|${k.screen}|${v}`);
        }
      }
    }
    const sheet = JSON.parse(readFileSync(path.join(runDir, 'blind', 'scores.json'), 'utf8'));
    assert.deepEqual(Object.keys(sheet.pairs), Object.keys(key.pairs));
    assert.deepEqual(sheet.pairs.p01.left, Object.fromEntries(CRITERIA.map((c) => [c, null])));
    assert.equal(sheet.pairs.p01.preference, null);
    assert.ok(existsSync(path.join(runDir, 'blind', 'JUDGE.md')));
  });

  it('gives the judge nothing that names a condition', () => {
    const blindDir = path.join(base, 'runs', 'b1', 'blind');
    const files = filesIn(blindDir).map((f) => path.relative(blindDir, f));
    assert.ok(!files.includes('key.json'));
    for (const f of files) assert.doesNotMatch(f, /with|vitrina|baseline/i);
    for (const f of ['index.html', 'scores.json']) assert.doesNotMatch(readFileSync(path.join(blindDir, f), 'utf8'), /\bwith(out)?\b|vitrina|baseline/i, f);
  });

  it('shuffles the same way for the same seed', () => {
    fakeRun(base, 'b2', TWO);
    const order = (label, seed) => {
      blind(base, label, { seed, force: true });
      return JSON.stringify(JSON.parse(readFileSync(path.join(base, 'runs', label, 'key.json'), 'utf8')).pairs);
    };
    const first = order('b2', 42);
    assert.equal(order('b2', 42), first);
    assert.ok([1, 2, 3, 4, 5].some((seed) => order('b2', seed) !== first));
    const rand = random(3);
    const values = Array.from({ length: 100 }, rand);
    assert.ok(values.every((x) => x >= 0 && x < 1));
    assert.deepEqual(Array.from({ length: 100 }, random(3)), values);
  });

  it('keeps a sheet with scores unless forced', () => {
    const file = path.join(base, 'runs', 'b1', 'blind', 'scores.json');
    blind(base, 'b1', { seed: 8 });
    const sheet = JSON.parse(readFileSync(file, 'utf8'));
    sheet.pairs.p02.preference = 'left';
    writeFileSync(file, JSON.stringify(sheet));
    assert.throws(() => blind(base, 'b1', { seed: 9 }), /--force/);
    blind(base, 'b1', { seed: 9, force: true });
    assert.equal(JSON.parse(readFileSync(file, 'utf8')).pairs.p02.preference, null);
  });

  it('needs screenshots', () => {
    const runDir = fakeRun(base, 'b3', ATS);
    const metrics = JSON.parse(readFileSync(path.join(runDir, 'metrics.json'), 'utf8'));
    writeFileSync(path.join(runDir, 'metrics.json'), JSON.stringify({ ...metrics, captured: false }));
    assert.throws(() => blind(base, 'b3', { seed: 1 }), /without screenshots/);
  });

  it('mirrors the pairs with their sides swapped, under the same ids', () => {
    const runDir = fakeRun(base, 'b4', TWO);
    assert.throws(() => mirror(base, 'b4'), /run blind first/);
    blind(base, 'b4', { seed: 7 });
    const r = mirror(base, 'b4');
    assert.equal(r.pairs, 5);
    const mirrorDir = path.join(runDir, 'blind-mirror');
    const first = JSON.parse(readFileSync(path.join(runDir, 'blind', 'scores.json'), 'utf8'));
    const sheet = JSON.parse(readFileSync(path.join(mirrorDir, 'scores.json'), 'utf8'));
    assert.deepEqual(Object.keys(sheet.pairs), Object.keys(first.pairs));
    for (const [id, p] of Object.entries(sheet.pairs)) {
      assert.equal(p.context, first.pairs[id].context);
      assert.equal(p.preference, null);
      for (const [side, from] of [['left', 'right'], ['right', 'left']]) {
        for (const v of ['desktop', 'mobile']) {
          assert.equal(readFileSync(path.join(mirrorDir, id, `${side}.${v}.png`), 'utf8'), readFileSync(path.join(runDir, 'blind', id, `${from}.${v}.png`), 'utf8'));
        }
      }
    }
    assert.ok(existsSync(path.join(mirrorDir, 'JUDGE.md')));
    for (const f of ['index.html', 'scores.json']) assert.doesNotMatch(readFileSync(path.join(mirrorDir, f), 'utf8'), /\bwith(out)?\b|vitrina|baseline/i, f);
  });

  it('keeps a mirror sheet with scores unless forced, and drops it when the pairs are shuffled again', () => {
    const file = path.join(base, 'runs', 'b4', 'blind-mirror', 'scores.json');
    const sheet = JSON.parse(readFileSync(file, 'utf8'));
    sheet.pairs.p01.left.focal = true;
    writeFileSync(file, JSON.stringify(sheet));
    assert.throws(() => mirror(base, 'b4'), /--force/);
    mirror(base, 'b4', { force: true });
    assert.equal(JSON.parse(readFileSync(file, 'utf8')).pairs.p01.left.focal, null);
    blind(base, 'b4', { seed: 8, force: true });
    assert.ok(!existsSync(path.dirname(file)));
  });
});

describe('score', () => {
  let base;
  before(() => {
    base = sandbox();
    mkdirSync(path.join(base, 'results'), { recursive: true });
    cpSync(path.join(EVALS, 'results', 'README.md'), path.join(base, 'results', 'README.md'));
  });
  after(() => rmSync(base, { recursive: true, force: true }));

  /** Fills the sheet: Vitrina (or head) preferred in pairs 1–2, the other side in 3, a tie in 4. */
  function judge(label, first = 'with') {
    const runDir = path.join(base, 'runs', label);
    const key = JSON.parse(readFileSync(path.join(runDir, 'key.json'), 'utf8')).pairs;
    const file = path.join(runDir, 'blind', 'scores.json');
    const sheet = JSON.parse(readFileSync(file, 'utf8'));
    sheet.judge = 'AH';
    Object.keys(sheet.pairs).forEach((id, i) => {
      const withSide = key[id].left === first ? 'left' : 'right';
      const other = withSide === 'left' ? 'right' : 'left';
      const p = sheet.pairs[id];
      for (const c of CRITERIA) {
        p[withSide][c] = !(i === 0 && c === 'fidelity');
        p[other][c] = c === 'focal' && i < 2;
      }
      p.preference = [withSide, withSide, other, 'tie'][i];
    });
    writeFileSync(file, JSON.stringify(sheet));
    return file;
  }

  it('unblinds the sheet and computes the win rate, rubric and automated measures', () => {
    fakeRun(base, 's1', { ats: { screens: [{ id: 'pipeline' }, { id: 'vacantes' }, { id: 'candidato' }, { id: 'extra', missing: 'without' }] }, landing: { screens: [{ id: 'inicio' }] } });
    blind(base, 's1', { seed: 5 });
    judge('s1');
    const r = score(base, 's1');
    assert.equal(r.pairs, 4);
    assert.equal(r.judge, 'AH');
    assert.deepEqual(r.preference, { with: 2, without: 1, tie: 1, winRate: 0.625 });
    assert.equal(r.rubric.with.overall, 0.969);
    assert.equal(r.rubric.with.fidelity, 0.75);
    assert.equal(r.rubric.with.composition, 1);
    assert.equal(r.rubric.without.focal, 0.5);
    assert.equal(r.rubric.without.overall, 0.063);
    assert.equal(r.mirrored, false);
    assert.equal(r.agreement, null);
    assert.equal(r.position.tie, 1);
    assert.equal(r.position.left + r.position.right, 3);
    assert.deepEqual(r.conditions, ['with', 'without']);
    assert.equal(r.baseline, null);
    assert.deepEqual(r.automated.with, { screens: 5, missing: 0, blockPerScreen: 0, warnPerScreen: 1, renderedBlockPerScreen: 0, statesCoverage: 1 });
    assert.deepEqual(r.automated.without, { screens: 4, missing: 1, blockPerScreen: 2, warnPerScreen: 1, renderedBlockPerScreen: 1, statesCoverage: 0 });
    assert.equal(Object.values(r.projects).reduce((s, p) => s + p.pairs, 0), 4);
    assert.ok(existsSync(path.join(base, 'results', 's1.json')));
  });

  it('records one row per label in results/README.md', () => {
    score(base, 's1');
    const text = readFileSync(path.join(base, 'results', 'README.md'), 'utf8');
    assert.equal(text.split('\n').filter((l) => l.startsWith('| s1 |')).length, 1);
    assert.match(text, /\| s1 \| abc1234 \| 0123456789 \| no skill \| AH \| 4 \| 63% \| – \| 97% \| 6% \| 0 \| 2 \| 100% \| 0% \|/);
    assert.match(text, /^# Eval results/);
    fakeRun(base, 's0', ATS);
    const meta = path.join(base, 'runs', 's0', 'eval-run.json');
    writeFileSync(meta, JSON.stringify({ ...JSON.parse(readFileSync(meta, 'utf8')), created: '2026-11-01T00:00:00.000Z' }));
    blind(base, 's0', { seed: 1 });
    judge('s0');
    score(base, 's0');
    const rows = readFileSync(path.join(base, 'results', 'README.md'), 'utf8').split('\n').filter((l) => /^\| s\d \|/.test(l));
    assert.deepEqual(rows.map((l) => l.slice(0, 5)), ['| s0 ', '| s1 ']);
    assert.equal(writeHistory(path.join(base, 'results')), 2);
  });

  it('scores two versions of the skill against each other', () => {
    fakeRun(base, 'h1', ATS, { conditions: VERSIONS, baseline: { ref: '57201d4', commit: '57201d4', recipes: 'fedcba9876' } });
    blind(base, 'h1', { seed: 3 });
    const key = JSON.parse(readFileSync(path.join(base, 'runs', 'h1', 'key.json'), 'utf8')).pairs;
    assert.ok(Object.values(key).every((k) => VERSIONS.includes(k.left)));
    judge('h1', 'head');
    const r = score(base, 'h1');
    assert.deepEqual(r.conditions, VERSIONS);
    assert.deepEqual(r.preference, { head: 2, base: 1, tie: 0, winRate: 0.667 });
    assert.equal(r.rubric.base.focal, 0.667);
    assert.deepEqual(Object.keys(r.automated), VERSIONS);
    const text = readFileSync(path.join(base, 'results', 'README.md'), 'utf8');
    assert.match(text, /\| h1 \| abc1234 \| 0123456789 \| 57201d4 \(fedcba9876\) \| AH \| 3 \| 67% \|/);
  });

  /** Fills the mirror sheet: picks[i] is the condition chosen in pair i; the first condition passes every criterion. */
  function judgeMirror(label, picks, judgeName = 'AH') {
    const runDir = path.join(base, 'runs', label);
    const key = JSON.parse(readFileSync(path.join(runDir, 'key.json'), 'utf8')).pairs;
    const file = path.join(runDir, 'blind-mirror', 'scores.json');
    const sheet = JSON.parse(readFileSync(file, 'utf8'));
    sheet.judge = judgeName;
    Object.keys(sheet.pairs).forEach((id, i) => {
      const withSide = key[id].left === 'with' ? 'right' : 'left';
      const other = withSide === 'left' ? 'right' : 'left';
      const p = sheet.pairs[id];
      for (const c of CRITERIA) {
        p[withSide][c] = true;
        p[other][c] = false;
      }
      p.preference = picks[i] === 'tie' ? 'tie' : picks[i] === 'with' ? withSide : other;
    });
    writeFileSync(file, JSON.stringify(sheet));
  }

  it('counts a pair for a condition only when both orders pick it', () => {
    fakeRun(base, 'm1', ATS);
    blind(base, 'm1', { seed: 4 });
    judge('m1');
    mirror(base, 'm1');
    assert.throws(() => score(base, 'm1'), /blind-mirror\/scores\.json is not complete/);
    // blind: with, with, without. Mirror: with (agrees), without (splits), without (agrees).
    judgeMirror('m1', ['with', 'without', 'without'], 'model');
    const r = score(base, 'm1');
    assert.equal(r.mirrored, true);
    assert.equal(r.agreement, 0.667);
    assert.deepEqual(r.preference, { with: 1, without: 1, tie: 1, winRate: 0.5 });
    assert.equal(r.position.left + r.position.right + r.position.tie, 6);
    assert.equal(r.judge, 'AH + model');
    assert.equal(r.rubric.with.overall, 0.979);
    assert.equal(r.rubric.without.focal, 0.333);
    assert.equal(r.projects.ats.rubric.without, 0.042);
    const text = readFileSync(path.join(base, 'results', 'README.md'), 'utf8');
    assert.match(text, /\| m1 \| abc1234 \| 0123456789 \| no skill \| AH \+ model \| 3 \| 50% \| 67% \| 98% \| 4% \|/);
  });

  it('refuses a mirror sheet whose pairs differ from the first pass', () => {
    const file = path.join(base, 'runs', 'm1', 'blind-mirror', 'scores.json');
    const sheet = JSON.parse(readFileSync(file, 'utf8'));
    delete sheet.pairs.p03;
    writeFileSync(file, JSON.stringify(sheet));
    assert.throws(() => score(base, 'm1'), /does not have the pairs/);
  });

  it('refuses a sheet with gaps', () => {
    fakeRun(base, 's2', ATS);
    blind(base, 's2', { seed: 2 });
    const file = judge('s2');
    const sheet = JSON.parse(readFileSync(file, 'utf8'));
    sheet.pairs.p01.left.rhythm = null;
    sheet.pairs.p03.preference = 'both';
    writeFileSync(file, JSON.stringify(sheet));
    assert.throws(() => score(base, 's2'), (err) => /p01 left: rhythm/.test(err.message) && /p03: preference/.test(err.message));
    assert.ok(!existsSync(path.join(base, 'results', 's2.json')));
    assert.deepEqual(checkScores({ pairs: {} }), ['no pairs']);
  });

  it('refuses pairs that are not in the key', () => {
    const sheet = { judge: 'x', pairs: { p09: { left: Object.fromEntries(CRITERIA.map((c) => [c, true])), right: Object.fromEntries(CRITERIA.map((c) => [c, false])), preference: 'left' } } };
    assert.throws(() => summarizeScores({ sheet, key: { pairs: {} }, metrics: { projects: {} }, meta: {} }), /not in the key/);
  });

  it('writes dashes for measures it could not take', () => {
    const row = resultRow({ label: 'x', commit: 'c', recipes: 'r', judge: 'a|b', pairs: 1, preference: { winRate: 1 }, rubric: { with: { overall: 1 }, without: { overall: 0 } }, automated: { with: { blockPerScreen: null, statesCoverage: null }, without: { blockPerScreen: 0, statesCoverage: 0 } } });
    assert.equal(row, '| x | c | r | no skill | a/b | 1 | 100% | – | 100% | 0% | – | 0 | – | 0% |');
    assert.match(resultRow({ label: 'x', commit: 'c', recipes: 'r', judge: 'a', pairs: 2, agreement: 0.5, preference: { winRate: 0.75 }, rubric: { with: { overall: 1 }, without: { overall: 0 } }, automated: { with: {}, without: {} } }), /\| 75% \| 50% \|/);
  });
});

describe('command line', () => {
  it('lists the projects and rejects bad input', async () => {
    const out = [];
    const err = [];
    const io = { log: (l) => out.push(l), error: (l) => err.push(l) };
    assert.equal(await main(['list'], io), 0);
    assert.equal(out.length, 5);
    assert.match(out[0], /^ats\s+Applicant tracking system · Reclutia · es-MX/);
    assert.equal(await main(['score'], io), 1);
    assert.match(err.at(-1), /score needs a label/);
    assert.equal(await main(['blind', 'x', '--seed', 'abc'], io), 1);
    assert.equal(await main(['blind', 'x', '--mirror', '--seed', '1'], io), 1);
    assert.match(err.at(-1), /takes no --seed/);
    assert.equal(await main(['score', 'x', '--mirror'], io), 1);
    assert.match(err.at(-1), /--mirror goes with blind/);
    assert.equal(await main(['nope'], io), 1);
    assert.equal(await main(['prepare', '--label'], io), 1);
    assert.match(err.at(-1), /--label needs a value/);
  });
});

const executable = findBrowser();

describe('collect in a browser', { skip: executable ? false : 'no Chromium-based browser found' }, () => {
  let base;
  before(() => {
    base = sandbox();
    prepare(base, { label: 'r1', projects: ['ats'], workspace: path.join(base, 'work', 'r1') });
    const runDir = path.join(base, 'work', 'r1', 'ats');
    writeVitrina(path.join(runDir, 'with'), [{ id: 'pipeline', name: 'Pipeline' }, { id: 'vacantes', name: 'Vacantes' }], { states: [] });
    const out = path.join(runDir, 'without', 'eval-out');
    mkdirSync(out, { recursive: true });
    writeFileSync(path.join(out, 'pipeline.html'), cleanPreview(recipe('ledger'), 'default', { extraCss: SLOP_CSS }));
  });
  after(() => rmSync(base, { recursive: true, force: true }));

  it('captures both viewports of each screen and builds blind pairs from them', async () => {
    const m = await collect(base, 'r1', { executable });
    assert.equal(m.captured, true);
    const runDir = path.join(base, 'runs', 'r1');
    for (const [c, id] of [['with', 'pipeline'], ['with', 'vacantes'], ['without', 'pipeline']]) {
      const screen = m.projects.ats.conditions[c].screens[id];
      assert.ok(screen.rendered, `${c} ${id}`);
      for (const v of ['desktop', 'mobile']) {
        const png = readFileSync(path.join(runDir, screen.shots[v]));
        assert.equal(png.subarray(1, 4).toString(), 'PNG');
        assert.ok(statSync(path.join(runDir, screen.shots[v])).size > 1000);
      }
    }
    assert.equal(m.projects.ats.conditions.without.screens.vacantes.file, null);
    assert.equal(blind(base, 'r1', { seed: 1 }).pairs, 1);
  });
});
