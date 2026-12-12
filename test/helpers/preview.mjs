// Builds clean previews from recipe tokens, the way an agent should: every value
// from a custom property, all four states, focus rings and reduced motion.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { fontLink, tokensToCss } from '../../skills/vitrina/scripts/tokens-css.mjs';

const recipes = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'skills', 'vitrina', 'reference', 'directions');

export function recipe(id) {
  const md = readFileSync(path.join(recipes, `${id}.md`), 'utf8');
  return JSON.parse(/```json\n([\s\S]*?)\n```/.exec(md)[1]);
}

const CANDIDATES = [
  ['Mariana Robles', 'Referido', 'Entrevista técnica', '28 nov'],
  ['Diego Salazar', 'LinkedIn', 'Revisión de CV', '27 nov'],
  ['Fernanda Ortiz', 'Bolsa de trabajo', 'Oferta', '25 nov'],
  ['Joaquín Herrera', 'Sitio de empleo', 'Entrevista final', '24 nov'],
  ['Valeria Campos', 'Referido', 'Nuevo', '22 nov'],
];

const CSS = `
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; background: var(--color-bg); color: var(--color-text); font-family: var(--font-sans); font-size: var(--text-base); line-height: var(--leading-base); }
.skip { position: absolute; left: var(--space-8); top: calc(var(--space-64) * -1); padding: var(--space-8); background: var(--color-surface); color: var(--color-text); }
.skip:focus { top: var(--space-8); }
.shell { display: grid; grid-template-columns: var(--sidebar) 1fr; min-height: 100vh; }
.sidebar { background: var(--color-surface); border-right: var(--border-width) solid var(--color-border); padding: var(--pad-card); }
.brand { margin: 0 0 var(--gap-group); font-size: var(--text-lg); line-height: var(--leading-lg); font-weight: var(--weight-lg); }
.nav { display: flex; flex-direction: column; gap: var(--space-4); }
.nav a { display: flex; align-items: center; min-height: var(--control-h); padding: 0 var(--control-px); border-radius: var(--radius-md); color: var(--color-text-muted); text-decoration: none; transition: background-color var(--duration-fast) var(--ease-out); }
.nav a:hover { background: var(--color-surface-2); color: var(--color-text); }
.nav a[aria-current="page"] { background: var(--color-accent-soft); color: var(--color-accent-text); }
main { padding: var(--pad-page); }
.header { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--gap-group); margin-bottom: var(--gap-section); }
h1 { margin: 0; font-family: var(--family-3xl, var(--font-sans)); font-size: var(--text-3xl); line-height: var(--leading-3xl); letter-spacing: var(--tracking-3xl); font-weight: var(--weight-3xl); }
.meta { margin: var(--space-4) 0 0; color: var(--color-text-muted); }
.actions { display: flex; gap: var(--gap-item); }
.button { min-height: var(--control-h); padding: 0 var(--control-px); border: 0; border-radius: var(--radius-md); background: var(--color-accent); color: var(--color-on-accent); font: inherit; cursor: pointer; transition: background-color var(--duration-fast) var(--ease-out); }
.button:hover { background: var(--color-accent-hover); }
.icon-button { display: inline-grid; place-items: center; width: var(--control-h); height: var(--control-h); border: var(--border-width) solid var(--color-border-strong); border-radius: var(--radius-md); background: var(--color-surface); color: var(--color-text); }
:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
.table-wrap { overflow-x: auto; background: var(--color-surface); border: var(--border-width) solid var(--color-border); border-radius: var(--radius-lg); box-shadow: var(--shadow-1); }
table { width: 100%; border-collapse: collapse; }
th { text-align: left; font-size: var(--text-sm); line-height: var(--leading-sm); font-weight: var(--weight-xs); color: var(--color-text-muted); background: var(--color-surface-2); }
th, td { height: var(--row-h); padding: 0 var(--space-12); border-bottom: var(--border-width) solid var(--color-border); }
.num { text-align: right; font-variant-numeric: tabular-nums; }
.stage { display: inline-flex; padding: 0 var(--space-8); border-radius: var(--radius-full); background: var(--color-info-soft); color: var(--color-info); font-size: var(--text-xs); line-height: var(--leading-xs); }
.state { display: grid; justify-items: center; gap: var(--space-8); padding: var(--gap-section) var(--pad-card); text-align: center; }
.state h2 { margin: 0; font-size: var(--text-lg); line-height: var(--leading-lg); }
.state p { max-width: 44ch; margin: 0; color: var(--color-text-muted); }
.state .danger { color: var(--color-danger); }
.state .muted { color: var(--color-text-subtle); }
.bar { display: block; height: var(--space-10); border-radius: var(--radius-sm); background: var(--color-surface-2); }
.visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (max-width: 767px) {
  .shell { grid-template-columns: 1fr; }
  .sidebar { display: none; }
  main { padding: var(--space-16); }
  .header { flex-direction: column; }
  .source { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition: none !important; animation: none !important; }
}
`;

const icon = (d) => `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="${d}"/></svg>`;

/** The data region of the pipeline screen in one variant: the candidates table, or its loading, empty or error state. */
export function region(variant) {
  if (variant === 'loading') {
    const row = (w) => `<tr><td><span class="bar" style="width: ${w}%"></span></td><td class="source"><span class="bar" style="width: 50%"></span></td><td><span class="bar" style="width: 60%"></span></td><td class="num"><span class="bar" style="width: 40%"></span></td></tr>`;
    return `<div class="table-wrap" aria-busy="true"><span class="visually-hidden">Cargando candidatos…</span>${table([70, 55, 80, 62, 48].map(row).join(''))}</div>`;
  }
  if (variant === 'empty') {
    return `<div class="table-wrap"><div class="state"><span class="muted">${icon('M4 6h16M4 12h16M4 18h10')}</span><h2>Todavía no hay candidatos para esta vacante</h2><p>Las postulaciones aparecerán aquí con su etapa y su fuente.</p><button class="button" type="button">Compartir vacante</button></div></div>`;
  }
  if (variant === 'error') {
    return `<div class="table-wrap"><div class="state"><span class="danger">${icon('M12 8v5M12 16h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z')}</span><h2>No pudimos cargar los candidatos</h2><p>Revisa tu conexión e intenta de nuevo. Código CAND-503.</p><button class="button" type="button">Reintentar</button></div></div>`;
  }
  const rows = CANDIDATES.map(([name, source, stage, date]) => `<tr><td>${name}</td><td class="source">${source}</td><td><span class="stage">${stage}</span></td><td class="num">${date}</td></tr>`).join('');
  return `<div class="table-wrap" data-primary>${table(rows)}</div>`;
}

const table = (rows) => `<table><thead><tr><th scope="col">Candidato</th><th scope="col" class="source">Fuente</th><th scope="col">Etapa</th><th scope="col" class="num">Postulación</th></tr></thead><tbody>${rows}</tbody></table>`;

/** The components every test preview uses, as a direction's styles.css would hold them. */
export const PREVIEW_CSS = CSS;

/** A standalone preview of the pipeline screen in one variant. `extra` CSS and `body` override parts for negative tests. */
export function cleanPreview(tokens, variant = 'default', { extraCss = '', body = null, lang = 'es-MX' } = {}) {
  return `<!DOCTYPE html>
<html lang="${lang}"${tokens.axes?.theme === 'dark' ? ' data-theme="dark"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pipeline de candidatos · ${tokens.name}</title>
${fontLink(tokens)}
<style>
${tokensToCss(tokens)}
${CSS}
${extraCss}
</style>
</head>
${pageBody(variant, body)}`;
}

/** The same screen as build.md lays it out: linking tokens.css and styles.css instead of inlining them. */
export function linkedPreview(variant = 'default', { title = 'Pipeline de candidatos', lang = 'es-MX' } = {}) {
  return `<!DOCTYPE html>
<html lang="${lang}" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="styles.css">
</head>
${pageBody(variant)}`;
}

function pageBody(variant, body = null) {
  return `<body>
<a class="skip" href="#main">Saltar al contenido</a>
<div class="shell">
  <aside class="sidebar">
    <p class="brand">Reclutia</p>
    <nav class="nav" aria-label="Principal">
      <a href="#" aria-current="page">Vacantes</a>
      <a href="#">Candidatos</a>
      <a href="#">Entrevistas</a>
      <a href="#">Reportes</a>
    </nav>
  </aside>
  <main id="main">
    ${body ?? `<div class="header" data-hero>
      <div>
        <h1>Desarrolladora backend Sr.</h1>
        <p class="meta">Plataforma · Ciudad de México · Híbrido · 46 postulaciones</p>
      </div>
      <div class="actions">
        <button class="icon-button" type="button" aria-label="Filtrar candidatos">${icon('M4 6h16M7 12h10M10 18h4')}</button>
        <button class="button" type="button">Agregar candidato</button>
      </div>
    </div>
    ${region(variant)}`}
  </main>
</div>
</body>
</html>
`;
}

/** Writes a run with the given recipes and the pipeline screen in every variant. Returns the run folder. */
export function writeRun(root, runId, ids, { variants = ['default', 'loading', 'empty', 'error'], warnings = {} } = {}) {
  const runDir = path.join(root, '.vitrina', 'runs', runId);
  mkdirSync(runDir, { recursive: true });
  writeFileSync(path.join(root, '.vitrina', 'brief.json'), JSON.stringify({ version: 1, product: ['b2b-saas', 'data-dense'], constraints: { locale: 'es-MX' }, stack: { fonts: [] }, screens: [{ id: 'pipeline', name: 'Pipeline' }] }));
  writeFileSync(path.join(runDir, 'run.json'), JSON.stringify({ version: 1, command: 'explore', parent: null, screens: [{ id: 'pipeline', name: 'Pipeline de candidatos' }], directions: ids.map((id) => ({ id, recipe: id, adaptations: [], ...(warnings[id] ? { warnings: warnings[id] } : {}) })) }, null, 2));
  for (const id of ids) {
    const tokens = recipe(id);
    const dir = path.join(runDir, id);
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, 'tokens.json'), JSON.stringify(tokens, null, 2));
    for (const v of variants) writeFileSync(path.join(dir, v === 'default' ? 'pipeline.html' : `pipeline.${v}.html`), cleanPreview(tokens, v));
  }
  return runDir;
}
