#!/usr/bin/env node
/**
 * The quality gate. For every direction of a run it checks token contrast,
 * the static anti-slop patterns and, with a local Chromium-based browser,
 * the rendered ones, that tokens match their declared axis positions, the
 * distance rule between the directions of an explore run and the variation
 * rule of a refine run; it saves screenshots and one contact sheet per screen
 * for the rubric in reference/gate.md, and writes .vitrina/gate/<run>/gate.json.
 *
 * Usage:
 *   node scripts/gate.mjs [run-id | run dir] [--no-capture] [--json]
 *
 * A direction passes with no block finding and every warn finding either
 * fixed or accepted with a reason in run.json. Exits 1 when any fails.
 * Node 18+, no dependencies.
 */

import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { checkAxes, checkVariation } from './axes.mjs';
import { captureDirection, findBrowser, launch } from './capture.mjs';
import { checkTokens, oklchOf } from './contrast.mjs';
import { checkDistance } from './explore.mjs';
import { latestRunId, readRun } from './serve.mjs';
import { RENDERED_CHECKS, checkDirection } from './slop-check.mjs';

const toPosix = (p) => p.split(path.sep).join('/');

/** Accepted warnings a direction may carry before it counts as the wrong direction. */
export const MAX_ACCEPTED = 2;

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

/** Warn checks accepted per direction in run.json: Map(direction → Map(check → reason)). */
export function acceptedWarnings(run) {
  const out = new Map();
  for (const d of Array.isArray(run?.directions) ? run.directions : []) {
    if (!d || typeof d !== 'object' || !Array.isArray(d.warnings)) continue;
    const map = new Map();
    for (const w of d.warnings) {
      if (typeof w?.check === 'string' && typeof w.reason === 'string' && w.reason.trim()) map.set(w.check.trim().toLowerCase(), w.reason.trim());
    }
    out.set(d.id, map);
  }
  return out;
}

/** Runs the gate on one run of a project. Options: capture (default true), executable, log. */
export async function runGate(root, runId, { capture = true, executable, log = () => {} } = {}) {
  const run = readRun(root, runId);
  if (!run) throw new Error(`No run ${runId} in ${toPosix(path.join(root, '.vitrina', 'runs'))}`);
  const runDir = path.join(root, '.vitrina', 'runs', runId);
  const runJson = readJson(path.join(runDir, 'run.json')) ?? {};
  const brief = readJson(path.join(root, '.vitrina', 'brief.json'));
  const screens = run.screens.length ? run.screens.map((s) => s.id) : null;
  const accepted = acceptedWarnings(runJson);
  const outRoot = path.join(root, '.vitrina', 'gate', runId);
  mkdirSync(outRoot, { recursive: true });

  let browser = null;
  let note = null;
  if (capture) {
    const exe = executable ?? findBrowser();
    if (!exe) note = 'No Chrome, Edge, Brave or Chromium found; rendered checks and screenshots were skipped. Set VITRINA_BROWSER to one.';
    else {
      try {
        browser = await launch(exe);
      } catch (err) {
        note = `The browser did not start (${err.message}); rendered checks and screenshots were skipped.`;
      }
    }
  } else note = 'Run with --no-capture; rendered checks and screenshots were skipped.';

  const tokensOf = new Map(run.directions.map((d) => [d.id, readJson(path.join(runDir, d.id, 'tokens.json'))]));
  const distance = run.command === 'explore'
    ? checkDistance(run.directions.map((d) => {
      const tokens = tokensOf.get(d.id);
      const accent = tokens?.modes?.light?.color?.accent;
      return { id: d.id, letter: d.letter, name: d.name, axes: tokens?.axes ?? null, accent: accent ? oklchOf(accent) : null };
    }))
    : new Map();
  const source = run.command === 'refine' && runJson.parent && runJson.from
    ? readJson(path.join(root, '.vitrina', 'runs', String(runJson.parent), String(runJson.from), 'tokens.json'))
    : null;
  const variationOf = new Map((Array.isArray(runJson.directions) ? runJson.directions : []).map((d) => [d?.id, d?.variation]));

  const directions = [];
  try {
    const page = browser ? await browser.open() : null;
    for (const d of run.directions) {
      log(`checking ${d.letter} · ${d.name}`);
      const dir = path.join(runDir, d.id);
      const findings = checkDirection(dir, { brief, screens }).findings.map((f) => ({ ...f, source: 'static' }));
      findings.push(...(distance.get(d.id) ?? []).map((f) => ({ ...f, source: 'distance' })));
      const tokens = tokensOf.get(d.id);
      if (tokens) {
        for (const f of checkTokens(tokens, d.id).failures) findings.push({ check: 'Token contrast', level: 'block', file: 'tokens.json', line: null, detail: `${f.mode}: ${f.detail}`, source: 'contrast' });
        for (const m of checkAxes(tokens)) findings.push({ check: 'Axis mismatch', level: 'block', file: 'tokens.json', line: null, detail: `${m.axis}: ${m.detail}`, source: 'axes' });
        if (run.command === 'refine') {
          const variation = variationOf.get(d.id);
          const problems = !source
            ? ["the direction it refines was not found: run.json needs parent and from, and that folder's tokens.json"]
            : !variation ? ['run.json gives this direction no variation'] : checkVariation(source, tokens, variation);
          for (const detail of problems) findings.push({ check: 'Variation rule', level: 'block', file: 'tokens.json', line: null, detail, source: 'variation' });
        }
      }
      let sheets = [];
      if (page) {
        const out = path.join(outRoot, d.id);
        rmSync(out, { recursive: true, force: true });
        try {
          const captured = await captureDirection(page, dir, out, { screens, name: `${d.letter} · ${d.name}`, mode: d.mode });
          findings.push(...captured.findings);
          sheets = captured.sheets.map((s) => toPosix(path.relative(root, s)));
        } catch (err) {
          findings.push({ check: 'Capture failed', level: 'warn', file: null, line: null, detail: err.message, source: 'rendered' });
        }
      }
      const mine = accepted.get(d.id) ?? new Map();
      for (const f of findings) if (f.level === 'warn' && mine.has(f.check.toLowerCase())) f.accepted = mine.get(f.check.toLowerCase());
      const acceptedChecks = new Set(findings.filter((f) => f.accepted).map((f) => f.check));
      if (acceptedChecks.size > MAX_ACCEPTED) findings.push({ check: 'Too many exceptions', level: 'block', file: 'run.json', line: null, detail: `${acceptedChecks.size} warnings accepted (${[...acceptedChecks].join(', ')}); at most ${MAX_ACCEPTED} per direction`, source: 'gate' });
      const blocks = findings.filter((f) => f.level === 'block').length;
      const open = findings.filter((f) => f.level === 'warn' && !f.accepted).length;
      directions.push({ id: d.id, letter: d.letter, name: d.name, status: blocks || open ? 'fail' : 'pass', blocks, openWarnings: open, findings, sheets });
    }
  } finally {
    if (browser) await browser.close();
  }

  const report = {
    version: 1,
    run: runId,
    at: new Date().toISOString(),
    browser: browser?.browser ?? null,
    notChecked: browser ? [] : RENDERED_CHECKS,
    note,
    directions,
  };
  writeFileSync(path.join(outRoot, 'gate.json'), `${JSON.stringify(report, null, 2)}\n`);
  return report;
}

function locate(arg, cwd) {
  if (arg) {
    const abs = path.resolve(cwd, arg);
    if (existsSync(abs) && statSync(abs).isDirectory() && path.basename(path.dirname(abs)) === 'runs' && path.basename(path.dirname(path.dirname(abs))) === '.vitrina') {
      return { root: path.dirname(path.dirname(path.dirname(abs))), runId: path.basename(abs) };
    }
    return { root: cwd, runId: arg };
  }
  return { root: cwd, runId: latestRunId(cwd) };
}

export async function main(args, { log = console.log, error = console.error, cwd = process.cwd() } = {}) {
  const json = args.includes('--json');
  const capture = !args.includes('--no-capture');
  const unknown = args.find((a) => a.startsWith('--') && !['--json', '--no-capture'].includes(a));
  const positional = args.filter((a) => !a.startsWith('--'));
  if (unknown || positional.length > 1) {
    error('Usage: node scripts/gate.mjs [run-id | run dir] [--no-capture] [--json]');
    return 1;
  }
  const { root, runId } = locate(positional[0], cwd);
  if (!runId) {
    error('No runs in .vitrina/runs yet.');
    return 1;
  }
  let report;
  try {
    report = await runGate(root, runId, { capture, log: json ? () => {} : (m) => log(`  ${m}`) });
  } catch (err) {
    error(err.message);
    return 1;
  }
  if (json) log(JSON.stringify(report, null, 2));
  else {
    log(`Gate ${report.run}${report.browser ? ` · ${report.browser}` : ''}`);
    if (report.note) log(`  ${report.note}`);
    for (const d of report.directions) {
      log(`${d.status === 'pass' ? 'pass' : 'FAIL'} ${d.letter} · ${d.name}: ${d.blocks} block, ${d.openWarnings} open warn`);
      for (const f of d.findings) {
        if (f.level === 'warn' && f.accepted) continue;
        log(`     ${f.level.padEnd(5)} ${f.check} · ${f.file ?? '-'}${f.line ? `:${f.line}` : ''} · ${f.detail}`);
      }
    }
    const sheets = report.directions.flatMap((d) => d.sheets);
    if (sheets.length) {
      log('Contact sheets for the rubric:');
      for (const s of sheets) log(`  ${s}`);
    }
    log(`Report: ${toPosix(path.relative(cwd, path.join(root, '.vitrina', 'gate', report.run, 'gate.json'))) || 'gate.json'}`);
  }
  return report.directions.some((d) => d.status === 'fail') ? 1 : 0;
}

function invokedDirectly() {
  if (!process.argv[1]) return false;
  const self = fileURLToPath(import.meta.url);
  const invoked = path.resolve(process.argv[1]);
  return process.platform === 'win32' ? self.toLowerCase() === invoked.toLowerCase() : self === invoked;
}

if (invokedDirectly()) {
  main(process.argv.slice(2)).then((code) => { process.exitCode = code; }, (err) => {
    console.error(err.message);
    process.exitCode = 1;
  });
}
