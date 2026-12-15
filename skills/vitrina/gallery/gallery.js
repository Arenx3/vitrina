// Vitrina gallery: grid, focus and compare views over one run's previews.
// Talks to scripts/serve.mjs: /api/runs, /api/runs/<id>, /api/events, /api/choice.

import { pickLanguage, translator } from './i18n.js';

const VIEWPORTS = { desktop: { w: 1440, h: 900 }, mobile: { w: 390, h: 844 } };
const VIEWS = ['grid', 'focus', 'compare'];
const VARIANTS = ['default', 'loading', 'empty', 'error'];
const THEMES = ['auto', 'light', 'dark'];
const AXES = ['theme', 'density', 'typography', 'depth', 'expressiveness'];

const S = {
  runs: [],
  run: null,
  data: null,
  follow: true,
  view: 'grid',
  dir: null,
  screen: null,
  variant: 'default',
  theme: 'auto',
  viewport: 'desktop',
  a: null,
  b: null,
  split: 50,
};

const $ = (id) => document.getElementById(id);

// The gallery's language: ?lang= on its URL, then the brief's locale (from /api/runs), then the browser's.
const asked = new URLSearchParams(location.search).get('lang');
let t = translator('en');

function setLanguage(briefLocale) {
  const lang = pickLanguage([asked, briefLocale, ...(navigator.languages ?? [navigator.language])].filter(Boolean));
  t = translator(lang);
  document.documentElement.lang = lang;
  for (const node of document.querySelectorAll('[data-i18n]')) node.textContent = t(node.dataset.i18n);
  for (const attr of ['title', 'aria-label', 'placeholder']) {
    for (const node of document.querySelectorAll(`[data-i18n-${attr}]`)) node.setAttribute(attr, t(node.getAttribute(`data-i18n-${attr}`)));
  }
  setLive($('live').dataset.state);
}

function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of children.flat()) if (child != null && child !== false) node.append(child);
  return node;
}

async function getJson(url) {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res.json();
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

const directions = () => S.data?.directions ?? [];
const dirById = (id) => directions().find((d) => d.id === id) ?? null;
const modeOf = (d) => (S.theme === 'auto' ? d.mode : S.theme);
const fileFor = (d) => d?.files?.[S.screen]?.[S.variant] ?? null;
const expectedFile = () => (S.variant === 'default' ? `${S.screen}.html` : `${S.screen}.${S.variant}.html`);
const screenName = () => S.data?.screens.find((s) => s.id === S.screen)?.name ?? S.screen ?? '';
const previewUrl = (d, file) => `/runs/${encodeURIComponent(S.run)}/${encodeURIComponent(d.id)}/${encodeURIComponent(file)}?theme=${modeOf(d)}`;
const label = (d) => `${d.letter} · ${d.name}`;

function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  const one = (key, list) => (list.includes(p.get(key)) ? p.get(key) : null);
  const split = Number(p.get('split'));
  return {
    run: p.get('run'),
    view: one('view', VIEWS),
    dir: p.get('dir'),
    screen: p.get('screen'),
    variant: one('state', VARIANTS),
    theme: one('theme', THEMES),
    viewport: one('vp', Object.keys(VIEWPORTS)),
    a: p.get('a'),
    b: p.get('b'),
    split: p.has('split') && Number.isFinite(split) ? split : null,
  };
}

function writeHash() {
  const p = new URLSearchParams();
  if (S.run) p.set('run', S.run);
  p.set('view', S.view);
  if (S.dir) p.set('dir', S.dir);
  if (S.screen) p.set('screen', S.screen);
  p.set('state', S.variant);
  p.set('theme', S.theme);
  p.set('vp', S.viewport);
  if (S.view === 'compare' && S.a && S.b) {
    p.set('a', S.a);
    p.set('b', S.b);
    p.set('split', String(Math.round(S.split)));
  }
  history.replaceState(null, '', `#${p}`);
  document.title = S.run ? `${S.run} · Vitrina` : 'Vitrina';
}

function normalize() {
  const ids = directions().map((d) => d.id);
  if (!ids.includes(S.dir)) S.dir = ids[0] ?? null;
  const screens = S.data?.screens ?? [];
  if (!screens.some((s) => s.id === S.screen)) S.screen = screens[0]?.id ?? null;
  if (S.variant !== 'default' && !directions().some((d) => d.files?.[S.screen]?.[S.variant])) S.variant = 'default';
  if (!ids.includes(S.a)) S.a = ids[0] ?? null;
  if (!ids.includes(S.b) || S.b === S.a) S.b = ids.find((id) => id !== S.a) ?? null;
  S.split = Math.min(100, Math.max(0, Number.isFinite(S.split) ? S.split : 50));
}

function go(patch) {
  Object.assign(S, patch);
  normalize();
  render();
}

async function loadRuns() {
  const { runs, lang } = await getJson('/api/runs');
  S.runs = runs;
  setLanguage(lang);
}

async function openRun(id) {
  S.run = id;
  S.follow = id === S.runs.at(-1)?.id;
  S.data = id ? await getJson(`/api/runs/${encodeURIComponent(id)}`) : null;
  normalize();
  render();
}

// ---------------------------------------------------------------------------
// Frames
// ---------------------------------------------------------------------------

const fits = new Map();
const observer = new ResizeObserver((entries) => {
  for (const entry of entries) fits.get(entry.target)?.();
});

/**
 * One preview at its real viewport size, scaled into the box.
 * contain: the whole viewport fits (grid). fill: desktop fills the width and scrolls (focus, compare).
 */
function frame(d, { fit, interactive }) {
  const box = h('div', { class: 'frame-box', 'data-viewport': S.viewport });
  const file = fileFor(d);
  if (!file) {
    box.append(h('div', { class: 'missing' }, h('strong', { text: t('notBuilt') }), h('code', { text: `${d.id}/${expectedFile()}` })));
    return box;
  }
  const vp = VIEWPORTS[S.viewport];
  const iframe = h('iframe', {
    title: `${label(d)}: ${screenName()}, ${S.variant}`,
    src: previewUrl(d, file),
    'data-dir': d.id,
    'data-file': file,
  });
  if (!interactive) iframe.tabIndex = -1;
  iframe.addEventListener('load', () => onFrameLoad(iframe));
  box.append(iframe);
  fits.set(box, () => {
    const bw = box.clientWidth;
    const bh = box.clientHeight;
    if (!bw || !bh) return;
    let scale;
    let height = vp.h;
    if (fit === 'contain') scale = Math.min(bw / vp.w, bh / vp.h);
    else if (S.viewport === 'desktop') {
      scale = Math.min(1, bw / vp.w);
      height = bh / scale;
    } else scale = Math.min(1, bw / vp.w, bh / vp.h);
    const left = Math.max(0, (bw - vp.w * scale) / 2);
    const top = Math.max(0, (bh - height * scale) / 2);
    iframe.style.width = `${vp.w}px`;
    iframe.style.height = `${Math.ceil(height)}px`;
    iframe.style.transform = `translate(${left}px, ${top}px) scale(${scale})`;
  });
  observer.observe(box);
  return box;
}

function frameWindow(iframe) {
  try {
    const win = iframe.contentWindow;
    return win && win.document ? win : null;
  } catch {
    return null;
  }
}

function setMode(iframe) {
  const d = dirById(iframe.dataset.dir);
  const root = frameWindow(iframe)?.document.documentElement;
  if (!d || !root) return false;
  if (modeOf(d) === 'dark') root.setAttribute('data-theme', 'dark');
  else root.removeAttribute('data-theme');
  return true;
}

function onFrameLoad(iframe) {
  const win = frameWindow(iframe);
  if (!win) return;
  setMode(iframe);
  win.addEventListener('keydown', onKey);
  if (iframe.dataset.restoreY) {
    win.scrollTo(0, Number(iframe.dataset.restoreY));
    delete iframe.dataset.restoreY;
  }
  if (S.view === 'compare') win.addEventListener('scroll', () => syncScroll(iframe), { passive: true });
}

/** Changes the mode in place, without a reload; frames that cannot be reached reload with the new mode. */
function applyTheme() {
  for (const iframe of document.querySelectorAll('iframe[data-dir]')) {
    const d = dirById(iframe.dataset.dir);
    if (d && !setMode(iframe)) iframe.src = previewUrl(d, iframe.dataset.file);
  }
}

function reloadFrame(iframe) {
  const d = dirById(iframe.dataset.dir);
  if (!d) return;
  const win = frameWindow(iframe);
  if (win) iframe.dataset.restoreY = String(win.scrollY);
  const url = previewUrl(d, iframe.dataset.file);
  if (win) win.location.replace(url);
  else iframe.src = url;
}

let syncing = false;
function syncScroll(source) {
  if (syncing) return;
  const from = frameWindow(source);
  if (!from) return;
  syncing = true;
  for (const other of document.querySelectorAll('.stage iframe')) {
    if (other !== source) frameWindow(other)?.scrollTo(from.scrollX, from.scrollY);
  }
  requestAnimationFrame(() => { syncing = false; });
}

// ---------------------------------------------------------------------------
// Views
// ---------------------------------------------------------------------------

function axesList(d) {
  const present = AXES.filter((axis) => d.axes?.[axis]);
  if (!present.length) return null;
  return h('ul', { class: 'axes', 'aria-label': t('axisPositions') }, present.map((axis) => h('li', { title: axis }, h('span', { class: 'visually-hidden', text: `${axis}: ` }), d.axes[axis])));
}

function badgeText(d) {
  const choice = S.data?.choice;
  if (choice?.direction !== d.id) return null;
  return choice.action === 'refine' ? t('pickedToRefine') : t('chosen');
}

function head(d, { focusButton = false } = {}) {
  const badge = badgeText(d);
  return h('header', { class: 'dir-head', 'data-dir': d.id },
    h('span', { class: 'letter', 'aria-hidden': 'true', text: d.letter }),
    h('div', { class: 'dir-title' },
      h('h2', {},
        h('span', { class: 'visually-hidden', text: `${d.letter}: ` }),
        d.name,
        d.variation && h('span', { class: 'variation', text: t(`variation.${d.variation}`) }),
        h('span', { class: 'badge', hidden: !badge, text: badge ?? '' })),
      d.signature && h('p', { class: 'sig', text: d.signature }),
      axesList(d)),
    h('div', { class: 'dir-actions' },
      focusButton && h('button', { type: 'button', class: 'btn', 'aria-label': t('focusDirection', { label: label(d) }), onclick: () => go({ view: 'focus', dir: d.id }), text: t('focusAction') }),
      h('button', { type: 'button', class: 'btn', 'aria-label': t('refineDirection', { label: label(d) }), onclick: (e) => openPick(d, 'refine', e.currentTarget), text: t('refine') }),
      h('button', { type: 'button', class: 'btn primary', 'aria-label': t('chooseDirection', { label: label(d) }), onclick: (e) => openPick(d, 'choose', e.currentTarget), text: t('choose') })));
}

function renderGrid() {
  return h('div', { class: 'grid' }, directions().map((d) => h('article', {
    class: 'card',
    'aria-label': label(d),
    'data-dir': d.id,
    'data-picked': S.data.choice?.direction === d.id,
  }, head(d, { focusButton: true }), frame(d, { fit: 'contain', interactive: false }))));
}

function renderFocus() {
  const d = dirById(S.dir);
  const tabs = h('div', { class: 'seg', role: 'group', 'aria-label': t('direction') }, directions().map((x) => h('button', {
    type: 'button',
    'aria-pressed': String(x.id === d.id),
    onclick: () => go({ dir: x.id }),
    text: label(x),
  })));
  return h('section', { class: 'focus', 'aria-label': t('focusSection', { label: label(d) }) },
    h('div', { class: 'focus-bar' }, tabs, head(d)),
    frame(d, { fit: 'fill', interactive: true }));
}

function setSplit(value) {
  S.split = Math.min(100, Math.max(0, value));
  const stage = document.querySelector('.stage');
  const range = $('split');
  if (stage) stage.style.setProperty('--split', `${S.split}%`);
  if (range) {
    range.value = String(Math.round(S.split));
    range.setAttribute('aria-valuetext', `${Math.round(S.split)}% A, ${Math.round(100 - S.split)}% B`);
  }
  writeHash();
}

function dragHandle(handle, stage) {
  handle.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    handle.setPointerCapture(e.pointerId);
    stage.classList.add('dragging');
    const move = (ev) => {
      const rect = stage.getBoundingClientRect();
      setSplit(((ev.clientX - rect.left) / rect.width) * 100);
    };
    const end = () => {
      stage.classList.remove('dragging');
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', end);
      handle.removeEventListener('pointercancel', end);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  });
}

function renderCompare() {
  if (directions().length < 2) return empty(t('compareNeedsTwo'), t('compareNeedsTwoBody'));
  const A = dirById(S.a);
  const B = dirById(S.b);
  const picker = (which) => h('label', { class: 'field' }, h('span', { text: which }), h('select', {
    'aria-label': t('directionWhich', { which }),
    onchange: (e) => {
      const value = e.target.value;
      if (which === 'A') go(value === S.b ? { a: value, b: S.a } : { a: value });
      else go(value === S.a ? { b: value, a: S.b } : { b: value });
    },
  }, directions().map((d) => h('option', { value: d.id, selected: d.id === (which === 'A' ? S.a : S.b), text: label(d) }))));
  const range = h('input', { id: 'split', type: 'range', min: 0, max: 100, step: 1, value: Math.round(S.split), 'aria-label': t('split'), oninput: (e) => setSplit(Number(e.target.value)) });
  const stage = h('div', { class: 'stage' });
  stage.style.setProperty('--split', `${S.split}%`);
  const layerA = frame(A, { fit: 'fill', interactive: false });
  const layerB = frame(B, { fit: 'fill', interactive: false });
  layerA.classList.add('layer', 'a');
  layerB.classList.add('layer', 'b');
  const handle = h('div', { class: 'handle', 'aria-hidden': 'true' });
  dragHandle(handle, stage);
  stage.append(layerA, layerB, h('span', { class: 'tag a', text: `A · ${A.name}` }), h('span', { class: 'tag b', text: `B · ${B.name}` }), handle);
  return h('section', { class: 'compare', 'aria-label': t('compareSection', { a: label(A), b: label(B) }) },
    h('div', { class: 'compare-bar' }, picker('A'), range, picker('B')),
    stage);
}

function empty(title, body) {
  return h('div', { class: 'empty' }, h('h2', { text: title }), h('p', { text: body }));
}

function pressed(groupId, value) {
  for (const button of $(groupId).querySelectorAll('button[data-value]')) button.setAttribute('aria-pressed', String(button.dataset.value === value));
}

function renderControls() {
  const select = $('run');
  select.replaceChildren(...S.runs.map((r) => h('option', {
    value: r.id,
    selected: r.id === S.run,
    text: t('runOption', { id: r.id, parent: r.parent, count: r.directions, picked: Boolean(r.choice) }),
  })));
  select.disabled = !S.runs.length;

  const refocus = document.activeElement?.closest?.('#screen') ? document.activeElement.dataset.value : null;
  $('screen').replaceChildren(...(S.data?.screens ?? []).map((s) => h('button', { type: 'button', 'data-value': s.id, text: s.name })));
  if (refocus) $('screen').querySelector(`[data-value="${CSS.escape(refocus)}"]`)?.focus();
  for (const button of $('state').querySelectorAll('button')) {
    const v = button.dataset.value;
    button.disabled = v !== 'default' && !directions().some((d) => d.files?.[S.screen]?.[v]);
  }
  pressed('view', S.view);
  pressed('screen', S.screen);
  pressed('state', S.variant);
  pressed('theme', S.theme);
  pressed('viewport', S.viewport);
  $('toolbar').hidden = !directions().length;
}

/** An agent waiting with serve.mjs --wait got this run's pick, or is about to. */
function delivered() {
  return Boolean(S.data && (S.data.heard || S.data.listening || S.sentTo === `${S.run} ${S.data.choice?.at}`));
}

function renderNotice() {
  const notice = $('notice');
  const choice = S.data?.choice;
  const d = choice && dirById(choice.direction);
  if (!d) {
    notice.hidden = true;
    return;
  }
  notice.replaceChildren(
    h('strong', { text: t(choice.action === 'refine' ? 'pickedNotice' : 'choseNotice', { label: label(d) }) }),
    choice.notes ? h('q', { text: choice.notes }) : null,
    h('span', { text: t(delivered() ? 'deliveredNotice' : 'waitingNotice') }),
  );
  notice.hidden = false;
}

function render() {
  observer.disconnect();
  fits.clear();
  renderControls();
  renderNotice();
  const main = $('main');
  let content;
  if (!S.runs.length) content = empty(t('noRuns'), t('noRunsBody'));
  else if (!S.data) content = empty(t('runNotFound'), t('runNotFoundBody'));
  else if (!directions().length) content = empty(t('building'), t('buildingBody'));
  else if (S.view === 'focus') content = renderFocus();
  else if (S.view === 'compare') content = renderCompare();
  else content = renderGrid();
  main.replaceChildren(content);
  writeHash();
}

/** Updates the picked badge and banner without reloading any preview. */
function updateChoice() {
  renderNotice();
  for (const node of document.querySelectorAll('.dir-head[data-dir]')) {
    const d = dirById(node.dataset.dir);
    const badge = node.querySelector('.badge');
    const textValue = d ? badgeText(d) : null;
    badge.textContent = textValue ?? '';
    badge.hidden = !textValue;
  }
  for (const card of document.querySelectorAll('.card[data-dir]')) card.toggleAttribute('data-picked', S.data?.choice?.direction === card.dataset.dir);
  renderControls();
}

// ---------------------------------------------------------------------------
// Pick
// ---------------------------------------------------------------------------

let picking = null;

function openPick(d, action, trigger) {
  picking = { d, action, trigger };
  const choose = action === 'choose';
  $('pick-title').textContent = t(choose ? 'chooseDirection' : 'refineDirection', { label: label(d) });
  $('pick-help').textContent = t(choose ? 'pickHelpChoose' : 'pickHelpRefine') + (S.data?.listening ? t('pickHelpListening') : '');
  $('pick-notes').placeholder = t(choose ? 'notesChoose' : 'notesRefine');
  $('pick-notes').value = S.data?.choice?.direction === d.id ? S.data.choice.notes ?? '' : '';
  $('pick-submit').textContent = t(choose ? 'submitChoose' : 'submitRefine', { letter: d.letter });
  $('pick-error').hidden = true;
  $('pick').showModal();
  $('pick-notes').focus();
}

async function submitPick(e) {
  e.preventDefault();
  const { d, action } = picking;
  const submit = $('pick-submit');
  submit.disabled = true;
  try {
    const res = await fetch('/api/choice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        run: S.run,
        direction: d.id,
        action,
        notes: $('pick-notes').value,
        context: { screen: S.screen ?? undefined, state: S.variant, theme: modeOf(d), viewport: S.viewport },
      }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error ?? `the server answered ${res.status}`);
    const { listening, ...choice } = body;
    S.data.choice = choice;
    if (listening) S.sentTo = `${S.run} ${choice.at}`;
    $('pick').close();
    updateChoice();
    toast(`${t(action === 'refine' ? 'savedRefine' : 'savedChoose', { label: label(d) })} ${t(listening ? 'sentToAgent' : 'tellAgent')}`);
  } catch (err) {
    $('pick-error').textContent = t('couldNotSave', { message: err.message });
    $('pick-error').hidden = false;
  } finally {
    submit.disabled = false;
  }
}

let toastTimer = null;
function toast(message) {
  const node = $('toast');
  node.textContent = message;
  node.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { node.hidden = true; }, 5000);
}

// ---------------------------------------------------------------------------
// Keyboard
// ---------------------------------------------------------------------------

function cycle(list, value, step = 1) {
  return list[(list.indexOf(value) + step + list.length) % list.length];
}

function onKey(e) {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
  const target = e.target;
  const inFrame = target?.ownerDocument && target.ownerDocument !== document;
  // Inside a preview, only keys aimed at the page itself, never at its controls.
  if (inFrame && target !== target.ownerDocument.body && target !== target.ownerDocument.documentElement) return;
  if (!inFrame && (/^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName ?? '') || target?.isContentEditable)) return;
  if (document.querySelector('dialog[open]')) return;
  const ids = directions().map((d) => d.id);
  const key = e.key;
  const lower = key.length === 1 ? key.toLowerCase() : key;
  let handled = true;
  if (lower === 'g') go({ view: 'grid' });
  else if (lower === 'f') go({ view: 'focus' });
  else if (lower === 'c') go({ view: 'compare' });
  else if (/^[1-9]$/.test(key) && ids[Number(key) - 1]) go({ view: 'focus', dir: ids[Number(key) - 1] });
  else if ((key === 'ArrowLeft' || key === 'ArrowRight') && S.view === 'focus' && ids.length) go({ dir: cycle(ids, S.dir, key === 'ArrowLeft' ? -1 : 1) });
  else if ((key === 'ArrowLeft' || key === 'ArrowRight') && S.view === 'compare') setSplit(S.split + (key === 'ArrowLeft' ? -5 : 5));
  else if ((key === '[' || key === ']') && S.data?.screens.length) go({ screen: cycle(S.data.screens.map((s) => s.id), S.screen, key === '[' ? -1 : 1) });
  else if (lower === 's') {
    const available = VARIANTS.filter((v) => v === 'default' || directions().some((d) => d.files?.[S.screen]?.[v]));
    go({ variant: cycle(available, S.variant) });
  } else if (lower === 't') setTheme(cycle(THEMES, S.theme));
  else if (lower === 'v') go({ viewport: S.viewport === 'desktop' ? 'mobile' : 'desktop' });
  else if (key === '?') $('keys').showModal();
  else handled = false;
  if (handled) e.preventDefault();
}

function setTheme(theme) {
  S.theme = theme;
  pressed('theme', theme);
  applyTheme();
  writeHash();
}

// ---------------------------------------------------------------------------
// Live reload
// ---------------------------------------------------------------------------

const shape = (data) => JSON.stringify(data ? [data.screens, data.directions.map((d) => [d.id, d.letter, d.name, d.axes, d.signature, d.variation, d.mode, d.files])] : null);

let queue = [];
let flushTimer = null;

function onChange(message) {
  queue.push(message);
  clearTimeout(flushTimer);
  flushTimer = setTimeout(flush, 150);
}

async function flush() {
  const batch = queue;
  queue = [];
  const changes = batch.flatMap((m) => m.changes ?? []);
  const listChanged = batch.some((m) => m.runsChanged) || changes.some((c) => c.kind !== 'changed' || /(^|\/)(run|choice|tokens)\.json$/.test(c.path));
  try {
    if (listChanged) {
      const latestBefore = S.runs.at(-1)?.id;
      await loadRuns();
      const latest = S.runs.at(-1)?.id ?? null;
      if (latest && latest !== latestBefore && (S.follow || !S.run)) {
        if (S.run) toast(t('newRun', { id: latest }));
        await openRun(latest);
        return;
      }
      if (!S.runs.some((r) => r.id === S.run)) {
        await openRun(latest);
        return;
      }
    }
    const mine = changes.filter((c) => c.run === S.run);
    if (!mine.length) {
      renderControls();
      return;
    }
    const before = shape(S.data);
    S.data = await getJson(`/api/runs/${encodeURIComponent(S.run)}`);
    if (shape(S.data) !== before) {
      normalize();
      render();
      return;
    }
    updateChoice();
    const frames = [...document.querySelectorAll('iframe[data-dir]')];
    for (const change of mine) {
      const [dirId, ...rest] = change.path.split('/');
      const file = rest.join('/');
      if (!file || /^(tokens|run|choice)\.json$/.test(file)) continue;
      // A changed preview reloads alone; a changed shared asset reloads the whole direction.
      for (const iframe of frames) if (iframe.dataset.dir === dirId && (!file.endsWith('.html') || iframe.dataset.file === file)) reloadFrame(iframe);
    }
  } catch {
    setLive('offline');
  }
}

function setLive(state) {
  const node = $('live');
  node.dataset.state = state;
  node.textContent = t(state === 'live' ? 'live' : state === 'offline' ? 'offline' : 'connecting');
  node.title = state === 'offline' ? t('offlineTitle') : '';
}

function connect() {
  let connected = false;
  const source = new EventSource('/api/events');
  source.addEventListener('hello', async () => {
    setLive('live');
    if (!connected) {
      connected = true;
      return;
    }
    await resync();
  });
  source.onmessage = (e) => {
    try {
      onChange(JSON.parse(e.data));
    } catch {
      // ignore malformed frames
    }
  };
  source.onerror = () => setLive('offline');
}

async function resync() {
  try {
    await loadRuns();
    const id = S.runs.some((r) => r.id === S.run) ? S.run : S.runs.at(-1)?.id ?? null;
    const before = shape(S.data);
    const next = id ? await getJson(`/api/runs/${encodeURIComponent(id)}`) : null;
    if (id !== S.run || shape(next) !== before) {
      S.run = id;
      S.data = next;
      normalize();
      render();
    } else {
      S.data = next;
      updateChoice();
    }
  } catch {
    setLive('offline');
  }
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

function wire() {
  $('run').addEventListener('change', (e) => openRun(e.target.value).catch(() => setLive('offline')));
  const groups = { view: 'view', screen: 'screen', state: 'variant', viewport: 'viewport' };
  for (const [id, key] of Object.entries(groups)) {
    $(id).addEventListener('click', (e) => {
      const button = e.target.closest('button[data-value]');
      if (button && !button.disabled) go({ [key]: button.dataset.value });
    });
  }
  $('theme').addEventListener('click', (e) => {
    const button = e.target.closest('button[data-value]');
    if (button) setTheme(button.dataset.value);
  });
  $('keys-open').addEventListener('click', () => $('keys').showModal());
  $('pick-form').addEventListener('submit', submitPick);
  $('pick-cancel').addEventListener('click', () => $('pick').close());
  $('pick').addEventListener('close', () => {
    if (picking?.trigger?.isConnected) picking.trigger.focus();
  });
  document.addEventListener('keydown', onKey);
}

async function boot() {
  for (const [key, value] of Object.entries(readHash())) if (value != null) S[key] = value;
  setLanguage(null);
  wire();
  try {
    await loadRuns();
    const wanted = S.runs.some((r) => r.id === S.run) ? S.run : S.runs.at(-1)?.id ?? null;
    await openRun(wanted);
  } catch {
    setLive('offline');
    render();
  }
  connect();
}

boot();
