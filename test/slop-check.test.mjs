import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { oklchOf } from '../skills/vitrina/scripts/contrast.mjs';
import {
  checkDirection,
  checkDirectionTokens,
  checkPreview,
  checkTokensUse,
  loadPreview,
  parseCss,
  parseHtml,
  resolveVars,
  textOf,
} from '../skills/vitrina/scripts/slop-check.mjs';
import { cleanPreview, recipe, writeRun } from './helpers/preview.mjs';

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'vitrina', 'scripts', 'slop-check.mjs');

let sandbox;
let counter = 0;
before(() => { sandbox = mkdtempSync(path.join(os.tmpdir(), 'vitrina-slop-')); });
after(() => rmSync(sandbox, { recursive: true, force: true }));

function previewFile(html) {
  const file = path.join(sandbox, `p${++counter}.html`);
  writeFileSync(file, html);
  return loadPreview(file);
}

const ledger = recipe('ledger');
const brief = { constraints: { locale: 'es-MX' }, product: ['b2b-saas'] };
const check = (html, context = {}) => checkPreview(previewFile(html), { brief, ...context });
const checks = (findings) => findings.map((f) => f.check);
const clean = (options) => cleanPreview(ledger, 'default', options);
/** A bare page for the accessibility checks, where the clean template's focus ring would interfere. */
const bare = (css, body) => `<!DOCTYPE html><html lang="es-MX"><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}@media (prefers-reduced-motion: reduce){*{transition:none}}</style></head><body>${body}</body></html>`;

describe('parseHtml', () => {
  it('builds a tree with implied end tags, void elements and raw text', () => {
    const doc = parseHtml('<!DOCTYPE html><html lang="es"><body><ul><li>Uno<li>Dos</ul><p>Primero<p>Segundo<img src=a.png alt="Logo de Reclutia"><br><script>if (a < b) {}</script><!-- <p>no</p> -->&amp; listo</body></html>');
    const html = doc.children[0];
    assert.equal(html.attrs.lang, 'es');
    const body = html.children[0];
    const ul = body.children[0];
    assert.deepEqual(ul.children.map((c) => textOf(c)), ['Uno', 'Dos']);
    assert.deepEqual(body.children.filter((c) => c.tag === 'p').map(textOf), ['Primero', 'SegundoLogo de Reclutia& listo']);
    const script = body.children.at(-1).children.find((c) => c.tag === 'script');
    assert.equal(script.raw, 'if (a < b) {}');
  });
});

describe('parseCss', () => {
  it('flattens nesting and conditional rules and keeps line numbers', () => {
    const sheet = parseCss(`/* a comment
 */
.card { padding: var(--pad-card);
  & .title { color: var(--color-text) }
  > p { margin: 0 }
}
@media (max-width: 767px) { .card { padding: var(--space-16) !important; } }
@keyframes pulse { from { opacity: 0.5 } to { opacity: 1 } }
@font-face { font-family: X; src: url("x.woff2") }
a { background: url(data:image/svg+xml;utf8,<svg></svg>); color: red }`, 10);
    const bySelector = Object.fromEntries(sheet.rules.filter((r) => !r.media.length).map((r) => [r.selectors.join(','), r]));
    assert.equal(bySelector['.card'].decls[0].line, 12);
    assert.ok(bySelector['.card .title']);
    assert.ok(bySelector['.card > p']);
    const media = sheet.rules.find((r) => r.media.length);
    assert.equal(media.decls[0].important, true);
    assert.equal(sheet.keyframes[0].name, 'pulse');
    assert.equal(sheet.fontFaces.length, 1);
    assert.deepEqual(bySelector.a.decls.map((d) => d.prop), ['background', 'color']);
  });

  it('resolves custom properties with fallbacks', () => {
    const props = new Map([['--a', 'var(--b)'], ['--b', '4px']]);
    assert.equal(resolveVars('calc(var(--a) * 2) var(--missing, var(--b))', props), 'calc(4px * 2) 4px');
  });
});

describe('a clean preview', () => {
  it('has no findings in any variant', () => {
    for (const id of ['ledger', 'nocturne', 'pop', 'console']) {
      const run = writeRun(path.join(sandbox, `clean-${id}`), '001-explore', [id]);
      const { findings } = checkDirection(path.join(run, id), { brief, screens: ['pipeline'] });
      assert.deepEqual(findings, [], id);
    }
  });
});

describe('color and surface', () => {
  it('blocks violet-blue gradients but not a single-hue one', () => {
    assert.ok(checks(check(clean({ extraCss: ':root { --hero: linear-gradient(90deg, oklch(0.55 0.25 290), oklch(0.6 0.2 230)); } .hero { background: var(--hero); }' }))).includes('Violet-blue gradient'));
    assert.ok(!checks(check(clean({ extraCss: ':root { --hero: linear-gradient(in oklch, oklch(0.55 0.12 30), oklch(0.7 0.1 45)); } .hero { background: var(--hero); }' }))).includes('Violet-blue gradient'));
  });

  it('blocks gradient text', () => {
    assert.ok(checks(check(clean({ extraCss: '.title { background: linear-gradient(var(--color-accent), var(--color-info)); -webkit-background-clip: text; color: transparent; }' }))).includes('Gradient text'));
  });

  it('blocks colored glows and blurred blobs, not neutral shadows', () => {
    assert.ok(checks(check(clean({ extraCss: ':root { --glow: oklch(0.6 0.2 300 / 0.6); } .card { box-shadow: 0 0 var(--space-24) var(--glow); }' }))).includes('Glow'));
    assert.ok(checks(check(clean({ extraCss: '.blob { filter: blur(64px); }' }))).includes('Decorative blobs'));
    assert.ok(checks(check(clean({ extraCss: '.hero::before { background: radial-gradient(circle, var(--color-accent), transparent); }' }))).includes('Decorative blobs'));
    assert.deepEqual(check(clean({ extraCss: '.card { box-shadow: var(--shadow-2); }' })), []);
  });

  it('warns about glass on in-page surfaces only', () => {
    assert.ok(checks(check(clean({ extraCss: '.panel { backdrop-filter: blur(12px); }' }))).includes('Glass by default'));
    assert.deepEqual(check(clean({ extraCss: '.modal-backdrop { backdrop-filter: blur(12px); }' })), []);
  });

  it('warns about a second saturated hue in a restrained direction', () => {
    const accent = oklchOf(ledger.modes.light.color.accent).h;
    const extra = `:root { --color-highlight: oklch(0.6 0.15 ${Math.round((accent + 150) % 360)}); }`;
    assert.ok(checks(checkTokensUse(ledger, previewFile(clean({ extraCss: extra })), 'p.html')).includes('Accent sprawl'));
    const bold = { ...ledger, axes: { ...ledger.axes, expressiveness: 'bold' } };
    assert.ok(!checks(checkTokensUse(bold, previewFile(clean({ extraCss: extra })), 'p.html')).includes('Accent sprawl'));
  });

  it('warns about a harsh dark mode', () => {
    const tokens = structuredClone(ledger);
    tokens.modes.dark.color.bg = 'oklch(0.02 0 0)';
    tokens.modes.dark.color.text = 'oklch(1 0 0)';
    assert.ok(checks(checkDirectionTokens(tokens, brief, 'tokens.json')).includes('Harsh dark mode'));
  });
});

describe('type and shape', () => {
  const inter = { ...ledger, font: { sans: '"Inter", sans-serif', display: null, mono: 'ui-monospace, monospace' }, text: { base: { size: 14, line: 20, tracking: 0, weight: 400 } } };

  it('warns about a default font the project does not use', () => {
    assert.ok(checks(checkDirectionTokens(inter, brief, 't')).includes('Default font only'));
    assert.ok(!checks(checkDirectionTokens(inter, { stack: { fonts: [{ family: 'Inter' }] } }, 't')).includes('Default font only'));
    assert.ok(!checks(checkDirectionTokens(recipe('console'), brief, 't')).includes('Default font only'), 'a mono accent is a second family');
    const loadedMono = { ...inter, font: { ...inter.font, mono: '"JetBrains Mono", ui-monospace, monospace', import: 'https://fonts.googleapis.com/css2?family=Inter:wght@400..600&family=JetBrains+Mono:wght@400;500&display=swap' } };
    assert.ok(!checks(checkDirectionTokens(loadedMono, brief, 't')).includes('Default font only'), 'a loaded mono is a second family');
    const systemMono = { ...loadedMono, font: { ...loadedMono.font, import: 'https://fonts.googleapis.com/css2?family=Inter:wght@400..600&display=swap' } };
    assert.ok(checks(checkDirectionTokens(systemMono, brief, 't')).includes('Default font only'), 'a mono that is not loaded is not');
  });

  it('warns about round everything', () => {
    assert.ok(checks(checkDirectionTokens({ ...ledger, radius: { sm: 4, md: 14, lg: 20, full: 9999 } }, brief, 't')).includes('Round everything'));
    assert.ok(!checks(checkDirectionTokens({ ...ledger, radius: { sm: 6, md: 12, lg: 18, full: 9999 } }, brief, 't')).includes('Round everything'));
    assert.ok(checks(check(clean({ extraCss: '.a { border-radius: var(--radius-sm); } .b { border-radius: var(--radius-md); } .c { border-radius: var(--radius-lg); } .d { border-radius: calc(var(--radius-lg) - var(--space-2)); }' }))).includes('Round everything'));
  });

  it('warns about stripe cards, feature trios and nested cards', () => {
    const callouts = '<div class="callout">Entrevista hoy</div><div class="callout">Oferta enviada</div><div class="callout">CV nuevo</div>';
    assert.ok(checks(check(clean({ body: callouts, extraCss: '.callout { border-left: 4px solid var(--color-accent); }' }))).includes('Stripe cards'));
    assert.ok(!checks(check(clean({ body: callouts, extraCss: '.callout { border-left: var(--border-width) solid var(--color-border); }' }))).includes('Stripe cards'));
    const feature = (title) => `<div class="feature"><svg aria-hidden="true"></svg><h3>${title}</h3><p>Texto de apoyo para ${title}.</p></div>`;
    const trio = `<section>${feature('Vacantes')}${feature('Entrevistas')}${feature('Reportes')}</section>`;
    assert.ok(checks(check(clean({ body: trio }))).includes('Feature trio'));
    assert.ok(!checks(check(clean({ body: trio }), { marketing: true })).includes('Feature trio'));
    const step = (title) => `<li><svg aria-hidden="true"></svg><h3>${title}</h3><p>Paso para ${title}.</p></li>`;
    assert.ok(!checks(check(clean({ body: `<ol>${step('Publica la vacante')}${step('Revisa postulaciones')}${step('Agenda entrevistas')}</ol>` }))).includes('Feature trio'), 'ordered steps are a sequence');
    const names = ['Fernanda Ruiz', 'Tomás Herrera', 'Paula Navarro', 'Diego Salas', 'Lucía Ortega', 'Mateo Rivas'];
    const column = `<section>${names.map((n) => `<article><img src="a.png" alt=""><h3>${n}</h3><p>Entrevista técnica</p></article>`).join('')}</section>`;
    assert.ok(!checks(check(clean({ body: column }))).includes('Feature trio'), 'six candidate cards are a list of records');
    assert.ok(checks(check(clean({ body: `<section>${feature('Vacantes')}${feature('Entrevistas')}${feature('Reportes')}${feature('Equipo')}</section>` }))).includes('Feature trio'), 'four feature cards still warn');
    assert.ok(checks(check(clean({ body: '<div class="card"><div class="card">Notas</div></div>' }))).includes('Card soup'));
    assert.ok(checks(check(clean({ body: '<div class="job-card"><div class="card--compact">Notas</div></div>' }))).includes('Card soup'), 'a block and a modifier are cards');
    for (const part of ['card-top', 'card__body', 'card-meta']) {
      assert.ok(!checks(check(clean({ body: `<div class="card"><div class="${part}">Notas</div></div>` }))).includes('Card soup'), `${part} is a part of the card, not a card`);
    }
  });
});

describe('content', () => {
  it('blocks placeholder text and entities', () => {
    assert.ok(checks(check(clean({ body: '<p>Lorem ipsum dolor sit amet</p>' }))).includes('Placeholder text'));
    assert.ok(checks(check(clean({ body: '<td>John Doe</td>' }))).includes('Placeholder entities'));
    assert.ok(checks(check(clean({ body: '<p>Acme Inc. · admin@example.com</p>' }))).includes('Placeholder entities'));
    assert.ok(checks(check(clean({ body: '<table><tr><td>Foo</td></tr></table>' }))).includes('Placeholder entities'));
    assert.deepEqual(check(clean({ body: '<h2>Bar chart de postulaciones</h2><input aria-label="Buscar" placeholder="Buscar candidatos">' })), []);
  });

  it('blocks emoji used as icons but not in running text or ©', () => {
    assert.ok(checks(check(clean({ body: '<button type="button">🚀 Publicar vacante</button>' }))).includes('Emoji as icons'));
    assert.ok(checks(check(clean({ body: '<nav><a href="#">⚙️ Ajustes</a></nav>' }))).includes('Emoji as icons'));
    assert.ok(checks(check(clean({ extraCss: '.done::before { content: "✅"; }' }))).includes('Emoji as icons'));
    assert.deepEqual(check(clean({ body: '<p>Equipo feliz 🎉 tras la contratación.</p><footer><p>© 2026 Reclutia</p></footer>' })), []);
  });

  it('warns about hype, vanity numbers, trend chips everywhere and generic greetings', () => {
    assert.ok(checks(check(clean({ body: '<h1>Unlock seamless hiring</h1>' }))).includes('Hype copy'));
    assert.ok(checks(check(clean({ body: '<p class="kpi">10x</p>' }))).includes('Invented metrics'));
    assert.ok(checks(check(clean({ body: '<span>+12%</span><span>-3.5%</span><span>+8 %</span>' }))).includes('Invented metrics'));
    assert.ok(checks(check(clean({ body: '<h1>Welcome back, Alex</h1>' }))).includes('Generic greeting'));
  });
});

describe('accessibility shortcuts', () => {
  it('blocks buttons and links without a name', () => {
    assert.ok(checks(check(bare('', '<button type="button"><svg viewBox="0 0 24 24"></svg></button>'))).includes('Silent icon button'));
    assert.ok(checks(check(bare('', '<a href="#"><svg></svg></a>'))).includes('Silent icon button'));
    assert.deepEqual(check(bare('', '<button type="button" aria-label="Cerrar"><svg></svg></button><a href="#"><img src="l.svg" alt="Reclutia"></a><button type="button"><span class="visually-hidden">Menú</span><svg></svg></button>')), []);
  });

  it('blocks a removed outline without a focus-visible ring', () => {
    assert.ok(checks(check(bare('button { outline: none; }', '<button type="button">Guardar</button>'))).includes('Removed focus'));
    assert.deepEqual(check(bare('button { outline: none; } button:focus-visible { outline: 2px solid var(--color-focus); }', '<button type="button">Guardar</button>')), []);
    assert.deepEqual(check(bare('.b:focus { outline: 0; } :focus-visible { outline: 2px solid var(--color-focus); }', '<button class="b" type="button">Guardar</button>')), []);
  });

  it('blocks actions shown only on hover', () => {
    const body = '<div class="row">Mariana Robles <button class="actions" type="button">Mover</button></div>';
    assert.ok(checks(check(bare('.row .actions { opacity: 0; } .row:hover .actions { opacity: 1; }', body))).includes('Hover-only action'));
    assert.deepEqual(check(bare('.row .actions { opacity: 0; } .row:hover .actions, .row:focus-within .actions { opacity: 1; }', body)), []);
  });
});

describe('preview rules', () => {
  it('blocks raw values outside the token blocks, but allows layout sizes, hairlines and focus offsets', () => {
    const found = check(clean({ extraCss: '.x { padding: 12px; color: #333; transition: opacity 200ms ease; }' })).find((f) => f.check === 'Hard-coded values');
    assert.match(found.detail, /^3 raw values/);
    assert.deepEqual(check(clean({ extraCss: '.grid { grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); max-width: 1440px; border: 1px solid var(--color-border); outline-offset: -2px; }' })), []);
  });

  it('blocks a preview without reduced motion', () => {
    const html = clean().replace(/@media \(prefers-reduced-motion: reduce\)/, '@media (min-width: 9999px)');
    assert.ok(checks(check(html)).includes('Reduced motion'));
  });

  it('blocks a preview without a device-width viewport', () => {
    assert.ok(checks(check(clean().replace(/<meta name="viewport"[^>]*>/, ''))).includes('Missing viewport'));
    assert.ok(checks(check(clean().replace('width=device-width', 'width=1024'))).includes('Missing viewport'));
  });

  it('warns about a language that is not the brief\'s', () => {
    assert.ok(checks(check(clean({ lang: 'en' }))).includes('Language'));
    assert.ok(checks(check(clean().replace(' lang="es-MX"', ''))).includes('Language'));
  });

  it('checks the loading and error variants', () => {
    assert.ok(checks(check(cleanPreview(ledger, 'loading').replace('aria-busy="true"', ''), { variant: 'loading' })).includes('Loading state'));
    assert.ok(checks(check(cleanPreview(ledger, 'error').replace(/<button class="button"[^]*?<\/button><\/div><\/div>/, '</div></div>').replace(/<button class="icon-button"[^]*?<\/button>|<button class="button" type="button">Agregar candidato<\/button>/g, ''), { variant: 'error' })).includes('Error state'));
  });

  it('blocks previews whose colors drifted from tokens.json', () => {
    const tokens = structuredClone(ledger);
    tokens.modes.light.color.accent = 'oklch(0.5 0.2 20)';
    assert.ok(checks(checkTokensUse(tokens, previewFile(clean()), 'p.html')).includes('Tokens out of sync'));
    const noDark = clean().replace(/\[data-theme="dark"\] \{[^}]*\}/, '');
    assert.ok(checkTokensUse(ledger, previewFile(noDark), 'p.html').some((f) => f.check === 'Tokens out of sync' && /dark/.test(f.detail)));
  });

  it('blocks screens without all four variants', () => {
    const run = writeRun(path.join(sandbox, 'partial'), '001-explore', ['ledger'], { variants: ['default', 'loading'] });
    const missing = checkDirection(path.join(run, 'ledger'), { screens: ['pipeline', 'candidate'] }).findings.filter((f) => f.check === 'Missing states');
    assert.deepEqual(missing.map((f) => f.detail), ['pipeline has no empty, error variants', 'candidate has no default, loading, empty, error variants']);
  });
});

describe('command line', () => {
  it('exits 0 on a clean run and 1 with a block', () => {
    const root = path.join(sandbox, 'cli');
    const run = writeRun(root, '001-explore', ['ledger', 'pop']);
    let r = spawnSync(process.execPath, [script, run], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout);
    assert.match(r.stdout, /ok {3}ledger: 0 block, 0 warn/);
    writeFileSync(path.join(run, 'pop', 'pipeline.empty.html'), cleanPreview(recipe('pop'), 'empty', { body: '<p>Lorem ipsum</p>' }));
    r = spawnSync(process.execPath, [script, run, '--json'], { encoding: 'utf8' });
    assert.equal(r.status, 1);
    const pop = JSON.parse(r.stdout).find((d) => d.id === 'pop');
    assert.equal(pop.findings[0].check, 'Placeholder text');
    unlinkSync(path.join(run, 'pop', 'pipeline.error.html'));
    mkdirSync(path.join(run, 'notes'));
    r = spawnSync(process.execPath, [script, path.join(run, 'pop')], { encoding: 'utf8' });
    assert.match(r.stdout, /Missing states/);
  });
});
