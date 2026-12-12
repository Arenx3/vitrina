// Every pattern of reference/patterns/ on one page, written as a run with each recipe's tokens.
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { tokensStylesheet } from '../../skills/vitrina/scripts/tokens-css.mjs';
import { recipe } from './preview.mjs';

const SKILL = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'skills', 'vitrina');
const PATTERNS = path.join(SKILL, 'reference', 'patterns');
export const PATTERN_IDS = readdirSync(PATTERNS).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)).sort();
const IDS = PATTERN_IDS;

/** One pattern file: its markdown, a section reader and its fenced HTML and CSS blocks. */
export function pattern(id) {
  const md = readFileSync(path.join(PATTERNS, `${id}.md`), 'utf8').replace(/\r\n/g, '\n');
  const section = (title) => new RegExp(`^## ${title}\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm').exec(md)?.[1] ?? '';
  const block = (lang) => [...md.matchAll(new RegExp('```' + lang + '\\n([\\s\\S]*?)\\n```', 'g'))].map((m) => m[1]);
  return { md, section, html: block('html'), css: block('css') };
}

const PAGE_CSS = `
.page { display: grid; gap: var(--gap-section); max-width: 1280px; margin: 0 auto; padding: var(--pad-page); }
.page__head { display: grid; gap: var(--space-4); }
.page__title { font-family: var(--family-3xl, var(--font-sans)); font-size: var(--text-3xl); line-height: var(--leading-3xl); letter-spacing: var(--tracking-3xl); font-weight: var(--weight-3xl); }
.page__meta { color: var(--color-text-muted); }
.page__grid { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); align-items: start; gap: var(--gap-group); }
.page__column { display: grid; align-content: start; gap: var(--gap-group); min-width: 0; }
.page__busy { display: grid; gap: var(--space-12); }
.page__skeleton { display: block; height: var(--space-12); border-radius: var(--radius-sm); background: var(--color-surface-2); }
.page__error { display: grid; justify-items: start; gap: var(--space-8); padding: var(--space-32); border: var(--border-width) solid var(--color-border); border-radius: var(--radius-lg); background: var(--color-surface); }
.page__error svg { width: var(--space-24); height: var(--space-24); fill: none; stroke: var(--color-danger); stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
.page__error h2 { font-size: var(--text-lg); line-height: var(--leading-lg); font-weight: var(--weight-lg); }
.page__error p { max-width: 60ch; color: var(--color-text-muted); }
.page__retry { min-height: var(--control-h); padding: 0 var(--control-px); border: 0; border-radius: var(--radius-md); background: var(--color-accent); color: var(--color-on-accent); cursor: pointer; transition: background-color var(--duration-fast) var(--ease-out); }
.page__retry:hover { background: var(--color-accent-hover); }
@media (max-width: 767px) {
  .page { padding: var(--space-16); }
  .page__grid { grid-template-columns: minmax(0, 1fr); }
}
`;

function patternsCss() {
  return [...IDS.map((id) => pattern(id).css[0]), PAGE_CSS].join('\n');
}

function page(tokens, variant) {
  const html = Object.fromEntries(IDS.map((id) => [id, pattern(id).html[0]]));
  // The page stacks every pattern, so no one of them is its job: the head stands in for it.
  const head = '<header class="page__head" data-primary><h1 class="page__title">Senior backend engineer</h1><p class="page__meta">Platform · Berlin or remote · 412 applicants since Oct 6</p></header>';
  const bodies = {
    default: `${head}
${html['command-bar']}
${html['filter-chips']}
${html['kpi-strip'].replace('<section class="kpis"', '<section class="kpis" data-hero')}
${html['stage-strip']}
<div class="page__grid">
  <div class="page__column">${html['board-card']}${html['comparison-matrix']}</div>
  <div class="page__column">${html['score-ring']}${html.meters}${html.timeline}</div>
</div>
${html['empty-illustration']}`,
    loading: `${head}
<section class="page__busy" aria-busy="true" aria-labelledby="busy-title">
  <h2 class="kpis__title" id="busy-title">Hiring this quarter</h2>
  <span class="visually-hidden">Loading the hiring overview…</span>
  <dl class="kpis__list">
    ${['Open roles', 'Applicants', 'Time to hire', 'Offer acceptance'].map((label) => `<div class="kpis__item"><dt class="kpis__label">${label}</dt><dd><span class="page__skeleton" style="width: 60%"></span></dd><dd class="kpis__spark"><span class="page__skeleton" style="height: var(--space-32)"></span></dd></div>`).join('\n    ')}
  </dl>
</section>`,
    empty: `${head}
${html['filter-chips']}
${html['empty-illustration']}`,
    error: `${head}
<section class="page__error" role="alert" aria-labelledby="error-title">
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8v5M12 16h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>
  <h2 id="error-title">We could not load the pipeline</h2>
  <p>The hiring service did not answer. Your filters are kept. Code PIPE-503.</p>
  <button class="page__retry" type="button">Try again</button>
</section>`,
  };
  return `<!DOCTYPE html>
<html lang="en"${tokens.axes?.theme === 'dark' ? ' data-theme="dark"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hiring overview · ${tokens.name}</title>
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="styles.css">
</head>
<body>
<main class="page" id="main">
${bodies[variant]}
</main>
</body>
</html>
`;
}

/** Writes a build run with one direction per recipe and the patterns screen in every variant. */
export function writePatternsRun(ids, tmp = []) {
  const root = mkdtempSync(path.join(os.tmpdir(), 'vitrina-patterns-'));
  tmp.push(root);
  const runId = '001-build';
  const runDir = path.join(root, '.vitrina', 'runs', runId);
  mkdirSync(runDir, { recursive: true });
  writeFileSync(path.join(root, '.vitrina', 'brief.json'), JSON.stringify({ version: 1, product: ['b2b-saas', 'data-dense'], constraints: { locale: 'en' }, stack: { fonts: [] }, screens: [{ id: 'patterns', name: 'Hiring overview' }] }));
  // Not an explore run: every recipe sits in one run, so the distance and accent rules do not apply.
  writeFileSync(path.join(runDir, 'run.json'), JSON.stringify({ version: 1, command: 'build', parent: null, screens: [{ id: 'patterns', name: 'Hiring overview' }], directions: ids.map((id) => ({ id, recipe: id, adaptations: [] })) }, null, 2));
  const css = patternsCss();
  for (const id of ids) {
    const tokens = recipe(id);
    const dir = path.join(runDir, id);
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, 'tokens.json'), JSON.stringify(tokens, null, 2));
    writeFileSync(path.join(dir, 'tokens.css'), tokensStylesheet(tokens));
    writeFileSync(path.join(dir, 'styles.css'), css);
    for (const v of ['default', 'loading', 'empty', 'error']) writeFileSync(path.join(dir, v === 'default' ? 'patterns.html' : `patterns.${v}.html`), page(tokens, v));
  }
  return { root, runId };
}

