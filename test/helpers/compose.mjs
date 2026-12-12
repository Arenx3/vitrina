// Previews built the way build.md asks since #25 and #28: each direction composes the pipeline screen
// its own way, around one hero moment marked with data-hero, from the measured patterns' CSS.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { tokensStylesheet } from '../../skills/vitrina/scripts/tokens-css.mjs';
import { pattern } from './patterns.mjs';
import { PREVIEW_CSS, recipe, region } from './preview.mjs';

/** The three compositions, one per direction in order. */
export const LAYOUTS = ['ledger', 'board', 'split'];

const CANDIDATES = [
  ['Mariana Robles', 'Referido', 'Entrevista técnica', '4.6', 92, 'Vence 9 dic', '3 de 3 evaluaciones'],
  ['Diego Salazar', 'LinkedIn', 'Revisión de CV', '3.8', 76, 'Vence 12 dic', '1 de 2 evaluaciones'],
  ['Fernanda Ortiz', 'Bolsa de trabajo', 'Oferta', '4.4', 88, 'Responde 11 dic', 'Oferta enviada'],
  ['Joaquín Herrera', 'Sitio de empleo', 'Entrevista final', '4.1', 82, 'Vence 10 dic', '2 de 3 evaluaciones'],
  ['Valeria Campos', 'Referido', 'Nuevo', '3.5', 70, 'Vence 15 dic', '0 de 2 evaluaciones'],
];

const LAYOUT_CSS = `
.topbar { display: flex; align-items: center; gap: var(--gap-group); min-height: var(--topbar); padding: 0 var(--pad-page); background: var(--color-surface); border-bottom: var(--border-width) solid var(--color-border); }
.topbar .brand { margin: 0; }
.tabs { display: flex; gap: var(--space-4); }
.tabs a { display: flex; align-items: center; min-height: var(--control-h); padding: 0 var(--control-px); border-radius: var(--radius-md); color: var(--color-text-muted); text-decoration: none; }
.tabs a[aria-current="page"] { background: var(--color-accent-soft); color: var(--color-accent-text); }
.page { display: grid; align-content: start; gap: var(--gap-section); padding: var(--pad-page); }
.hero-title { font-family: var(--family-display, var(--family-3xl, var(--font-sans))); font-size: var(--text-display, var(--text-3xl)); line-height: var(--leading-display, var(--leading-3xl)); letter-spacing: var(--tracking-display, var(--tracking-3xl)); font-weight: var(--weight-display, var(--weight-3xl)); }
.split { display: grid; grid-template-columns: 360px minmax(0, 1fr); min-height: calc(100vh - var(--topbar)); }
.people { margin: 0; padding: var(--space-8) 0; list-style: none; background: var(--color-surface); border-right: var(--border-width) solid var(--color-border); }
.people a { display: grid; gap: var(--space-2); padding: var(--space-12) var(--space-16); color: var(--color-text); text-decoration: none; }
.people a[aria-current="true"] { background: var(--color-accent-soft); }
.people span { font-size: var(--text-sm); line-height: var(--leading-sm); color: var(--color-text-muted); }
.people a[aria-current="true"] span { color: var(--color-text); }
.detail { display: grid; align-content: start; gap: var(--gap-section); padding: var(--pad-page); }
.detail__head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--gap-group); }
.detail__cols { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: var(--gap-group); }
.next { display: grid; gap: var(--space-8); padding: var(--pad-card); border-radius: var(--radius-lg); background: var(--color-surface-2); }
.next h2 { font-size: var(--text-sm); line-height: var(--leading-sm); color: var(--color-text-muted); }
.next p { max-width: 48ch; }
.detail__main { display: grid; align-content: start; gap: var(--gap-group); }
.facts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-12) var(--gap-group); margin: 0; }
.facts dt { font-size: var(--text-xs); line-height: var(--leading-xs); color: var(--color-text-muted); }
@media (max-width: 767px) {
  .tabs, .people { display: none; }
  .page, .detail { padding: var(--space-16); }
  .split, .detail__cols { grid-template-columns: minmax(0, 1fr); }
}
`;

/** Every rule a composed preview uses: the shared components, the patterns it borrows and the layouts. */
export const COMPOSED_CSS = [PREVIEW_CSS, ...['kpi-strip', 'stage-strip', 'board-card', 'score-ring', 'timeline'].map((id) => pattern(id).css[0]), LAYOUT_CSS].join('\n');

const sidebar = `<aside class="sidebar">
    <p class="brand">Reclutia</p>
    <nav class="nav" aria-label="Principal">
      <a href="#" aria-current="page">Vacantes</a>
      <a href="#">Candidatos</a>
      <a href="#">Entrevistas</a>
      <a href="#">Reportes</a>
    </nav>
  </aside>`;

const topbar = `<header class="topbar">
  <p class="brand">Reclutia</p>
  <nav class="tabs" aria-label="Principal">
    <a href="#" aria-current="page">Vacantes</a>
    <a href="#">Candidatos</a>
    <a href="#">Entrevistas</a>
    <a href="#">Reportes</a>
  </nav>
</header>`;

const header = (hero = '') => `<div class="header"${hero}>
      <div>
        <h1>Desarrolladora backend Sr.</h1>
        <p class="meta">Plataforma · Ciudad de México · Híbrido · 46 postulaciones</p>
      </div>
      <div class="actions"><button class="button" type="button">Agregar candidato</button></div>
    </div>`;

const kpi = (label, figure, delta, cls, points) => `<div class="kpis__item"><dt class="kpis__label">${label}</dt><dd class="kpis__figure">${figure}</dd><dd class="kpis__delta ${cls}">${delta}</dd><dd class="kpis__spark"><svg viewBox="0 0 110 32" preserveAspectRatio="none" role="img" aria-label="${label}, últimas 12 semanas"><polyline points="${points}"/></svg></dd></div>`;

const totals = `<section class="kpis" data-hero aria-labelledby="totales">
      <h2 class="kpis__title" id="totales">Esta vacante</h2>
      <dl class="kpis__list">
        ${kpi('Postulaciones', '46', '+9 vs octubre', 'is-good', '0,30 10,26 20,27 30,22 40,18 50,20 60,14 70,12 80,10 90,8 100,5 110,2')}
        ${kpi('En entrevista', '12', '+3 vs octubre', 'is-good', '0,28 10,28 20,24 30,24 40,20 50,22 60,16 70,14 80,14 90,10 100,8 110,6')}
        ${kpi('Días abierta', '38', 'Meta: 45 días', '', '0,30 10,28 20,25 30,23 40,20 50,18 60,15 70,13 80,10 90,8 100,5 110,3')}
        ${kpi('Ofertas', '2', 'Sin cambio vs octubre', '', '0,30 10,30 20,30 30,22 40,22 50,22 60,22 70,22 80,14 90,14 100,14 110,14')}
      </dl>
    </section>`;

const stage = (name, count, share, rate, current = false) => `<li class="stages__stage" style="--share: ${share}%"${current ? ' aria-current="true"' : ''}><span class="stages__bar" aria-hidden="true"><span class="stages__fill"></span></span><span class="stages__name">${name}</span><span class="stages__count">${count}</span><span class="stages__rate">${rate}</span></li>`;

const stages = `<section class="stages" data-hero aria-labelledby="etapas">
      <h2 class="stages__title" id="etapas">Embudo de la vacante</h2>
      <ol class="stages__list">
        ${stage('Postulación', 46, 100, 'Desde el 6 de oct')}
        ${stage('Revisión de CV', 21, 45.7, '46% de postulación')}
        ${stage('Entrevista técnica', 12, 26.1, '57% de revisión', true)}
        ${stage('Entrevista final', 5, 10.9, '42% de técnica')}
        ${stage('Oferta', 2, 4.3, '40% de final')}
      </ol>
    </section>`;

const tile = ([name, source, , score, value, due, reviews]) => `<li class="tile"><div class="tile__top"><span class="tile__avatar" aria-hidden="true">${name.split(' ').map((w) => w[0]).join('')}</span><div class="tile__who"><a class="tile__name" href="#">${name}</a><p class="tile__meta">${source}</p></div></div><div class="tile__score" role="meter" aria-label="Evaluación de ${name}" aria-valuemin="0" aria-valuemax="5" aria-valuenow="${score}"><span class="tile__track"><span class="tile__fill" style="--value: ${value}%"></span></span><span class="tile__figure">${score}</span></div><ul class="tile__facts"><li class="tile__fact">${due}</li><li class="tile__fact">${reviews}</li></ul></li>`;

const lane = (title, people) => `<section class="lane" aria-label="${title}"><h3 class="lane__head"><span>${title}</span><span class="lane__count">${people.length}</span></h3><ul class="lane__list">${people.map(tile).join('')}</ul></section>`;

const board = `<div class="board" data-primary tabindex="0" role="region" aria-label="Candidatos por etapa">
      ${lane('Revisión de CV', [CANDIDATES[1], CANDIDATES[4]])}
      ${lane('Entrevista técnica', [CANDIDATES[0]])}
      ${lane('Entrevista final', [CANDIDATES[3]])}
      ${lane('Oferta', [CANDIDATES[2]])}
    </div>`;

const people = `<ul class="people" aria-label="Candidatos">
    ${CANDIDATES.map(([name, , stageName], i) => `<li><a href="#"${i === 0 ? ' aria-current="true"' : ''}>${name}<span>${stageName}</span></a></li>`).join('\n    ')}
  </ul>`;

const ring = `<figure class="ring ring--lg" data-hero>
          <span class="ring__dial"><svg class="ring__svg" viewBox="0 0 36 36" aria-hidden="true"><circle class="ring__track" cx="18" cy="18" r="15.9155"/><circle class="ring__fill" cx="18" cy="18" r="15.9155" stroke-dasharray="92 100"/></svg><span class="ring__figure">92<span class="ring__scale">de 100</span></span></span>
          <figcaption class="ring__caption"><span class="ring__name">Ajuste a la vacante</span><span class="ring__note">Arriba de la meta de 70 en 5 de 6 criterios</span></figcaption>
        </figure>`;

const activity = `<section class="timeline" aria-labelledby="actividad">
          <h2 class="timeline__title" id="actividad">Actividad</h2>
          <ol class="timeline__list">
            <li class="timeline__item is-current"><span class="timeline__dot" aria-hidden="true"></span><p class="timeline__event"><strong>Entrevista técnica</strong> con Tomás Ferreira</p><time class="timeline__time" datetime="2026-11-28T16:00">28 nov, 16:00</time><p class="timeline__note">Evaluación 4.6 de 5: diseño de sistemas sólido, preguntó por las guardias.</p></li>
            <li class="timeline__item"><span class="timeline__dot" aria-hidden="true"></span><p class="timeline__event"><strong>Pasó a entrevista</strong> por Lena Fischer</p><time class="timeline__time" datetime="2026-11-25T10:05">25 nov, 10:05</time><p class="timeline__note">Revisión de CV aprobada por dos personas del equipo de plataforma.</p></li>
            <li class="timeline__item"><span class="timeline__dot" aria-hidden="true"></span><p class="timeline__event"><strong>Postuló</strong> por referido de Diego Salazar</p><time class="timeline__time" datetime="2026-11-12T09:41">12 nov, 9:41</time></li>
          </ol>
        </section>`;

function body(layout, variant) {
  const data = variant === 'default';
  if (layout === 'ledger') {
    return `<div class="shell">
  ${sidebar}
  <main id="main">
    ${header()}
    ${data ? `${totals}\n    ${region('default')}` : region(variant)}
  </main>
</div>`;
  }
  if (layout === 'board') {
    return `${topbar}
<main id="main" class="page">
  ${header()}
  ${data ? `${stages}\n  <p class="meta"><span>Mostrando 5 de 46 candidatos</span> · <span>ordenados por evaluación</span> · <span>actualizado a las 10:42</span></p>\n  ${board}` : region(variant)}
</main>`;
  }
  return `${topbar}
<div class="split">
  ${people}
  <main id="main" class="detail">
    <div class="detail__head"><div><h1 class="hero-title">Mariana Robles</h1><p class="meta">Desarrolladora backend Sr. · Referido · Entrevista técnica</p></div><button class="button" type="button">Mover a entrevista final</button></div>
    ${data ? `<div class="detail__cols" data-primary><div class="detail__main">${ring}<section class="next" aria-labelledby="siguiente"><h2 id="siguiente">Siguiente paso</h2><p>Entrevista final con Aisha Bello el 3 de diciembre a las 11:00. Falta confirmar la sala y enviar la invitación a la candidata.</p></section><dl class="facts"><div><dt>Fuente</dt><dd>Referido de Diego Salazar</dd></div><div><dt>Experiencia</dt><dd>6 años con Go y Postgres</dd></div><div><dt>Ubicación</dt><dd>Ciudad de México, híbrido</dd></div><div><dt>Salario esperado</dt><dd>92,000 MXN al mes</dd></div></dl></div>${activity}</div>` : region(variant)}
  </main>
</div>`;
}

/** The pipeline screen composed as `layout` (one of LAYOUTS), linking tokens.css and styles.css. */
export function composedPreview(layout, variant = 'default', { title = 'Pipeline de candidatos', theme = 'light' } = {}) {
  return `<!DOCTYPE html>
<html lang="es-MX"${theme === 'dark' ? ' data-theme="dark"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="styles.css">
</head>
<body>
<a class="skip" href="#main">Saltar al contenido</a>
${body(layout, variant)}
</body>
</html>
`;
}

/** Writes a direction folder's styles.css, tokens.css and the composed pipeline screen in every variant. */
export function writeComposed(dir, layout, tokens, { screen = 'pipeline', title } = {}) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, 'tokens.css'), tokensStylesheet(tokens));
  writeFileSync(path.join(dir, 'styles.css'), COMPOSED_CSS);
  for (const v of ['default', 'loading', 'empty', 'error']) {
    writeFileSync(path.join(dir, v === 'default' ? `${screen}.html` : `${screen}.${v}.html`), composedPreview(layout, v, { title, theme: tokens.axes?.theme === 'dark' ? 'dark' : 'light' }));
  }
}

/** Like writeRun in preview.mjs, but each direction composes the screen its own way (LAYOUTS in order). */
export function writeComposedRun(root, runId, ids) {
  const runDir = path.join(root, '.vitrina', 'runs', runId);
  mkdirSync(runDir, { recursive: true });
  writeFileSync(path.join(root, '.vitrina', 'brief.json'), JSON.stringify({ version: 1, product: ['b2b-saas', 'data-dense'], constraints: { locale: 'es-MX' }, stack: { fonts: [] }, screens: [{ id: 'pipeline', name: 'Pipeline' }] }));
  writeFileSync(path.join(runDir, 'run.json'), JSON.stringify({ version: 1, command: 'explore', parent: null, screens: [{ id: 'pipeline', name: 'Pipeline de candidatos' }], directions: ids.map((id) => ({ id, recipe: id, adaptations: [] })) }, null, 2));
  ids.forEach((id, i) => {
    const tokens = recipe(id);
    const dir = path.join(runDir, id);
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, 'tokens.json'), JSON.stringify(tokens, null, 2));
    writeComposed(dir, LAYOUTS[i % LAYOUTS.length], tokens);
  });
  return runDir;
}
