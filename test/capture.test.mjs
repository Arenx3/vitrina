import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';

import { MAX_LAYOUT_SIMILARITY, SWEEP_WIDTHS, captureDirection, designMeasures, findBrowser, isUrl, judgeDesign, judgeJob, judgeProbe, judgeSweep, launch, layoutLines, layoutSimilarity, liveShotPath, main, parseGradient, surfaceColors } from '../skills/vitrina/scripts/capture.mjs';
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

  it('weighs bold by characters, and judges a state variant on its data region', () => {
    const para = 'Revisa cada postulación antes del viernes para agendar las entrevistas finales.';
    const labels = Array.from({ length: 6 }, (_, i) => text({ block: i, text: 'Vacantes', length: 8, weight: 600, chrome: true }));
    const body = Array.from({ length: 6 }, (_, i) => text({ block: 6 + i, text: para, length: para.length, size: 16, primary: true }));
    const bold = (list, where) => checks(judgeProbe(probe({ texts: list }), where)).includes('Everything bold');
    assert.equal(bold([...labels, ...body]), false, 'half the nodes are bold labels, 9% of the characters');
    assert.equal(bold([...labels, ...body.map((t) => ({ ...t, weight: 700 }))]), true, 'bold body text still warns');

    const message = [text({ block: 12, text: 'Sin candidatos todavía', length: 22, size: 20, weight: 600, primary: true }), text({ block: 13, text: para, length: para.length, size: 16, primary: true })];
    const chrome = Array.from({ length: 10 }, (_, i) => text({ block: i, text: 'Calibración', length: 11, weight: 600, chrome: true }));
    const state = [...chrome, ...message, ...Array.from({ length: 8 }, (_, i) => text({ block: 14 + i, text: '42 activas', length: 10 }))];
    assert.equal(bold(state, { state: 'default' }), true, 'counted whole, the bold chrome tips it');
    assert.equal(bold(state, { state: 'empty' }), false, 'an empty state is judged on its data region, whose chrome its default screen answers for');
  });

  it('warns about bold everywhere, a flat type scale and one repeated gap', () => {
    const bold = probe({ texts: Array.from({ length: 10 }, (_, i) => text({ block: i, size: i ? 14 : 28, weight: i < 4 ? 700 : 400 })) });
    assert.deepEqual(checks(judgeProbe(bold)), ['Everything bold']);
    const flat = probe({ texts: [16, 15, 14, 14, 13].map((size, block) => text({ size, block })) });
    assert.deepEqual(checks(judgeProbe(flat)), ['Flat hierarchy']);
    assert.deepEqual(checks(judgeProbe(probe({ gaps: [16, 16, 16, 16, 16, 16, 16, 24] }))), ['Uniform spacing']);
    assert.deepEqual(judgeProbe(probe({ gaps: [16, 16, 16] })), [], 'too few gaps to judge');
  });

  it('blocks horizontal overflow at either viewport', () => {
    assert.deepEqual(checks(judgeProbe(probe({ overflow: 120 }), { viewport: 'mobile' })), ['Horizontal overflow']);
    assert.deepEqual(judgeProbe(probe({ overflow: 1 }), { viewport: 'mobile' }), []);
    const desktop = judgeProbe(probe({ overflow: 120 }), { viewport: 'desktop' });
    assert.equal(desktop[0].detail, 'the page is 120px wider than the 1440px viewport (desktop, light)');
  });

  it('blocks a page wider than the window at a width between the captures, naming each', () => {
    assert.deepEqual(SWEEP_WIDTHS, [768, 1024, 1280]);
    const found = judgeSweep([{ width: 768, overflow: 232 }, { width: 1024, overflow: 1 }, { width: 1280, overflow: 104 }], { file: 'board.html', theme: 'dark' });
    assert.deepEqual(found.map((f) => [f.check, f.level, f.file]), [['Horizontal overflow', 'block', 'board.html']]);
    assert.equal(found[0].detail, 'the page is 232px wider than a 768px window, 104px wider than a 1280px window (between desktop and mobile, dark)');
    assert.deepEqual(judgeSweep([{ width: 768, overflow: 0 }, { width: 1024, overflow: 1 }]), []);
    assert.deepEqual(judgeSweep(undefined), []);
  });

  it('judges what a static 390 px view hides or cuts, on mobile only', () => {
    const mobile = (over) => checks(judgeProbe(probe(over), { viewport: 'mobile' }));
    const levels = (over) => judgeProbe(probe(over), { viewport: 'mobile' }).map((f) => `${f.check}: ${f.level}`);
    assert.deepEqual(levels({ clipped: [{ text: 'Tueste medio', by: 'div.bag' }] }), ['Clipped text: block']);

    const table = (over) => ({ scrollers: [{ kind: 'table', name: 'div.wrap', columns: 4, hidden: 0, cut: 0, stickyFirst: false, ...over }] });
    const narrow = judgeProbe(probe(table({ hidden: 1, cut: 1 })), { viewport: 'mobile' });
    assert.deepEqual(narrow.map((f) => `${f.check}: ${f.level}`), ['Hidden columns: block']);
    assert.match(narrow[0].detail, /cutting or hiding 2 of its 4 columns; make each row a card/);
    assert.deepEqual(mobile(table({ cut: 1, stickyFirst: true })), [], 'a sticky first column keeps each row named');
    const wide = judgeProbe(probe(table({ columns: 7, hidden: 3 })), { viewport: 'mobile' });
    assert.match(wide[0].detail, /; keep the first column sticky/);
    assert.deepEqual(mobile(table({ columns: 7, cut: 1 })), ['Hidden columns']);
    assert.deepEqual(mobile(table({ columns: 7, hidden: 3, stickyFirst: true })), []);
    assert.deepEqual(mobile(table()), [], 'a table that fits');

    const nav = (over) => ({ scrollers: [{ kind: 'nav', name: 'ul.tabs', items: 5, hidden: 0, cut: [], faded: false, ...over }] });
    const cut = judgeProbe(probe(nav({ cut: ['Settings'], hidden: 1 })), { viewport: 'mobile' });
    assert.deepEqual(cut.map((f) => `${f.check}: ${f.level}`), ['Cut-off chrome: block']);
    assert.match(cut[0].detail, /ul\.tabs: "Settings"/);
    assert.deepEqual(levels(nav({ hidden: 2 })), ['Cut-off chrome: warn'], 'items out of view with no hint');
    assert.deepEqual(mobile(nav({ cut: ['Settings'], faded: true })), [], 'a faded edge shows the row scrolls');

    const action = (top, pinned = false) => ({ primary: { name: 'Añadir a la cesta', top, pinned } });
    assert.deepEqual(levels(action(1806)), ['Primary action out of reach: warn']);
    assert.deepEqual(mobile(action(1688)), [], 'two screens down is still in reach');
    assert.deepEqual(mobile(action(2400, true)), [], 'a sticky bar keeps it in reach');

    const head = probe();
    head.texts.push(text({ text: 'Yirgacheffe Konga', tag: 'h1', block: 7, y: 460 }), text({ text: 'yirgacheffe  konga', block: 8, y: 200 }));
    assert.deepEqual(levels(head), ['Repeated heading: warn']);
    assert.deepEqual(mobile({ ...head, texts: head.texts.map((t, i) => (i === 7 ? { ...t, chrome: true } : t)) }), [], 'the nav may repeat the title');
    assert.deepEqual(mobile({ ...head, texts: head.texts.map((t, i) => (i === 7 ? { ...t, y: 900 } : t)) }), [], 'below the first screen');

    const everything = probe({ clipped: [{ text: 'x', by: 'div' }], ...table({ hidden: 2 }), primary: { name: 'Pagar', top: 3000, pinned: false } });
    assert.deepEqual(judgeProbe(everything, { viewport: 'desktop' }), [], 'desktop is not judged on these');
  });

  it('blocks a job that starts below the fold, and warns about a hero that crowds records', () => {
    const levels = (p, where) => judgeJob(p, where).map((f) => `${f.check}: ${f.level}`);
    const box = (x, y, w, h) => ({ x, y, w, h });
    const grid = { job: box(160, 1040, 1120, 1600), hero: box(0, 0, 1440, 792) };
    assert.deepEqual(levels(grid, { viewport: 'desktop', archetype: 'table' }), ['Job below the fold: block', 'Oversized hero: warn']);
    assert.match(judgeJob(grid, { archetype: 'table' })[1].detail, /takes 88% of the first screen/);
    assert.deepEqual(levels(grid, { viewport: 'desktop', archetype: 'landing' }), ['Job below the fold: block'], 'a landing hero may be large');
    assert.deepEqual(levels({ job: box(0, 800, 390, 400), hero: null }, { viewport: 'mobile' }), []);
    assert.deepEqual(levels({ job: box(0, 850, 390, 400), hero: null }, { viewport: 'mobile' }), ['Job below the fold: block'], 'the mobile screen is 844 px');
    assert.deepEqual(levels({ job: { hidden: true }, hero: null }, {}), ['Job below the fold: block']);

    const band = { job: box(160, 576, 1120, 1600), hero: box(0, 0, 1440, 328) };
    assert.deepEqual(levels(band, { archetype: 'table' }), [], 'a band of 36%');
    assert.deepEqual(levels({ job: box(0, 400, 1440, 2000), hero: box(0, 400, 960, 640) }, { archetype: 'table' }), [], 'a featured tile inside the grid');
    assert.deepEqual(levels({ job: box(0, 64, 1440, 836), hero: box(0, 64, 1440, 836) }, { archetype: 'comparison' }), [], 'the hero is the plans');
    assert.deepEqual(levels({ job: box(0, 500, 390, 400), hero: box(0, 0, 390, 480) }, { viewport: 'mobile', archetype: 'table' }), [], 'on mobile only the fold counts');
    assert.deepEqual(levels({ job: null, hero: null }, { archetype: 'table' }), [], 'no marker: the static check reports it');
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

  it('warns on a desktop top bar past 5 areas, judged on the default screen', () => {
    const crowded = probe({ topNav: { areas: 7, y: 0, w: 1440 } });
    const top = (p, where) => judgeProbe(p, where).filter((f) => f.check === 'Crowded top bar');
    const found = top(crowded, { viewport: 'desktop', state: 'default' });
    assert.equal(found.length, 1);
    assert.equal(found[0].level, 'warn');
    assert.match(found[0].detail, /^the top bar holds 7 area links; past 5, lay out the recipe's sidebar form/);
    assert.deepEqual(top(crowded, { viewport: 'mobile' }), [], 'a phone folds its navigation');
    assert.deepEqual(top(crowded, { viewport: 'desktop', state: 'empty' }), [], 'a state variant carries the default screen\'s top bar');
    assert.deepEqual(top(probe({ topNav: { areas: 5, y: 0, w: 1440 } }), { viewport: 'desktop' }), []);
  });

  it('warns on a card inside a card, from the rendered boxes', () => {
    const soup = judgeProbe(probe({ cardSoup: [{ tag: 'div', text: 'Nota de la entrevista', w: 236, h: 40, outer: { w: 260, h: 120 } }] }));
    assert.deepEqual(checks(soup), ['Card soup']);
    assert.equal(soup[0].level, 'warn');
    assert.match(soup[0].detail, /^1 card inside a card, e\.g\. <div> 236×40 "Nota de la entrevista" in a 260×120 card/);
  });

  it('blocks text on a saturated mid-tone, flat or under a gradient, whatever its contrast', () => {
    const on = (paint) => probe({ texts: [...probe().texts, text({ block: 9, text: 'Panel de contratación', paint })] });
    const band = 'linear-gradient(100deg in oklch, oklch(0.68 0.2 355), oklch(0.74 0.15 35), oklch(0.82 0.14 80))';
    const tint = 'linear-gradient(100deg in oklch, oklch(0.955 0.03 355), oklch(0.96 0.03 35), oklch(0.965 0.04 80))';
    const box = { x: 0, y: 0, w: 1440, h: 120 };
    const title = { x: 160, y: 40, w: 420, h: 40 };
    const loud = judgeProbe(on({ layers: [], gradient: band, box, text: title }));
    assert.deepEqual(checks(loud), ['Text on loud color']);
    assert.match(loud[0].detail, /"Panel de contratación" on oklch\(0\.6\d 0\.\d\d \d+\)/);
    assert.deepEqual(judgeProbe(on({ layers: [], gradient: tint, box, text: title })), [], 'a pastel tint');
    assert.deepEqual(checks(judgeProbe(on({ layers: ['oklch(0.84 0.16 88)'], text: title }))), ['Text on loud color'], 'a gold surface');
    assert.deepEqual(checks(judgeProbe(on({ layers: ['oklch(0.88 0.18 118)'], text: title }))), ['Text on loud color'], 'an acid lime surface');
    assert.deepEqual(judgeProbe(on({ layers: ['oklch(0.38 0.17 332)'], text: title })), [], 'a deep surface');
    assert.deepEqual(judgeProbe(on({ layers: ['oklch(0.95 0.034 332)'], text: title })), [], 'the accent tint');
    assert.deepEqual(judgeProbe(on({ layers: ['oklch(0.62 0.05 250)'], text: title })), [], 'a muted mid-tone');
    assert.deepEqual(judgeProbe(on({ layers: ['rgba(255, 255, 255, 0.9)'], gradient: band, box, text: title })), [], 'a frosted layer over the band');
    assert.deepEqual(judgeProbe(on(null)), [], 'a control, a tag or an image');
    const right = { ...title, x: 1200, w: 200 };
    const half = 'linear-gradient(to right, oklch(0.97 0.01 80) 50%, oklch(0.7 0.18 30) 50%)';
    assert.deepEqual(judgeProbe(on({ layers: [], gradient: half, box, text: title })), [], 'the calm half under the text');
    assert.deepEqual(checks(judgeProbe(on({ layers: [], gradient: half, box, text: right }))), ['Text on loud color'], 'the loud half under the text');
  });
});

describe('parseGradient', () => {
  it('reads angles, sides and stop positions as browsers compute them', () => {
    const box = { w: 400, h: 100 };
    const g = parseGradient('linear-gradient(100deg in oklch, oklch(0.68 0.2 355), oklch(0.74 0.15 35), oklch(0.82 0.14 80))', box);
    assert.equal(g.angle, 100);
    assert.deepEqual(g.stops.map((s) => s.at), [0, 0.5, 1]);
    assert.equal(parseGradient('linear-gradient(rgb(255, 0, 0), rgb(0, 0, 255))', box).angle, 180, 'to bottom by default');
    assert.equal(parseGradient('linear-gradient(to right, red, blue)', box).angle, 90);
    assert.equal(parseGradient('linear-gradient(0.25turn, red, blue)', box).angle, 90);
    assert.equal(Math.round(parseGradient('linear-gradient(to top right, red, blue)', { w: 100, h: 100 }).angle), 45);
    const stops = parseGradient('linear-gradient(90deg, red 20%, 50%, blue 100px, green)', box).stops;
    assert.deepEqual(stops.map((s) => s.at), [0.2, 0.25, 1], 'a hint is skipped and px count along the line');
    assert.deepEqual(parseGradient('linear-gradient(90deg, red 0% 40%, blue 40%)', box).stops.map((s) => s.at), [0, 0.4, 0.4]);
    assert.equal(parseGradient('radial-gradient(red, blue)', box), null);
    assert.equal(parseGradient('linear-gradient(90deg, var(--a), blue)', box), null);
  });

  it('samples the color under a text box and paints layers over it', () => {
    const white = { r: 1, g: 1, b: 1, alpha: 1 };
    const paint = { layers: [], gradient: 'linear-gradient(to right, rgb(255, 0, 0), rgb(0, 0, 255))', box: { x: 0, y: 0, w: 1000, h: 100 }, text: { x: 0, y: 40, w: 1000, h: 20 } };
    const [start, middle, end] = surfaceColors(paint, white);
    assert.ok(start.r > 0.99 && start.b < 0.05, 'red at the start');
    assert.ok(end.b > 0.99 && end.r < 0.05, 'blue at the end');
    assert.ok(middle.r > 0.3 && middle.b > 0.3, 'a mix in the middle');
    assert.deepEqual(surfaceColors({ layers: ['rgba(0, 0, 0, 0.5)'], text: paint.text }, white).map((c) => c.r), [0.5]);
    assert.deepEqual(surfaceColors({ layers: ['var(--x)'], text: paint.text }, white), [], 'unreadable');
  });
});

describe('judgeDesign', () => {
  const surface = (over = {}) => ({ x: 0, y: 0, w: 400, h: 200, bg: 'rgb(255, 255, 255)', border: null, shadow: true, radius: 8, ...over });
  // A designed default screen: a 30px figure over 14px body, a hero in view, a sidebar and two kinds of card.
  const designed = (over = {}) => ({
    ...probe(),
    texts: [text({ size: 30, length: 4, family: 'ibm plex sans' }), ...Array.from({ length: 8 }, (_, i) => text({ block: i + 1, size: 14, length: 40, family: 'ibm plex sans' }))],
    hero: { x: 240, y: 120, w: 900, h: 140 },
    surfaces: [surface({ w: 224, h: 900, shadow: false, radius: 0, bg: 'rgb(250, 250, 250)' }), surface(), surface({ x: 420, bg: 'rgb(240, 244, 255)', shadow: false })],
    radii: [6, 6],
    ...over,
  });
  const levels = (findings) => findings.map((f) => `${f.check}:${f.level}`);

  it('passes a designed screen and measures it', () => {
    assert.deepEqual(judgeDesign(designed(), { viewport: 'desktop' }), []);
    assert.deepEqual(designMeasures(designed()), { body: 14, largest: 30, typeContrast: 2.14, surfaces: 3, families: 1, signals: [] });
  });

  it('blocks weak type contrast measured against the body, not the smallest text', () => {
    const weak = designed({ texts: [text({ size: 24, length: 4 }), ...Array.from({ length: 8 }, (_, i) => text({ block: i + 1, size: 14, length: 40 })), text({ block: 9, size: 11, length: 3 })] });
    assert.deepEqual(levels(judgeDesign(weak)), ['Weak type contrast:block']);
    assert.match(judgeDesign(weak)[0].detail, /^the largest text is 24px, 1\.71× the 14px body/);
  });

  it('blocks a hidden hero or one below the first screen, and warns on a small one', () => {
    assert.deepEqual(levels(judgeDesign(designed({ hero: { hidden: true } }))), ['Hero moment:block']);
    assert.deepEqual(levels(judgeDesign(designed({ hero: { x: 0, y: 960, w: 900, h: 300 } }))), ['Hero moment:block']);
    assert.deepEqual(levels(judgeDesign(designed({ hero: { x: 0, y: 100, w: 120, h: 80 } }))), ['Hero moment:warn']);
    assert.deepEqual(judgeDesign(designed({ hero: null })), [], 'a missing marker is the static check\'s');
  });

  it('warns when every region sits on one surface treatment', () => {
    assert.deepEqual(levels(judgeDesign(designed({ surfaces: [surface(), surface({ x: 420 })] }))), ['Single surface:warn']);
  });

  it('warns on two template signals and blocks all three', () => {
    const grey = (x) => surface({ x, border: 'rgb(228, 228, 231)', shadow: false });
    const template = {
      texts: designed().texts.map((t) => ({ ...t, family: 'inter' })),
      surfaces: [grey(0), grey(420), grey(840)],
      radii: [8, 8],
    };
    const both = judgeDesign(designed({ texts: template.texts, radii: template.radii }));
    assert.deepEqual(levels(both), ['Template fingerprint:warn']);
    assert.match(both[0].detail, /one default family \(inter\); one radius everywhere \(8px on 4 boxes\)/);
    const all = judgeDesign(designed(template));
    assert.ok(levels(all).includes('Template fingerprint:block'));
    assert.match(all.find((f) => f.check === 'Template fingerprint').detail, /grey-bordered boxes on one background as the only surface/);
  });
});

describe('layout structure', () => {
  const box = (x, y, w, h) => ({ x, y, w, h });
  // A sidebar screen: nav, title, a band of four figures and a table, all as surfaces and text blocks.
  const sidebarScreen = (pad = 24, scale = 1) => ({
    surfaces: [box(0, 0, 224, 900), box(224 + pad, 140 * scale, 1100, 120 * scale), box(224 + pad, 300 * scale, 1100, 520)],
    blocks: [box(224 + pad, 40, 400, 36 * scale), ...[0, 1, 2, 3].map((i) => box(224 + pad + 16 + i * 275, 160 * scale, 120, 40)), ...[0, 1, 2, 3, 4].map((i) => box(224 + pad + 12, (340 + i * 40) * scale, 200, 20))],
    media: [],
    hero: box(224 + pad, 140 * scale, 1100, 120 * scale),
  });
  const boardScreen = () => ({
    surfaces: [box(0, 0, 1440, 56), ...[0, 1, 2, 3].map((i) => box(32 + i * 264, 300, 248, 520)), box(32, 120, 1376, 110)],
    blocks: [box(32, 72, 500, 36), ...[0, 1, 2, 3].map((i) => box(48 + i * 264, 320, 180, 20)), ...[0, 1, 2, 3, 4, 5].map((i) => box(48 + i * 228, 140, 100, 60))],
    media: [],
    hero: box(32, 120, 1376, 110),
  });

  it('reads the lines boxes draw in the first screen, leaving wrappers out', () => {
    const lines = layoutLines({ surfaces: [box(0, 0, 224, 900), box(0, 0, 1440, 2000), box(240, 1200, 400, 200)], blocks: [box(260, 40, 300, 30)], media: [], hero: null });
    assert.deepEqual(lines.x, [[0, 900], [224, 900], [260, 30]]);
    assert.deepEqual(lines.y, [[0, 224], [40, 300]]);
  });

  it('leaves the navigation out of the lines: every direction carries the brief\'s areas', () => {
    const nav = (b) => ({ ...b, nav: true });
    const links = Array.from({ length: 13 }, (_, i) => nav(box(16, 80 + i * 40, 180, 20)));
    const lines = layoutLines({ surfaces: [nav(box(0, 0, 232, 900)), box(256, 120, 600, 300)], blocks: links, media: [], hero: null });
    assert.deepEqual(lines.x, [[256, 300], [856, 300]]);
    assert.deepEqual(lines.y, [[120, 600], [420, 600]]);
  });

  it('calls a reskin with other spacing the same structure, and another composition a different one', () => {
    const base = layoutLines(sidebarScreen());
    assert.equal(layoutSimilarity(base, base), 1);
    assert.ok(layoutSimilarity(base, layoutLines(sidebarScreen(48, 1.15))) >= MAX_LAYOUT_SIMILARITY, 'more padding and a larger scale');
    assert.ok(layoutSimilarity(base, layoutLines(boardScreen())) < MAX_LAYOUT_SIMILARITY, 'top bar and columns');
    assert.equal(layoutSimilarity(base, { x: [], y: [] }), 0);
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

describe('running pages', () => {
  it('tells a URL from a preview file and names its capture after the path', () => {
    assert.equal(isUrl('http://localhost:5173/jobs'), true);
    assert.equal(isUrl('HTTPS://acme.example'), true);
    assert.equal(isUrl('.vitrina/runs/001-explore/harbor/pipeline.html'), false);
    assert.equal(liveShotPath('http://localhost:5173/jobs/9f94/terna?tab=1', 'dark', 'mobile', '/p'), path.join('/p', '.vitrina', 'live', 'jobs-9f94-terna.dark.mobile.png'));
    assert.equal(liveShotPath('http://localhost:5173/', 'light', 'desktop', '/p'), path.join('/p', '.vitrina', 'live', 'home.light.desktop.png'));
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
<article style="position:relative;width:280px;padding:16px;border:1px solid #e4e4e7"><a href="#fernanda" style="display:block;font-size:12px;line-height:16px">Fernanda Ruiz</a><p style="margin:4px 0 0">Entrevista · 4 de 5</p></article>
<style>article a::after { content: ''; position: absolute; inset: 0; }</style>
<div style="width:640px">Tabla de candidatos</div>
<script>throw new Error('preview broke');</script></body></html>`);
    await page.load(file, { viewport: 'desktop' });
    const probed = await page.probe();
    assert.deepEqual(probed.targets.map((t) => t.name), ['Cerrar'], 'a stretched link is as big as the card it covers');
    assert.deepEqual(checks(judgeProbe(probed, { viewport: 'desktop' })).sort(), ['Everything centered', 'Tiny targets']);
    assert.match(page.errors()[0], /preview broke/);
    await page.load(file, { viewport: 'mobile' });
    assert.ok(checks(judgeProbe(await page.probe(), { viewport: 'mobile' })).includes('Horizontal overflow'));
  });

  it('resizes the page through the widths between the captures, then puts it back', async () => {
    const file = path.join(sandbox, 'sidebar.html');
    // A sidebar from 768 px, and a board that scrolls on its own but widens main, a flex item with min-width: auto.
    const html = (fix) => `<!DOCTYPE html><html lang="es-MX"><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>
body { margin: 0; font: 16px/1.5 sans-serif; }
.shell { display: flex; }
nav { flex: none; width: 240px; }
main { flex: 1; ${fix ? 'min-width: 0;' : ''} }
.board { overflow-x: auto; } .columns { display: flex; gap: 12px; } .columns > div { flex: none; width: 260px; height: 80px; }
@media (max-width: 767px) { nav { display: none; } main { min-width: 0; } }
</style></head><body><div class="shell"><nav>Vacantes</nav><main><div class="board"><div class="columns"><div>Postulados</div><div>Entrevista</div><div>Oferta</div><div>Contratados</div></div></div></main></div></body></html>`;
    writeFileSync(file, html(false));
    await page.load(file, { viewport: 'desktop' });
    assert.equal((await page.probe()).overflow, 0, 'the desktop capture fits');
    const swept = await page.sweep();
    assert.deepEqual(swept.map((s) => s.width), SWEEP_WIDTHS);
    assert.ok(swept.every((s) => s.overflow > 0), JSON.stringify(swept));
    assert.equal(await page.evaluate('innerWidth'), 1440, 'back at the desktop size');
    await page.load(file, { viewport: 'mobile' });
    assert.equal((await page.probe()).overflow, 0, 'the mobile capture fits');
    writeFileSync(file, html(true));
    await page.load(file, { viewport: 'desktop' });
    assert.deepEqual(judgeSweep(await page.sweep()), []);
  });

  it('finds boxed controls side by side at different heights, not ghost buttons or controls apart', async () => {
    const file = path.join(sandbox, 'rows.html');
    writeFileSync(file, `<!DOCTYPE html><html lang="es-MX"><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>
body { margin: 0; padding: 24px; font: 14px/1.5 sans-serif; } .row { display: flex; align-items: center; gap: 8px; margin-bottom: 24px; }
input, button { box-sizing: border-box; font: inherit; border: 1px solid #a1a1aa; background: #fff; border-radius: 6px; padding: 0 12px; }
.h36 { height: 36px; } .h32 { height: 32px; } .h28 { height: 28px; }
.ghost { border: 0; background: transparent; width: 28px; height: 28px; padding: 0; }
.far { margin-left: 48px; }
</style></head><body>
<div class="row"><input class="h36" aria-label="Requisito"><button class="h32" type="button" aria-pressed="true">Obligatorio</button><button class="h28" type="button">Agregar</button></div>
<div class="row"><input class="h36" aria-label="Nombre"><button class="ghost" type="button" aria-label="Quitar">×</button></div>
<div class="row"><button class="h36" type="button">Guardar</button><button class="h28 far" type="button">Cancelar</button></div>
<div class="row"><input class="h36" aria-label="Buscar"><button class="h36" type="button">Buscar</button></div>
</body></html>`);
    await page.load(file, { viewport: 'desktop' });
    const probed = await page.probe();
    assert.deepEqual(probed.controlRows, [[{ tag: 'input', name: 'Requisito', h: 36 }, { tag: 'button', name: 'Obligatorio', h: 32 }, { tag: 'button', name: 'Agregar', h: 28 }]]);
    const found = judgeProbe(probed, { viewport: 'desktop' }).filter((f) => f.check === 'Uneven control row');
    assert.deepEqual(found.map((f) => f.level), ['warn']);
    assert.equal(found[0].detail, '1 row of controls side by side at different heights, e.g. <input> "Requisito" 36px, <button> "Obligatorio" 32px, <button> "Agregar" 28px: give the row one control height (desktop, light)');
  });

  it('measures the text of the fields a person types in at 390 px', async () => {
    const file = path.join(sandbox, 'fields.html');
    writeFileSync(file, `<!DOCTYPE html><html lang="es-MX"><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>
body { margin: 0; padding: 16px; font: 14px/1.5 sans-serif; } input, select, textarea { font: inherit; display: block; margin: 8px 0; }
.big { font-size: 16px; }
</style></head><body>
<label for="q">Buscar</label><input id="q" type="search">
<input aria-label="Enlace" readonly value="https://acme.example/t/123">
<input aria-label="Apagado" disabled>
<input type="checkbox" aria-label="Aceptar">
<textarea aria-label="Nota" class="big"></textarea>
<select aria-label="Etapa"><option>Entrevista</option></select>
</body></html>`);
    await page.load(file, { viewport: 'mobile' });
    const probed = await page.probe();
    assert.deepEqual(probed.fields.map(({ name, size }) => ({ name, size })), [{ name: 'Buscar', size: 14 }, { name: 'Nota', size: 16 }, { name: 'Etapa', size: 14 }]);
    const zoom = judgeProbe(probed, { viewport: 'mobile' }).filter((f) => f.check === 'Field zoom');
    assert.equal(zoom.length, 1);
    assert.match(zoom[0].detail, /^2 fields under 16 px, e\.g\. "Buscar" 14px; "Etapa" 14px: Safari on an iPhone zooms/);
    assert.deepEqual(checks(judgeProbe(probed, { viewport: 'desktop' })).filter((c) => c === 'Field zoom'), [], 'judged on phones only');
  });

  it('measures fields and solid labelled buttons under 44 px at 390 px', async () => {
    const file = path.join(sandbox, 'taps.html');
    writeFileSync(file, `<!DOCTYPE html><html lang="es-MX"><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>
body { margin: 0; padding: 16px; font: 16px/1.5 sans-serif; background: #ffffff; } button, input { font: inherit; box-sizing: border-box; }
button { display: block; margin: 8px 0; border: 0; padding: 0 12px; }
.primary { background: #1d4ed8; color: #ffffff; height: 32px; }
.black { background: #111111; color: #ffffff; height: 44px; }
.soft { background: #eef2ff; color: #1e3a8a; height: 28px; }
.icon { background: #1d4ed8; color: #ffffff; width: 28px; height: 28px; padding: 0; }
.wrap { display: flex; align-items: center; box-sizing: border-box; height: 36px; border: 1px solid #888888; }
.wrap input { border: 0; background: transparent; height: 24px; }
.tall { height: 44px; }
</style></head><body>
<button class="primary">Guardar política</button>
<button class="black">Publicar</button>
<button class="soft">Filtrar</button>
<button class="icon" aria-label="Quitar">×</button>
<div class="wrap"><input aria-label="Buscar"></div>
<input class="tall" aria-label="Nombre">
</body></html>`);
    await page.load(file, { viewport: 'mobile' });
    const probed = await page.probe();
    assert.deepEqual(probed.fields.map(({ name, h }) => ({ name, h })), [{ name: 'Buscar', h: 36 }, { name: 'Nombre', h: 44 }], 'a bare field takes the box its parent draws');
    assert.deepEqual(probed.taps.map((t) => [t.name, t.h]), [['Guardar política', 32], ['Filtrar', 28]], 'icon-only and 44 px buttons are left out');
    const found = judgeProbe(probed, { viewport: 'mobile' }).filter((f) => f.check === 'Small tap size');
    assert.deepEqual(found.map((f) => f.level), ['warn']);
    assert.match(found[0].detail, /^2 fields or primary buttons are under 44 px tall on a phone, e\.g\. field "Buscar" 36px; button "Guardar política" 32px: below 768 px/, 'a soft fill is not the primary');
    assert.deepEqual(checks(judgeProbe(probed, { viewport: 'desktop' })).filter((c) => c === 'Small tap size'), [], 'judged on phones only');
  });

  it('measures clipped text, hidden columns, cut navigation, a far action and a repeated title at 390 px', async () => {
    const MOBILE_CHECKS = ['Clipped text', 'Hidden columns', 'Cut-off chrome', 'Primary action out of reach', 'Repeated heading'];
    const page390 = (css, body) => `<!DOCTYPE html><html lang="es-ES"><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>
:root { --color-accent: #b3261e; }
body { margin: 0; font: 16px/1.5 sans-serif; color: #18181b; background: #fff; }
.tabs { display: flex; gap: 8px; margin: 0; padding: 0 16px; list-style: none; overflow-x: auto; }
.tabs a { display: inline-flex; align-items: center; width: 150px; min-height: 40px; white-space: nowrap; }
.bag { width: 120px; height: 160px; overflow: hidden; white-space: nowrap; font-size: 32px; }
.wrap { overflow-x: auto; }
table { width: 640px; border-collapse: collapse; }
th, td { padding: 8px; text-align: start; background: #fff; }
.spacer { height: 1800px; }
.buy { min-height: 44px; padding: 0 16px; border: 0; background: var(--color-accent); color: #fff; font: inherit; }
${css}
</style></head><body>
<header><nav aria-label="Principal"><ul class="tabs"><li><a href="#">Catálogo</a></li><li><a href="#">Orígenes</a></li><li><a href="#">Suscripción</a></li><li><a href="#">Cuenta</a></li></ul></nav></header>
<main>${body}<div class="spacer"></div><button class="buy" type="button">Añadir a la cesta</button></main></body></html>`;
    const cells = (n, tag, words) => Array.from({ length: n }, (_, i) => `<${tag}>${words[i % words.length]}</${tag}>`).join('');
    const table = (n) => `<div class="wrap"><table><thead><tr>${cells(n, 'th', ['Café', 'Origen', 'Tueste', 'Proceso', 'Altitud', 'Precio', 'Stock'])}</tr></thead><tbody><tr><th colspan="${n}" scope="colgroup">África</th></tr><tr>${cells(n, 'td', ['Konga', 'Etiopía', 'Claro', 'Lavado', '2.050 m', '14,50 €', '32'])}</tr></tbody></table></div>`;

    const bad = path.join(sandbox, 'cut.html');
    writeFileSync(bad, page390('', `<p>Yirgacheffe Konga</p><h1>Yirgacheffe Konga</h1><div class="bag">Tueste medio · Etiopía</div>${table(4)}`));
    await page.load(bad, { viewport: 'mobile' });
    const found = judgeProbe(await page.probe(), { viewport: 'mobile' }).filter((f) => MOBILE_CHECKS.includes(f.check));
    assert.deepEqual(found.map((f) => `${f.check}: ${f.level}`).sort(), ['Clipped text: block', 'Cut-off chrome: block', 'Hidden columns: block', 'Primary action out of reach: warn', 'Repeated heading: warn']);
    assert.match(found.find((f) => f.check === 'Clipped text').detail, /"Tueste medio · Etiopía" by its own box/);
    assert.match(found.find((f) => f.check === 'Cut-off chrome').detail, /"Suscripción"/);

    const good = path.join(sandbox, 'fits.html');
    writeFileSync(good, page390(`.tabs { mask-image: linear-gradient(to right, #000 80%, transparent); }
.bag { text-overflow: ellipsis; }
tr > :first-child:not([colspan]) { position: sticky; left: 0; }
.buy { position: sticky; bottom: 16px; }`, `<p>Etiopía · Tueste claro</p><h1>Yirgacheffe Konga</h1><div class="bag">Tueste medio · Etiopía</div>${table(7)}`));
    await page.load(good, { viewport: 'mobile' });
    assert.deepEqual(judgeProbe(await page.probe(), { viewport: 'mobile' }).filter((f) => MOBILE_CHECKS.includes(f.check)), []);
  });

  it('blocks an ink title on a loud gradient band and passes it on a pastel tint', async () => {
    const file = path.join(sandbox, 'band.html');
    const header = (stops) => `<!DOCTYPE html><html lang="es-MX"><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>
:root { --ink: oklch(0.2 0.03 20); --accent: oklch(0.52 0.2 355); }
body { margin: 0; font: 16px/1.5 sans-serif; color: var(--ink); background: oklch(0.985 0.002 250); }
.band { height: 120px; padding: 32px 160px; background: linear-gradient(100deg in oklch, ${stops}); }
.band h1 { margin: 0; font-size: 32px; font-weight: 600; }
.tag { display: inline-block; padding: 2px 8px; background: var(--accent); color: #fff; font-size: 12px; }
.new { min-height: 40px; padding: 0 16px; border: 0; background: var(--accent); color: #fff; font: inherit; }
</style></head><body><header class="band"><h1>Vacantes abiertas</h1><span class="tag">18 activas</span></header>
<main style="padding: 32px 160px"><button class="new" type="button">Nueva vacante</button><p>Backend sénior · Monterrey · 42 postulaciones</p></main></body></html>`;
    const loud = async () => {
      await page.load(file, { viewport: 'desktop' });
      return judgeProbe(await page.probe(), { viewport: 'desktop' }).filter((f) => f.check === 'Text on loud color');
    };
    writeFileSync(file, header('oklch(0.68 0.2 355), oklch(0.74 0.15 35), oklch(0.82 0.14 80)'));
    const found = await loud();
    assert.equal(found.length, 1);
    assert.match(found[0].detail, /^1 text element sits on .*"Vacantes abiertas" on oklch\(0\.6/);
    writeFileSync(file, header('oklch(0.955 0.03 355), oklch(0.96 0.03 35), oklch(0.965 0.04 80)'));
    assert.deepEqual(await loud(), []);
  });

  it('tells a card inside a card by the rendered boxes, whatever the classes are called', async () => {
    const file = path.join(sandbox, 'cards.html');
    const board = (panel, tile, inner = '') => `<!DOCTYPE html><html lang="es-MX"><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>
body { margin: 0; font: 16px/1.5 sans-serif; color: #18181b; background: #f4f4f5; }
.${panel} { margin: 24px; padding: 24px; background: #fff; border: 1px solid #e4e4e7; border-radius: 12px; box-shadow: 0 1px 2px rgb(0 0 0 / 0.06); }
.lanes { display: flex; gap: 12px; }
.${tile} { width: 260px; padding: 12px; background: #fafafa; border: 1px solid #e4e4e7; border-radius: 8px; }
.${tile} p { margin: 0; }
.note { margin-top: 8px; padding: 8px; min-height: 40px; background: #fff7ed; border: 1px solid #fed7aa; border-radius: 6px; }
</style></head><body><main class="${panel}"><div class="lanes">${['Fernanda Ruiz', 'Tomás Herrera', 'Paula Navarro'].map((n) => `<article class="${tile}"><p>${n}</p>${inner}</article>`).join('')}</div></main></body></html>`;
    const soup = async (html) => {
      writeFileSync(file, html);
      await page.load(file, { viewport: 'desktop' });
      return judgeProbe(await page.probe(), { viewport: 'desktop' }).filter((f) => f.check === 'Card soup');
    };
    assert.deepEqual(await soup(board('panel', 'card')), [], 'tiles on a raised page panel: the panel is a surface');
    assert.deepEqual(await soup(board('rise', 'lane-item')), [], 'the same boxes under other names');
    const found = await soup(board('rise', 'lane-item', '<div class="note">Pide referencias</div>'));
    assert.equal(found.length, 1);
    assert.match(found[0].detail, /^3 cards inside a card, e\.g\. <div> \d+×\d+ "Pide referencias" in a \d+×\d+ card/);
  });

  it('weighs a long list of equal rows like one list when judging uniform spacing', async () => {
    const file = path.join(sandbox, 'spacing.html');
    const terms = ['Alemán', 'API', 'AutoCAD', 'AWS', 'Azure', 'B2B', 'CFDI', 'CI/CD', 'Contabilidad', 'CRM', 'CSS', 'Docker', 'Excel', 'Figma', 'Git', 'Kafka', 'Kubernetes', 'Python', 'React', 'SQL'];
    const rows = terms.map((term) => `<li class="term"><b>${term}</b><span>Tema</span><span>sin alias</span></li>`).join('');
    const html = (css) => `<!DOCTYPE html><html lang="es-MX"><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>
body { margin: 0; padding: 24px; font: 14px/1.5 sans-serif; color: #18181b; }
ul { margin: 0; padding: 0; list-style: none; }
.term { display: flex; flex-direction: column; gap: 6px; padding: 12px 0; border-bottom: 1px solid #e4e4e7; }
.head, .tools, .form { display: flex; flex-direction: column; }
${css}
</style></head><body><header class="head"><h1 style="margin:0">Sinónimos</h1><p style="margin:0">Palabras que para el screening son la misma habilidad.</p><p style="margin:0">58 términos</p></header>
<div class="tools"><label>Buscar</label><input><button type="button">Agregar término</button></div>
<form class="form"><label>Término</label><input><label>Alias</label><input></form><ul>${rows}</ul></body></html>`;
    const spacing = async (css) => {
      writeFileSync(file, html(css));
      await page.load(file, { viewport: 'mobile' });
      return judgeProbe(await page.probe(), { viewport: 'mobile' }).filter((f) => f.check === 'Uniform spacing');
    };
    assert.deepEqual(await spacing('.head { gap: 8px; } .tools { gap: 12px; } .form { gap: 16px; } body > * + * { margin-top: 32px; }'), [], 'the rows of one list are one vote');
    const flat = await spacing('.head, .tools, .form { gap: 6px; } body > * + * { margin-top: 6px; }');
    assert.equal(flat.length, 1, 'every group on the same gap is still uniform');
  });

  it('counts the areas of a top bar, not of a sidebar, and marks the navigation boxes', async () => {
    const file = path.join(sandbox, 'nav.html');
    const links = ['Inicio', 'Vacantes', 'Analytics', 'Calibración', 'Disponibilidad', 'Equipo', 'Empresa'].map((a) => `<li><a href="#${a}">${a}</a></li>`).join('');
    const shell = (body) => `<!DOCTYPE html><html lang="es-MX"><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>
body { margin: 0; font: 14px/1.5 sans-serif; color: #18181b; }
header { display: flex; gap: 24px; align-items: center; height: 56px; padding: 0 24px; border-bottom: 1px solid #e4e4e7; }
ul { list-style: none; margin: 0; padding: 0; }
header ul { display: flex; gap: 16px; }
aside { position: fixed; inset: 0 auto 0 0; width: 240px; background: #f4f4f5; }
aside li { padding: 8px 16px; }
</style></head><body>${body}</body></html>`;
    const load = async (body) => {
      writeFileSync(file, shell(body));
      await page.load(file, { viewport: 'desktop' });
      return page.probe();
    };
    const top = await load(`<header><a href="#inicio">Terna</a><nav aria-label="Principal"><ul>${links}</ul></nav><a href="#cuenta">Cuenta</a></header><main><h1>Vacantes</h1></main>`);
    assert.equal(top.topNav.areas, 7, 'the wordmark and the account sit outside the list');
    assert.equal(judgeProbe(top, { viewport: 'desktop' }).filter((f) => f.check === 'Crowded top bar').length, 1);
    const side = await load(`<aside><nav aria-label="Principal"><ul>${links}</ul></nav></aside><main style="margin-left: 240px; padding: 24px"><h1>Vacantes</h1></main>`);
    assert.equal(side.topNav, null);
    const sections = ['Equipo', 'Pipeline', 'Correos', 'Sinónimos', 'Privacidad', 'Bitácora'].map((a) => `<li><a href="#${a}">${a}</a></li>`).join('');
    const tabs = await load(`<aside><nav aria-label="Principal"><ul>${links}</ul></nav></aside><main style="margin-left: 240px; padding: 24px"><nav aria-label="Configuración"><ul style="display: flex; gap: 24px">${sections}</ul></nav><h1>Equipo</h1></main>`);
    assert.equal(tabs.topNav, null, 'the section tabs of one page are not the top bar');
    assert.ok(side.surfaces.some((b) => b.nav && b.w === 240), 'the sidebar is marked as navigation');
    assert.ok(side.blocks.some((b) => b.nav) && side.blocks.some((b) => !b.nav), 'its links are navigation, the title is not');
  });

  it('measures where the job starts and how much of the first screen the hero takes', async () => {
    const catalog = (css) => `<!DOCTYPE html><html lang="es-ES"><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>
body { margin: 0; font: 16px/1.5 sans-serif; color: #18181b; background: #fff; }
.open { display: grid; align-content: center; min-height: 100vh; padding: 96px 160px; background: #f4efe6; }
.open h1 { margin: 0; font-size: 96px; line-height: 1; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 24px; margin: 0; padding: 48px 160px; list-style: none; }
.grid li { height: 360px; background: #eee; }
@media (max-width: 767px) { .open, .grid { padding: 24px 16px; } .open h1 { font-size: 48px; } }
${css}
</style></head><body><section class="open" data-hero><h1>Cafés de temporada</h1><p>Tueste martes y jueves en el obrador de Russafa.</p></section>
<ul class="grid" data-primary>${['Yirgacheffe Konga', 'Huila La Plata', 'Cerrado Mineiro', 'Gesha Volcán'].map((n) => `<li>${n}</li>`).join('')}</ul></body></html>`;
    const file = path.join(sandbox, 'catalogo.html');
    const judged = async (viewport) => {
      await page.load(file, { viewport });
      return judgeJob(await page.probe(), { viewport, archetype: 'table' }).map((f) => `${f.check}: ${f.level}`);
    };
    writeFileSync(file, catalog(''));
    assert.deepEqual(await judged('desktop'), ['Job below the fold: block', 'Oversized hero: warn']);
    assert.deepEqual(await judged('mobile'), ['Job below the fold: block']);
    writeFileSync(file, catalog('.open { min-height: 0; padding-block: 48px 24px; } .open h1 { font-size: 56px; }'));
    assert.deepEqual(await judged('desktop'), []);
    assert.deepEqual(await judged('mobile'), []);
  });

  it('measures a template screen as bland: default sans, one radius, grey-bordered cards, a small title', async () => {
    const file = path.join(sandbox, 'template.html');
    const card = (title, figure) => `<div class="card"><h2>${title}</h2><p>${figure}</p><button type="button">Ver detalle</button></div>`;
    writeFileSync(file, `<!DOCTYPE html><html lang="es-MX"><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>
body { margin: 0; padding: 32px; font: 14px/1.5 Inter, system-ui, sans-serif; background: #fff; color: #18181b; }
h1 { margin: 0 0 24px; font-size: 22px; }
.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.card { padding: 16px; border: 1px solid #e4e4e7; border-radius: 8px; background: #fff; }
.card h2 { margin: 0; font-size: 16px; } .card p { margin: 8px 0; }
button { padding: 6px 12px; border: 1px solid #e4e4e7; border-radius: 8px; background: #fff; font: inherit; }
</style></head><body><h1 data-hero>Panel de contratación</h1><div class="grid">${card('Vacantes abiertas', '18 vacantes en 4 equipos')}${card('Postulaciones', '1,284 este trimestre')}${card('Entrevistas', '46 agendadas esta semana')}</div></body></html>`);
    await page.load(file, { viewport: 'desktop' });
    const probed = await page.probe();
    const m = designMeasures(probed);
    assert.equal(m.families, 1);
    assert.deepEqual(m.signals.map((s) => s.split(' (')[0]), ['one default family', 'one radius everywhere', 'grey-bordered boxes on one background as the only surface']);
    assert.deepEqual(checks(judgeDesign(probed, { viewport: 'desktop' })).sort(), ['Single surface', 'Template fingerprint', 'Weak type contrast']);
    assert.ok(layoutLines(probed).x.length > 3);
  });

  it('judges a running page once its data has arrived, behind a session cookie', async () => {
    // A tiny app: without the cookie, a sign-in page; with it, a board whose card arrives 400 ms after load.
    const server = createServer((req, res) => {
      const signedIn = /(^|;\s*)session=ok(;|$)/.test(req.headers.cookie ?? '');
      if (req.url === '/api/board') {
        setTimeout(() => res.end(JSON.stringify({ name: 'Fernanda Ruiz' })), 400);
        return;
      }
      res.setHeader('content-type', 'text/html; charset=utf-8');
      res.end(signedIn
        ? `<!DOCTYPE html><html lang="es-MX"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;padding:24px;font:16px/1.5 sans-serif"><h1>Tablero</h1><main id="board"></main>
<script>addEventListener('load', async () => { const card = await (await fetch('/api/board')).json(); document.getElementById('board').innerHTML = '<p>' + card.name + '</p><button type="button" aria-label="Mover" style="width:16px;height:16px;padding:0"></button>'; });</script></body></html>`
        : '<!DOCTYPE html><html lang="es-MX"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;padding:24px;font:16px/1.5 sans-serif"><h1>Inicia sesión</h1></body></html>');
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const url = `http://127.0.0.1:${server.address().port}/board`;
    const run = async (...extra) => {
      const lines = [];
      const out = path.join(sandbox, `live-${extra.length}.png`);
      const code = await main([url, '--viewport', 'mobile', '--out', out, ...extra], { log: (line) => lines.push(line), error: (line) => lines.push(line) });
      return { code, lines, out };
    };
    try {
      const board = await run('--cookie', 'session=ok');
      assert.equal(board.code, 1, 'the card the data brought has a tiny target');
      assert.ok(board.lines.some((l) => /block Tiny targets · 1 target under 24 × 24 px, e\.g\. <button> "Mover" 16×16 \(mobile, light\)/.test(l.replace(/\s+/g, ' '))), board.lines.join('\n'));
      assert.ok(existsSync(board.out));
      const signIn = await run();
      assert.equal(signIn.code, 0, 'without the cookie the app shows its sign-in page');
      assert.ok(!signIn.lines.some((l) => /Tiny targets/.test(l)));
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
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
    assert.deepEqual(Object.keys(result.layouts), ['pipeline']);
    assert.ok(result.layouts.pipeline.x.length > 0 && result.layouts.pipeline.y.length > 0);
    assert.ok(result.measures.pipeline.typeContrast >= 2);
  });
});
