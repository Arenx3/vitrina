import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { findBrowser } from '../skills/vitrina/scripts/capture.mjs';
import { acceptedWarnings, runGate } from '../skills/vitrina/scripts/gate.mjs';
import { RENDERED_CHECKS } from '../skills/vitrina/scripts/slop-check.mjs';
import { cleanPreview, recipe, writeRun } from './helpers/preview.mjs';

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'vitrina', 'scripts', 'gate.mjs');

let sandbox;
let counter = 0;
before(() => { sandbox = mkdtempSync(path.join(os.tmpdir(), 'vitrina-gate-')); });
after(() => rmSync(sandbox, { recursive: true, force: true }));

/** A fresh project with one run of the given recipes. */
function project(ids, options) {
  const root = path.join(sandbox, `p${++counter}`);
  const run = writeRun(root, '001-explore', ids, options);
  return { root, run };
}
const byId = (report, id) => report.directions.find((d) => d.id === id);
const gate = (args, cwd) => spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' });

describe('acceptedWarnings', () => {
  it('maps each direction to its accepted checks, ignoring entries without a reason', () => {
    const accepted = acceptedWarnings({
      directions: [
        { id: 'pop', warnings: [{ check: ' Hype copy ', reason: 'The client\'s tagline, approved in the brief.' }, { check: 'Card soup', reason: '  ' }, { check: 'Glow' }, 'Stripe cards', null] },
        { id: 'ledger' },
        null,
      ],
    });
    assert.deepEqual([...accepted.keys()], ['pop']);
    assert.deepEqual([...accepted.get('pop')], [['hype copy', 'The client\'s tagline, approved in the brief.']]);
    assert.deepEqual(acceptedWarnings(null), new Map());
  });
});

describe('runGate without a browser', () => {
  it('passes clean directions and records what it did not check', async () => {
    const { root } = project(['ledger', 'pop', 'console']);
    const report = await runGate(root, '001-explore', { capture: false });
    assert.deepEqual(report.directions.map((d) => [d.id, d.status, d.findings.length]), [['ledger', 'pass', 0], ['pop', 'pass', 0], ['console', 'pass', 0]]);
    assert.equal(report.browser, null);
    assert.deepEqual(report.notChecked, RENDERED_CHECKS);
    assert.match(report.note, /--no-capture/);
    const saved = JSON.parse(readFileSync(path.join(root, '.vitrina', 'gate', '001-explore', 'gate.json'), 'utf8'));
    assert.deepEqual(saved.directions, report.directions);
  });

  it('fails on an open warning and passes once it is accepted with a reason', async () => {
    const { root, run } = project(['ledger']);
    writeFileSync(path.join(run, 'ledger', 'pipeline.empty.html'), cleanPreview(recipe('ledger'), 'empty', { body: '<p>Unlock seamless hiring</p>' }));
    let report = await runGate(root, '001-explore', { capture: false });
    assert.deepEqual([byId(report, 'ledger').status, byId(report, 'ledger').blocks, byId(report, 'ledger').openWarnings], ['fail', 0, 1]);
    const runJson = JSON.parse(readFileSync(path.join(run, 'run.json'), 'utf8'));
    runJson.directions[0].warnings = [{ check: 'Hype copy', reason: 'The product\'s own tagline.' }];
    writeFileSync(path.join(run, 'run.json'), JSON.stringify(runJson));
    report = await runGate(root, '001-explore', { capture: false });
    const ledger = byId(report, 'ledger');
    assert.equal(ledger.status, 'pass');
    assert.equal(ledger.findings[0].accepted, 'The product\'s own tagline.');
  });

  it('never waives a block, even when run.json lists it', async () => {
    const { root, run } = project(['ledger'], { warnings: { ledger: [{ check: 'Placeholder text', reason: 'Filler for now.' }] } });
    writeFileSync(path.join(run, 'ledger', 'pipeline.html'), cleanPreview(recipe('ledger'), 'default', { body: '<p>Lorem ipsum dolor</p>' }));
    const ledger = byId(await runGate(root, '001-explore', { capture: false }), 'ledger');
    assert.deepEqual([ledger.status, ledger.blocks], ['fail', 1]);
    assert.equal(ledger.findings[0].accepted, undefined);
  });

  it('blocks a direction that accepts more than two warnings', async () => {
    const reason = 'Copy from the client\'s approved deck.';
    const warnings = { ledger: ['Hype copy', 'Generic greeting', 'Invented metrics'].map((check) => ({ check, reason })) };
    const { root, run } = project(['ledger'], { warnings });
    writeFileSync(path.join(run, 'ledger', 'pipeline.empty.html'), cleanPreview(recipe('ledger'), 'empty', { body: '<h2>Welcome back, Alex</h2><p>Unlock seamless hiring</p><p class="kpi">10x</p>' }));
    const ledger = byId(await runGate(root, '001-explore', { capture: false }), 'ledger');
    assert.equal(ledger.openWarnings, 0);
    assert.deepEqual([ledger.status, ledger.blocks], ['fail', 1]);
    assert.match(ledger.findings.at(-1).detail, /^3 warnings accepted .*; at most 2 per direction$/);
  });

  it('turns token contrast failures into blocks', async () => {
    const { root, run } = project(['ledger']);
    const tokens = recipe('ledger');
    tokens.modes.light.color['text-muted'] = 'oklch(0.8 0 0)';
    writeFileSync(path.join(run, 'ledger', 'tokens.json'), JSON.stringify(tokens));
    const ledger = byId(await runGate(root, '001-explore', { capture: false }), 'ledger');
    const contrast = ledger.findings.filter((f) => f.check === 'Token contrast');
    assert.ok(contrast.length >= 1);
    assert.ok(contrast.every((f) => f.level === 'block' && f.source === 'contrast' && f.detail.startsWith('light: ')));
    assert.equal(ledger.status, 'fail');
  });

  it('notes a browser that does not start and goes on with the static checks', async () => {
    const { root } = project(['ledger']);
    const report = await runGate(root, '001-explore', { executable: process.execPath });
    assert.match(report.note, /did not start/);
    assert.deepEqual(report.notChecked, RENDERED_CHECKS);
    assert.equal(byId(report, 'ledger').status, 'pass');
  });

  it('rejects an unknown run', async () => {
    const { root } = project(['ledger']);
    await assert.rejects(runGate(root, '009-refine', { capture: false }), /No run 009-refine/);
  });
});

describe('command line', () => {
  it('gates the latest run from the project folder, or the run given', () => {
    const { root, run } = project(['ledger', 'pop']);
    let r = gate(['--no-capture'], root);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /^Gate 001-explore$/m);
    assert.match(r.stdout, /^pass A · .+: 0 block, 0 open warn$/m);
    assert.match(r.stdout, /Report: \.vitrina\/gate\/001-explore\/gate\.json/);
    r = gate([run, '--no-capture', '--json'], sandbox);
    assert.equal(r.status, 0);
    assert.deepEqual(JSON.parse(r.stdout).directions.map((d) => d.status), ['pass', 'pass']);
  });

  it('exits 1 on a failing direction, bad arguments or no runs', () => {
    const { root, run } = project(['pop']);
    writeFileSync(path.join(run, 'pop', 'pipeline.html'), cleanPreview(recipe('pop'), 'default', { body: '<button type="button">🚀 Publicar</button>' }));
    let r = gate(['--no-capture'], root);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /^FAIL A · .+: 1 block, 0 open warn$/m);
    assert.match(r.stdout, /block Emoji as icons · pipeline\.html:\d+/);
    r = gate(['--fast'], root);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /Usage/);
    const empty = path.join(sandbox, 'empty');
    mkdirSync(empty);
    r = gate([], empty);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /No runs/);
  });
});

const executable = findBrowser();

describe('runGate in a browser', { skip: executable ? false : 'no Chromium-based browser found' }, () => {
  it('captures every direction and passes clean previews', async () => {
    const { root } = project(['ledger', 'nocturne']);
    const report = await runGate(root, '001-explore', { executable });
    assert.ok(report.browser);
    assert.deepEqual(report.notChecked, []);
    assert.equal(report.note, null);
    for (const d of report.directions) {
      assert.deepEqual(d.findings, [], d.id);
      assert.equal(d.status, 'pass');
      assert.deepEqual(d.sheets, [`.vitrina/gate/001-explore/${d.id}/sheet-pipeline.png`]);
      assert.ok(existsSync(path.join(root, d.sheets[0])));
    }
  });
});
