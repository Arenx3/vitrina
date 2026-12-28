#!/usr/bin/env node
/**
 * Renders previews in a local Chrome, Edge, Brave or Chromium through the
 * DevTools protocol: screenshots at 1440 × 900 and 390 × 844, a contact
 * sheet per screen for the rubric, and the anti-slop checks that need
 * layout (centering, weight, hierarchy, spacing, target size, overflow,
 * also at the widths in between, rendered text contrast).
 *
 * Usage:
 *   node scripts/capture.mjs --find
 *   node scripts/capture.mjs <preview.html> [--theme light|dark] [--viewport desktop|mobile] [--out shot.png]
 *
 * Set VITRINA_BROWSER to a browser executable to choose one.
 * Node 18+, no dependencies: the WebSocket client is built in.
 */

import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { request as httpRequest } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { composite, contrastRatio, oklabToSrgb, oklchOf, parseColor } from './contrast.mjs';
import { MAX_TOP_BAR_AREAS } from './discover.mjs';

export const VIEWPORTS = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };
/**
 * Window widths between the two captures, measured for overflow without a screenshot: tablets and
 * laptops, where a sidebar beside the content leaves it the least room.
 */
export const SWEEP_WIDTHS = [768, 1024, 1280];

// ---------------------------------------------------------------------------
// Browser
// ---------------------------------------------------------------------------

function playwrightBrowsers(env) {
  const roots = [
    env.PLAYWRIGHT_BROWSERS_PATH,
    process.platform === 'win32' && env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, 'ms-playwright'),
    process.platform === 'darwin' && path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright'),
    process.platform === 'linux' && path.join(os.homedir(), '.cache', 'ms-playwright'),
  ].filter(Boolean);
  const out = [];
  for (const root of roots) {
    let entries = [];
    try {
      entries = readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse();
    } catch {
      continue;
    }
    for (const dir of entries) {
      out.push(
        path.join(root, dir, 'chrome-win', 'chrome.exe'),
        path.join(root, dir, 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'),
        path.join(root, dir, 'chrome-linux', 'chrome'),
      );
    }
  }
  return out;
}

/** The first Chromium-based browser found: VITRINA_BROWSER, then the usual install paths, then Playwright's cache. */
export function findBrowser(env = process.env) {
  const candidates = [env.VITRINA_BROWSER, env.CHROME_PATH];
  if (process.platform === 'win32') {
    const roots = [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean);
    for (const rel of ['Google\\Chrome\\Application\\chrome.exe', 'Microsoft\\Edge\\Application\\msedge.exe', 'BraveSoftware\\Brave-Browser\\Application\\brave.exe', 'Chromium\\Application\\chrome.exe']) {
      for (const root of roots) candidates.push(path.join(root, rel));
    }
  } else if (process.platform === 'darwin') {
    for (const app of ['Google Chrome.app/Contents/MacOS/Google Chrome', 'Chromium.app/Contents/MacOS/Chromium', 'Microsoft Edge.app/Contents/MacOS/Microsoft Edge', 'Brave Browser.app/Contents/MacOS/Brave Browser']) {
      candidates.push(path.join('/Applications', app), path.join(os.homedir(), 'Applications', app));
    }
  } else {
    const dirs = (env.PATH ?? '').split(path.delimiter).filter(Boolean);
    for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'microsoft-edge-stable', 'brave-browser']) {
      for (const dir of dirs) candidates.push(path.join(dir, name));
    }
  }
  candidates.push(...playwrightBrowsers(env));
  return candidates.find((c) => c && existsSync(c)) ?? null;
}

function startBrowser(executable, { noSandbox = false, timeout = 20000 } = {}) {
  const profile = mkdtempSync(path.join(os.tmpdir(), 'vitrina-browser-'));
  const args = [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
    '--disable-gpu', '--hide-scrollbars', '--mute-audio', '--disable-extensions', '--disable-sync', '--disable-background-networking',
    '--disable-component-update', '--disable-default-apps', '--force-color-profile=srgb', '--font-render-hinting=none',
    ...(noSandbox ? ['--no-sandbox'] : []),
    'about:blank',
  ];
  const child = spawn(executable, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  const cleanup = () => {
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch {
      // the OS cleans the temp folder eventually
    }
  };
  return new Promise((resolve, reject) => {
    let stderr = '';
    const fail = (message) => {
      clearTimeout(timer);
      child.kill();
      cleanup();
      reject(new Error(message));
    };
    const timer = setTimeout(() => fail(`the browser did not start within ${timeout / 1000} s`), timeout);
    child.on('error', (err) => fail(err.message));
    child.on('exit', (code) => fail(`the browser exited with code ${code}: ${stderr.trim().split('\n').slice(-2).join(' ')}`));
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
      const m = /DevTools listening on (ws:\/\/\S+)/.exec(stderr);
      if (m) {
        clearTimeout(timer);
        child.removeAllListeners('exit');
        resolve({ child, wsUrl: m[1], cleanup });
      }
    });
  });
}

// ---------------------------------------------------------------------------
// WebSocket client (RFC 6455, text frames, client masking)
// ---------------------------------------------------------------------------

function encodeFrame(opcode, payload) {
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[1] = 0x80 | len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[1] = 0x80 | 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[1] = 0x80 | 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  header[0] = 0x80 | opcode;
  const mask = randomBytes(4);
  const body = Buffer.alloc(len);
  for (let i = 0; i < len; i++) body[i] = payload[i] ^ mask[i & 3];
  return Buffer.concat([header, mask, body]);
}

function connectWebSocket(url) {
  return new Promise((resolve, reject) => {
    const target = new URL(url);
    const req = httpRequest({
      host: target.hostname,
      port: target.port,
      path: target.pathname + target.search,
      headers: { Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': '13', 'Sec-WebSocket-Key': randomBytes(16).toString('base64') },
    });
    req.on('error', reject);
    req.on('response', (res) => reject(new Error(`WebSocket upgrade refused: ${res.statusCode}`)));
    req.on('upgrade', (res, socket, head) => {
      socket.setNoDelay(true);
      const handlers = { message: () => {}, close: () => {} };
      let buffer = head && head.length ? Buffer.from(head) : Buffer.alloc(0);
      let fragments = [];
      const parse = () => {
        while (buffer.length >= 2) {
          const fin = (buffer[0] & 0x80) !== 0;
          const opcode = buffer[0] & 0x0f;
          const masked = (buffer[1] & 0x80) !== 0;
          let len = buffer[1] & 0x7f;
          let offset = 2;
          if (len === 126) {
            if (buffer.length < 4) return;
            len = buffer.readUInt16BE(2);
            offset = 4;
          } else if (len === 127) {
            if (buffer.length < 10) return;
            len = Number(buffer.readBigUInt64BE(2));
            offset = 10;
          }
          const maskOffset = offset;
          if (masked) offset += 4;
          if (buffer.length < offset + len) return;
          let payload = buffer.subarray(offset, offset + len);
          if (masked) {
            const mask = buffer.subarray(maskOffset, maskOffset + 4);
            payload = Buffer.from(payload.map((b, i) => b ^ mask[i & 3]));
          }
          buffer = buffer.subarray(offset + len);
          if (opcode === 0x8) {
            socket.end();
            return;
          }
          if (opcode === 0x9) socket.write(encodeFrame(0xa, payload));
          else if (opcode === 0x1 || opcode === 0x2 || opcode === 0x0) {
            fragments.push(Buffer.from(payload));
            if (fin) {
              const message = Buffer.concat(fragments).toString('utf8');
              fragments = [];
              handlers.message(message);
            }
          }
        }
      };
      socket.on('data', (chunk) => {
        buffer = buffer.length ? Buffer.concat([buffer, chunk]) : chunk;
        parse();
      });
      socket.on('close', () => handlers.close());
      socket.on('error', () => handlers.close());
      parse();
      resolve({
        send: (text) => socket.write(encodeFrame(0x1, Buffer.from(text, 'utf8'))),
        onMessage: (fn) => { handlers.message = fn; },
        onClose: (fn) => { handlers.close = fn; },
        close: () => {
          try {
            socket.end(encodeFrame(0x8, Buffer.alloc(0)));
          } catch {
            // already closed
          }
        },
      });
    });
    req.end();
  });
}

// ---------------------------------------------------------------------------
// DevTools protocol
// ---------------------------------------------------------------------------

class Devtools {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 0;
    this.pending = new Map();
    this.listeners = new Set();
    ws.onMessage((text) => {
      const msg = JSON.parse(text);
      if (msg.id !== undefined && this.pending.has(msg.id)) {
        const { resolve, reject, timer } = this.pending.get(msg.id);
        clearTimeout(timer);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.message}${msg.error.data ? `: ${msg.error.data}` : ''}`));
        else resolve(msg.result);
      } else for (const fn of this.listeners) fn(msg);
    });
    ws.onClose(() => {
      for (const { reject, timer } of this.pending.values()) {
        clearTimeout(timer);
        reject(new Error('the browser closed the connection'));
      }
      this.pending.clear();
    });
  }

  send(method, params = {}, sessionId = undefined, timeout = 30000) {
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`${method} timed out`));
      }, timeout);
      this.pending.set(id, { resolve, reject, timer });
      this.ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  }

  waitFor(method, sessionId, timeout = 20000) {
    return new Promise((resolve, reject) => {
      const fn = (msg) => {
        if (msg.method === method && msg.sessionId === sessionId) {
          clearTimeout(timer);
          this.listeners.delete(fn);
          resolve(msg.params);
        }
      };
      const timer = setTimeout(() => {
        this.listeners.delete(fn);
        reject(new Error(`no ${method} within ${timeout / 1000} s`));
      }, timeout);
      this.listeners.add(fn);
    });
  }
}

/** Opens a headless browser. Resolves to { browser, open(), close() }; open() gives a page. */
export async function launch(executable = findBrowser()) {
  if (!executable) throw new Error('No Chrome, Edge, Brave or Chromium found. Set VITRINA_BROWSER to one.');
  let started;
  try {
    started = await startBrowser(executable);
  } catch (err) {
    if (process.platform !== 'linux') throw err;
    started = await startBrowser(executable, { noSandbox: true });
  }
  const ws = await connectWebSocket(started.wsUrl);
  const devtools = new Devtools(ws);
  const version = await devtools.send('Browser.getVersion').catch(() => ({ product: path.basename(executable) }));

  async function open() {
    const { targetId } = await devtools.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await devtools.send('Target.attachToTarget', { targetId, flatten: true });
    const send = (method, params, timeout) => devtools.send(method, params, sessionId, timeout);
    const errors = [];
    // Requests in flight, so a running app's page is judged once its data has arrived. A stream
    // (EventSource) never finishes, so it does not count.
    const inflight = new Set();
    let traffic = Date.now();
    devtools.listeners.add((msg) => {
      if (msg.sessionId !== sessionId) return;
      if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails?.exception?.description?.split('\n')[0] ?? msg.params.exceptionDetails?.text ?? 'script error');
      else if (msg.method === 'Network.requestWillBeSent' && msg.params.type !== 'EventSource') {
        inflight.add(msg.params.requestId);
        traffic = Date.now();
      } else if (msg.method === 'Network.loadingFinished' || msg.method === 'Network.loadingFailed') {
        inflight.delete(msg.params.requestId);
        traffic = Date.now();
      }
    });
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Network.enable');
    const settled = async ({ quiet = 500, limit = 10000 } = {}) => {
      const start = Date.now();
      while (Date.now() - start < limit && (inflight.size > 0 || Date.now() - traffic < quiet)) await new Promise((r) => setTimeout(r, 50));
    };
    const evaluate = async (expression) => {
      const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
      return result.result.value;
    };

    /**
     * Loads a file at a viewport, in light or dark, with motion settled and fonts loaded.
     * `theme: null` is for pages that do not follow Vitrina's data-theme convention: the system
     * preference is light and the page's own markup decides the rest.
     */
    let current = null;
    async function load(file, { theme = 'light', viewport = 'desktop', width, height, cookies = [] } = {}) {
      const size = width ? { width, height } : VIEWPORTS[viewport];
      current = { ...size, mobile: viewport === 'mobile' };
      const live = isUrl(file);
      errors.length = 0;
      await send('Emulation.setDeviceMetricsOverride', { width: size.width, height: size.height, deviceScaleFactor: 1, mobile: viewport === 'mobile' });
      await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: theme ?? 'light' }] });
      // A session cookie for the whole site: the app may send it to any of its paths (a refresh endpoint).
      for (const { name, value } of cookies) await send('Network.setCookie', { name, value, url: new URL(file).origin, path: '/' });
      const loaded = devtools.waitFor('Page.loadEventFired', sessionId);
      await send('Page.navigate', { url: live ? file : pathToFileURL(file).href });
      await loaded;
      // A running app fetches its data after the load event: wait until its requests settle.
      if (live) await settled();
      await evaluate(`(async () => {
        const style = document.createElement('style');
        style.textContent = '*,*::before,*::after{transition-duration:0s!important;transition-delay:0s!important;animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important;caret-color:transparent!important}';
        document.head.append(style);
        ${theme === 'dark' ? "document.documentElement.setAttribute('data-theme', 'dark');" : theme === 'light' ? "document.documentElement.removeAttribute('data-theme');" : ''}
        await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 4000))]);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      })()`);
    }

    /**
     * How much wider than the window the loaded page is at each width: [{ width, overflow }]. The
     * page is resized, not reloaded, so a layout that follows the window (a media query, a resize
     * listener) is measured as a person resizing it would see it; then it goes back to its size.
     */
    async function sweep(widths = SWEEP_WIDTHS) {
      const out = [];
      const frames = 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))';
      for (const width of widths) {
        await send('Emulation.setDeviceMetricsOverride', { width, height: current?.height ?? VIEWPORTS.desktop.height, deviceScaleFactor: 1, mobile: false });
        const overflow = await evaluate(`(async () => {
          await ${frames};
          await new Promise((r) => setTimeout(r, 100));
          await ${frames};
          const root = document.documentElement;
          return Math.max(0, Math.round(root.scrollWidth - root.clientWidth));
        })()`);
        out.push({ width, overflow });
      }
      if (current) await send('Emulation.setDeviceMetricsOverride', { width: current.width, height: current.height, deviceScaleFactor: 1, mobile: current.mobile });
      return out;
    }

    async function screenshot(out) {
      const { data } = await send('Page.captureScreenshot', { format: 'png' }, 60000);
      mkdirSync(path.dirname(out), { recursive: true });
      writeFileSync(out, Buffer.from(data, 'base64'));
      return out;
    }

    return {
      load,
      screenshot,
      evaluate,
      probe: () => evaluate(PROBE),
      sweep,
      errors: () => [...errors],
      close: () => devtools.send('Target.closeTarget', { targetId }).catch(() => {}),
    };
  }

  async function close() {
    await devtools.send('Browser.close', {}, undefined, 5000).catch(() => {});
    ws.close();
    await new Promise((resolve) => {
      if (started.child.exitCode !== null) return resolve();
      const timer = setTimeout(() => {
        started.child.kill();
        resolve();
      }, 3000);
      started.child.once('exit', () => {
        clearTimeout(timer);
        resolve();
      });
    });
    started.cleanup();
  }

  return { browser: version.product ?? path.basename(executable), executable, open, close };
}

// ---------------------------------------------------------------------------
// Probe: measured in the page, judged here
// ---------------------------------------------------------------------------

const PROBE = `(() => {
  const out = { texts: [], targets: [], gaps: [], overflow: 0, subtle: '', clipped: [], scrollers: [], primary: null, fields: [], controlRows: [], taps: [] };
  const root = document.documentElement;
  out.subtle = getComputedStyle(root).getPropertyValue('--color-text-subtle').trim();
  out.overflow = Math.max(0, Math.round(root.scrollWidth - root.clientWidth));
  const scrolls = (s) => /auto|scroll/.test(s.overflowX);
  const clips = (s) => /hidden|clip/.test(s.overflowX + ' ' + s.overflowY);
  const name = (n) => n.tagName.toLowerCase() + (typeof n.className === 'string' && n.className.trim() ? '.' + n.className.trim().split(/\\s+/)[0] : '');
  // Text cut by a box that hides overflow, or by the viewport when the page cannot scroll sideways.
  // An ellipsis or a line clamp is a designed cut that shows itself, so it does not count; text
  // inside a scroll container can be reached, and the scroller measures below judge it.
  const clippedBy = (el, range, text) => {
    const rects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
    if (!rects.length) return null;
    const ink = { left: Math.min(...rects.map((r) => r.left)), right: Math.max(...rects.map((r) => r.right)), top: Math.min(...rects.map((r) => r.top)), bottom: Math.max(...rects.map((r) => r.bottom)) };
    const labelled = el.closest('[title],[aria-label]');
    const full = labelled ? (labelled.getAttribute('title') || labelled.getAttribute('aria-label') || '').replace(/\\s+/g, ' ') : '';
    if (full.includes(text.slice(0, 30))) return null;
    for (let n = el; n && n !== root; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (scrolls(s)) return null;
      if (!clips(s)) continue;
      if (s.textOverflow === 'ellipsis' || (s.webkitLineClamp && s.webkitLineClamp !== 'none')) return null;
      const b = n.getBoundingClientRect();
      if (b.width <= 2 || b.height <= 2) return null;
      const left = b.left + n.clientLeft;
      const top = b.top + n.clientTop;
      if (ink.left < left - 1 || ink.right > left + n.clientWidth + 1 || ink.top < top - 1 || ink.bottom > top + n.clientHeight + 1) return n === el ? 'its own box' : name(n);
    }
    if (out.overflow <= 1 && (ink.right > innerWidth + 1 || ink.left < -1)) return 'the viewport';
    return null;
  };
  const hidden = (el) => el.closest('[hidden],[aria-hidden="true"],template,noscript,svg,head');
  const visible = (el) => {
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1 && r.right > 0 && r.bottom > 0;
  };
  const backgrounds = (el) => {
    const chain = [];
    for (let n = el; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage !== 'none') return null;
      if (s.backgroundColor && s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent') chain.push(s.backgroundColor);
    }
    return chain;
  };
  const CONTROL = 'a,button,input,select,textarea,summary,label,[role=button],[role=tab],[role=option],[role=menuitem],[role=switch],[role=checkbox],[role=radio]';
  const rect = (r) => ({ x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) });
  // The surface a text sits on: its painted layers from the top down to the first opaque color or
  // linear gradient. Null for an image, and for a control or a small mark (a tag, a sticker), whose
  // label the contrast pairs already hold.
  const paintUnder = (el, text) => {
    const layers = [];
    let owner = null;
    for (let n = el; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      const clipText = s.backgroundClip === 'text' || s.webkitBackgroundClip === 'text';
      const image = clipText ? 'none' : s.backgroundImage;
      const color = clipText || s.backgroundColor === 'rgba(0, 0, 0, 0)' || s.backgroundColor === 'transparent' ? null : s.backgroundColor;
      if (image === 'none' && !color) continue;
      if (!owner) {
        owner = n;
        const r = n.getBoundingClientRect();
        if (n.closest(CONTROL) || r.width < 48 || r.height < 32 || r.width * r.height < 4000) return null;
      }
      if (image !== 'none') {
        if (!/^linear-gradient\\(/.test(image) || /url\\(|\\),\\s*[a-z-]*gradient\\(/.test(image)) return null;
        return { layers, gradient: image, box: rect(n.getBoundingClientRect()), text };
      }
      layers.push(color);
      if (!color.startsWith('rgba(') && !color.includes('/')) break;
    }
    return { layers, text };
  };
  const blocks = new Map();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const text = node.textContent.replace(/\\s+/g, ' ').trim();
    const el = node.parentElement;
    if (!text || !el || seen.has(el) || hidden(el) || !visible(el)) continue;
    seen.add(el);
    let block = el;
    while (block.parentElement && getComputedStyle(block).display.startsWith('inline')) block = block.parentElement;
    if (!blocks.has(block)) blocks.set(block, blocks.size);
    const s = getComputedStyle(el);
    const range = document.createRange();
    range.selectNodeContents(node);
    const lines = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top))).size;
    const cut = clippedBy(el, range, text);
    if (cut) out.clipped.push({ text: text.slice(0, 40), by: cut });
    out.texts.push({
      y: Math.round(el.getBoundingClientRect().top + scrollY),
      chrome: Boolean(el.closest('nav,header,[role=navigation],[role=tablist],[role=banner]')),
      primary: Boolean(el.closest('[data-primary]')),
      text: text.slice(0, 60), length: text.length, tag: el.tagName.toLowerCase(),
      size: parseFloat(s.fontSize), weight: Number(s.fontWeight) || 400,
      family: s.fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, '').toLowerCase(),
      align: getComputedStyle(block).textAlign, block: blocks.get(block), lines,
      control: Boolean(el.closest('button,summary,select,[role=button],[role=tab],[role=option],[role=menuitem],[role=switch]')),
      color: s.color, backgrounds: backgrounds(el), disabled: Boolean(el.closest(':disabled,[aria-disabled="true"]')),
      paint: paintUnder(el, rect(range.getBoundingClientRect())),
    });
  }
  const interactive = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=tab],[role=checkbox],[role=radio],[role=switch],[role=menuitem],[role=option],[tabindex]:not([tabindex="-1"])';
  for (const el of document.querySelectorAll(interactive)) {
    if (hidden(el) || !visible(el)) continue;
    const s = getComputedStyle(el);
    if (el.tagName === 'A' && s.display === 'inline' && (el.parentElement?.textContent.trim().length ?? 0) > el.textContent.trim().length) continue;
    const r = el.getBoundingClientRect();
    let w = r.width;
    let h = r.height;
    if (el.type === 'checkbox' || el.type === 'radio') {
      const label = el.closest('label') || (el.id && document.querySelector('label[for="' + CSS.escape(el.id) + '"]'));
      if (label) {
        const lr = label.getBoundingClientRect();
        w = Math.max(w, lr.width);
        h = Math.max(h, lr.height);
      }
    }
    // A stretched link: an absolutely positioned ::before or ::after makes the box it covers clickable.
    for (const pseudo of ['::before', '::after']) {
      const p = getComputedStyle(el, pseudo);
      if (p.position !== 'absolute' || p.content === 'none' || p.content === 'normal') continue;
      let cb = s.position === 'static' ? el.parentElement : el;
      while (cb && getComputedStyle(cb).position === 'static') cb = cb.parentElement;
      if (!cb) continue;
      const px = (v) => (v.endsWith('px') ? parseFloat(v) : null);
      const span = (size, a, b, own) => (px(a) !== null && px(b) !== null ? size - px(a) - px(b) : px(own) ?? 0);
      w = Math.max(w, span(cb.clientWidth, p.left, p.right, p.width));
      h = Math.max(h, span(cb.clientHeight, p.top, p.bottom, p.height));
    }
    if (w < 24 || h < 24) out.targets.push({ tag: el.tagName.toLowerCase(), name: (el.getAttribute('aria-label') || el.textContent || el.getAttribute('type') || '').trim().slice(0, 40), w: Math.round(w), h: Math.round(h) });
  }
  // Sideways scrollers: a static view shows only what fits, so a table's hidden columns and a
  // navigation row cut mid-item read as broken unless the edge fades.
  const faded = (n) => n && [getComputedStyle(n).maskImage, getComputedStyle(n).webkitMaskImage, getComputedStyle(n, '::before').backgroundImage, getComputedStyle(n, '::after').backgroundImage].some((v) => v && v !== 'none');
  for (const el of document.body.querySelectorAll('*')) {
    if (hidden(el) || !visible(el)) continue;
    const s = getComputedStyle(el);
    if (!scrolls(s) || el.scrollWidth <= el.clientWidth + 1) continue;
    const edge = Math.min(el.getBoundingClientRect().left + el.clientLeft + el.clientWidth, innerWidth);
    const beyond = (r) => r.left >= edge - 1;
    const across = (r) => r.left < edge - 1 && r.right > edge + 1;
    const table = el.querySelector('table');
    if (table) {
      const row = table.querySelector('tr');
      const cells = row ? [...row.children].map((c) => c.getBoundingClientRect()) : [];
      // A section header spanning the whole row names a group, not a row, so it need not stay pinned.
      const firsts = [...table.querySelectorAll('tr > :first-child')].filter((c) => !(c.colSpan > 1 && c.colSpan >= cells.length));
      const stickyFirst = firsts.length > 0 && firsts.every((c) => getComputedStyle(c).position === 'sticky');
      out.scrollers.push({ kind: 'table', name: name(el), columns: cells.length, hidden: cells.filter(beyond).length, cut: cells.filter(across).length, stickyFirst });
      continue;
    }
    if (!el.closest('nav,header,[role=navigation],[role=tablist]') && !el.querySelector('[role=tab]')) continue;
    const items = [...el.querySelectorAll(interactive)].filter((i) => !hidden(i) && visible(i));
    out.scrollers.push({
      kind: 'nav', name: name(el), items: items.length, faded: faded(el) || faded(el.parentElement),
      hidden: items.filter((i) => beyond(i.getBoundingClientRect())).length,
      cut: items.filter((i) => across(i.getBoundingClientRect())).map((i) => i.textContent.replace(/\\s+/g, ' ').trim().slice(0, 24)),
    });
  }
  // The primary action: controls painted in the accent. Where the first one starts, and whether it is pinned.
  if (getComputedStyle(root).getPropertyValue('--color-accent').trim()) {
    const swatch = document.createElement('i');
    swatch.style.backgroundColor = 'var(--color-accent)';
    document.body.appendChild(swatch);
    const accent = getComputedStyle(swatch).backgroundColor;
    swatch.remove();
    const actions = [...document.querySelectorAll('button,a[href],[role=button],input[type=submit]')].filter((a) => !hidden(a) && visible(a) && getComputedStyle(a).backgroundColor === accent);
    const pinned = (a) => { for (let n = a; n; n = n.parentElement) if (['fixed', 'sticky'].includes(getComputedStyle(n).position)) return true; return false; };
    if (actions.length) {
      const first = actions.reduce((a, b) => (a.getBoundingClientRect().top <= b.getBoundingClientRect().top ? a : b));
      out.primary = { name: first.textContent.replace(/\\s+/g, ' ').trim().slice(0, 40), top: Math.round(first.getBoundingClientRect().top + scrollY), pinned: actions.some(pinned) };
    }
  }
  // Fields a person types in, with the size of their text: Safari on an iPhone zooms the page into one under 16 px.
  const NOT_TYPED = ['checkbox', 'radio', 'range', 'color', 'file', 'hidden', 'submit', 'button', 'reset', 'image'];
  for (const f of document.querySelectorAll('input,select,textarea,[contenteditable=""],[contenteditable="true"]')) {
    if (hidden(f) || !visible(f) || f.disabled || f.readOnly) continue;
    if (f.tagName === 'INPUT' && NOT_TYPED.includes((f.getAttribute('type') || '').toLowerCase())) continue;
    const label = f.getAttribute('aria-label') || f.getAttribute('placeholder') || (f.labels && f.labels[0] ? f.labels[0].textContent : '') || name(f);
    // The height a finger meets: the field's own box, or its parent's when the parent draws the box around a bare field.
    const fs = getComputedStyle(f);
    const drawn = (s) => (s.backgroundColor !== 'transparent' && s.backgroundColor !== 'rgba(0, 0, 0, 0)') || parseFloat(s.borderBottomWidth) > 0;
    const box = !drawn(fs) && f.parentElement && drawn(getComputedStyle(f.parentElement)) ? f.parentElement : f;
    out.fields.push({ name: label.replace(/\\s+/g, ' ').trim().slice(0, 40), size: parseFloat(fs.fontSize), h: Math.round(box.getBoundingClientRect().height) });
  }
  // Labelled buttons under 44 px tall with a fill of their own, and the color they sit on: the judge keeps the
  // solid ones (the primary action). Icon-only buttons are about square, so a button must be 1.5 times wider than tall.
  {
  const filled = (c) => c && c !== 'transparent' && c !== 'rgba(0, 0, 0, 0)';
  const under = (el) => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (filled(c)) return c; } return ''; };
  for (const el of document.querySelectorAll('button,a[href],[role=button],input[type=submit],input[type=button]')) {
    if (hidden(el) || !visible(el) || el.disabled) continue;
    const r = el.getBoundingClientRect();
    const fill = getComputedStyle(el).backgroundColor;
    if (r.height >= 44 || r.height < 16 || r.width < r.height * 1.5 || !filled(fill)) continue;
    const label = el.getAttribute('aria-label') || el.textContent || el.value || '';
    out.taps.push({ name: label.replace(/\\s+/g, ' ').trim().slice(0, 30), h: Math.round(r.height), fill, under: under(el.parentElement) });
  }
  }
  // Controls side by side: boxed ones (their own border or fill; a ghost button is not boxed) whose boxes overlap
  // vertically and stand at most 24 px apart, chained into rows. A row with heights more than 2 px apart is kept.
  {
  const painted = (c) => c && c !== 'transparent' && c !== 'rgba(0, 0, 0, 0)';
  const boxed = (el) => {
    const s = getComputedStyle(el);
    return painted(s.backgroundColor) || ['Top', 'Bottom'].some((side) => parseFloat(s['border' + side + 'Width']) > 0 && s['border' + side + 'Style'] !== 'none' && painted(s['border' + side + 'Color']));
  };
  const NOT_BOXED = ['checkbox', 'radio', 'range', 'color', 'file', 'hidden', 'image'];
  const controls = [...document.querySelectorAll('button,input,select,[role=combobox],[role=button]')].filter((el) => {
    if (hidden(el) || !visible(el) || el.matches('[role=tab],[role=menuitem],[role=option],[role=switch]')) return false;
    if (el.tagName === 'INPUT' && NOT_BOXED.includes((el.getAttribute('type') || '').toLowerCase())) return false;
    const r = el.getBoundingClientRect();
    return r.height >= 20 && r.height <= 64 && boxed(el);
  }).map((el) => ({ el, r: el.getBoundingClientRect() })).filter((a, i, all) => !all.some((b, j) => j !== i && b.el.contains(a.el)));
  const parent = controls.map((_, i) => i);
  const leader = (i) => (parent[i] === i ? i : (parent[i] = leader(parent[i])));
  for (let i = 0; i < controls.length; i++) for (let j = 0; j < controls.length; j++) {
    if (i === j) continue;
    const a = controls[i].r, b = controls[j].r;
    const overlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    const gap = b.left - a.right;
    if (overlap >= Math.min(a.height, b.height) / 2 && gap >= -1 && gap <= 24) parent[leader(i)] = leader(j);
  }
  const rows = new Map();
  controls.forEach((c, i) => rows.set(leader(i), [...(rows.get(leader(i)) || []), c]));
  for (const row of rows.values()) {
    const heights = row.map((c) => Math.round(c.r.height));
    if (row.length < 2 || Math.max(...heights) - Math.min(...heights) <= 2) continue;
    row.sort((a, b) => a.r.left - b.r.left);
    out.controlRows.push(row.map((c) => ({ tag: c.el.tagName.toLowerCase(), name: (c.el.getAttribute('aria-label') || c.el.textContent || c.el.getAttribute('placeholder') || '').replace(/\\s+/g, ' ').trim().slice(0, 30), h: Math.round(c.r.height) })));
  }
  }
  // Gaps between stacked siblings. Containers alike (same tag and classes, as the rows of a list are) give
  // at most 3 together, so a long list of equal rows counts like one list, not like the whole page.
  const given = new Map();
  for (const parent of document.body.querySelectorAll('*')) {
    if (hidden(parent) || parent.children.length < 3) continue;
    const kids = [...parent.children].filter((k) => visible(k) && !['absolute', 'fixed'].includes(getComputedStyle(k).position));
    const kind = parent.tagName + ' ' + (parent.getAttribute('class') || '');
    for (let i = 1; i < kids.length && (given.get(kind) ?? 0) < 3; i++) {
      const a = kids[i - 1].getBoundingClientRect();
      const b = kids[i].getBoundingClientRect();
      const gap = Math.round(b.top - a.bottom);
      if (gap > 0 && Math.abs(b.left - a.left) < 2) {
        out.gaps.push(gap);
        given.set(kind, (given.get(kind) ?? 0) + 1);
      }
    }
  }
  // Design measures: text blocks, the hero moment, surfaces and the radii of controls, in page coordinates.
  const box = (r) => ({ x: Math.round(r.left + scrollX), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height) });
  // The navigation the brief requires: each nav landmark, or the aside that holds one (a sidebar). Every direction
  // carries the same areas, so its boxes are marked and left out of the layout similarity.
  const navRegions = [...document.querySelectorAll('nav,[role=navigation]')].map((n) => n.closest('aside,[role=complementary]') ?? n);
  const navBox = (el, r) => (navRegions.some((n) => n.contains(el)) ? { ...box(r), nav: true } : box(r));
  out.blocks = [...blocks.keys()].map((b) => navBox(b, b.getBoundingClientRect()));
  // A top bar's areas: in a horizontal navigation near the top, the longest run of visible links or tabs under one
  // parent, so a wordmark or an account link beside the list does not count. Tabs inside main move between the
  // sections of one page, so they are not the top bar.
  out.topNav = null;
  for (const n of document.querySelectorAll('nav,[role=navigation]')) {
    if (hidden(n) || !visible(n) || n.closest('main,[role=main]')) continue;
    const r = n.getBoundingClientRect();
    if (r.top + scrollY > 160 || r.width < r.height * 3) continue;
    const runs = new Map();
    for (const a of n.querySelectorAll('a[href],[role=tab],[role=menuitem]')) {
      if (hidden(a) || !visible(a)) continue;
      const item = a.parentElement && a.parentElement.tagName === 'LI' ? a.parentElement : a;
      runs.set(item.parentElement, (runs.get(item.parentElement) || 0) + 1);
    }
    const areas = Math.max(0, ...runs.values());
    if (areas > (out.topNav ? out.topNav.areas : 0)) out.topNav = { areas, y: Math.round(r.top + scrollY), w: Math.round(r.width) };
  }
  const hero = document.querySelector('[data-hero]');
  out.hero = !hero ? null : visible(hero) ? box(hero.getBoundingClientRect()) : { hidden: true };
  const job = document.querySelector('[data-primary]');
  out.job = !job ? null : visible(job) ? box(job.getBoundingClientRect()) : { hidden: true };
  const painted = (s) => s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent';
  const behind = (el) => {
    for (let n = el.parentElement; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (painted(s)) return s.backgroundColor;
    }
    return 'rgb(255, 255, 255)';
  };
  const edges = (s) => ['Top', 'Right', 'Bottom', 'Left'].filter((k) => parseFloat(s['border' + k + 'Width']) >= 1 && s['border' + k + 'Style'] !== 'none' && !/, 0\\)$/.test(s['border' + k + 'Color']));
  out.surfaces = [];
  out.radii = [];
  out.media = [];
  // A card, whatever its class: its own background over its parent's, a border or a shadow, a radius, and at most
  // 60% of the viewport wide (wider is a surface such as a page panel). Card soup is a card inside a card.
  const cards = new Set();
  out.cardSoup = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (['IMG', 'CANVAS', 'VIDEO', 'svg'].includes(el.tagName) && !el.parentElement.closest('svg') && visible(el)) {
      const r = el.getBoundingClientRect();
      if (r.width * r.height >= 1600) out.media.push(navBox(el, r));
      continue;
    }
    if (hidden(el) || !visible(el)) continue;
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const radius = Math.round(parseFloat(s.borderTopLeftRadius) || 0);
    const bg = painted(s) && s.backgroundColor !== behind(el) ? s.backgroundColor : null;
    const sides = edges(s);
    const shadow = s.boxShadow !== 'none';
    if (el.matches(CONTROL)) {
      if ((bg || sides.length === 4) && radius > 0 && radius < r.height / 2) out.radii.push(radius);
      continue;
    }
    if (r.width < 48 || r.height < 32 || r.width * r.height < 4000) continue;
    if (!bg && sides.length < 4 && !shadow) continue;
    out.surfaces.push({ ...navBox(el, r), bg: bg ?? behind(el), border: sides.length === 4 ? s.borderTopColor : null, shadow, radius });
    if (bg && (sides.length === 4 || shadow) && radius > 0 && r.width <= innerWidth * 0.6) {
      let outer = null;
      for (let n = el.parentElement; n && !outer; n = n.parentElement) if (cards.has(n)) outer = n;
      if (outer) {
        const o = outer.getBoundingClientRect();
        out.cardSoup.push({ tag: el.tagName.toLowerCase(), text: (el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height), outer: { w: Math.round(o.width), h: Math.round(o.height) } });
      }
      cards.add(el);
    }
  }
  return out;
})()`;

const near = (a, b) => a && b && Math.abs(a.r - b.r) < 0.01 && Math.abs(a.g - b.g) < 0.01 && Math.abs(a.b - b.b) < 0.01;

/** The surfaces too loud to carry text, whatever the contrast: saturated mid-tones (color.md). */
export const LOUD = { minL: 0.5, maxL: 0.9, minC: 0.1 };
const isLoud = (c) => c.l >= LOUD.minL && c.l < LOUD.maxL && c.c > LOUD.minC;

const splitTop = (s) => {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') depth++;
    else if (s[i] === ')') depth--;
    else if (s[i] === ',' && depth === 0) {
      parts.push(s.slice(start, i).trim());
      start = i + 1;
    }
  }
  return [...parts, s.slice(start).trim()];
};
const SIDES = { top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] };
const ANGLE_UNITS = { deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360 };

/**
 * Reads a computed `linear-gradient()` painted on a box of { w, h }: its angle in degrees, the
 * length of its gradient line in px and its stops as { color, at } with `at` from 0 to 1.
 * Null for anything else.
 */
export function parseGradient(image, box) {
  const m = /^linear-gradient\((.*)\)$/s.exec(String(image).trim());
  if (!m) return null;
  const parts = splitTop(m[1]);
  let angle = 180;
  if (/^(-?[\d.]+(deg|grad|rad|turn)\b|to\s|in\s)/.test(parts[0])) {
    const head = parts.shift();
    const a = /^(-?[\d.]+)(deg|grad|rad|turn)\b/.exec(head);
    const to = /^to\s+(.+?)(?:\s+in\s.*)?$/.exec(head);
    if (a) angle = Number(a[1]) * ANGLE_UNITS[a[2]];
    else if (to) {
      const [x, y] = to[1].split(/\s+/).reduce(([x, y], side) => [x + (SIDES[side]?.[0] ?? 0), y + (SIDES[side]?.[1] ?? 0)], [0, 0]);
      angle = (Math.atan2(x * box.h, -y * box.w) * 180) / Math.PI;
    }
  }
  const rad = (angle * Math.PI) / 180;
  const length = Math.abs(box.w * Math.sin(rad)) + Math.abs(box.h * Math.cos(rad)) || 1;
  const stops = [];
  for (const part of parts) {
    let end = part.indexOf(' ');
    if (/^[a-z-]+\(/i.test(part)) {
      let depth = 0;
      for (end = 0; end < part.length; end++) {
        if (part[end] === '(') depth++;
        else if (part[end] === ')' && --depth === 0) break;
      }
      end++;
    }
    if (end <= 0) end = part.length;
    const color = parseColor(part.slice(0, end));
    if (!color) {
      if (/^-?[\d.]+(%|px)?$/.test(part)) continue; // a color hint
      return null;
    }
    const at = part.slice(end).trim().split(/\s+/).filter(Boolean).map((p) => (p.endsWith('%') ? parseFloat(p) / 100 : p.endsWith('px') ? parseFloat(p) / length : NaN));
    if (at.some((v) => !Number.isFinite(v))) return null;
    if (!at.length) stops.push({ color, at: null });
    for (const v of at) stops.push({ color, at: v });
  }
  if (!stops.length) return null;
  if (stops[0].at === null) stops[0].at = 0;
  if (stops.at(-1).at === null) stops.at(-1).at = 1;
  for (let i = 1; i < stops.length; i++) {
    if (stops[i].at === null) {
      const j = stops.findIndex((s, k) => k > i && s.at !== null);
      stops[i].at = stops[i - 1].at + (stops[j].at - stops[i - 1].at) / (j - i + 1);
    }
    stops[i].at = Math.max(stops[i].at, stops[i - 1].at);
  }
  return { angle, length, stops };
}

const lab = (c) => {
  const { l, c: ch, h, alpha } = oklchOf(c);
  return [l, ch * Math.cos((h * Math.PI) / 180), ch * Math.sin((h * Math.PI) / 180), alpha];
};

/** The gradient's color at `t` (0–1 along its line), mixed in OKLab. */
function gradientAt({ stops }, t) {
  const x = Math.min(1, Math.max(0, t));
  const i = stops.findIndex((s) => s.at >= x);
  if (i <= 0) return stops[i === 0 ? 0 : stops.length - 1].color;
  const [a, b] = [stops[i - 1], stops[i]];
  const f = b.at === a.at ? 1 : (x - a.at) / (b.at - a.at);
  const [la, lb] = [lab(a.color), lab(b.color)];
  const [L, A, B, alpha] = la.map((v, k) => v + (lb[k] - v) * f);
  const [r, g, bl] = oklabToSrgb(L, A, B);
  return { r, g, b: bl, alpha };
}

/**
 * The colors under a text, from its probed `paint`: its layers painted over the page, or over a
 * linear gradient sampled at the start, middle and end of the text box. Empty when unreadable.
 */
export function surfaceColors(paint, base) {
  let below = [base];
  if (paint.gradient) {
    const g = parseGradient(paint.gradient, paint.box);
    if (!g) return [];
    const rad = (g.angle * Math.PI) / 180;
    const center = { x: paint.box.x + paint.box.w / 2, y: paint.box.y + paint.box.h / 2 };
    const y = paint.text.y + paint.text.h / 2;
    const xs = [paint.text.x + 2, paint.text.x + paint.text.w / 2, paint.text.x + paint.text.w - 2];
    below = xs.map((x) => composite(gradientAt(g, ((x - center.x) * Math.sin(rad) - (y - center.y) * Math.cos(rad)) / g.length + 0.5), base));
  }
  const layers = paint.layers.map(parseColor);
  if (layers.some((c) => !c)) return [];
  return below.map((c) => layers.reduceRight((back, top) => (top.alpha < 1 ? composite(top, back) : top), c));
}

/**
 * The widths between the two captures at which the page is wider than the window, from sweep():
 * one Horizontal overflow finding that names them.
 */
export function judgeSweep(sweep, where = {}) {
  const wide = (sweep ?? []).filter((s) => s.overflow > 1);
  if (!wide.length) return [];
  const at = wide.map((s) => `${s.overflow}px wider than a ${s.width}px window`).join(', ');
  return [{ check: 'Horizontal overflow', level: 'block', file: where.file ?? null, line: null, detail: `the page is ${at} (between desktop and mobile, ${where.theme ?? 'light'})`, source: 'rendered' }];
}

/** Turns probe measurements into anti-slop findings. `where`: { file, viewport, theme }. */
export function judgeProbe(probe, where = {}) {
  const findings = [];
  const add = (check, level, detail) => findings.push({ check, level, file: where.file ?? null, line: null, detail: `${detail} (${where.viewport ?? 'desktop'}, ${where.theme ?? 'light'})`, source: 'rendered' });
  const texts = probe.texts ?? [];
  // A control centers its own label (a button, a chip): that is not a centered layout.
  const blocks = new Map(texts.filter((t) => !t.control).map((t) => [t.block, t.align]));
  const isCenter = (a) => a === 'center' || a === '-webkit-center';
  const centered = [...blocks.values()].filter(isCenter).length;
  if (blocks.size >= 5 && centered / blocks.size > 0.4) add('Everything centered', 'block', `${Math.round((centered / blocks.size) * 100)}% of text blocks are centered`);
  // The chrome is judged once, on the default screen; a state variant carries the same top bar.
  const areas = probe.topNav?.areas ?? 0;
  if (where.viewport !== 'mobile' && (!where.state || where.state === 'default') && areas > MAX_TOP_BAR_AREAS) {
    add('Crowded top bar', 'warn', `the top bar holds ${areas} area links; past ${MAX_TOP_BAR_AREAS}, lay out the recipe's sidebar form (layout.md, Navigation)`);
  }
  if (where.viewport !== 'mobile') {
    const long = texts.find((t) => isCenter(t.align) && t.lines > 2);
    if (long) add('Everything centered', 'block', `centered text of ${long.lines} lines: "${long.text}"`);
  }
  // By characters, so a short bold label weighs what it reads. A loading, empty or error variant keeps the default
  // screen's chrome, judged there: only its data region ([data-primary]) counts.
  const state = where.state && where.state !== 'default';
  const weighed = state && texts.some((t) => t.primary) ? texts.filter((t) => t.primary) : texts;
  if (weighed.length >= 10) {
    const chars = (list) => list.reduce((n, t) => n + (t.length ?? t.text?.length ?? 0), 0);
    const all = chars(weighed);
    const bold = all ? chars(weighed.filter((t) => t.weight >= 600)) / all : 0;
    if (bold > 0.3) add('Everything bold', 'warn', `${Math.round(bold * 100)}% of the ${state ? "data region's " : ''}text, by characters, at weight 600 or more`);
  }
  if (texts.length >= 5) {
    const sizes = texts.map((t) => t.size).filter((s) => s > 0);
    const ratio = Math.max(...sizes) / Math.min(...sizes);
    if (ratio < 1.5) add('Flat hierarchy', 'warn', `largest text is ${ratio.toFixed(2)}× the smallest`);
  }
  const gaps = probe.gaps ?? [];
  if (gaps.length >= 8) {
    const counts = new Map();
    for (const g of gaps) counts.set(g, (counts.get(g) ?? 0) + 1);
    const [value, count] = [...counts].sort((a, b) => b[1] - a[1])[0];
    if (count / gaps.length > 0.75) add('Uniform spacing', 'warn', `${Math.round((count / gaps.length) * 100)}% of sibling gaps are ${value}px`);
  }
  const soup = probe.cardSoup ?? [];
  if (soup.length) add('Card soup', 'warn', `${soup.length} card${soup.length === 1 ? '' : 's'} inside a card, e.g. ${soup.slice(0, 3).map((c) => `<${c.tag}> ${c.w}×${c.h}${c.text ? ` "${c.text}"` : ''} in a ${c.outer.w}×${c.outer.h} card`).join('; ')}`);
  const uneven = probe.controlRows ?? [];
  if (uneven.length) add('Uneven control row', 'warn', `${uneven.length} row${uneven.length === 1 ? '' : 's'} of controls side by side at different heights, e.g. ${uneven.slice(0, 2).map((row) => row.map((c) => `<${c.tag}>${c.name ? ` "${c.name}"` : ''} ${c.h}px`).join(', ')).join('; ')}: give the row one control height`);
  if (probe.targets?.length) add('Tiny targets', 'block', `${probe.targets.length} target${probe.targets.length === 1 ? '' : 's'} under 24 × 24 px, e.g. ${probe.targets.slice(0, 3).map((t) => `<${t.tag}> "${t.name}" ${t.w}×${t.h}`).join('; ')}`);
  if (probe.overflow > 1) add('Horizontal overflow', 'block', `the page is ${probe.overflow}px wider than the ${VIEWPORTS[where.viewport ?? 'desktop'].width}px viewport`);
  if (where.viewport === 'mobile') judgeMobile(probe, add);
  const subtle = parseColor(probe.subtle);
  const low = [];
  for (const t of texts) {
    if (t.disabled || !t.backgrounds) continue;
    const fg = parseColor(t.color);
    if (!fg) continue;
    let back = { r: where.theme === 'dark' ? 0 : 1, g: where.theme === 'dark' ? 0 : 1, b: where.theme === 'dark' ? 0 : 1, alpha: 1 };
    let readable = true;
    for (const c of [...t.backgrounds].reverse()) {
      const color = parseColor(c);
      if (!color) {
        readable = false;
        break;
      }
      back = color.alpha < 1 ? { ...back, r: color.alpha * color.r + (1 - color.alpha) * back.r, g: color.alpha * color.g + (1 - color.alpha) * back.g, b: color.alpha * color.b + (1 - color.alpha) * back.b } : color;
    }
    if (!readable) continue;
    const large = t.size >= 24 || (t.size >= 18.66 && t.weight >= 700);
    const min = large || near(fg, subtle) ? 3 : 4.5;
    const ratio = contrastRatio(fg, back);
    if (ratio + 0.005 < min) low.push(`"${t.text}" ${ratio.toFixed(2)}:1 < ${min}:1`);
  }
  if (low.length) add('Text contrast', 'block', `${low.length} text element${low.length === 1 ? '' : 's'} below the minimum, e.g. ${low.slice(0, 3).join('; ')}`);
  const page = { r: where.theme === 'dark' ? 0 : 1, g: where.theme === 'dark' ? 0 : 1, b: where.theme === 'dark' ? 0 : 1, alpha: 1 };
  const loud = [];
  for (const t of texts) {
    if (!t.paint) continue;
    const hit = surfaceColors(t.paint, page).map(oklchOf).find(isLoud);
    if (hit) loud.push(`"${t.text}" on oklch(${hit.l.toFixed(2)} ${hit.c.toFixed(2)} ${Math.round(hit.h)})`);
  }
  if (loud.length) add('Text on loud color', 'block', `${loud.length} text element${loud.length === 1 ? ' sits' : 's sit'} on a saturated mid-tone (L ${LOUD.minL}–${LOUD.maxL}, C over ${LOUD.minC}), e.g. ${loud.slice(0, 3).join('; ')}; set text on a tint (C 0.06 or less) or a deep surface (L 0.40 or less), and keep full chroma for thin marks (color.md)`);
  return findings;
}

/** How far down the page, in mobile screens, the primary action may start when nothing pins it. */
export const PRIMARY_REACH = 2;
/** The widest table layout.md turns into one card per row on mobile; a wider one scrolls with its first column sticky. */
export const CARD_TABLE_COLUMNS = 5;

/** What a static 390 px view hides or cuts: clipped text, hidden columns, cut navigation, an action out of reach. */
/** The text size under which Safari on an iPhone zooms the page into a field that gets focus. */
export const MIN_FIELD_TEXT = 16;
/** The height fields and primary buttons reach on a phone (layout.md: `control-h` below 768 px). */
export const MIN_TAP = 44;
/** The contrast between a button's fill and what it sits on from which the button reads as solid: the primary action. */
export const SOLID_FILL = 3;

function judgeMobile(probe, add) {
  const clipped = probe.clipped ?? [];
  if (clipped.length) add('Clipped text', 'block', `${clipped.length} text${clipped.length === 1 ? '' : 's'} cut off, e.g. ${clipped.slice(0, 3).map((c) => `"${c.text}" by ${c.by}`).join('; ')}; let it wrap, or shorten it with an ellipsis`);
  for (const s of probe.scrollers ?? []) {
    if (s.kind === 'table' && !s.stickyFirst && (s.hidden || s.cut)) {
      const fix = s.columns <= CARD_TABLE_COLUMNS ? `make each row a card, as layout.md does up to ${CARD_TABLE_COLUMNS} columns, or keep the first column sticky` : 'keep the first column sticky (layout.md)';
      add('Hidden columns', 'block', `the table in ${s.name} scrolls sideways with its first column, cutting or hiding ${s.hidden + s.cut} of its ${s.columns} columns; ${fix}`);
    }
    if (s.kind !== 'nav' || s.faded) continue;
    if (s.cut.length) add('Cut-off chrome', 'block', `navigation cut by the edge of ${s.name}: ${s.cut.map((t) => `"${t}"`).join(', ')}; wrap it, shorten it, fade the edge or move items into a menu`);
    else if (s.hidden) add('Cut-off chrome', 'warn', `${s.hidden} of ${s.items} navigation items in ${s.name} are out of view, with nothing showing that the row scrolls`);
  }
  const small = (probe.fields ?? []).filter((f) => f.size < MIN_FIELD_TEXT);
  if (small.length) add('Field zoom', 'block', `${small.length} field${small.length === 1 ? '' : 's'} under ${MIN_FIELD_TEXT} px, e.g. ${small.slice(0, 3).map((f) => `"${f.name}" ${f.size}px`).join('; ')}: Safari on an iPhone zooms the page in when one gets focus; set fields at ${MIN_FIELD_TEXT} px on phones`);
  const solid = (t) => {
    const fill = parseColor(t.fill);
    const back = parseColor(t.under) ?? { r: 1, g: 1, b: 1, alpha: 1 };
    return fill && fill.alpha >= 0.9 && contrastRatio(fill, back) >= SOLID_FILL;
  };
  const short = [
    ...(probe.fields ?? []).filter((f) => f.h && f.h < MIN_TAP).map((f) => `field "${f.name}" ${f.h}px`),
    ...(probe.taps ?? []).filter((t) => t.h < MIN_TAP && solid(t)).map((t) => `button "${t.name}" ${t.h}px`),
  ];
  if (short.length) add('Small tap size', 'warn', `${short.length} field${short.length === 1 ? ' or primary button is' : 's or primary buttons are'} under ${MIN_TAP} px tall on a phone, e.g. ${short.slice(0, 3).join('; ')}: below 768 px they reach ${MIN_TAP} px (layout.md); size them from control-h, which tokens.css raises on phones`);
  const p = probe.primary;
  const reach = PRIMARY_REACH * VIEWPORTS.mobile.height;
  if (p && !p.pinned && p.top > reach) add('Primary action out of reach', 'warn', `"${p.name}" starts at ${p.top}px, below the first ${reach}px, and nothing pins it`);
  const fold = VIEWPORTS.mobile.height;
  const norm = (t) => t.text.toLowerCase().replace(/\s+/g, ' ').trim();
  const top = (probe.texts ?? []).filter((t) => t.y < fold && !t.chrome && !t.control);
  const heading = top.find((t) => t.tag === 'h1');
  if (heading && norm(heading).length >= 4) {
    const twice = top.filter((t) => norm(t) === norm(heading));
    if (twice.length > 1) add('Repeated heading', 'warn', `"${heading.text}" appears ${twice.length} times in the first screen`);
  }
}

// ---------------------------------------------------------------------------
// Design measures: bland work, not broken work
// ---------------------------------------------------------------------------

/** The type contrast a default screen needs: its largest text over its body text (build.md). */
export const MIN_TYPE_CONTRAST = 2;
/** The share of the first desktop viewport under which a hero moment is too small to read first. */
export const MIN_HERO_SHARE = 0.025;
/** The layout similarity, 0–1, at which two directions of an explore run count as the same structure. */
export const MAX_LAYOUT_SIMILARITY = 0.75;

const DEFAULT_SANS = new Set(['inter', 'roboto', 'arial', 'helvetica', 'helvetica neue', 'open sans', 'poppins', 'montserrat', 'lato', 'segoe ui', 'system-ui', '-apple-system', 'blinkmacsystemfont', 'ui-sans-serif', 'sans-serif']);
const grey = (c) => c && Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) < 0.06;

/** The design measures of one default screen, from its probe: type contrast, surfaces, the template signals. */
export function designMeasures(probe) {
  const texts = (probe.texts ?? []).filter((t) => t.size > 0);
  const chars = new Map();
  for (const t of texts) chars.set(t.size, (chars.get(t.size) ?? 0) + t.length);
  const body = [...chars].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? 0;
  const largest = Math.max(0, ...texts.map((t) => t.size));
  const surfaces = probe.surfaces ?? [];
  const treatments = new Set(surfaces.map((s) => `${s.bg}|${s.border ?? ''}|${s.shadow ? 1 : 0}|${s.radius}`));
  const families = new Set(texts.map((t) => t.family).filter(Boolean));
  const rounded = [...surfaces.filter((s) => s.radius > 0 && s.radius < s.h / 2).map((s) => s.radius), ...(probe.radii ?? [])];
  const signals = [];
  if (families.size === 1 && DEFAULT_SANS.has([...families][0])) signals.push(`one default family (${[...families][0]})`);
  if (rounded.length >= 4 && new Set(rounded).size === 1) signals.push(`one radius everywhere (${rounded[0]}px on ${rounded.length} boxes)`);
  if (surfaces.length >= 2 && new Set(surfaces.map((s) => s.bg)).size === 1 && surfaces.every((s) => s.border && grey(parseColor(s.border)) && !s.shadow)) signals.push('grey-bordered boxes on one background as the only surface');
  return { body, largest, typeContrast: body ? Math.round((largest / body) * 100) / 100 : 0, surfaces: treatments.size, families: families.size, signals };
}

/**
 * Findings that say a default screen is bland rather than broken. Run on the default variant in its
 * designed mode at desktop size. `where`: { file, viewport, theme }.
 */
export function judgeDesign(probe, where = {}) {
  const findings = [];
  const add = (check, level, detail) => findings.push({ check, level, file: where.file ?? null, line: null, detail: `${detail} (${where.viewport ?? 'desktop'}, ${where.theme ?? 'light'})`, source: 'rendered' });
  const m = designMeasures(probe);
  if (m.body && m.typeContrast < MIN_TYPE_CONTRAST) add('Weak type contrast', 'block', `the largest text is ${m.largest}px, ${m.typeContrast}× the ${m.body}px body; the hero figure or title needs ${MIN_TYPE_CONTRAST}× or more`);
  const view = VIEWPORTS[where.viewport ?? 'desktop'];
  const hero = probe.hero;
  if (hero?.hidden) add('Hero moment', 'block', 'the [data-hero] element is not visible');
  else if (hero && hero.y >= view.height) add('Hero moment', 'block', `the hero moment starts at ${hero.y}px, below the first ${view.height}px`);
  else if (hero && (hero.w * Math.min(hero.h, view.height - hero.y)) / (view.width * view.height) < MIN_HERO_SHARE) add('Hero moment', 'warn', `the hero moment covers ${hero.w} × ${hero.h}px, under ${MIN_HERO_SHARE * 100}% of the first screen`);
  if (m.surfaces <= 1) add('Single surface', 'warn', `${m.surfaces} surface treatment${m.surfaces === 1 ? '' : 's'}: every region sits on the same box`);
  if (m.signals.length === 3) add('Template fingerprint', 'block', m.signals.join('; '));
  else if (m.signals.length === 2) add('Template fingerprint', 'warn', m.signals.join('; '));
  return findings;
}

/** The share of the first screen a hero may take where the job is a set of records (build.md, Hero and job). */
export const MAX_HERO_SHARE = 0.4;
/** The archetypes whose job is records to browse or compare, so the hero must leave them room. */
export const RECORD_ARCHETYPES = ['table', 'board', 'comparison'];

const inside = (a, b) => a.x >= b.x - 1 && a.y >= b.y - 1 && a.x + a.w <= b.x + b.w + 1 && a.y + a.h <= b.y + b.h + 1;

/**
 * Findings that say the hero moment crowds out the screen's job, on a default screen: the job's
 * start at either width, the hero's share on desktop. `where`: { file, viewport, theme, archetype }.
 */
export function judgeJob(probe, where = {}) {
  const findings = [];
  const add = (check, level, detail) => findings.push({ check, level, file: where.file ?? null, line: null, detail: `${detail} (${where.viewport ?? 'desktop'}, ${where.theme ?? 'light'})`, source: 'rendered' });
  const view = VIEWPORTS[where.viewport ?? 'desktop'];
  const { job, hero } = probe;
  if (job?.hidden) add('Job below the fold', 'block', 'the [data-primary] element is not visible');
  else if (job && job.y >= view.height) add('Job below the fold', 'block', `the screen's job ([data-primary]) starts at ${job.y}px, below the first ${view.height}px; shrink what sits above it`);
  // On mobile everything stacks, so the fold above is the measure; the share is judged on desktop.
  if (where.viewport !== 'mobile' && RECORD_ARCHETYPES.includes(where.archetype) && hero && !hero.hidden && !(job && !job.hidden && (inside(hero, job) || inside(job, hero)))) {
    const shown = Math.max(0, Math.min(hero.y + hero.h, view.height) - Math.max(hero.y, 0));
    const share = (Math.min(hero.w, view.width) * shown) / (view.width * view.height);
    if (share > MAX_HERO_SHARE) add('Oversized hero', 'warn', `on a ${where.archetype} screen the hero moment takes ${Math.round(share * 100)}% of the first screen; keep it to ${MAX_HERO_SHARE * 100}% or less so the records lead`);
  }
  return findings;
}

/**
 * The structure of a screen within its first viewport, as the lines its boxes draw: `x` holds the left
 * and right edges of surfaces, images, charts and the hero moment and the left edges of text blocks,
 * each weighted by the height it spans on screen; `y` holds their top and bottom edges (text blocks:
 * top only), weighted by width. Wrappers wider than half the screen on both axes are left out; their
 * content draws the structure. So is the navigation (boxes marked nav): every direction carries the brief's areas.
 */
export function layoutLines(probe, { width = VIEWPORTS.desktop.width, height = VIEWPORTS.desktop.height } = {}) {
  const x = [];
  const y = [];
  const groups = [['box', probe.surfaces], ['box', probe.media], ['box', probe.hero && !probe.hero.hidden ? [probe.hero] : []], ['text', probe.blocks]];
  for (const [kind, boxes] of groups) {
    for (const b of boxes ?? []) {
      if (b.nav || !(b.w > 0 && b.h > 0) || b.y >= height || b.x >= width || b.y + b.h <= 0 || b.x + b.w <= 0) continue;
      if (b.w > width / 2 && b.h > height / 2) continue;
      const tall = Math.min(b.y + b.h, height) - Math.max(b.y, 0);
      const wide = Math.min(b.x + b.w, width) - Math.max(b.x, 0);
      x.push([b.x, tall]);
      y.push([b.y, wide]);
      if (kind === 'box') {
        x.push([b.x + b.w, tall]);
        if (b.y + b.h < height) y.push([b.y + b.h, wide]);
      }
    }
  }
  return { x, y };
}

const LINE_BIN = 16;
// A change of density or type scale moves every line by about the same factor and offset; a change of
// composition does not. So each axis is compared at the best of these alignments.
const ALIGN = {
  x: { scales: [0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.15], offsets: [-48, -32, -16, 0, 16, 32, 48] },
  y: { scales: [0.8, 0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.15, 1.2, 1.25], offsets: [-64, -48, -32, -16, 0, 16, 32, 48, 64] },
};

function binLines(lines, scale = 1, offset = 0) {
  const bins = new Map();
  for (const [pos, weight] of lines) {
    const k = Math.round((offset + scale * pos) / LINE_BIN);
    bins.set(k, (bins.get(k) ?? 0) + weight);
  }
  return bins;
}

// The weight of each bin matched by the other set within one bin, over the weight of both sets.
function overlap(a, b) {
  const part = (p, q) => {
    let sum = 0;
    for (const [k, w] of p) sum += Math.min(w, Math.max(q.get(k - 1) ?? 0, q.get(k) ?? 0, q.get(k + 1) ?? 0));
    return sum;
  };
  const total = (p) => [...p.values()].reduce((s, w) => s + w, 0);
  const all = total(a) + total(b);
  return all ? (part(a, b) + part(b, a)) / all : 0;
}

function alignedOverlap(a, b, { scales, offsets }) {
  if (!a.length || !b.length) return 0;
  let best = 0;
  for (const [p, q] of [[a, b], [b, a]]) {
    const fixed = binLines(p);
    for (const s of scales) for (const o of offsets) best = Math.max(best, overlap(fixed, binLines(q, s, o)));
  }
  return best;
}

/** How much two screens share their structure, 0–1: the mean of their aligned column and row overlaps. */
export function layoutSimilarity(a, b) {
  return (alignedOverlap(a.x, b.x, ALIGN.x) + alignedOverlap(a.y, b.y, ALIGN.y)) / 2;
}

// ---------------------------------------------------------------------------
// Directions and sheets
// ---------------------------------------------------------------------------

const PREVIEW_FILE = /^([a-z0-9][a-z0-9-]*?)(?:\.(loading|empty|error))?\.html$/;
const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function sheetHtml(title, cells) {
  const figure = (cell, width, height, extra = '') => (cell?.file
    ? `<figure><figcaption>${escapeHtml(cell.label)}</figcaption><img src="${escapeHtml(path.basename(cell.file))}" width="${width}" height="${height}"${extra}></figure>`
    : `<figure><figcaption>${escapeHtml(cell?.label ?? '')}</figcaption><div class="missing" style="width:${width}px;height:${height}px">not built</div></figure>`);
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{margin:0;padding:16px;width:1456px;background:#f4f4f5;color:#18181b;font:600 13px/1.3 system-ui,sans-serif}
h1{margin:0 0 12px;font-size:16px}
.row{display:flex;gap:16px;align-items:flex-start;margin-bottom:16px}
figure{margin:0}figcaption{margin-bottom:6px}
img,.missing{display:block;border:1px solid #d4d4d8;object-fit:cover;object-position:top left;background:#fff}
.missing{display:grid;place-items:center;color:#71717a;font-weight:500}
.squint{filter:blur(6px) grayscale(1)}
</style></head><body><h1>${escapeHtml(title)}</h1>
<div class="row">${figure(cells.main, 720, 450)}${figure(cells.mobile, 208, 450)}${figure(cells.squint, 464, 290, ' class="squint"')}</div>
<div class="row">${figure(cells.other, 348, 218)}${figure(cells.loading, 348, 218)}${figure(cells.empty, 348, 218)}${figure(cells.error, 348, 218)}</div>
</body></html>`;
}

/**
 * Captures one direction: per screen, the default variant in its designed mode on desktop and
 * mobile and in the other mode on desktop, plus each state variant on desktop; then a contact sheet.
 * Returns { captures, sheets, findings, layouts, measures }: the last two per screen, from the default
 * desktop capture in the designed mode (layoutLines and designMeasures). `archetypes` maps each screen
 * to its archetype, for the hero's share on record screens (judgeJob).
 */
export async function captureDirection(page, dir, outDir, { screens = null, archetypes = {}, name = path.basename(dir), mode = 'light' } = {}) {
  const files = {};
  for (const f of readdirSync(dir)) {
    const m = PREVIEW_FILE.exec(f);
    if (m) (files[m[1]] ??= {})[m[2] ?? 'default'] = path.join(dir, f);
  }
  const other = mode === 'dark' ? 'light' : 'dark';
  const captures = [];
  const sheets = [];
  const findings = [];
  const layouts = {};
  const measures = {};
  for (const screen of screens ?? Object.keys(files).sort()) {
    const variants = files[screen];
    if (!variants) continue;
    const cells = {};
    const shots = [
      ['main', 'default', mode, 'desktop', `Desktop · ${mode}`],
      ['mobile', 'default', mode, 'mobile', `Mobile · ${mode}`],
      ['other', 'default', other, 'desktop', `Desktop · ${other}`],
      ['loading', 'loading', mode, 'desktop', 'Loading'],
      ['empty', 'empty', mode, 'desktop', 'Empty'],
      ['error', 'error', mode, 'desktop', 'Error'],
    ];
    for (const [cell, variant, theme, viewport, label] of shots) {
      const file = variants[variant];
      if (!file) {
        cells[cell] = { label };
        continue;
      }
      const out = path.join(outDir, `${screen}.${variant}.${theme}.${viewport}.png`);
      await page.load(file, { theme, viewport });
      await page.screenshot(out);
      captures.push(out);
      cells[cell] = { label, file: out };
      const where = { file: path.basename(file), viewport, theme, state: variant };
      const probe = await page.probe();
      findings.push(...judgeProbe(probe, where));
      if (variant === 'default' && theme === mode) findings.push(...judgeJob(probe, { ...where, archetype: archetypes[screen] }));
      if (cell === 'main') {
        findings.push(...judgeDesign(probe, where));
        layouts[screen] = layoutLines(probe);
        measures[screen] = designMeasures(probe);
        findings.push(...judgeSweep(await page.sweep(), where));
      }
      for (const message of page.errors()) findings.push({ check: 'Script error', level: 'warn', file: where.file, line: null, detail: message, source: 'rendered' });
    }
    cells.squint = cells.main.file ? { label: 'Squint test', file: cells.main.file } : { label: 'Squint test' };
    const sheetFile = path.join(outDir, `sheet-${screen}.html`);
    writeFileSync(sheetFile, sheetHtml(`${name} · ${screen}`, cells));
    await page.load(sheetFile, { width: 1488, height: 800 });
    const height = await page.evaluate('document.documentElement.scrollHeight');
    await page.load(sheetFile, { width: 1488, height: Math.min(4000, height) });
    sheets.push(await page.screenshot(path.join(outDir, `sheet-${screen}.png`)));
    unlinkSync(sheetFile);
  }
  const unique = new Map();
  for (const f of findings) {
    const key = `${f.check}|${f.file}`;
    if (!unique.has(key)) unique.set(key, f);
  }
  return { captures, sheets, findings: [...unique.values()], layouts, measures };
}

// ---------------------------------------------------------------------------
// Command line
// ---------------------------------------------------------------------------

/** A page of a running app rather than a preview file. */
export function isUrl(target) {
  return /^https?:\/\//i.test(target ?? '');
}

/** Where a running page's capture goes by default: `.vitrina/live/<path>.<theme>.<viewport>.png`. */
export function liveShotPath(url, theme, viewport, cwd = process.cwd()) {
  const { pathname } = new URL(url);
  const name = pathname.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 60) || 'home';
  return path.join(cwd, '.vitrina', 'live', `${name}.${theme}.${viewport}.png`);
}

export async function main(args, { log = console.log, error = console.error } = {}) {
  if (args.includes('--find')) {
    const found = findBrowser();
    if (found) log(found);
    else error('No Chrome, Edge, Brave or Chromium found. Set VITRINA_BROWSER to one.');
    return found ? 0 : 1;
  }
  const get = (flag, fallback) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : fallback);
  const valued = ['--theme', '--viewport', '--out', '--cookie'];
  const file = args.find((a, i) => !a.startsWith('--') && !valued.includes(args[i - 1]));
  const theme = get('--theme', 'light');
  const viewport = get('--viewport', 'desktop');
  const live = isUrl(file);
  const cookies = args.flatMap((a, i) => (a === '--cookie' && args[i + 1]?.includes('=') ? [args[i + 1]] : [])).map((c) => ({ name: c.slice(0, c.indexOf('=')), value: c.slice(c.indexOf('=') + 1) }));
  if (!file || (!live && !existsSync(file)) || !['light', 'dark'].includes(theme) || !VIEWPORTS[viewport]) {
    error('Usage: node scripts/capture.mjs --find\n       node scripts/capture.mjs <preview.html> [--theme light|dark] [--viewport desktop|mobile] [--out shot.png]\n       node scripts/capture.mjs <url> [--theme light|dark] [--viewport desktop|mobile] [--cookie name=value]... [--out shot.png]');
    return 1;
  }
  const out = path.resolve(get('--out', live ? liveShotPath(file, theme, viewport) : file.replace(/\.html$/, `.${theme}.${viewport}.png`)));
  const browser = await launch();
  try {
    const page = await browser.open();
    await page.load(live ? file : path.resolve(file), { theme, viewport, cookies });
    await page.screenshot(out);
    const state = live ? 'default' : /\.(loading|empty|error)\.html$/.exec(file)?.[1] ?? 'default';
    const where = { file: live ? new URL(file).pathname : path.basename(file), theme, viewport, state };
    const findings = judgeProbe(await page.probe(), where);
    if (viewport === 'desktop') findings.push(...judgeSweep(await page.sweep(), where));
    log(`${browser.browser}: ${out}`);
    for (const f of findings) log(`  ${f.level.padEnd(5)} ${f.check} · ${f.detail}`);
    for (const message of page.errors()) log(`  warn  Script error · ${message}`);
    return findings.some((f) => f.level === 'block') ? 1 : 0;
  } finally {
    await browser.close();
  }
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
