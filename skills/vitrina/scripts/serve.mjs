#!/usr/bin/env node
/**
 * Serves the Vitrina gallery: the compare UI plus the previews in
 * .vitrina/runs/, on 127.0.0.1 only. Pages reload live while the agent
 * writes files, and the user's pick is saved as the run's choice.json.
 *
 * Usage:
 *   node scripts/serve.mjs [project-dir] [--open] [--run <id>] [--port <n>] [--idle <minutes>] [--lang <code>]
 *   node scripts/serve.mjs --wait [project-dir] [--run <id>] [--timeout <minutes>]
 *   node scripts/serve.mjs --stop [project-dir]
 *
 * --lang sets the language of the gallery's chrome (English or Spanish) on
 * the URL it prints; without it the gallery follows the brief's locale,
 * then the browser. A server already running for the project is reused. It stops after
 * --idle minutes (default 60) with no gallery tab open and no agent
 * waiting for a pick: a --wait keeps it up, and idle time counts again
 * from the moment the wait ends.
 *
 * --wait is how a pick reaches the agent without the user writing to it:
 * run in the background, it marks the run as listened to in
 * .vitrina/waiting.json, so the gallery can say the agent has the pick,
 * and exits with the pick and the next step as soon as the user makes it.
 *
 * Node 18+, no dependencies.
 */

import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { createServer, request as httpRequest } from 'node:http';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const GALLERY_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'gallery');
export const DEFAULT_PORT = 4400;
export const VARIANTS = ['default', 'loading', 'empty', 'error'];
export const ACTIONS = ['choose', 'refine'];
const THEMES = ['light', 'dark'];
const VIEWPORTS = ['desktop', 'mobile'];
const MAX_NOTES = 2000;
const MAX_BODY = 16 * 1024;
const MAX_WATCHED = 5000;
const POLL_MS = 400;
const HEARTBEAT_MS = 15000;
const SEGMENT = /^[A-Za-z0-9][\w.-]*$/;
const PREVIEW_FILE = /^([a-z0-9][a-z0-9-]*?)(?:\.(loading|empty|error))?\.html$/;
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LANG_TAG = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const GALLERY_CSP = "default-src 'self'; frame-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'";
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
};

const toPosix = (p) => p.split(path.sep).join('/');
const runsDir = (root) => path.join(root, '.vitrina', 'runs');
const statePath = (root) => path.join(root, '.vitrina', 'server.json');
const waitingPath = (root) => path.join(root, '.vitrina', 'waiting.json');
const heardPath = (root) => path.join(root, '.vitrina', 'heard.json');
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const titleCase = (id) => id.split(/[-_]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
const text = (value) => (typeof value === 'string' && value.trim() ? value.trim() : null);

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

/**
 * How long a rename keeps trying on Windows, where a file another process has open (often a virus
 * scanner, for a few milliseconds after each read) cannot be replaced until it closes.
 */
export const RENAME_RETRY_MS = 1000;
const BUSY = new Set(['EPERM', 'EACCES', 'EBUSY']);
let tmpCount = 0;

/**
 * Writes JSON through a temporary file in the target's folder, then renames it over the target,
 * so a reader sees the old file or the new one and never half of either. If the target stays
 * locked past RENAME_RETRY_MS, it is written in place rather than lost.
 */
export function writeJsonAtomic(file, value) {
  const dir = path.dirname(file);
  mkdirSync(dir, { recursive: true });
  const body = `${JSON.stringify(value, null, 2)}\n`;
  const tmp = path.join(dir, `.${path.basename(file)}.${process.pid}.${++tmpCount}.tmp`);
  writeFileSync(tmp, body);
  const removeTmp = () => {
    try {
      unlinkSync(tmp);
    } catch {
      // already gone
    }
  };
  const start = Date.now();
  for (let attempt = 1; ; attempt++) {
    try {
      renameSync(tmp, file);
      return file;
    } catch (error) {
      if (!BUSY.has(error.code)) {
        removeTmp();
        throw error;
      }
      if (Date.now() - start > RENAME_RETRY_MS) {
        writeFileSync(file, body);
        removeTmp();
        return file;
      }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Math.min(2 * attempt, 25));
    }
  }
}

function entries(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
}

function mtimeOf(file) {
  try {
    return statSync(file).mtimeMs;
  } catch {
    return null;
  }
}

/** Whether a process id still runs (EPERM: it runs, as another user). */
function alive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err.code === 'EPERM';
  }
}

/** The brief's locale (constraints.locale), which the gallery speaks when the URL names no language; else null. */
export function briefLocale(root) {
  const locale = readJson(path.join(root, '.vitrina', 'brief.json'))?.constraints?.locale;
  return typeof locale === 'string' && LANG_TAG.test(locale) ? locale : null;
}

/** The run an agent's --wait is waiting on in this project, while its process is alive; otherwise null. */
export function waitingFor(root) {
  const waiting = readJson(waitingPath(root));
  return waiting && typeof waiting.run === 'string' && alive(waiting.pid) ? waiting.run : null;
}

/** An agent's --wait is waiting for a pick on this run: waiting.json names the run and its process is alive. */
export function listening(root, runId) {
  return waitingFor(root) === runId;
}

/** An agent's --wait received this run's current pick. */
export function heard(root, runId, choice) {
  const record = readJson(heardPath(root));
  return Boolean(record && choice && record.run === runId && record.at === choice.at);
}

// ---------------------------------------------------------------------------
// Runs
// ---------------------------------------------------------------------------

/** Preview files of one direction: { screen: { variant: file } }. */
function previewFiles(dir) {
  const files = {};
  for (const e of entries(dir)) {
    const m = e.isFile() ? PREVIEW_FILE.exec(e.name) : null;
    if (!m) continue;
    (files[m[1]] ??= {})[m[2] ?? 'default'] = e.name;
  }
  return files;
}

/** Direction folders in display order: the order run.json lists, then any other folder with previews or tokens. */
function directionIds(dir, run) {
  const folders = entries(dir)
    .filter((e) => e.isDirectory() && SEGMENT.test(e.name))
    .map((e) => e.name)
    .filter((name) => existsSync(path.join(dir, name, 'tokens.json')) || Object.keys(previewFiles(path.join(dir, name))).length)
    .sort();
  const listed = (Array.isArray(run.directions) ? run.directions : []).map((d) => (typeof d === 'string' ? d : d?.id)).filter((id) => folders.includes(id));
  return [...new Set(listed), ...folders.filter((id) => !listed.includes(id))];
}

function screenList(declared) {
  return (Array.isArray(declared) ? declared : [])
    .map((s) => (typeof s === 'string' ? { id: s } : s))
    .filter((s) => s && typeof s.id === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(s.id))
    .map((s) => ({ id: s.id, name: text(s.name) ?? titleCase(s.id) }));
}

/** Lists runs oldest first; ids sort by their numeric prefix. */
export function listRuns(root) {
  return entries(runsDir(root))
    .filter((e) => e.isDirectory() && SEGMENT.test(e.name))
    .map((e) => e.name)
    .sort()
    .map((id) => {
      const dir = path.join(runsDir(root), id);
      const run = readJson(path.join(dir, 'run.json')) ?? {};
      const choice = readJson(path.join(dir, 'choice.json'));
      return {
        id,
        command: text(run.command) ?? /^\d+-(\w+)/.exec(id)?.[1] ?? null,
        parent: text(run.parent),
        directions: directionIds(dir, run).length,
        choice: choice && typeof choice.direction === 'string' ? { direction: choice.direction, action: choice.action ?? null } : null,
      };
    });
}

/** Everything the gallery shows for one run, or null when the run does not exist. */
export function readRun(root, id) {
  if (typeof id !== 'string' || !SEGMENT.test(id)) return null;
  const dir = path.join(runsDir(root), id);
  try {
    if (!statSync(dir).isDirectory()) return null;
  } catch {
    return null;
  }
  const run = readJson(path.join(dir, 'run.json')) ?? {};
  const meta = new Map((Array.isArray(run.directions) ? run.directions : []).filter((d) => d && typeof d === 'object').map((d) => [d.id, d]));
  const directions = directionIds(dir, run).map((dirId, i) => {
    const tokens = readJson(path.join(dir, dirId, 'tokens.json')) ?? {};
    const axes = tokens.axes && typeof tokens.axes === 'object' ? tokens.axes : null;
    const extra = meta.get(dirId) ?? {};
    return {
      id: dirId,
      letter: LETTERS[i] ?? String(i + 1),
      name: text(tokens.name) ?? text(extra.name) ?? titleCase(dirId),
      axes,
      signature: text(tokens.signature) ?? text(extra.signature),
      variation: text(extra.variation),
      mode: axes?.theme === 'dark' ? 'dark' : 'light',
      files: previewFiles(path.join(dir, dirId)),
    };
  });
  let screens = screenList(run.screens);
  if (!screens.length) screens = screenList(readJson(path.join(root, '.vitrina', 'brief.json'))?.screens);
  const known = new Set(screens.map((s) => s.id));
  for (const d of directions) {
    for (const screen of Object.keys(d.files).sort()) {
      if (!known.has(screen)) {
        known.add(screen);
        screens.push({ id: screen, name: titleCase(screen) });
      }
    }
  }
  const raw = readJson(path.join(dir, 'choice.json'));
  const choice = raw && typeof raw === 'object' ? raw : null;
  return {
    id,
    command: text(run.command) ?? /^\d+-(\w+)/.exec(id)?.[1] ?? null,
    parent: text(run.parent),
    screens,
    directions,
    choice,
    listening: listening(root, id),
    heard: heard(root, id, choice),
  };
}

export function latestRunId(root) {
  return listRuns(root).at(-1)?.id ?? null;
}

// ---------------------------------------------------------------------------
// Choice
// ---------------------------------------------------------------------------

/** Checks a pick sent by the gallery and returns { choice } or { error }. */
export function validateChoice(root, input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { error: 'Expected a JSON object' };
  const run = readRun(root, input.run);
  if (!run) return { error: 'Unknown run' };
  const direction = run.directions.find((d) => d.id === input.direction);
  if (!direction) return { error: 'Unknown direction' };
  if (!ACTIONS.includes(input.action)) return { error: `action must be one of: ${ACTIONS.join(', ')}` };
  const notes = input.notes ?? '';
  if (typeof notes !== 'string' || notes.length > MAX_NOTES) return { error: `notes must be text of at most ${MAX_NOTES} characters` };
  const given = input.context ?? {};
  if (typeof given !== 'object' || Array.isArray(given)) return { error: 'context must be an object' };
  const context = {};
  if (given.screen != null) {
    if (!run.screens.some((s) => s.id === given.screen)) return { error: 'Unknown screen' };
    context.screen = given.screen;
  }
  for (const [key, allowed] of [['state', VARIANTS], ['theme', THEMES], ['viewport', VIEWPORTS]]) {
    if (given[key] == null) continue;
    if (!allowed.includes(given[key])) return { error: `context.${key} must be one of: ${allowed.join(', ')}` };
    context[key] = given[key];
  }
  return {
    choice: {
      version: 1,
      run: run.id,
      direction: direction.id,
      letter: direction.letter,
      name: direction.name,
      action: input.action,
      notes: notes.trim(),
      context,
      at: new Date().toISOString(),
    },
  };
}

/** Writes choice.json atomically, so readers never see half a file. */
export function writeChoice(root, choice) {
  return writeJsonAtomic(path.join(runsDir(root), choice.run, 'choice.json'), choice);
}

// ---------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------

/** Resolves a URL path inside base; null for traversal, dotfiles, links that leave base, or anything but a file. */
export function resolveInside(base, rel) {
  const parts = String(rel).split('/');
  if (parts.some((p) => !p || p.startsWith('.') || /[\\:\0]/.test(p))) return null;
  let realBase;
  let real;
  try {
    realBase = realpathSync(base);
    real = realpathSync(path.join(realBase, ...parts));
    if (!real.startsWith(realBase + path.sep) || !statSync(real).isFile()) return null;
  } catch {
    return null;
  }
  return real;
}

/** Sets the preview's mode the way previews define it: light on :root, dark on [data-theme="dark"]. */
export function injectTheme(html, theme) {
  const tag = /<html\b[^>]*>/i.exec(html);
  if (!tag) {
    if (theme !== 'dark') return html;
    const doctype = /^\s*<!doctype[^>]*>/i.exec(html);
    const at = doctype ? doctype[0].length : 0;
    return `${html.slice(0, at)}<html data-theme="dark">${html.slice(at)}`;
  }
  let open = tag[0].replace(/\sdata-theme\s*=\s*("[^"]*"|'[^']*'|[^\s>]*)/gi, '');
  if (theme === 'dark') open = open.replace(/^<html\b/i, '<html data-theme="dark"');
  return html.slice(0, tag.index) + open + html.slice(tag.index + tag[0].length);
}

/** File state under the runs folder, for live reload. Directories end with a slash. */
export function snapshot(dir) {
  const out = new Map();
  const stack = [''];
  while (stack.length && out.size < MAX_WATCHED) {
    const rel = stack.pop();
    for (const e of entries(path.join(dir, rel))) {
      if (e.name.startsWith('.') || e.isSymbolicLink()) continue;
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) {
        out.set(`${r}/`, 'dir');
        stack.push(r);
      } else if (e.isFile()) {
        try {
          const s = statSync(path.join(dir, r));
          out.set(r, `${s.mtimeMs}:${s.size}`);
        } catch {
          // removed between listing and stat
        }
      }
    }
  }
  return out;
}

/** Changes between two snapshots, each tagged with its run id and the path inside the run. */
export function diffSnapshots(before, after) {
  const changes = [];
  for (const [key, value] of after) {
    if (key.endsWith('/')) continue;
    if (!before.has(key)) changes.push([key, 'added']);
    else if (before.get(key) !== value) changes.push([key, 'changed']);
  }
  for (const key of before.keys()) if (!key.endsWith('/') && !after.has(key)) changes.push([key, 'removed']);
  const runIds = (snap) => [...snap.keys()].filter((k) => /^[^/]+\/$/.test(k)).sort().join('|');
  return {
    runsChanged: runIds(before) !== runIds(after),
    changes: changes.map(([key, kind]) => {
      const i = key.indexOf('/');
      return i < 0 ? { run: null, path: key, kind } : { run: key.slice(0, i), path: key.slice(i + 1), kind };
    }),
  };
}

// ---------------------------------------------------------------------------
// Server
// ---------------------------------------------------------------------------

function send(res, status, body = '', headers = {}) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers });
  res.end(body);
}

function sendJson(res, status, value) {
  send(res, status, JSON.stringify(value), { 'Content-Type': 'application/json; charset=utf-8' });
}

function serveFile(res, file, { method, csp = false, theme = null }) {
  const type = file && MIME[path.extname(file).toLowerCase()];
  if (!type) return send(res, 404, 'Not found');
  let body;
  try {
    body = readFileSync(file);
  } catch {
    return send(res, 404, 'Not found');
  }
  if (theme && THEMES.includes(theme) && type.startsWith('text/html')) body = Buffer.from(injectTheme(body.toString('utf8'), theme));
  const headers = {
    'Content-Type': type,
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  };
  if (csp) headers['Content-Security-Policy'] = GALLERY_CSP;
  res.writeHead(200, headers);
  res.end(method === 'HEAD' ? undefined : body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    // Past the limit, keep draining without storing so the 413 still reaches the client.
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) reject(Object.assign(new Error('Body too large'), { status: 413 }));
      else chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function broadcast(ctx, event) {
  const frame = `data: ${JSON.stringify(event)}\n\n`;
  for (const res of ctx.clients) res.write(frame);
}

function startWatching(ctx) {
  if (ctx.poll) return;
  ctx.snap = snapshot(runsDir(ctx.root));
  ctx.poll = setInterval(() => {
    const next = snapshot(runsDir(ctx.root));
    const diff = diffSnapshots(ctx.snap, next);
    ctx.snap = next;
    if (diff.changes.length || diff.runsChanged) broadcast(ctx, diff);
  }, POLL_MS);
  ctx.heartbeat = setInterval(() => {
    for (const res of ctx.clients) res.write(': ping\n\n');
  }, HEARTBEAT_MS);
}

function stopWatching(ctx) {
  clearInterval(ctx.poll);
  clearInterval(ctx.heartbeat);
  ctx.poll = null;
  ctx.heartbeat = null;
}

function openEvents(ctx, res) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Content-Type-Options': 'nosniff' });
  res.write('retry: 2000\n\nevent: hello\ndata: {}\n\n');
  ctx.clients.add(res);
  startWatching(ctx);
  res.on('close', () => {
    ctx.clients.delete(res);
    ctx.lastActivity = Date.now();
    if (!ctx.clients.size) stopWatching(ctx);
  });
}

async function handleApi(ctx, req, res, pathname) {
  const { method } = req;
  if (method === 'GET') {
    if (pathname === '/api/ping') return sendJson(res, 200, { app: 'vitrina', root: toPosix(ctx.root) });
    if (pathname === '/api/runs') {
      const runs = listRuns(ctx.root);
      return sendJson(res, 200, { runs, latest: runs.at(-1)?.id ?? null, lang: briefLocale(ctx.root) });
    }
    if (pathname.startsWith('/api/runs/')) {
      const run = readRun(ctx.root, pathname.slice('/api/runs/'.length));
      return run ? sendJson(res, 200, run) : sendJson(res, 404, { error: 'Unknown run' });
    }
    if (pathname === '/api/events') return openEvents(ctx, res);
    return sendJson(res, 404, { error: 'Not found' });
  }
  if (method !== 'POST') return send(res, 405, 'Method not allowed', { Allow: 'GET, POST' });
  const origin = req.headers.origin;
  if (origin && !ctx.origins.has(origin.toLowerCase())) return sendJson(res, 403, { error: 'Cross-origin request refused' });
  if (pathname === '/api/shutdown') {
    if (req.headers['x-vitrina-token'] !== ctx.token) return sendJson(res, 403, { error: 'Wrong token' });
    sendJson(res, 200, { ok: true });
    setImmediate(() => ctx.close());
    return undefined;
  }
  if (pathname !== '/api/choice') return sendJson(res, 404, { error: 'Not found' });
  if (!/^application\/json\b/i.test(req.headers['content-type'] ?? '')) return sendJson(res, 415, { error: 'Send application/json' });
  let input;
  try {
    input = JSON.parse(await readBody(req));
  } catch (err) {
    if (err.status === 413) res.setHeader('Connection', 'close');
    return sendJson(res, err.status ?? 400, { error: err.status ? err.message : 'Invalid JSON' });
  }
  const result = validateChoice(ctx.root, input);
  if (result.error) return sendJson(res, 400, { error: result.error });
  writeChoice(ctx.root, result.choice);
  ctx.log(`choice: ${JSON.stringify(result.choice)}`);
  return sendJson(res, 200, { ...result.choice, listening: listening(ctx.root, result.choice.run) });
}

async function handle(ctx, req, res) {
  ctx.lastActivity = Date.now();
  if (!ctx.hosts.has(String(req.headers.host ?? '').toLowerCase())) return send(res, 403, 'Forbidden host');
  let url;
  let pathname;
  try {
    url = new URL(req.url ?? '/', 'http://127.0.0.1');
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return send(res, 400, 'Bad request');
  }
  if (pathname.startsWith('/api/')) return handleApi(ctx, req, res, pathname);
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed', { Allow: 'GET, HEAD' });
  const method = req.method;
  if (pathname === '/' || pathname === '/index.html') return serveFile(res, path.join(GALLERY_DIR, 'index.html'), { method, csp: true });
  if (pathname === '/favicon.ico') return send(res, 204);
  if (pathname.startsWith('/gallery/')) return serveFile(res, resolveInside(GALLERY_DIR, pathname.slice('/gallery/'.length)), { method, csp: true });
  if (pathname.startsWith('/runs/')) return serveFile(res, resolveInside(runsDir(ctx.root), pathname.slice('/runs/'.length)), { method, theme: url.searchParams.get('theme') });
  return send(res, 404, 'Not found');
}

function listen(server, port, strict) {
  return new Promise((resolve, reject) => {
    let tries = 0;
    const attempt = (p) => {
      const onError = (err) => {
        server.off('listening', onListening);
        if (err.code === 'EADDRINUSE' && !strict && p !== 0 && tries++ < 20) attempt(p + 1);
        else reject(err);
      };
      const onListening = () => {
        server.off('error', onError);
        resolve(server.address().port);
      };
      server.once('error', onError);
      server.once('listening', onListening);
      server.listen(p, '127.0.0.1');
    };
    attempt(port);
  });
}

/**
 * Starts the gallery for a project. Resolves to { url, port, token, close }.
 * Options: root, port (default 4400, the next free one if taken), strictPort,
 * idleMinutes (default 60, 0 to never stop; not while an agent waits for a pick), quiet, writeState (default true).
 */
export async function startServer(options = {}) {
  const root = path.resolve(options.root ?? process.cwd());
  const ctx = {
    root,
    clients: new Set(),
    lastActivity: Date.now(),
    token: randomBytes(16).toString('hex'),
    log: options.quiet ? () => {} : (line) => process.stdout.write(`${line}\n`),
    hosts: new Set(),
    origins: new Set(),
  };
  const server = createServer((req, res) => {
    handle(ctx, req, res).catch(() => {
      if (!res.headersSent) send(res, 500, 'Internal error');
      else res.end();
    });
  });
  const port = await listen(server, options.port ?? DEFAULT_PORT, Boolean(options.strictPort) || options.port === 0);
  for (const host of [`127.0.0.1:${port}`, `localhost:${port}`]) {
    ctx.hosts.add(host);
    ctx.origins.add(`http://${host}`);
  }
  const url = `http://127.0.0.1:${port}/`;
  const writeState = options.writeState !== false;
  if (writeState) {
    writeJsonAtomic(statePath(root), { app: 'vitrina', pid: process.pid, port, url, root: toPosix(root), token: ctx.token, startedAt: new Date().toISOString() });
  }

  let closing = null;
  ctx.close = () => {
    closing ??= new Promise((resolve) => {
      stopWatching(ctx);
      clearInterval(ctx.idleTimer);
      for (const res of ctx.clients) res.end();
      ctx.clients.clear();
      server.close(() => resolve());
      server.closeAllConnections?.();
      if (writeState && readJson(statePath(root))?.token === ctx.token) {
        try {
          unlinkSync(statePath(root));
        } catch {
          // already gone
        }
      }
    });
    return closing;
  };

  const idleMinutes = options.idleMinutes ?? 60;
  if (idleMinutes > 0) {
    const idleMs = idleMinutes * 60_000;
    ctx.idleTimer = setInterval(() => {
      // An agent waiting for a pick keeps the gallery up: the user may come back to its link at any time.
      // Idle time counts again from the moment the wait ends.
      if (waitingFor(root)) ctx.lastActivity = Date.now();
      else if (!ctx.clients.size && Date.now() - ctx.lastActivity > idleMs) {
        ctx.log(`Gallery stopped after ${idleMinutes} idle minutes.`);
        ctx.close();
      }
    }, Math.min(30_000, idleMs));
  }
  return { url, port, token: ctx.token, close: ctx.close };
}

// ---------------------------------------------------------------------------
// Command line
// ---------------------------------------------------------------------------

function call(method, url, { headers = {}, timeout = 1500 } = {}) {
  return new Promise((resolve) => {
    const req = httpRequest(url, { method, headers, timeout }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, json: JSON.parse(body) });
        } catch {
          resolve({ status: res.statusCode, json: null });
        }
      });
    });
    req.on('timeout', () => req.destroy());
    req.on('error', () => resolve(null));
    req.end();
  });
}

/** The server running for this project, from .vitrina/server.json, if it still answers. */
export async function findRunningServer(root) {
  const info = readJson(statePath(root));
  if (!info || !Number.isInteger(info.port)) return null;
  const reply = await call('GET', `http://127.0.0.1:${info.port}/api/ping`);
  const same = (a, b) => (process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b);
  return reply?.json?.app === 'vitrina' && typeof reply.json.root === 'string' && same(reply.json.root, toPosix(path.resolve(root))) ? info : null;
}

export function galleryUrl(port, runId, lang = null) {
  return `http://127.0.0.1:${port}/${lang ? `?lang=${encodeURIComponent(lang)}` : ''}${runId ? `#run=${encodeURIComponent(runId)}` : ''}`;
}

function openBrowser(url) {
  const [cmd, args, extra] = process.platform === 'win32'
    ? ['cmd', ['/c', 'start', '""', url], { windowsVerbatimArguments: true }]
    : [process.platform === 'darwin' ? 'open' : 'xdg-open', [url], {}];
  try {
    const child = spawn(cmd, args, { detached: true, stdio: 'ignore', windowsHide: true, ...extra });
    child.on('error', () => {});
    child.unref();
  } catch {
    // the URL is printed anyway
  }
}

/** What the agent reads when a pick arrives: the pick, the notes, where the user was looking, the next step, then the JSON. */
export function describeChoice(choice) {
  const refine = choice.action === 'refine';
  const where = choice.context ?? {};
  const seen = [where.screen, where.state && `${where.state} state`, where.theme, where.viewport].filter(Boolean).join(', ');
  return [
    `Picked: ${choice.letter} · ${choice.name}, to ${refine ? 'refine' : 'apply'} (run ${choice.run}).`,
    `Notes: ${choice.notes ? choice.notes : '(none)'}`,
    seen ? `Seen on: ${seen}.` : null,
    refine
      ? 'Next: run node scripts/refine.mjs and follow reference/refine.md; the notes say what the three variations answer.'
      : 'Next: run node scripts/apply.mjs and follow reference/apply.md; show the diff before writing.',
    '',
    JSON.stringify(choice, null, 2),
  ].filter((line) => line !== null).join('\n');
}

/**
 * Waits for a new or changed choice.json on a run and resolves to { code, choice }: 0 with the
 * pick, 2 on timeout. While it waits, .vitrina/waiting.json tells the gallery an agent is listening.
 */
export async function waitForChoice(root, runId, timeoutMinutes, log, { pollMs = 500 } = {}) {
  const id = runId ?? latestRunId(root);
  if (!id) return { code: 1, error: 'No runs in .vitrina/runs yet.' };
  const file = path.join(runsDir(root), id, 'choice.json');
  const before = mtimeOf(file);
  const deadline = timeoutMinutes > 0 ? Date.now() + timeoutMinutes * 60_000 : Infinity;
  const marker = waitingPath(root);
  writeJsonAtomic(marker, { run: id, pid: process.pid, since: new Date().toISOString() });
  const unmark = () => {
    try {
      if (readJson(marker)?.pid === process.pid) unlinkSync(marker);
    } catch {
      // already gone
    }
  };
  const onSignal = () => {
    unmark();
    process.exit(130);
  };
  process.once('SIGINT', onSignal);
  process.once('SIGTERM', onSignal);
  try {
    while (Date.now() < deadline) {
      await delay(pollMs);
      const now = mtimeOf(file);
      if (now !== null && now !== before) {
        const choice = readJson(file);
        if (choice) {
          // Heard is written before the marker goes, so the gallery always sees one of them.
          writeJsonAtomic(heardPath(root), { run: id, at: choice.at ?? null });
          log(describeChoice(choice));
          return { code: 0, choice };
        }
      }
    }
    return { code: 2, error: `No choice for run ${id} after ${timeoutMinutes} minutes. Run --wait again, or ask the user which letter they prefer.` };
  } finally {
    unmark();
    process.removeListener('SIGINT', onSignal);
    process.removeListener('SIGTERM', onSignal);
  }
}

const USAGE = `Usage:
  node scripts/serve.mjs [project-dir] [--open] [--run <id>] [--port <n>] [--idle <minutes>] [--lang <code>]
  node scripts/serve.mjs --wait [project-dir] [--run <id>] [--timeout <minutes>]
  node scripts/serve.mjs --stop [project-dir]`;

export function parseArgs(args) {
  const opts = { root: null, open: false, run: null, port: DEFAULT_PORT, portGiven: false, idle: 60, wait: false, stop: false, timeout: 60, help: false, lang: null };
  const number = (flag, value, min) => {
    const n = Number(value);
    if (value === undefined || !Number.isFinite(n) || n < min) throw new Error(`${flag} needs a number of at least ${min}`);
    return n;
  };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--open') opts.open = true;
    else if (a === '--wait') opts.wait = true;
    else if (a === '--stop') opts.stop = true;
    else if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--run') {
      opts.run = args[++i];
      if (!opts.run || !SEGMENT.test(opts.run)) throw new Error('--run needs a run id such as 001-explore');
    } else if (a === '--port') {
      opts.port = number(a, args[++i], 0);
      if (!Number.isInteger(opts.port) || opts.port > 65535) throw new Error('--port needs a port number');
      opts.portGiven = true;
    } else if (a === '--lang') {
      opts.lang = args[++i];
      if (!opts.lang || !LANG_TAG.test(opts.lang)) throw new Error('--lang needs a language tag such as es or en');
    } else if (a === '--idle') opts.idle = number(a, args[++i], 0);
    else if (a === '--timeout') opts.timeout = number(a, args[++i], 0);
    else if (a.startsWith('-')) throw new Error(`Unknown option ${a}`);
    else if (opts.root === null) opts.root = a;
    else throw new Error(`Unexpected argument ${a}`);
  }
  return opts;
}

/** Runs the CLI. Resolves to an exit code, or to null while the server keeps running. */
export async function main(args, { log = console.log, error = console.error, cwd = process.cwd() } = {}) {
  let opts;
  try {
    opts = parseArgs(args);
  } catch (err) {
    error(`${err.message}\n${USAGE}`);
    return 1;
  }
  if (opts.help) {
    log(USAGE);
    return 0;
  }
  const root = path.resolve(cwd, opts.root ?? '.');
  if (opts.run && !readRun(root, opts.run)) {
    error(`No run ${opts.run} in ${toPosix(runsDir(root))}`);
    return 1;
  }

  if (opts.wait) {
    const result = await waitForChoice(root, opts.run, opts.timeout, log);
    if (result.error) error(result.error);
    return result.code;
  }

  const running = await findRunningServer(root);
  if (opts.stop) {
    if (!running) {
      log('No gallery is running for this project.');
      return 0;
    }
    const reply = await call('POST', `http://127.0.0.1:${running.port}/api/shutdown`, { headers: { 'X-Vitrina-Token': running.token } });
    if (reply?.status !== 200) {
      error('The gallery did not accept the stop request.');
      return 1;
    }
    log('Gallery stopped.');
    return 0;
  }

  const runId = opts.run ?? latestRunId(root);
  if (running) {
    const url = galleryUrl(running.port, runId, opts.lang);
    log(`Vitrina gallery already running: ${url}`);
    if (opts.open) openBrowser(url);
    return 0;
  }
  const gallery = await startServer({ root, port: opts.port, strictPort: opts.portGiven, idleMinutes: opts.idle });
  const url = galleryUrl(gallery.port, runId, opts.lang);
  log(`Vitrina gallery: ${url}`);
  if (!runId) log('No runs yet. The gallery shows the first one as soon as it is written.');
  if (opts.open) openBrowser(url);
  const stop = () => gallery.close().then(() => process.exit(0));
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  return null;
}

function invokedDirectly() {
  if (!process.argv[1]) return false;
  const self = fileURLToPath(import.meta.url);
  const invoked = path.resolve(process.argv[1]);
  return process.platform === 'win32' ? self.toLowerCase() === invoked.toLowerCase() : self === invoked;
}

if (invokedDirectly()) {
  main(process.argv.slice(2)).then(
    (code) => {
      if (typeof code === 'number') process.exitCode = code;
    },
    (err) => {
      console.error(err.message);
      process.exitCode = 1;
    },
  );
}
