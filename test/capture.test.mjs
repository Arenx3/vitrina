import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { captureDirection, findBrowser, judgeProbe, launch } from '../skills/vitrina/scripts/capture.mjs';
import { cleanPreview, recipe, writeRun } from './helpers/preview.mjs';

const text = (over = {}) => ({
  text: 'Mariana Robles', length: 14, tag: 'p', size: 14, weight: 400, align: 'start', block: 0, lines: 1,
  color: 'rgb(20, 20, 20)', backgrounds: ['rgb(255, 255, 255)'], disabled: false, ...over,
});
const probe = (over = {}) => ({
  texts: [32, 24, 16, 14, 14, 13].map((size, block) => text({ size, block, weight: block < 2 ? 600 : 400 })),
  targets: [],
  gaps: [8, 16, 24, 8, 32, 16, 12, 8],
  overflow: 0,
  subtle: 'rgb(110, 110, 110)',
  ...over,
});
const checks = (findings) => findings.map((f) => f.check);

describe('judgeProbe', () => {
  it('passes a varied, readable page', () => {
    assert.deepEqual(judgeProbe(probe(), { viewport: 'desktop' }), []);
    assert.deepEqual(judgeProbe(probe(), { viewport: 'mobile', theme: 'dark' }), []);
  });

  it('labels findings with the file, viewport and theme', () => {
    const [finding] = judgeProbe(probe({ targets: [{ tag: 'button', name: 'Cerrar', w: 16, h: 16 }] }), { file: 'pipeline.html', viewport: 'mobile', theme: 'dark' });
    assert.deepEqual({ ...finding, detail: undefined }, { check: 'Tiny targets', level: 'block', file: 'pipeline.html', line: null, detail: undefined, source: 'rendered' });
    assert.match(finding.detail, /<button> "Cerrar" 16×16 \(mobile, dark\)$/);
  });

  it('blocks centered pages and centered paragraphs on desktop', () => {
    const many = probe();
    for (const t of many.texts.slice(0, 3)) t.align = 'center';
    assert.ok(checks(judgeProbe(many)).includes('Everything centered'));
    const hero = probe();
    hero.texts[0].align = 'center';
    assert.deepEqual(judgeProbe(hero), [], 'one centered heading is fine');
    hero.texts[2] = { ...hero.texts[2], align: 'center', lines: 3 };
    assert.ok(checks(judgeProbe(hero, { viewport: 'desktop' })).includes('Everything centered'));
    assert.ok(!checks(judgeProbe(hero, { viewport: 'mobile' })).includes('Everything centered'));
  });

  it('does not count the labels controls center for themselves', () => {
    const chips = probe();
    chips.texts.push(...[6, 7, 8, 9, 10, 11].map((block) => text({ block, align: 'center', control: true })));
    assert.deepEqual(judgeProbe(chips), [], 'six centered chip labels on a left-aligned page');
    for (const t of chips.texts.slice(6)) t.control = false;
    assert.ok(checks(judgeProbe(chips)).includes('Everything centered'));
  });

  it('warns about bold everywhere, a flat type scale and one repeated gap', () => {
    const bold = probe({ texts: Array.from({ length: 10 }, (_, i) => text({ block: i, size: i ? 14 : 28, weight: i < 4 ? 700 : 400 })) });
    assert.deepEqual(checks(judgeProbe(bold)), ['Everything bold']);
    const flat = probe({ texts: [16, 15, 14, 14, 13].map((size, block) => text({ size, block })) });
    assert.deepEqual(checks(judgeProbe(flat)), ['Flat hierarchy']);
    assert.deepEqual(checks(judgeProbe(probe({ gaps: [16, 16, 16, 16, 16, 16, 16, 24] }))), ['Uniform spacing']);
    assert.deepEqual(judgeProbe(probe({ gaps: [16, 16, 16] })), [], 'too few gaps to judge');
  });

  it('blocks horizontal overflow on mobile only', () => {
    assert.deepEqual(checks(judgeProbe(probe({ overflow: 120 }), { viewport: 'mobile' })), ['Horizontal overflow']);
    assert.deepEqual(judgeProbe(probe({ overflow: 1 }), { viewport: 'mobile' }), []);
    assert.deepEqual(judgeProbe(probe({ overflow: 120 }), { viewport: 'desktop' }), []);
  });

  it('measures text contrast over its composited background', () => {
    const grey = (color, over = {}) => probe({ texts: [...probe().texts, text({ block: 9, color, ...over })] });
    assert.deepEqual(checks(judgeProbe(grey('rgb(148, 148, 148)'))), ['Text contrast']);
    assert.deepEqual(judgeProbe(grey('rgb(118, 118, 118)')), [], '4.54:1 passes');
    assert.deepEqual(judgeProbe(grey('rgb(148, 148, 148)', { size: 24 })), [], 'large text needs 3:1');
    assert.deepEqual(judgeProbe({ ...grey('rgb(148, 148, 148)'), subtle: 'rgb(148, 148, 148)' }), [], 'the subtle role needs 3:1');
    assert.deepEqual(judgeProbe(grey('rgb(148, 148, 148)', { disabled: true })), []);
    assert.deepEqual(judgeProbe(grey('rgb(148, 148, 148)', { backgrounds: null })), [], 'text over an image is left to the rubric');
    assert.deepEqual(checks(judgeProbe(grey('rgb(255, 255, 255)', { backgrounds: ['rgba(0, 0, 0, 0.1)'] }))), ['Text contrast'], 'translucent layers blend over the page');
    assert.deepEqual(judgeProbe(grey('rgb(230, 230, 230)', { backgrounds: [] }), { theme: 'dark' }), [], 'an unpainted page is black in dark mode');
  });
});

describe('findBrowser', () => {
  it('prefers VITRINA_BROWSER when it exists', () => {
    const fake = path.join(mkdtempSync(path.join(os.tmpdir(), 'vitrina-browser-')), 'chrome');
    writeFileSync(fake, '');
    try {
      assert.equal(findBrowser({ ...process.env, VITRINA_BROWSER: fake }), fake);
      assert.notEqual(findBrowser({ ...process.env, VITRINA_BROWSER: `${fake}-missing` }), `${fake}-missing`);
    } finally {
      rmSync(path.dirname(fake), { recursive: true, force: true });
    }
  });
});

const executable = findBrowser();

describe('in a browser', { skip: executable ? false : 'no Chromium-based browser found' }, () => {
  let sandbox;
  let browser;
  let page;
  before(async () => {
    sandbox = mkdtempSync(path.join(os.tmpdir(), 'vitrina-capture-'));
    browser = await launch(executable);
    page = await browser.open();
  });
  after(async () => {
    await browser?.close();
    rmSync(sandbox, { recursive: true, force: true });
  });

  it('finds nothing to flag on a clean preview, in both modes and viewports', async () => {
    const file = path.join(sandbox, 'pipeline.html');
    writeFileSync(file, cleanPreview(recipe('ledger'), 'default'));
    for (const theme of ['light', 'dark']) {
      for (const viewport of ['desktop', 'mobile']) {
        await page.load(file, { theme, viewport });
        assert.equal(await page.evaluate('document.documentElement.dataset.theme ?? "light"'), theme);
        assert.equal(await page.evaluate('innerWidth'), viewport === 'mobile' ? 390 : 1440);
        assert.deepEqual(judgeProbe(await page.probe(), { viewport, theme }), [], `${theme} ${viewport}`);
      }
    }
    assert.deepEqual(page.errors(), []);
  });

  it('leaves a page\'s own theme alone with theme: null, after any earlier load', async () => {
    const file = path.join(sandbox, 'own-theme.html');
    writeFileSync(file, `<!DOCTYPE html><html lang="en" data-theme="dark"><head><meta name="viewport" content="width=device-width, initial-scale=1">
<style>body { background: #fff; } @media (prefers-color-scheme: dark) { body { background: #000; } }</style></head><body><p>Plot 14B</p></body></html>`);
    const state = () => page.evaluate('[document.documentElement.dataset.theme ?? null, getComputedStyle(document.body).backgroundColor].join(" ")');
    await page.load(file, { theme: 'dark' });
    assert.equal(await state(), 'dark rgb(0, 0, 0)');
    await page.load(file, { theme: null });
    assert.equal(await state(), 'dark rgb(255, 255, 255)');
    await page.load(file, { theme: 'light' });
    assert.equal(await state(), ' rgb(255, 255, 255)');
  });

  it('measures tiny targets, centered walls of text, overflow and script errors', async () => {
    const file = path.join(sandbox, 'bad.html');
    const para = 'Revisa cada postulación antes del viernes para que el equipo de contratación pueda agendar las entrevistas finales con tiempo suficiente y sin choques de calendario.';
    writeFileSync(file, `<!DOCTYPE html><html lang="es-MX"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;font:16px/1.5 sans-serif">
<p style="text-align:center;max-width:420px;margin:0 auto">${para}</p>
<button type="button" aria-label="Cerrar" style="width:16px;height:16px;padding:0"></button>
<div style="width:640px">Tabla de candidatos</div>
<script>throw new Error('preview broke');</script></body></html>`);
    await page.load(file, { viewport: 'desktop' });
    assert.deepEqual(checks(judgeProbe(await page.probe(), { viewport: 'desktop' })).sort(), ['Everything centered', 'Tiny targets']);
    assert.match(page.errors()[0], /preview broke/);
    await page.load(file, { viewport: 'mobile' });
    assert.ok(checks(judgeProbe(await page.probe(), { viewport: 'mobile' })).includes('Horizontal overflow'));
  });

  it('captures a direction into screenshots and one contact sheet per screen', async () => {
    const run = writeRun(path.join(sandbox, 'project'), '001-explore', ['nocturne']);
    const out = path.join(sandbox, 'shots');
    const result = await captureDirection(page, path.join(run, 'nocturne'), out, { name: 'Nocturne', mode: 'dark' });
    assert.equal(result.captures.length, 6);
    assert.ok(result.captures.some((f) => f.endsWith('pipeline.default.light.desktop.png')), 'the other mode is captured');
    assert.ok(result.captures.some((f) => f.endsWith('pipeline.default.dark.mobile.png')));
    assert.deepEqual(result.sheets, [path.join(out, 'sheet-pipeline.png')]);
    const png = readFileSync(result.sheets[0]);
    assert.equal(png.subarray(1, 4).toString(), 'PNG');
    assert.equal(png.readUInt32BE(16), 1488, 'sheet width');
    assert.ok(png.readUInt32BE(20) > 700, 'sheet height');
    assert.deepEqual(result.findings, []);
  });
});
