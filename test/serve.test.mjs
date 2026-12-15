import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  briefLocale,
  diffSnapshots,
  galleryUrl,
  findRunningServer,
  describeChoice,
  injectTheme,
  listRuns,
  listening,
  readRun,
  resolveInside,
  snapshot,
  startServer,
  parseArgs,
  validateChoice,
  writeJsonAtomic,
} from '../skills/vitrina/scripts/serve.mjs';

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'vitrina', 'scripts', 'serve.mjs');

let sandbox;
let counter = 0;
before(() => { sandbox = mkdtempSync(path.join(os.tmpdir(), 'vitrina-serve-')); });
after(() => rmSync(sandbox, { recursive: true, force: true }));

function project(files) {
  const dir = path.join(sandbox, String(++counter));
  for (const [rel, content] of Object.entries(files)) {
    const file = path.join(dir, rel);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, typeof content === 'string' ? content : JSON.stringify(content));
  }
  return dir;
}

const html = (title, attrs = '') => `<!DOCTYPE html>\n<html lang="es-MX"${attrs}>\n<head><title>${title}</title></head>\n<body><h1>${title}</h1></body>\n</html>\n`;
const tokens = (id, name, theme = 'light-neutral') => ({
  id,
  name,
  axes: { theme, density: 'compact', typography: 'single-sans', depth: 'borders', expressiveness: 'restrained' },
  signature: `${name} signature`,
});

/** Two runs: an explore run with three directions and an unfinished refine run. */
function sampleProject() {
  return project({
    '.vitrina/brief.json': { screens: [{ id: 'pipeline', name: 'Pipeline' }, { id: 'candidate', name: 'Candidate profile' }] },
    '.vitrina/runs/001-explore/run.json': { version: 1, command: 'explore', parent: null, directions: [{ id: 'nocturne' }, { id: 'ledger' }] },
    '.vitrina/runs/001-explore/ledger/tokens.json': tokens('ledger', 'Ledger'),
    '.vitrina/runs/001-explore/ledger/pipeline.html': html('Ledger pipeline'),
    '.vitrina/runs/001-explore/ledger/pipeline.loading.html': html('Ledger loading'),
    '.vitrina/runs/001-explore/ledger/pipeline.empty.html': html('Ledger empty'),
    '.vitrina/runs/001-explore/ledger/candidate.html': html('Ledger candidate'),
    '.vitrina/runs/001-explore/ledger/notes.html': html('Not a screen of the brief'),
    '.vitrina/runs/001-explore/nocturne/tokens.json': tokens('nocturne', 'Nocturne', 'dark'),
    '.vitrina/runs/001-explore/nocturne/pipeline.html': html('Nocturne pipeline', ' data-theme="dark"'),
    '.vitrina/runs/001-explore/pop/pipeline.html': html('Pop pipeline'),
    '.vitrina/runs/001-explore/captures/readme.txt': 'not a direction',
    '.vitrina/runs/001-explore/.hidden.html': html('hidden'),
    '.vitrina/runs/002-refine/ledger/tokens.json': tokens('ledger', 'Ledger'),
    'secret.txt': 'outside the runs folder',
  });
}

function call(port, { method = 'GET', path: target = '/', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path: target, method, headers }, (res) => {
      let text = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { text += chunk; });
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(text); } catch { /* not JSON */ }
        resolve({ status: res.statusCode, headers: res.headers, text, json });
      });
    });
    req.on('error', reject);
    req.end(body);
  });
}

const postChoice = (port, payload, headers = {}) => call(port, {
  method: 'POST',
  path: '/api/choice',
  headers: { 'Content-Type': 'application/json', ...headers },
  body: typeof payload === 'string' ? payload : JSON.stringify(payload),
});

function runCli(args, { timeout = 15000 } = {}) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [script, ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    const timer = setTimeout(() => child.kill(), timeout);
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
  });
}

describe('runs', () => {
  let root;
  before(() => { root = sampleProject(); });

  it('lists runs in order with their command and direction count', () => {
    assert.deepEqual(listRuns(root).map((r) => [r.id, r.command, r.directions, r.choice]), [
      ['001-explore', 'explore', 3, null],
      ['002-refine', 'refine', 1, null],
    ]);
  });

  it('orders directions as run.json lists them, then the rest, and letters them', () => {
    const run = readRun(root, '001-explore');
    assert.deepEqual(run.directions.map((d) => [d.letter, d.id, d.name]), [['A', 'nocturne', 'Nocturne'], ['B', 'ledger', 'Ledger'], ['C', 'pop', 'Pop']]);
  });

  it('reads names, axes, signature and the designed mode from tokens.json', () => {
    const [nocturne, ledger] = readRun(root, '001-explore').directions;
    assert.equal(nocturne.mode, 'dark');
    assert.equal(ledger.mode, 'light');
    assert.equal(ledger.axes.density, 'compact');
    assert.equal(ledger.signature, 'Ledger signature');
  });

  it('maps preview files to screens and state variants', () => {
    const ledger = readRun(root, '001-explore').directions.find((d) => d.id === 'ledger');
    assert.deepEqual(ledger.files.pipeline, { default: 'pipeline.html', loading: 'pipeline.loading.html', empty: 'pipeline.empty.html' });
    assert.deepEqual(ledger.files.candidate, { default: 'candidate.html' });
  });

  it('takes screens from the brief, then adds screens found only in files', () => {
    assert.deepEqual(readRun(root, '001-explore').screens, [
      { id: 'pipeline', name: 'Pipeline' },
      { id: 'candidate', name: 'Candidate profile' },
      { id: 'notes', name: 'Notes' },
    ]);
  });

  it('ignores folders without previews or tokens', () => {
    assert.ok(!readRun(root, '001-explore').directions.some((d) => d.id === 'captures'));
  });

  it('returns null for unknown or unsafe run ids', () => {
    assert.equal(readRun(root, '009-missing'), null);
    assert.equal(readRun(root, '../secret.txt'), null);
    assert.equal(readRun(root, '..'), null);
  });
});

describe('validateChoice', () => {
  let root;
  before(() => { root = sampleProject(); });
  const valid = { run: '001-explore', direction: 'ledger', action: 'refine', notes: '  Calmer accent, keep the mono figures  ', context: { screen: 'pipeline', state: 'loading', theme: 'dark', viewport: 'mobile' } };

  it('accepts a pick and records the letter, name and context', () => {
    const { choice } = validateChoice(root, valid);
    assert.equal(choice.version, 1);
    assert.equal(choice.letter, 'B');
    assert.equal(choice.name, 'Ledger');
    assert.equal(choice.notes, 'Calmer accent, keep the mono figures');
    assert.deepEqual(choice.context, valid.context);
    assert.ok(!Number.isNaN(Date.parse(choice.at)));
  });

  const rejections = {
    'not an object': [],
    'an unknown run': { ...valid, run: '009-missing' },
    'an unknown direction': { ...valid, direction: 'marquee' },
    'an unknown action': { ...valid, action: 'apply' },
    'notes that are too long': { ...valid, notes: 'x'.repeat(2001) },
    'notes that are not text': { ...valid, notes: 42 },
    'an unknown screen': { ...valid, context: { screen: 'billing' } },
    'an unknown state': { ...valid, context: { state: 'partial' } },
    'an unknown theme': { ...valid, context: { theme: 'sepia' } },
    'an unknown viewport': { ...valid, context: { viewport: 'tablet' } },
  };
  for (const [name, input] of Object.entries(rejections)) {
    it(`rejects ${name}`, () => assert.ok(validateChoice(root, input).error));
  }
});

describe('injectTheme', () => {
  it('sets dark on the html element', () => {
    assert.match(injectTheme(html('x'), 'dark'), /<html data-theme="dark" lang="es-MX">/);
  });

  it('removes an existing mode for light and replaces it for dark', () => {
    const dark = html('x', ' data-theme="dark"');
    assert.doesNotMatch(injectTheme(dark, 'light'), /data-theme/);
    assert.equal(injectTheme(dark, 'dark').match(/data-theme/g).length, 1);
    assert.doesNotMatch(injectTheme("<html data-theme='light' lang=en>", 'light'), /data-theme/);
  });

  it('adds an html element after the doctype when there is none', () => {
    assert.equal(injectTheme('<!DOCTYPE html><p>hi</p>', 'dark'), '<!DOCTYPE html><html data-theme="dark"><p>hi</p>');
    assert.equal(injectTheme('<p>hi</p>', 'light'), '<p>hi</p>');
  });
});

describe('resolveInside', () => {
  let base;
  before(() => {
    const root = sampleProject();
    base = path.join(root, '.vitrina', 'runs');
  });

  it('resolves files inside the base', () => {
    assert.ok(resolveInside(base, '001-explore/ledger/pipeline.html'));
  });

  it('refuses traversal, dotfiles, folders, missing files and odd separators', () => {
    for (const rel of ['../secret.txt', '001-explore/../../secret.txt', '001-explore/.hidden.html', '001-explore/ledger', '001-explore/ledger/nope.html', '001-explore\\ledger\\pipeline.html', 'C:/Windows/win.ini', '', '001-explore//ledger/pipeline.html']) {
      assert.equal(resolveInside(base, rel), null, rel);
    }
  });
});

describe('diffSnapshots', () => {
  it('reports added, changed and removed files with their run', () => {
    const before = new Map([['001-explore/', 'dir'], ['001-explore/a/x.html', '1:10'], ['001-explore/a/y.html', '1:10']]);
    const after = new Map([['001-explore/', 'dir'], ['001-explore/a/x.html', '2:12'], ['001-explore/a/z.html', '1:5']]);
    const { changes, runsChanged } = diffSnapshots(before, after);
    assert.equal(runsChanged, false);
    assert.deepEqual(changes.sort((a, b) => a.path.localeCompare(b.path)), [
      { run: '001-explore', path: 'a/x.html', kind: 'changed' },
      { run: '001-explore', path: 'a/y.html', kind: 'removed' },
      { run: '001-explore', path: 'a/z.html', kind: 'added' },
    ]);
  });

  it('flags a new run', () => {
    assert.equal(diffSnapshots(new Map([['001-explore/', 'dir']]), new Map([['001-explore/', 'dir'], ['002-refine/', 'dir']])).runsChanged, true);
  });

  it('snapshots skip dotfiles', () => {
    const root = sampleProject();
    const snap = snapshot(path.join(root, '.vitrina', 'runs'));
    assert.ok(snap.has('001-explore/ledger/pipeline.html'));
    assert.ok(![...snap.keys()].some((k) => k.includes('.hidden')));
  });
});

describe('server', () => {
  let root;
  let gallery;
  before(async () => {
    root = sampleProject();
    gallery = await startServer({ root, port: 0, idleMinutes: 0, quiet: true });
  });
  after(() => gallery.close());

  it('listens on 127.0.0.1 and records itself in .vitrina/server.json', async () => {
    assert.match(gallery.url, /^http:\/\/127\.0\.0\.1:\d+\/$/);
    const info = JSON.parse(readFileSync(path.join(root, '.vitrina', 'server.json'), 'utf8'));
    assert.equal(info.port, gallery.port);
    assert.equal((await findRunningServer(root))?.port, gallery.port);
  });

  it('serves the gallery with a strict content security policy', async () => {
    const page = await call(gallery.port);
    assert.equal(page.status, 200);
    assert.match(page.headers['content-type'], /text\/html/);
    assert.match(page.headers['content-security-policy'], /default-src 'self'/);
    assert.match(page.text, /gallery\.js/);
    const js = await call(gallery.port, { path: '/gallery/gallery.js' });
    assert.equal(js.status, 200);
    assert.match(js.headers['content-type'], /text\/javascript/);
  });

  it('serves previews and sets the requested mode', async () => {
    const plain = await call(gallery.port, { path: '/runs/001-explore/ledger/pipeline.html' });
    assert.equal(plain.status, 200);
    assert.equal(plain.headers['cache-control'], 'no-store');
    assert.match((await call(gallery.port, { path: '/runs/001-explore/ledger/pipeline.html?theme=dark' })).text, /<html data-theme="dark"/);
    assert.doesNotMatch((await call(gallery.port, { path: '/runs/001-explore/nocturne/pipeline.html?theme=light' })).text, /data-theme/);
  });

  it('refuses paths outside the runs and gallery folders', async () => {
    for (const target of ['/runs/..%2f..%2fsecret.txt', '/runs/%2e%2e/%2e%2e/secret.txt', '/gallery/%2e%2e/scripts/serve.mjs', '/runs/001-explore/.hidden.html', '/runs/001-explore/ledger/tokens.json/../../../secret.txt', '/secret.txt']) {
      assert.equal((await call(gallery.port, { path: target })).status, 404, target);
    }
  });

  it('refuses foreign Host headers', async () => {
    assert.equal((await call(gallery.port, { headers: { Host: 'attacker.example' } })).status, 403);
    assert.equal((await call(gallery.port, { headers: { Host: `localhost:${gallery.port}` } })).status, 200);
  });

  it('answers the run API', async () => {
    const runs = await call(gallery.port, { path: '/api/runs' });
    assert.equal(runs.json.latest, '002-refine');
    assert.equal(runs.json.lang, null, 'no brief, no language');
    writeFileSync(path.join(root, '.vitrina', 'brief.json'), JSON.stringify({ constraints: { locale: 'es-MX' } }));
    assert.equal((await call(gallery.port, { path: '/api/runs' })).json.lang, 'es-MX', 'the brief\'s locale');
    rmSync(path.join(root, '.vitrina', 'brief.json'));
    const run = await call(gallery.port, { path: '/api/runs/001-explore' });
    assert.equal(run.json.directions.length, 3);
    assert.equal((await call(gallery.port, { path: '/api/runs/009-missing' })).status, 404);
  });

  it('writes choice.json for a valid pick', async () => {
    const res = await postChoice(gallery.port, { run: '001-explore', direction: 'nocturne', action: 'choose', notes: 'Ship it', context: { screen: 'pipeline' } }, { Origin: `http://127.0.0.1:${gallery.port}` });
    assert.equal(res.status, 200);
    const saved = JSON.parse(readFileSync(path.join(root, '.vitrina', 'runs', '001-explore', 'choice.json'), 'utf8'));
    assert.deepEqual([saved.direction, saved.letter, saved.action, saved.notes], ['nocturne', 'A', 'choose', 'Ship it']);
    assert.deepEqual(listRuns(root)[0].choice, { direction: 'nocturne', action: 'choose' });
  });

  it('refuses picks from other origins, other content types, bad JSON, bad values and large bodies', async () => {
    const pick = { run: '001-explore', direction: 'ledger', action: 'refine' };
    assert.equal((await postChoice(gallery.port, pick, { Origin: 'https://attacker.example' })).status, 403);
    assert.equal((await postChoice(gallery.port, pick, { Origin: 'null' })).status, 403);
    assert.equal((await postChoice(gallery.port, pick, { 'Content-Type': 'text/plain' })).status, 415);
    assert.equal((await postChoice(gallery.port, '{"run":')).status, 400);
    assert.equal((await postChoice(gallery.port, { ...pick, action: 'delete' })).status, 400);
    assert.equal((await postChoice(gallery.port, { ...pick, notes: 'x'.repeat(20000) })).status, 413);
  });

  it('says when an agent is listening for the run, and answers a pick with it', async () => {
    const marker = path.join(root, '.vitrina', 'waiting.json');
    try {
      assert.equal((await call(gallery.port, { path: '/api/runs/001-explore' })).json.listening, false);
      writeFileSync(marker, JSON.stringify({ run: '001-explore', pid: process.pid }));
      const run = (await call(gallery.port, { path: '/api/runs/001-explore' })).json;
      assert.deepEqual([run.listening, run.heard], [true, false]);
      assert.equal((await call(gallery.port, { path: '/api/runs/002-refine' })).json.listening, false, 'only the run it waits on');
      const res = await postChoice(gallery.port, { run: '001-explore', direction: 'ledger', action: 'refine' });
      assert.equal(res.json.listening, true);
      writeFileSync(marker, JSON.stringify({ run: '001-explore', pid: 2147483646 }));
      assert.equal(listening(root, '001-explore'), false, 'a waiter that died is not listening');
    } finally {
      rmSync(marker, { force: true });
    }
  });

  it('only stops with the token from server.json', async () => {
    assert.equal((await call(gallery.port, { method: 'POST', path: '/api/shutdown', headers: { 'X-Vitrina-Token': 'wrong' } })).status, 403);
    assert.equal((await call(gallery.port, { path: '/api/ping' })).status, 200);
  });

  it('streams file changes to connected galleries', async () => {
    const events = [];
    const stream = await new Promise((resolve, reject) => {
      const req = request({ host: '127.0.0.1', port: gallery.port, path: '/api/events' }, (res) => {
        res.setEncoding('utf8');
        let buffer = '';
        res.on('data', (chunk) => {
          buffer += chunk;
          const frames = buffer.split('\n\n');
          buffer = frames.pop();
          for (const frame of frames) {
            const data = frame.split('\n').find((line) => line.startsWith('data: '));
            if (data) events.push(JSON.parse(data.slice(6)));
          }
        });
        resolve(req);
      });
      req.on('error', reject);
      req.end();
    });
    try {
      await new Promise((r) => setTimeout(r, 300));
      writeFileSync(path.join(root, '.vitrina', 'runs', '001-explore', 'ledger', 'pipeline.error.html'), html('Ledger error'));
      mkdirSync(path.join(root, '.vitrina', 'runs', '003-refine'));
      const deadline = Date.now() + 5000;
      const seen = () => events.some((e) => e.changes?.some((c) => c.run === '001-explore' && c.path === 'ledger/pipeline.error.html' && c.kind === 'added'))
        && events.some((e) => e.runsChanged);
      while (!seen() && Date.now() < deadline) await new Promise((r) => setTimeout(r, 100));
      assert.ok(seen(), JSON.stringify(events));
    } finally {
      stream.destroy();
    }
  });
});

describe('command line', () => {
  it('reuses a running gallery and stops it with --stop', async () => {
    const root = sampleProject();
    const gallery = await startServer({ root, port: 0, idleMinutes: 0, quiet: true });
    try {
      const again = await runCli([root, '--run', '001-explore']);
      assert.equal(again.code, 0, again.stderr);
      assert.match(again.stdout, new RegExp(`already running: http://127\\.0\\.0\\.1:${gallery.port}/#run=001-explore`));
      const stop = await runCli(['--stop', root]);
      assert.equal(stop.code, 0, stop.stderr);
      assert.match(stop.stdout, /Gallery stopped/);
      assert.equal(existsSync(path.join(root, '.vitrina', 'server.json')), false);
    } finally {
      await gallery.close();
    }
  });

  it('--wait marks the run while it waits, then prints the pick and the next step', async () => {
    const root = sampleProject();
    const marker = path.join(root, '.vitrina', 'waiting.json');
    const waiting = runCli(['--wait', root, '--run', '001-explore', '--timeout', '1']);
    for (let i = 0; i < 100 && !existsSync(marker); i++) await new Promise((r) => setTimeout(r, 50));
    const mark = JSON.parse(readFileSync(marker, 'utf8'));
    assert.equal(mark.run, '001-explore');
    assert.ok(Number.isInteger(mark.pid) && mark.pid !== process.pid);
    assert.equal(listening(root, '001-explore'), true);
    const choice = { version: 1, run: '001-explore', direction: 'ledger', letter: 'B', name: 'Ledger', action: 'refine', notes: 'Más aire entre veredicto y acción', context: { screen: 'pipeline', state: 'default', theme: 'dark', viewport: 'desktop' }, at: '2026-12-08T10:00:00.000Z' };
    writeFileSync(path.join(root, '.vitrina', 'runs', '001-explore', 'choice.json'), JSON.stringify(choice));
    const result = await waiting;
    assert.equal(result.code, 0, result.stderr);
    const [head, json] = result.stdout.split('\n\n');
    assert.deepEqual(head.split('\n'), [
      'Picked: B · Ledger, to refine (run 001-explore).',
      'Notes: Más aire entre veredicto y acción',
      'Seen on: pipeline, default state, dark, desktop.',
      'Next: run node scripts/refine.mjs and follow reference/refine.md; the notes say what the three variations answer.',
    ]);
    assert.equal(JSON.parse(json).direction, 'ledger');
    assert.equal(existsSync(marker), false, 'the marker goes when it exits');
    const run = readRun(root, '001-explore');
    assert.deepEqual([run.listening, run.heard], [false, true]);
  });

  it('describes a choose with the apply step', () => {
    const text = describeChoice({ run: '002-refine', letter: 'A', name: 'Ledger medium', action: 'choose', notes: '', context: {} });
    assert.match(text, /^Picked: A · Ledger medium, to apply \(run 002-refine\)\.\nNotes: \(none\)\nNext: run node scripts\/apply\.mjs/);
  });

  it('--wait exits 2 when nobody picks in time, and leaves no marker', async () => {
    const root = sampleProject();
    const result = await runCli(['--wait', root, '--timeout', '0.02']);
    assert.equal(result.code, 2);
    assert.match(result.stderr, /No choice for run 002-refine after 0\.02 minutes\. Run --wait again/);
    assert.equal(existsSync(path.join(root, '.vitrina', 'waiting.json')), false);
  });

  it('rejects unknown runs and options', async () => {
    const root = sampleProject();
    assert.equal((await runCli([root, '--run', '009-missing'])).code, 1);
    assert.equal((await runCli(['--port', 'abc'])).code, 1);
    assert.equal((await runCli(['--nope'])).code, 1);
  });
});

describe('writeJsonAtomic', () => {
  it('writes and replaces the file, creating its folder, and leaves no temporary file', () => {
    const dir = path.join(sandbox, `atomic-${++counter}`, '.vitrina');
    const file = path.join(dir, 'waiting.json');
    writeJsonAtomic(file, { run: '001-explore' });
    writeJsonAtomic(file, { run: '002-refine', pid: 7 });
    assert.equal(readFileSync(file, 'utf8'), '{\n  "run": "002-refine",\n  "pid": 7\n}\n');
    assert.deepEqual(readdirSync(dir), ['waiting.json']);
  });

  it('never shows a reader half a file while another process rewrites it', async () => {
    const file = path.join(sandbox, `atomic-${++counter}`, '.vitrina', 'waiting.json');
    writeJsonAtomic(file, { n: 0, pad: '', check: 0 });
    // The writer rewrites a large file for 1.5 s, so reads land in the middle of writes on any machine.
    const code = `
      import { writeJsonAtomic } from ${JSON.stringify(pathToFileURL(script).href)};
      const pad = 'x'.repeat(200000);
      const end = Date.now() + 1500;
      let n = 0;
      while (Date.now() < end) writeJsonAtomic(${JSON.stringify(file)}, { n: ++n, pad, check: n });
      process.stdout.write(String(n));
    `;
    const writer = spawn(process.execPath, ['--input-type=module', '-e', code], { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    writer.stdout.on('data', (d) => { stdout += d; });
    writer.stderr.on('data', (d) => { stderr += d; });
    let done = false;
    const exited = new Promise((resolve) => writer.on('close', (status) => { done = true; resolve(status); }));
    let reads = 0;
    let last = 0;
    while (!done) {
      // Readers poll: the --wait test every 50 ms, the gallery on each request.
      await new Promise((r) => setTimeout(r, 20));
      let raw;
      try {
        raw = readFileSync(file, 'utf8');
      } catch (error) {
        // Windows may refuse to open a file for the instant it is replaced; that is no partial read.
        assert.ok(['EPERM', 'EACCES', 'EBUSY'].includes(error.code), error.message);
        continue;
      }
      const mark = JSON.parse(raw);
      assert.equal(mark.check, mark.n, 'one version per read');
      assert.ok(mark.n >= last, 'versions only move forward');
      last = mark.n;
      reads++;
    }
    assert.equal(await exited, 0, stderr);
    assert.ok(reads >= 20, `only ${reads} reads overlapped the writes`);
    assert.equal(JSON.parse(readFileSync(file, 'utf8')).n, Number(stdout));
    assert.deepEqual(readdirSync(path.dirname(file)), ['waiting.json'], 'no temporary file left behind');
  });
});

describe('idle stop', () => {
  it('stays up while an agent waits for a pick, and stops once the wait is over', async () => {
    const root = project({ '.vitrina/runs/001-explore/run.json': { version: 1, command: 'explore', parent: null, directions: [] } });
    const marker = path.join(root, '.vitrina', 'waiting.json');
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    writeFileSync(marker, JSON.stringify({ run: '001-explore', pid: process.pid }));
    const gallery = await startServer({ root, port: 0, idleMinutes: 0.003, quiet: true, writeState: false });
    try {
      await sleep(900);
      assert.equal((await call(gallery.port, { path: '/api/ping' })).status, 200, 'several idle periods pass while the agent waits');
      writeFileSync(marker, JSON.stringify({ run: '001-explore', pid: 2147483646 }));
      await sleep(1500);
      await assert.rejects(call(gallery.port, { path: '/api/ping' }), 'the waiter is gone: one idle period later the gallery stops');
    } finally {
      await gallery.close();
    }
  });
});

describe('gallery language', () => {
  it('puts --lang on the gallery URL, before the run', () => {
    assert.equal(galleryUrl(4173, '002-explore', 'es'), 'http://127.0.0.1:4173/?lang=es#run=002-explore');
    assert.equal(galleryUrl(4173, null, 'en'), 'http://127.0.0.1:4173/?lang=en');
    assert.equal(galleryUrl(4173, '002-explore'), 'http://127.0.0.1:4173/#run=002-explore');
    assert.equal(parseArgs(['--lang', 'es-MX']).lang, 'es-MX');
    assert.throws(() => parseArgs(['--lang', 'Spanish']), /--lang needs a language tag/);
    assert.throws(() => parseArgs(['--lang']), /--lang needs a language tag/);
  });

  it("reads the brief's locale, and nothing from a malformed one", () => {
    assert.equal(briefLocale(project({ '.vitrina/brief.json': { constraints: { locale: 'pt-BR' } } })), 'pt-BR');
    assert.equal(briefLocale(project({ '.vitrina/brief.json': { constraints: { locale: 'Portuguese' } } })), null);
    assert.equal(briefLocale(project({ 'README.md': '# x' })), null);
  });
});
