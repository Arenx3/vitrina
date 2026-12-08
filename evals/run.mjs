#!/usr/bin/env node
/**
 * Blind comparison of Vitrina against a baseline agent (evals/README.md).
 *
 *   node evals/run.mjs list                               the sample projects
 *   node evals/run.mjs prepare [--label <l>] [--projects a,b] [--workspace <dir>]
 *                                                         copies each project twice, outside the repo, and writes tasks.md
 *   node evals/run.mjs collect <label> [--no-capture]     finds each screen, checks it, takes screenshots
 *   node evals/run.mjs blind <label> [--seed <n>] [--force]
 *                                                         shuffles the screenshots into anonymous pairs
 *   node evals/run.mjs score <label>                      unblinds the judge's scores, records the result
 *
 * Node 18+, no dependencies. Uses the skill's own scripts for checks and captures.
 */

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { findBrowser, judgeProbe, launch } from '../skills/vitrina/scripts/capture.mjs';
import { productTags } from '../skills/vitrina/scripts/discover.mjs';
import { checkPreview, loadPreview } from '../skills/vitrina/scripts/slop-check.mjs';

const EVALS = path.dirname(fileURLToPath(import.meta.url));
export const CONDITIONS = ['with', 'without'];
export const CRITERIA = ['focal', 'hierarchy', 'rhythm', 'alignment', 'fidelity'];
export const STATES = ['loading', 'empty', 'error'];
const VIEWPORTS = ['desktop', 'mobile'];
const LABEL = /^[a-z0-9][a-z0-9.-]{0,63}$/;
const toPosix = (p) => p.split(path.sep).join('/');

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

const writeJson = (file, value) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
};

export const pathsFor = (base = EVALS) => ({
  base,
  projects: path.join(base, 'projects'),
  runs: path.join(base, 'runs'),
  results: path.join(base, 'results'),
  skill: path.resolve(EVALS, '..', 'skills', 'vitrina'),
});

// ---------------------------------------------------------------------------
// Sample projects
// ---------------------------------------------------------------------------

/** Problems with one project's eval.json, as readable strings. */
export function checkEval(e, dir) {
  const errors = [];
  const tags = productTags();
  if (!e || typeof e !== 'object') return ['eval.json is missing or not JSON'];
  if (e.id !== path.basename(dir)) errors.push(`id "${e.id}" must match the folder name "${path.basename(dir)}"`);
  for (const key of ['name', 'kind', 'prompt']) if (typeof e[key] !== 'string' || !e[key].trim()) errors.push(`${key} is required`);
  if (!Array.isArray(e.product) || !e.product.length || e.product.some((t) => !tags.includes(t))) errors.push(`product must list tags from directions.md: ${tags.join(', ')}`);
  if (typeof e.locale !== 'string' || !/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(e.locale)) errors.push('locale must be a BCP 47 tag');
  if (e.viewport !== undefined && !VIEWPORTS.includes(e.viewport)) errors.push('viewport is desktop or mobile');
  if (!Array.isArray(e.screens) || e.screens.length < 2 || e.screens.length > 3) errors.push('screens must have 2–3 entries');
  for (const s of e.screens ?? []) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(s?.id ?? '')) errors.push(`screen id "${s?.id}" must be kebab-case`);
    if (!s?.name) errors.push(`screen ${s?.id} needs a name`);
    if (!s?.file || !existsSync(path.join(dir, s.file))) errors.push(`screen ${s?.id}: file ${s?.file} does not exist`);
  }
  if (typeof e.expect?.framework !== 'string' || typeof e.expect?.tokens !== 'string') errors.push('expect needs framework and tokens, as discover.mjs reports them');
  return errors;
}

/** Every sample project with its eval.json. Throws when one is invalid. */
export function loadProjects(base = EVALS) {
  const { projects } = pathsFor(base);
  return readdirSync(projects, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => {
      const dir = path.join(projects, d.name);
      const e = readJson(path.join(dir, 'eval.json'));
      const errors = checkEval(e, dir);
      if (errors.length) throw new Error(`evals/projects/${d.name}: ${errors.join('; ')}`);
      return { ...e, dir };
    })
    .sort((a, b) => (a.id < b.id ? -1 : 1));
}

// ---------------------------------------------------------------------------
// prepare
// ---------------------------------------------------------------------------

function copyTree(from, to, skip = new Set()) {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue;
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) copyTree(src, dst);
    else if (entry.isFile()) copyFileSync(src, dst);
  }
}

function gitCommit(base) {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: base, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return 'unknown';
  }
}

/** A short hash of every recipe, so results can be grouped by the library they were run with. */
export function recipesHash(skill) {
  const dir = path.join(skill, 'reference', 'directions');
  const hash = createHash('sha256');
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.md')).sort()) hash.update(f).update(readFileSync(path.join(dir, f)));
  return hash.digest('hex').slice(0, 10);
}

export function outputSentence(project) {
  const list = project.screens.map((s) => `eval-out/${s.id}.html (${s.name})`).join(', ');
  return `Show the redesign as standalone HTML pages with their CSS, one per screen: ${list}. Use the project's real content.`;
}

/** The prompt each condition gets, word for word. */
export function promptsFor(project) {
  return {
    with: `${project.prompt}\n\nUse vitrina.`,
    without: `${project.prompt}\n\n${outputSentence(project)}`,
  };
}

function tasksMarkdown(label, projects, workspace) {
  const lines = [`# Eval ${label}`, '', 'Run every task in a new agent session, in the folder it names, with nothing else open. Use the same agent and model for both conditions. Answer any question with the default the agent proposes.', ''];
  for (const p of projects) {
    const prompts = promptsFor(p);
    lines.push(`## ${p.id} · ${p.name} (${p.kind})`, '');
    lines.push('### With Vitrina', '', `Folder: \`${toPosix(path.join(workspace, p.id, 'with'))}\``, '', 'Install the skill for this session (`npx skills add Arenx3/vitrina`, or the local checkout), then send:', '', ...prompts.with.split('\n').map((l) => `> ${l}`), '', 'Stop when the gallery opens. The eval reads direction A of the explore run.', '');
    lines.push('### Without (baseline)', '', `Folder: \`${toPosix(path.join(workspace, p.id, 'without'))}\``, '', 'Make sure no design skill is installed for this session, then send:', '', ...prompts.without.split('\n').map((l) => `> ${l}`), '');
  }
  lines.push('## Then', '', `\`node evals/run.mjs collect ${label}\`, \`node evals/run.mjs blind ${label}\`, give \`blind/\` to the judge (\`evals/judge.md\`), and \`node evals/run.mjs score ${label}\`.`, '');
  return lines.join('\n');
}

const inside = (child, parent) => {
  const rel = path.relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
};

/**
 * Copies each project into <workspace>/<id>/with and /without and writes the tasks to runs/<label>.
 * The copies live outside this repository so neither agent finds the skill or its notes up the tree.
 */
export function prepare(base, { label = null, projects: only = null, workspace = null, now = new Date() } = {}) {
  const paths = pathsFor(base);
  const commit = gitCommit(EVALS);
  const id = label ?? `${now.toISOString().slice(0, 10)}-${commit}`;
  if (!LABEL.test(id)) throw new Error(`Label "${id}" must be lowercase letters, digits, dots and dashes.`);
  const runDir = path.join(paths.runs, id);
  if (existsSync(runDir)) throw new Error(`runs/${id} exists already: pick another --label.`);
  const copies = path.resolve(workspace ?? path.join(os.tmpdir(), 'vitrina-evals', id));
  const repo = path.resolve(EVALS, '..');
  if (inside(copies, repo) || inside(repo, copies)) throw new Error(`The workspace ${toPosix(copies)} must be outside the repository, or the agents would find the skill in it.`);
  if (existsSync(copies) && readdirSync(copies).length) throw new Error(`The workspace ${toPosix(copies)} is not empty: pass another --workspace.`);
  let projects = loadProjects(base);
  if (only) {
    const unknown = only.filter((p) => !projects.some((x) => x.id === p));
    if (unknown.length) throw new Error(`Unknown project ${unknown.join(', ')}: ${projects.map((p) => p.id).join(', ')}`);
    projects = projects.filter((p) => only.includes(p.id));
  }
  for (const p of projects) for (const c of CONDITIONS) copyTree(p.dir, path.join(copies, p.id, c), new Set(['eval.json']));
  writeJson(path.join(runDir, 'eval-run.json'), { version: 1, label: id, commit, recipes: recipesHash(paths.skill), created: now.toISOString(), workspace: toPosix(copies), projects: projects.map((p) => p.id) });
  writeFileSync(path.join(runDir, 'tasks.md'), tasksMarkdown(id, projects, copies));
  return { label: id, runDir, workspace: copies, projects: projects.map((p) => p.id) };
}

// ---------------------------------------------------------------------------
// collect
// ---------------------------------------------------------------------------

/** Where the "with" condition left each screen: direction A of the latest explore run. */
export function vitrinaOutput(dir, project) {
  const runs = path.join(dir, '.vitrina', 'runs');
  const ids = existsSync(runs) ? readdirSync(runs).filter((r) => /^\d{3}-explore$/.test(r)).sort() : [];
  const runId = ids.at(-1);
  if (!runId) return null;
  const run = readJson(path.join(runs, runId, 'run.json'));
  const direction = run?.directions?.[0]?.id;
  if (!direction) return null;
  const folder = path.join(runs, runId, direction);
  const tokens = readJson(path.join(folder, 'tokens.json'));
  const brief = readJson(path.join(dir, '.vitrina', 'brief.json'));
  // The agent names its own screens: match by id, then by source file, then by route, then by position.
  const inRun = new Set((run.screens ?? []).map((s) => s.id));
  const chosen = (brief?.screens ?? []).filter((b) => inRun.has(b.id));
  const pool = chosen.length ? chosen : (run.screens ?? []);
  const norm = (f) => (f ? toPosix(String(f)).replace(/^\.?\//, '') : null);
  const skip = new Set(['src', 'app', 'pages', 'routes']);
  const segments = (s) => s.file.split('/').filter((x) => !/^[([]|^\+?page\.|^index\./.test(x)).map((x) => x.replace(/\.[a-z]+$/, '').toLowerCase()).filter((x) => !skip.has(x));
  const used = new Set();
  const screens = {};
  const passes = [
    (s, b) => b.id === s.id,
    (s, b) => norm(b.file) === norm(s.file),
    (s, b) => b.route && segments(s).some((x) => b.route.toLowerCase().split('/').includes(x)),
    () => true,
  ];
  for (const test of passes) {
    for (const s of project.screens) {
      if (screens[s.id]) continue;
      const match = pool.find((b) => !used.has(b.id) && test(s, b));
      if (match) {
        used.add(match.id);
        screens[s.id] = match.id;
      }
    }
  }
  return { run: runId, direction, folder, theme: tokens?.axes?.theme === 'dark' ? 'dark' : 'light', screens };
}

/** The default file and state files of one screen in one condition, or null. */
export function locate(dir, project, condition) {
  if (condition === 'without') {
    const folder = path.join(dir, 'eval-out');
    return { folder, theme: null, run: null, direction: null, files: Object.fromEntries(project.screens.map((s) => [s.id, s.id])) };
  }
  const out = vitrinaOutput(dir, project);
  if (!out) return null;
  return { folder: out.folder, theme: out.theme, run: out.run, direction: out.direction, files: out.screens };
}

const summarize = (findings) => ({
  block: findings.filter((f) => f.level === 'block').length,
  warn: findings.filter((f) => f.level === 'warn').length,
  checks: [...new Set(findings.map((f) => f.check))].sort(),
});

/** Checks and captures every screen of every project in both conditions. Writes metrics.json. */
export async function collect(base, label, { capture = true, executable = findBrowser(), log = () => {} } = {}) {
  const paths = pathsFor(base);
  const runDir = path.join(paths.runs, label);
  const meta = readJson(path.join(runDir, 'eval-run.json'));
  if (!meta) throw new Error(`No eval run "${label}": run prepare first.`);
  const workspace = path.resolve(meta.workspace);
  if (!existsSync(workspace)) throw new Error(`The copies for "${label}" are gone from ${meta.workspace}.`);
  const projects = loadProjects(base).filter((p) => meta.projects.includes(p.id));
  const shots = capture && executable ? await launch(executable) : null;
  const page = shots ? await shots.open() : null;
  const metrics = { version: 1, label, captured: Boolean(page), browser: shots?.browser ?? null, projects: {} };
  try {
    for (const p of projects) {
      const entry = { kind: p.kind, viewport: p.viewport ?? 'desktop', conditions: {} };
      for (const condition of CONDITIONS) {
        const dir = path.join(workspace, p.id, condition);
        const where = locate(dir, p, condition);
        const result = { found: false, run: where?.run ?? null, direction: where?.direction ?? null, screens: {} };
        for (const s of p.screens) {
          const name = where?.files[s.id];
          const file = name ? path.join(where.folder, `${name}.html`) : null;
          if (!file || !existsSync(file)) {
            result.screens[s.id] = { file: null };
            continue;
          }
          result.found = true;
          const states = STATES.filter((v) => existsSync(path.join(where.folder, `${name}.${v}.html`)));
          const context = { variant: 'default', brief: { constraints: { locale: p.locale } }, marketing: p.product.includes('marketing') };
          const screen = { file: toPosix(path.relative(workspace, file)), states: states.length, static: summarize(checkPreview(loadPreview(file), context)), rendered: null, shots: null };
          if (page) {
            const findings = [];
            screen.shots = {};
            for (const viewport of VIEWPORTS) {
              const out = path.join(runDir, 'captures', p.id, condition, `${s.id}.${viewport}.png`);
              await page.load(file, { theme: where.theme, viewport });
              await page.screenshot(out);
              findings.push(...judgeProbe(await page.probe(), { file: path.basename(file), viewport, theme: where.theme ?? 'light' }));
              screen.shots[viewport] = toPosix(path.relative(runDir, out));
            }
            screen.rendered = summarize(findings);
          }
          result.screens[s.id] = screen;
          log(`  ${p.id} · ${condition} · ${s.id}: ${screen.static.block} block, ${screen.static.warn} warn${screen.rendered ? `, rendered ${screen.rendered.block} block` : ''}, ${states.length}/3 states`);
        }
        entry.conditions[condition] = result;
      }
      metrics.projects[p.id] = entry;
    }
  } finally {
    await page?.close();
    await shots?.close();
  }
  writeJson(path.join(runDir, 'metrics.json'), metrics);
  return metrics;
}

// ---------------------------------------------------------------------------
// blind
// ---------------------------------------------------------------------------

/** A small seeded generator, so the same seed gives the same pairs. */
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function viewerHtml(label, pairs) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const rows = pairs.map((p) => `<section id="${p.id}">
  <h2>${p.id} · ${esc(p.context)}</h2>
  <div class="pair">${['left', 'right'].map((side) => `
    <figure><figcaption>${side === 'left' ? 'Left' : 'Right'}</figcaption>
      <img src="${p.id}/${side}.desktop.png" alt="${side} design, desktop" width="720" height="450">
      <img src="${p.id}/${side}.mobile.png" alt="${side} design, mobile" width="195" height="422">
    </figure>`).join('')}
  </div>
</section>`).join('\n');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Blind pairs · ${esc(label)}</title>
<style>
body { margin: 0; padding: 24px; font: 14px/20px system-ui, sans-serif; background: #f4f4f5; color: #18181b; }
h1 { font-size: 20px; margin: 0 0 8px; }
section { margin: 32px 0; }
h2 { font-size: 16px; margin: 0 0 12px; }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
figure { margin: 0; display: flex; gap: 12px; align-items: flex-start; flex-wrap: wrap; }
figcaption { width: 100%; font-weight: 600; }
img { border: 1px solid #d4d4d8; background: #fff; height: auto; max-width: 100%; }
</style>
</head>
<body>
<h1>Blind pairs · ${esc(label)}</h1>
<p>Score each side in scores.json following JUDGE.md. Left and right are assigned at random for every pair.</p>
${rows}
</body>
</html>
`;
}

/** Builds blind/ with anonymous pairs, a viewer and a score sheet; the key stays outside it. */
export function blind(base, label, { seed = Date.now() % 2147483647, force = false } = {}) {
  const paths = pathsFor(base);
  const runDir = path.join(paths.runs, label);
  const metrics = readJson(path.join(runDir, 'metrics.json'));
  if (!metrics) throw new Error(`No metrics for "${label}": run collect first.`);
  if (!metrics.captured) throw new Error('collect ran without screenshots: run it again with a browser (VITRINA_BROWSER) to build blind pairs.');
  const blindDir = path.join(runDir, 'blind');
  const existing = readJson(path.join(blindDir, 'scores.json'));
  if (existing && !force && Object.values(existing.pairs ?? {}).some((p) => p.preference !== null || CRITERIA.some((c) => p.left?.[c] !== null || p.right?.[c] !== null))) {
    throw new Error('blind/scores.json already has scores: pass --force to shuffle again and lose them.');
  }
  const candidates = [];
  const projects = loadProjects(base);
  for (const [id, entry] of Object.entries(metrics.projects)) {
    const project = projects.find((p) => p.id === id);
    if (!project) continue;
    for (const s of project.screens) {
      const a = entry.conditions.with?.screens[s.id];
      const b = entry.conditions.without?.screens[s.id];
      if (a?.shots && b?.shots) candidates.push({ project: id, screen: s.id, context: `${entry.kind} · ${s.name}` });
    }
  }
  if (!candidates.length) throw new Error('No screen was captured in both conditions.');
  const rand = random(seed);
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  rmSync(blindDir, { recursive: true, force: true });
  const key = {};
  const sheet = { version: 1, label, judge: '', criteria: CRITERIA, pairs: {} };
  const pairs = candidates.map((c, i) => {
    const id = `p${String(i + 1).padStart(2, '0')}`;
    const left = rand() < 0.5 ? 'with' : 'without';
    const right = left === 'with' ? 'without' : 'with';
    for (const [side, condition] of [['left', left], ['right', right]]) {
      const shots = metrics.projects[c.project].conditions[condition].screens[c.screen].shots;
      for (const viewport of VIEWPORTS) {
        const to = path.join(blindDir, id, `${side}.${viewport}.png`);
        mkdirSync(path.dirname(to), { recursive: true });
        copyFileSync(path.join(runDir, shots[viewport]), to);
      }
    }
    key[id] = { project: c.project, screen: c.screen, left };
    const blank = Object.fromEntries(CRITERIA.map((k) => [k, null]));
    sheet.pairs[id] = { context: c.context, left: { ...blank }, right: { ...blank }, preference: null, note: '' };
    return { id, context: c.context };
  });
  writeJson(path.join(blindDir, 'scores.json'), sheet);
  writeFileSync(path.join(blindDir, 'index.html'), viewerHtml(label, pairs));
  copyFileSync(path.join(EVALS, 'judge.md'), path.join(blindDir, 'JUDGE.md'));
  writeJson(path.join(runDir, 'key.json'), { version: 1, seed, pairs: key });
  return { blindDir, pairs: pairs.length, seed };
}

// ---------------------------------------------------------------------------
// score
// ---------------------------------------------------------------------------

/** What is missing or invalid in a score sheet. */
export function checkScores(sheet) {
  const errors = [];
  for (const [id, p] of Object.entries(sheet?.pairs ?? {})) {
    for (const side of ['left', 'right']) {
      const missing = CRITERIA.filter((c) => typeof p[side]?.[c] !== 'boolean');
      if (missing.length) errors.push(`${id} ${side}: ${missing.join(', ')}`);
    }
    if (!['left', 'right', 'tie'].includes(p.preference)) errors.push(`${id}: preference must be left, right or tie`);
  }
  if (!Object.keys(sheet?.pairs ?? {}).length) errors.push('no pairs');
  return errors;
}

const rate = (n, d) => (d ? Math.round((n / d) * 1000) / 1000 : null);

/** Joins the scores with the key and the automated metrics into one result. */
export function summarizeScores({ sheet, key, metrics, meta }) {
  const errors = checkScores(sheet);
  if (errors.length) throw new Error(`The score sheet is not complete:\n  ${errors.join('\n  ')}`);
  const unknown = Object.keys(sheet.pairs).filter((id) => !key.pairs[id]);
  if (unknown.length) throw new Error(`Pairs not in the key: ${unknown.join(', ')}. Was blind run again after the sheet was copied?`);
  const tally = () => ({ wins: 0, losses: 0, ties: 0, passes: Object.fromEntries(CRITERIA.map((c) => [c, 0])), pairs: 0 });
  const overall = tally();
  const otherSide = { left: 'right', right: 'left' };
  const byProject = {};
  const rubric = { with: Object.fromEntries(CRITERIA.map((c) => [c, 0])), without: Object.fromEntries(CRITERIA.map((c) => [c, 0])) };
  for (const [id, p] of Object.entries(sheet.pairs)) {
    const k = key.pairs[id];
    const withSide = k.left === 'with' ? 'left' : 'right';
    const t = (byProject[k.project] ??= { ...tally(), passesWithout: Object.fromEntries(CRITERIA.map((c) => [c, 0])) });
    for (const target of [overall, t]) {
      target.pairs++;
      if (p.preference === 'tie') target.ties++;
      else if (p.preference === withSide) target.wins++;
      else target.losses++;
    }
    for (const c of CRITERIA) {
      if (p[withSide][c]) { rubric.with[c]++; t.passes[c]++; }
      if (p[otherSide[withSide]][c]) { rubric.without[c]++; t.passesWithout[c]++; }
    }
  }
  const n = overall.pairs;
  const rubricRates = (counts, pairs) => ({ ...Object.fromEntries(CRITERIA.map((c) => [c, rate(counts[c], pairs)])), overall: rate(CRITERIA.reduce((s, c) => s + counts[c], 0), pairs * CRITERIA.length) });

  const automated = {};
  for (const condition of CONDITIONS) {
    const screens = Object.values(metrics.projects).flatMap((e) => Object.values(e.conditions[condition]?.screens ?? {})).filter((s) => s.file);
    const expected = Object.values(metrics.projects).reduce((s, e) => s + Object.keys(e.conditions[condition]?.screens ?? {}).length, 0);
    const sum = (f) => screens.reduce((s, x) => s + f(x), 0);
    const rendered = screens.filter((s) => s.rendered);
    automated[condition] = {
      screens: screens.length,
      missing: expected - screens.length,
      blockPerScreen: rate(sum((s) => s.static.block), screens.length),
      warnPerScreen: rate(sum((s) => s.static.warn), screens.length),
      renderedBlockPerScreen: rendered.length ? rate(rendered.reduce((s, x) => s + x.rendered.block, 0), rendered.length) : null,
      statesCoverage: rate(sum((s) => s.states), screens.length * STATES.length),
    };
  }

  return {
    version: 1,
    label: meta.label,
    commit: meta.commit,
    recipes: meta.recipes,
    created: meta.created,
    judge: String(sheet.judge ?? '').trim() || 'unnamed',
    pairs: n,
    preference: { with: overall.wins, without: overall.losses, tie: overall.ties, winRate: rate(overall.wins + overall.ties / 2, n) },
    rubric: { with: rubricRates(rubric.with, n), without: rubricRates(rubric.without, n) },
    automated,
    projects: Object.fromEntries(Object.entries(byProject).sort().map(([id, t]) => [id, {
      pairs: t.pairs,
      preference: { with: t.wins, without: t.losses, tie: t.ties, winRate: rate(t.wins + t.ties / 2, t.pairs) },
      rubric: { with: rubricRates(t.passes, t.pairs).overall, without: rubricRates(t.passesWithout, t.pairs).overall },
    }])),
  };
}

const pct = (x) => (x === null || x === undefined ? '–' : `${Math.round(x * 100)}%`);
const num = (x) => (x === null || x === undefined ? '–' : String(x));

const TABLE_HEAD = [
  '| Label | Commit | Recipes | Judge | Pairs | Win rate | Rubric with | Rubric without | Blocks/screen with | Blocks/screen without | States with | States without |',
  '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
];

export function resultRow(r) {
  return `| ${r.label} | ${r.commit} | ${r.recipes} | ${r.judge.replace(/\|/g, '/')} | ${r.pairs} | ${pct(r.preference.winRate)} | ${pct(r.rubric.with.overall)} | ${pct(r.rubric.without.overall)} | ${num(r.automated.with.blockPerScreen)} | ${num(r.automated.without.blockPerScreen)} | ${pct(r.automated.with.statesCoverage)} | ${pct(r.automated.without.statesCoverage)} |`;
}

/** Rewrites the history table in results/README.md from every result file, oldest first. */
export function writeHistory(resultsDir) {
  const results = existsSync(resultsDir) ? readdirSync(resultsDir).filter((f) => f.endsWith('.json')).map((f) => readJson(path.join(resultsDir, f))).filter(Boolean) : [];
  results.sort((a, b) => (a.created < b.created ? -1 : a.created > b.created ? 1 : a.label < b.label ? -1 : 1));
  const readme = path.join(resultsDir, 'README.md');
  const text = existsSync(readme) ? readFileSync(readme, 'utf8') : '# Eval results\n';
  const table = [...TABLE_HEAD, ...results.map(resultRow)].join('\n');
  const start = '<!-- results:start -->';
  const end = '<!-- results:end -->';
  const block = `${start}\n${table}\n${end}`;
  const next = text.includes(start) && text.includes(end) ? text.replace(new RegExp(`${start}[\\s\\S]*?${end}`), block) : `${text.trimEnd()}\n\n${block}\n`;
  mkdirSync(resultsDir, { recursive: true });
  writeFileSync(readme, next);
  return results.length;
}

/** Unblinds the judge's sheet and records the result in results/<label>.json and the history table. */
export function score(base, label) {
  const paths = pathsFor(base);
  const runDir = path.join(paths.runs, label);
  const meta = readJson(path.join(runDir, 'eval-run.json'));
  const metrics = readJson(path.join(runDir, 'metrics.json'));
  const key = readJson(path.join(runDir, 'key.json'));
  const sheet = readJson(path.join(runDir, 'blind', 'scores.json'));
  if (!meta || !metrics || !key || !sheet) throw new Error(`"${label}" is missing ${[!meta && 'eval-run.json', !metrics && 'metrics.json', !key && 'key.json', !sheet && 'blind/scores.json'].filter(Boolean).join(', ')}: run prepare, collect and blind first.`);
  const result = summarizeScores({ sheet, key, metrics, meta });
  writeJson(path.join(paths.results, `${label}.json`), result);
  writeHistory(paths.results);
  return result;
}

// ---------------------------------------------------------------------------
// Command line
// ---------------------------------------------------------------------------

const USAGE = `Usage:
  node evals/run.mjs list
  node evals/run.mjs prepare [--label <label>] [--projects a,b] [--workspace <dir>]
  node evals/run.mjs collect <label> [--no-capture]
  node evals/run.mjs blind <label> [--seed <n>] [--force]
  node evals/run.mjs score <label>`;

function parseArgs(args) {
  const [command, ...rest] = args;
  const opts = { command, label: null, projects: null, workspace: null, capture: true, seed: null, force: false };
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === '--no-capture') opts.capture = false;
    else if (a === '--force') opts.force = true;
    else if (a === '--label' || a === '--projects' || a === '--seed' || a === '--workspace') {
      const value = rest[i + 1];
      if (value === undefined || value.startsWith('--')) return { error: `${a} needs a value` };
      i++;
      if (a === '--label') opts.label = value;
      else if (a === '--workspace') opts.workspace = value;
      else if (a === '--projects') opts.projects = value.split(',').map((s) => s.trim()).filter(Boolean);
      else if (!/^\d+$/.test(value)) return { error: '--seed takes a whole number' };
      else opts.seed = Number(value);
    } else if (a.startsWith('--')) return { error: `Unknown option ${a}` };
    else if (!opts.label && command !== 'prepare') opts.label = a;
    else return { error: `Unexpected argument ${a}` };
  }
  if (!['list', 'prepare', 'collect', 'blind', 'score'].includes(command)) return { error: command ? `Unknown command ${command}` : 'No command' };
  if (['collect', 'blind', 'score'].includes(command) && !opts.label) return { error: `${command} needs a label` };
  return opts;
}

export async function main(args, { log = console.log, error = console.error, base = EVALS } = {}) {
  const opts = parseArgs(args);
  if (opts.error) {
    error(`${opts.error}\n${USAGE}`);
    return 1;
  }
  try {
    if (opts.command === 'list') {
      for (const p of loadProjects(base)) log(`${p.id.padEnd(16)} ${p.kind} · ${p.name} · ${p.locale} · ${p.screens.map((s) => s.id).join(', ')}`);
    } else if (opts.command === 'prepare') {
      const r = prepare(base, { label: opts.label, projects: opts.projects, workspace: opts.workspace });
      log(`Prepared ${r.label}: ${r.projects.length} project${r.projects.length === 1 ? '' : 's'}, two copies each, in ${toPosix(r.workspace)}.`);
      log(`Tasks: ${toPosix(path.relative(process.cwd(), path.join(r.runDir, 'tasks.md')))}`);
    } else if (opts.command === 'collect') {
      const m = await collect(base, opts.label, { capture: opts.capture, log });
      const missing = Object.entries(m.projects).flatMap(([id, e]) => CONDITIONS.filter((c) => !e.conditions[c].found).map((c) => `${id} · ${c}`));
      log(`Collected ${opts.label}${m.captured ? ` with screenshots (${m.browser})` : ', checks only (no screenshots)'}.`);
      if (missing.length) log(`No output found for: ${missing.join(', ')}.`);
    } else if (opts.command === 'blind') {
      const r = blind(base, opts.label, { seed: opts.seed ?? undefined, force: opts.force });
      log(`${r.pairs} blind pairs in ${toPosix(path.relative(process.cwd(), r.blindDir))} (seed ${r.seed}). Give that folder, and nothing else, to the judge.`);
    } else {
      const r = score(base, opts.label);
      log(`${r.label}: Vitrina preferred in ${r.preference.with} of ${r.pairs} pairs, baseline in ${r.preference.without}, ${r.preference.tie} ties (win rate ${pct(r.preference.winRate)}).`);
      log(`Rubric: ${pct(r.rubric.with.overall)} with, ${pct(r.rubric.without.overall)} without. Recorded in evals/results/${r.label}.json.`);
    }
    return 0;
  } catch (err) {
    error(err.message);
    return 1;
  }
}

function invokedDirectly() {
  if (!process.argv[1]) return false;
  const self = fileURLToPath(import.meta.url);
  const invoked = path.resolve(process.argv[1]);
  return process.platform === 'win32' ? self.toLowerCase() === invoked.toLowerCase() : self === invoked;
}

if (invokedDirectly()) process.exitCode = await main(process.argv.slice(2));
