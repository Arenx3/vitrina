import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { findBrowser } from '../skills/vitrina/scripts/capture.mjs';
import { checkTokens, oklchOf } from '../skills/vitrina/scripts/contrast.mjs';
import {
  AXES,
  accentHue,
  adaptFont,
  axisDistance,
  briefDensity,
  buildTasks,
  checkDistance,
  hueDistance,
  loadLibrary,
  maxChroma,
  navigationLine,
  nextRunId,
  pickRecipes,
  planExplore,
  projectFont,
  recolorAccent,
  recipeDesign,
  rejectedLook,
  rotationTarget,
  screenArchetype,
  screenDensity,
  separateStatus,
  startRun,
} from '../skills/vitrina/scripts/explore.mjs';
import { runGate } from '../skills/vitrina/scripts/gate.mjs';
import { LAYOUTS, writeComposed } from './helpers/compose.mjs';
import { recipe } from './helpers/preview.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const script = path.join(here, '..', 'skills', 'vitrina', 'scripts', 'explore.mjs');

/** The brief example of discovery.md as written: Reclutia, b2b-saas + data-dense, sector hr-recruiting, brand blue at hue 262, Inter. */
function documentedBrief() {
  const md = readFileSync(path.join(here, '..', 'skills', 'vitrina', 'reference', 'discovery.md'), 'utf8');
  return JSON.parse(/## Brief format[\s\S]*?```json\n([\s\S]*?)\n```/.exec(md)[1]);
}

/** The example brief without its sector, so these tests pin the product-tag scoring; the sector tests use documentedBrief. */
function exampleBrief() {
  const { sector, ...brief } = documentedBrief();
  return brief;
}

let sandbox;
let counter = 0;
before(() => { sandbox = mkdtempSync(path.join(os.tmpdir(), 'vitrina-explore-')); });
after(() => rmSync(sandbox, { recursive: true, force: true }));

function project(brief = exampleBrief()) {
  const root = path.join(sandbox, `p${++counter}`);
  mkdirSync(path.join(root, '.vitrina'), { recursive: true });
  writeFileSync(path.join(root, '.vitrina', 'brief.json'), JSON.stringify(brief, null, 2));
  return root;
}
const ids = (list) => list.map((s) => s.id);

describe('loadLibrary', () => {
  it('reads every recipe with its axes, tags and tokens', () => {
    const library = loadLibrary();
    assert.equal(library.length, 16);
    for (const r of library) {
      assert.deepEqual(r.axes, r.tokens.axes, r.id);
      assert.equal(r.tokens.id, r.id);
      assert.ok(r.bestFit.length >= 2 && r.avoid.length >= 2, r.id);
    }
    assert.deepEqual(library.find((r) => r.id === 'ledger').bestFit, ['data-dense', 'b2b-saas', 'analytics', 'public-service']);
  });
});

describe('density of the key screens', () => {
  it('reads each screen from the words of its regions', () => {
    const d = (...regions) => screenDensity({ name: 'Screen', regions }).density;
    assert.equal(d('table: id, date, customer, items, subtotal, tax, total, status, channel'), 'compact');
    assert.equal(d('log stream with filters'), 'compact');
    assert.equal(d('feed of 40 rows', 'list: 30 visible rows'), 'compact');
    assert.equal(d('board: 5 stage columns of candidate cards'), 'regular');
    assert.equal(d('table: title, team, location, status'), 'regular');
    assert.equal(d('form: name, email, company', 'steps indicator'), 'spacious');
    assert.equal(d('header', 'two columns of text'), 'regular');
  });

  it('counts the first screen double and breaks ties with it', () => {
    const screens = (...regions) => regions.map((r, i) => ({ id: `s${i}`, name: `S${i}`, regions: [r] }));
    assert.equal(briefDensity({ screens: screens('signup form', 'dashboard of charts', 'checkout form') }).density, 'spacious');
    assert.equal(briefDensity({ screens: screens('signup form', 'dashboard of charts', 'list of orders') }).density, 'spacious');
    assert.equal(briefDensity({ screens: screens('dashboard of charts', 'signup form', 'checkout form') }).density, 'regular');
    assert.equal(briefDensity({ screens: screens('dashboard', 'logs', 'logs', 'logs') }).density, 'compact');
  });
});

describe('archetype of the key screens', () => {
  const a = (name, ...regions) => screenArchetype({ name, regions }).archetype;

  it('takes the archetype the brief gives, when it is one of the seven', () => {
    assert.deepEqual(screenArchetype({ name: 'Open jobs', regions: ['table: title'], archetype: 'board' }), { archetype: 'board', signal: 'brief' });
    assert.equal(screenArchetype({ name: 'Open jobs', regions: ['table: title'], archetype: 'kanban' }).archetype, 'table');
  });

  it('weighs region labels over the words inside them', () => {
    assert.equal(a('Candidate pipeline', 'sidebar navigation', 'board: 5 stage columns of candidate cards'), 'board');
    assert.equal(a('Open jobs', 'page header: title and New job button', 'table: title, team, location, applicants'), 'table');
    assert.equal(a('Candidate profile', 'header: name, stage', 'left column: experience and résumé'), 'detail');
    assert.equal(a('Revenue', 'kpi strip: MRR, churn, ARPU', 'chart: MRR by month', 'table: top accounts'), 'dashboard');
    assert.equal(a('Checkout', 'steps: cart, shipping, payment', 'order summary: items and total'), 'form');
    assert.equal(a('Home', 'hero: headline, subhead, primary call to action', 'logos row'), 'landing');
  });

  it('reads Spanish briefs and tells comparing from sharing', () => {
    assert.equal(a('Terna de finalistas', 'encabezado: «Comparación de 3 finalistas lado a lado», acción «Compartir de nuevo»'), 'comparison');
    assert.equal(a('Perfil del candidato', 'encabezado: nombre y etapa'), 'detail');
    assert.equal(a('Enlaces', 'lista: enlaces para compartir'), 'table');
  });

  it('reads a catalog or a collection as records to browse, not a landing page', () => {
    assert.equal(a('Catálogo', 'presentación: título Cafés de temporada', 'rejilla de cafés: bolsa, nombre, precio'), 'table');
    assert.equal(a('Spring collection', 'hero: headline and season note', 'product grid: image, name, price'), 'table');
    assert.equal(a('Coleção de verão', 'grade de produtos'), 'table');
  });

  it('breaks ties toward the more specific archetype and falls back to table', () => {
    assert.equal(a('Plans', 'comparison table: one column per plan'), 'comparison');
    assert.deepEqual(screenArchetype({ name: 'Inicio', regions: ['saludo'] }), { archetype: 'table', signal: 'no signal' });
  });
});

describe('recipeDesign', () => {
  it('reads the Composition, Hero moments and Craft of every recipe', () => {
    for (const { id } of loadLibrary()) {
      const d = recipeDesign(id);
      assert.deepEqual(Object.keys(d.composition), ['navigation', 'table', 'board', 'detail', 'comparison', 'dashboard', 'form', 'landing'], id);
      assert.deepEqual(Object.keys(d.heroes), ['table', 'board', 'detail', 'comparison', 'dashboard', 'form', 'landing'], id);
      assert.ok(d.craft.length >= 6 && d.craft.length <= 10, `${id}: ${d.craft.length}`);
    }
  });
});

describe('pickRecipes', () => {
  it('excludes, scores and picks four for the example brief', () => {
    const pick = pickRecipes(exampleBrief());
    assert.equal(pick.density.density, 'regular');
    assert.deepEqual(ids(pick.chosen), ['prism', 'ledger', 'nocturne', 'harbor']);
    assert.deepEqual(pick.chosen.map((s) => s.score), [5, 4, 4, 3]);
    assert.ok(pick.scores.find((s) => s.id === 'gallery').avoided.includes('b2b-saas'));
  });

  it('follows --density and --count', () => {
    assert.deepEqual(ids(pickRecipes(exampleBrief(), { density: 'compact' }).chosen), ['ledger', 'nocturne', 'prism', 'console']);
    assert.deepEqual(ids(pickRecipes(exampleBrief(), { count: 3 }).chosen), ['prism', 'ledger', 'nocturne']);
  });

  it('uses --only as given and notes recipes the brief should avoid', () => {
    const pick = pickRecipes(exampleBrief(), { only: ['pop', 'ledger', 'studio'] });
    assert.deepEqual(ids(pick.chosen), ['pop', 'ledger', 'studio']);
    assert.equal(pick.notes.length, 2);
    assert.throws(() => pickRecipes(exampleBrief(), { only: ['ledger', 'nope', 'pop'] }), /Unknown recipe nope/);
    assert.throws(() => pickRecipes(exampleBrief(), { only: ['ledger', 'pop'] }), /3 or 4/);
    assert.throws(() => pickRecipes(exampleBrief(), { only: ['halo', 'harbor', 'ledger'] }), /halo and harbor differ on 2 of 5 axes/);
  });

  it('keeps every run 3 axes apart and skips recipes that are too close', () => {
    const tags = loadLibrary().flatMap((r) => r.bestFit).filter((t, i, all) => all.indexOf(t) === i);
    for (const a of tags) {
      for (const b of [null, ...tags]) {
        for (const density of ['compact', 'regular', 'spacious']) {
          const pick = pickRecipes({ product: b && b !== a ? [a, b] : [a], screens: [] }, { density });
          for (const [i, x] of pick.chosen.entries()) for (const y of pick.chosen.slice(i + 1)) assert.ok(axisDistance(x, y) >= 3, `${a} ${b} ${density}: ${x.id} and ${y.id}`);
        }
      }
    }
    const health = pickRecipes({ product: ['health'], screens: [] }, { density: 'spacious' });
    assert.ok(health.notes.some((n) => /Clay \(score 2\) is skipped: it differs from Atelier on 2 of 5 axes/.test(n)), health.notes.join(' / '));
  });

  it('gives a run with no bold pick one loud option that fits the brief', () => {
    const terna = pickRecipes({ product: ['b2b-saas', 'data-dense'], screens: [] }, { density: 'compact' });
    assert.ok(terna.chosen.some((s) => s.bold), ids(terna.chosen).join(', '));
    const quiet = pickRecipes({ product: ['public-service'], screens: [] }, { density: 'spacious' });
    assert.ok(!quiet.chosen.some((s) => s.bold), 'no bold recipe fits public services, so none is forced in');
    const library = [fake('q1', 'dark', ['analytics'], [], 0), fake('q2', 'light-neutral', ['analytics'], [], 1), fake('q3', 'light-tinted', ['analytics'], [], 2), fake('b1', 'dark', ['analytics'], [], 4, 'bold')];
    const pick = pickRecipes({ product: ['analytics'], screens: [] }, { library, count: 3, density: 'none' });
    assert.deepEqual(ids(pick.chosen), ['q1', 'q2', 'b1']);
    assert.match(pick.notes.at(-1), /B1 replaces Q3 so the run has one bold direction/);
  });

  // Shapes 3 axes apart from each other whatever the theme, so the distance rule never decides these tests.
  const SHAPES = [['compact', 'single-sans', 'borders'], ['regular', 'sans-accent', 'one-shadow'], ['spacious', 'serif-display', 'layered'], ['compact', 'sans-accent', 'layered'], ['regular', 'serif-display', 'borders']];
  const fake = (id, theme, bestFit, avoid = [], shape = 0, expressiveness = 'restrained') => {
    const [density, typography, depth] = SHAPES[shape];
    return { id, name: id.toUpperCase(), axes: { theme, density, typography, depth, expressiveness }, bestFit, avoid, tokens: null };
  };

  it('on a tie, mixes light-first and dark-first unless the product has no dark mode', () => {
    const library = [fake('d1', 'dark', ['analytics'], [], 0), fake('d2', 'dark', ['analytics'], [], 1), fake('d3', 'dark', ['analytics'], [], 2), fake('l1', 'light-neutral', ['analytics'], [], 3), fake('l2', 'light-tinted', [], [], 4)];
    const brief = { product: ['analytics'], screens: [], constraints: { modes: ['light', 'dark'] } };
    const mixed = pickRecipes(brief, { library, count: 3, density: 'none' });
    assert.deepEqual(ids(mixed.chosen), ['d1', 'd2', 'l1']);
    assert.match(mixed.notes[0], /L1 replaces D3 .* light-first/);
    const lightOnly = pickRecipes({ ...brief, constraints: { modes: ['light'] } }, { library, count: 3, density: 'none' });
    assert.deepEqual(ids(lightOnly.chosen), ['d1', 'd2', 'l1'], 'only same-score swaps: d2 stays');
    assert.match(lightOnly.notes[0], /because the product has no dark mode/);
    assert.deepEqual(ids(pickRecipes(brief, { library, density: 'none' }).chosen), ['d1', 'd2', 'd3', 'l1'], 'four score 2 or more');
  });

  it('adds back the least avoided recipes when fewer than three remain', () => {
    const library = [fake('a', 'dark', ['health'], ['health'], 0), fake('b', 'dark', ['health'], [], 1), fake('c', 'light-neutral', [], ['health', 'editorial'], 2), fake('d', 'light-neutral', [], ['health'], 3)];
    const pick = pickRecipes({ product: ['health', 'editorial'], screens: [] }, { library, density: 'none' });
    assert.deepEqual(ids(pick.chosen), ['b', 'a', 'd']);
    assert.match(pick.notes[0], /Only 1 recipes avoid every product tag/);
  });
});

describe('accent color', () => {
  it('measures distance around the hue circle and the sRGB limit from color.md', () => {
    assert.equal(hueDistance(350, 10), 20);
    assert.equal(hueDistance(10, 190), 180);
    for (const [l, h, c] of [[0.55, 25, 0.223], [0.55, 262, 0.249], [0.9, 120, 0.214], [0.45, 180, 0.082]]) {
      assert.ok(Math.abs(maxChroma(l, h) - c) < 0.003, `L ${l} H ${h}`);
    }
  });

  it('recolors every recipe to any hue and keeps every contrast minimum', () => {
    for (const r of loadLibrary()) {
      for (let h = 0; h < 360; h += 30) {
        const { tokens } = recolorAccent(r.tokens, h, { allowFormChange: true });
        const { tokens: final } = separateStatus(tokens, h);
        assert.deepEqual(checkTokens(final).failures, [], `${r.id} at ${h}`);
        assert.ok(hueDistance(accentHue(final), h) < 1, `${r.id} keeps the hue`);
      }
    }
  });

  it('keeps a brand hue exactly and switches the accent form when the hue needs it', () => {
    const ledger = recolorAccent(recipe('ledger'), 262.4).tokens;
    assert.match(ledger.modes.light.color.accent, / 262\.4\)$/);
    const signal = recolorAccent(recipe('signal'), 262);
    assert.equal(signal.form, 'dark');
    assert.equal(signal.tokens.modes.light.color['on-accent'], 'oklch(1 0 0)');
    const pop = recolorAccent(recipe('pop'), 95, { allowFormChange: true });
    assert.equal(pop.form, 'light');
    assert.ok(oklchOf(pop.tokens.modes.light.color['on-accent']).l < 0.25);
    assert.equal(recolorAccent(recipe('pop'), 95).form, null, 'rotations never change the form');
  });

  it('moves success or danger away from an accent next to it', () => {
    const moved = separateStatus(recipe('ledger'), 128);
    assert.deepEqual(moved.changes, ['success hue 150 → 160, 30° clear of the accent']);
    assert.ok(Math.abs(oklchOf(moved.tokens.modes.dark.color['success-soft']).h - 160) < 1);
    const stuck = separateStatus(recipe('ledger'), 150);
    assert.equal(stuck.changes.length, 0);
    assert.match(stuck.conflicts[0], /within 30° of success/);
  });

  it('rotates to the nearest hue clear of the others and of the status colors', () => {
    const target = rotationTarget(recipe('harbor'), [262, 305]);
    assert.equal(target, 345);
    const console = rotationTarget(recipe('console'), [60]);
    assert.ok(console >= 60 && console <= 220 && hueDistance(console, 60) >= 40, 'a light accent stays in 60–220');
    assert.equal(rotationTarget(recipe('console'), [90]), null, 'no hue 40° away keeps a bold chroma inside 60–220');
  });
});

describe('fonts', () => {
  it('finds the project font, skipping generic, mono and icon families', () => {
    assert.deepEqual(projectFont({ stack: { fonts: [{ family: 'system-ui' }, { family: 'JetBrains Mono' }, { family: 'Material Symbols Outlined' }, { family: 'Manrope', source: 'next/font/google' }] } }), { family: 'Manrope', source: 'next/font/google' });
    assert.equal(projectFont({ stack: { fonts: [{ family: 'Arial' }] } }), null);
    assert.equal(projectFont({ constraints: { brand: { fonts: ['Brand Sans'] } }, stack: { fonts: [{ family: 'Inter' }] } }).family, 'Brand Sans');
  });

  it('swaps the primary family and its import, keeping the display face', () => {
    const google = adaptFont(recipe('pop'), { family: 'Manrope', source: 'next/font/google' }).tokens;
    assert.equal(google.font.sans, '"Manrope", system-ui, sans-serif');
    assert.match(google.font.import, /family=Manrope:wght@400\.\.700&family=Syne/);
    assert.doesNotMatch(google.font.import, /Outfit/);
    const local = adaptFont(recipe('pop'), { family: 'Brand Sans', source: 'next/font/local' }).tokens;
    assert.doesNotMatch(local.font.import, /Outfit|Brand/);
    assert.match(local.font.import, /family=Syne/);
  });
});

describe('planExplore', () => {
  it('adapts direction A to the brand and keeps accents apart', () => {
    const plan = planExplore(exampleBrief());
    assert.deepEqual(plan.directions.map((d) => `${d.letter}${d.id}`), ['Aprism', 'Bledger', 'Cnocturne', 'Dharbor']);
    assert.match(plan.directions[0].adaptations[0], /^accent hue 355 → 262 to match the brand color "primary"/);
    assert.equal(plan.directions[0].adaptations[1], "font.sans Manrope → Inter, the project's font");
    assert.equal(plan.directions[1].adaptations[0], 'accent hue 225 → 222 to stay 40° from A');
    assert.match(plan.directions[3].adaptations[0], /^accent hue 245 → 346 to stay 40° from A and B$/);
    const hues = plan.directions.map((d) => accentHue(d.tokens));
    for (let i = 0; i < hues.length; i++) for (let j = i + 1; j < hues.length; j++) assert.ok(hueDistance(hues[i], hues[j]) >= 40);
    for (const d of plan.directions) assert.deepEqual(checkTokens(d.tokens).failures, [], d.id);
    const distance = checkDistance(plan.directions.map((d) => ({ ...d, accent: oklchOf(d.tokens.modes.light.color.accent) })));
    assert.deepEqual([...distance.values()].flat(), []);
  });

  it('gives direction A the project font when no pick uses it', () => {
    const brief = exampleBrief();
    brief.stack.fonts = [{ family: 'Sora', source: 'next/font/google' }];
    const a = planExplore(brief).directions[0];
    assert.match(a.tokens.font.sans, /^"Sora"/);
    assert.ok(a.adaptations.some((x) => x.startsWith('font.sans Manrope → Sora')));
  });
});

describe('the look the user rejects', () => {
  const rejecting = () => {
    const brief = exampleBrief();
    brief.rejected = { why: 'Se ve como cualquier SaaS azul; no quiero ese azul ni Inter', accent: brief.constraints.brand.colors[0].value, fonts: ['Inter'] };
    return brief;
  };

  it('keeps every accent 40° from the rejected one, and skips the brand and the font it names', () => {
    const brief = rejecting();
    const plan = planExplore(brief);
    const rejected = rejectedLook(brief).accent;
    const hues = plan.directions.map((d) => accentHue(d.tokens));
    for (const [i, h] of hues.entries()) assert.ok(hueDistance(h, rejected.h) >= 40, `${plan.directions[i].id} at ${Math.round(h)} is near the rejected ${Math.round(rejected.h)}`);
    for (let i = 0; i < hues.length; i++) for (let j = i + 1; j < hues.length; j++) assert.ok(hueDistance(hues[i], hues[j]) >= 40);
    assert.ok(plan.notes.some((n) => /is the accent the user rejects; no direction takes its hue/.test(n)));
    assert.ok(plan.notes.some((n) => /The project's font, Inter, is part of the look the user rejects/.test(n)));
    assert.ok(!plan.directions.some((d) => d.adaptations.some((a) => /brand color|the project's font/.test(a))));
    assert.ok(plan.directions.some((d) => d.adaptations.some((a) => /to stay 40° from .*the rejected accent/.test(a))));
    for (const d of plan.directions) assert.deepEqual(checkTokens(d.tokens).failures, [], d.id);
  });

  it("quotes the user's words in every build task", () => {
    const brief = rejecting();
    const tasks = buildTasks(os.tmpdir(), '003-explore', brief, planExplore(brief));
    for (const t of tasks) assert.match(t.text, /^- The user rejects the current look: "Se ve como cualquier SaaS azul; no quiero ese azul ni Inter"\. Nothing on screen should read as it/m);
    assert.doesNotMatch(buildTasks(os.tmpdir(), '003-explore', exampleBrief(), planExplore(exampleBrief()))[0].text, /rejects the current look/);
  });

  it('reads nothing without the words, and no hue from a grey accent', () => {
    assert.equal(rejectedLook({ rejected: { accent: '#f59e0b' } }), null);
    assert.equal(rejectedLook({ rejected: { why: 'muy gris', accent: 'oklch(0.5 0.01 260)' } }).accent, null);
  });
});

describe('checkDistance', () => {
  it('blocks directions that are too close or share an accent', () => {
    const axes = (over = {}) => ({ theme: 'dark', density: 'compact', typography: 'single-sans', depth: 'layered', expressiveness: 'restrained', ...over });
    const out = checkDistance([
      { id: 'a', letter: 'A', name: 'Nocturne', axes: axes(), accent: { h: 300, c: 0.15 } },
      { id: 'b', letter: 'B', name: 'Copy', axes: axes({ density: 'regular', depth: 'borders' }), accent: { h: 320, c: 0.15 } },
      { id: 'c', letter: 'C', name: 'Grey', axes: Object.fromEntries(AXES.map((x) => [x, 'other'])), accent: { h: 305, c: 0.01 } },
    ]);
    assert.deepEqual(out.get('a'), []);
    assert.deepEqual(out.get('b').map((f) => f.check), ['Too close', 'Accent clash']);
    assert.match(out.get('b')[0].detail, /differs from A · Nocturne on 2 of 5 axes \(density, depth\)/);
    assert.match(out.get('b')[1].detail, /accent hue 320 is 20° from A · Nocturne's 300/);
    assert.deepEqual(out.get('c'), [], 'a neutral accent has no hue to clash');
  });
});

describe('startRun', () => {
  it('writes run.json, tokens.json and tokens.css, numbering after existing runs', () => {
    const root = project();
    mkdirSync(path.join(root, '.vitrina', 'runs', '004-refine'), { recursive: true });
    assert.equal(nextRunId(root, 'explore'), '005-explore');
    const brief = exampleBrief();
    const plan = planExplore(brief, { only: ['ledger', 'nocturne', 'harbor'] });
    const { runId, runDir } = startRun(root, brief, plan);
    assert.equal(runId, '005-explore');
    const run = JSON.parse(readFileSync(path.join(runDir, 'run.json'), 'utf8'));
    assert.deepEqual({ ...run, directions: run.directions.map((d) => d.id) }, { version: 1, command: 'explore', parent: null, screens: brief.screens.map(({ id, name }) => ({ id, name })), directions: ['ledger', 'nocturne', 'harbor'] });
    assert.deepEqual(run.directions[0].adaptations, plan.directions[0].adaptations);
    const tokens = JSON.parse(readFileSync(path.join(runDir, 'ledger', 'tokens.json'), 'utf8'));
    assert.match(tokens.modes.light.color.accent, / 262\)$/);
    const css = readFileSync(path.join(runDir, 'ledger', 'tokens.css'), 'utf8');
    assert.match(css, /^\/\* tokens\.css for Ledger/);
    assert.match(css, /@import url\("https:\/\/fonts\.googleapis\.com\/css2\?family=Inter:wght@400\.\.700&family=IBM\+Plex\+Mono/);
    assert.ok(run.directions[0].adaptations.some((a) => a.startsWith('font.sans IBM Plex Sans → Inter')), 'no direction of the run uses Inter');
    assert.ok(css.includes(`--color-accent: ${tokens.modes.light.color.accent};`));
    assert.match(css, /prefers-reduced-motion: reduce/);

    const tasks = buildTasks(root, runId, brief, plan);
    assert.equal(tasks.length, 3);
    assert.match(tasks[0].text, /^Build direction A, "Ledger", of the Vitrina run 005-explore\./);
    assert.ok(tasks[0].files.includes('candidate.error.html') && tasks[0].files[0] === 'styles.css');
    assert.ok(tasks[0].text.includes(`${tasks[0].folder}/`) && path.isAbsolute(tasks[0].folder));
    assert.match(tasks[0].text, /reference\/build\.md/);
    const ledger = recipeDesign('ledger');
    assert.ok(tasks[0].text.includes(`- Navigation: ${ledger.composition.navigation}.`));
    assert.ok(tasks[0].text.includes(`  - pipeline.html, "Candidate pipeline" (board): ${ledger.composition.board}. Hero moment: ${ledger.heroes.board}.`));
    assert.match(tasks[0].text, /^ {2}- jobs\.html, "Open jobs" \(table\): /m);
    assert.match(tasks[0].text, /^ {2}- candidate\.html, "Candidate profile" \(detail\): /m);
    assert.match(tasks[0].text, /^- Craft: all 8 bullets of the recipe's Craft section, to the number\.$/m);
    assert.match(tasks[0].text, /critique scores/);
    for (const t of tasks) {
      assert.match(t.text, /^- Content: use only the brief's records and copy\..*Never add people, owners, avatars, dates, times, scores, rankings or labels the brief does not hold\.$/m, `${t.name} forbids invented records`);
      assert.match(t.text, /each inference you kept .*, or "no inferences"\.'?$/m, `${t.name} asks to name its inferences`);
    }
    assert.ok(!tasks[1].text.includes(ledger.composition.board), 'each direction gets its own recipe\'s layout');
    assert.match(tasks[2].text, /^- Loud chrome, quiet data \(.*directions\.md\): this product is dense, so the signature expression goes in navigation/m, 'Harbor is signature and the brief is data-dense');
    assert.doesNotMatch(tasks[0].text, /Loud chrome/, 'Ledger is restrained');
    assert.equal(tasks[2].name, 'Harbor');
    assert.match(tasks[2].text, /^ {2}- pipeline\.html, "Candidate pipeline" \(board\): The list pane folds away: columns 280 px, 12 px apart/m, 'Harbor\'s board gives up the list pane');
    assert.doesNotMatch(tasks[2].text, /^ {2}- (jobs|candidate)\.html.*The list pane folds away/m, 'table and detail screens keep it');
    assert.doesNotMatch(tasks[0].text, /^- Sector:/m, 'a brief with no sector names no note');
  });
});

describe('sector', () => {
  const store = (sector) => ({
    product: ['ecommerce', 'marketing'],
    screens: [
      { id: 'catalog', name: 'Catalog', regions: ['header', 'filter bar', 'grid of product cards'] },
      { id: 'product', name: 'Product page', regions: ['gallery', 'details', 'add to cart'] },
    ],
    ...(sector ? { sector: { id: sector, evidence: ['description: test'] } } : {}),
  });

  it('adds 3 for a sector fit and takes 3 for a sector avoid, without excluding', () => {
    const plain = Object.fromEntries(pickRecipes(store()).scores.map((s) => [s.id, s]));
    const cars = Object.fromEntries(pickRecipes(store('automotive')).scores.map((s) => [s.id, s]));
    assert.equal(cars.signal.score, plain.signal.score + 3);
    assert.ok(cars.signal.sectorFit && !plain.signal.sectorFit);
    assert.equal(cars.pop.score, plain.pop.score - 3);
    assert.ok(cars.pop.sectorAvoid && cars.pop.avoided.length === 0, 'a sector avoid is a penalty, not an exclusion');
    assert.equal(cars.ledger.score, plain.ledger.score, 'recipes the sector does not name keep their score');
  });

  it('gives two stores in different sectors different runs', () => {
    const coffee = ids(pickRecipes(store('food-drink')).chosen);
    const cars = ids(pickRecipes(store('automotive')).chosen);
    assert.notDeepEqual([...coffee].sort(), [...cars].sort());
    assert.ok(coffee.includes('atelier') || coffee.includes('poster'), coffee.join(', '));
    assert.ok(!cars.includes('pop'), cars.join(', '));
  });

  it('keeps the dense recipes of a back office in any sector', () => {
    const brief = { ...exampleBrief(), sector: { id: 'food-drink', evidence: ['description: test'] } };
    assert.deepEqual(ids(pickRecipes(brief).chosen).sort(), ids(pickRecipes(exampleBrief()).chosen).sort());
  });

  it('puts the sector note into every build task and the plan', () => {
    const brief = documentedBrief();
    const root = project(brief);
    const plan = planExplore(brief);
    assert.equal(plan.sector.id, 'hr-recruiting');
    assert.equal(plan.directions[0].id, 'harbor', 'Harbor fits b2b-saas and the hiring sector');
    const tasks = buildTasks(root, '001-explore', brief, plan);
    for (const t of tasks) {
      const line = t.text.split('\n').find((l) => l.startsWith('- Sector: Hiring and people. '));
      assert.ok(line, t.letter);
      const note = /(\S+\/sectors\/hr-recruiting\.md)/.exec(line)[1];
      assert.ok(path.isAbsolute(note) && existsSync(note), note);
      assert.match(line, /nothing from its Slop list\. With the logo removed, every screen still reads as hiring and people\.$/);
    }
    const r = spawnSync(process.execPath, [script, '--json'], { cwd: root, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout).sector, { id: 'hr-recruiting', name: 'Hiring and people', note: 'reference/sectors/hr-recruiting.md' });
  });
});

describe('command line', () => {
  const run = (args, cwd) => spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' });

  it('prints the plan, and starts the run with --start', () => {
    const root = project();
    let r = run([], root);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^Density: regular \(pipeline: board, cards; jobs: table; candidate: no signal\)$/m);
    assert.match(r.stdout, /^Screens: pipeline board \(pipeline, board\); jobs table \(table\); candidate detail \(profile\)$/m);
    assert.match(r.stdout, /^ {2}A {2}Prism {5}score 5 \(b2b-saas, data-dense, regular density\)/m);
    assert.match(r.stdout, /^Excluded: .*gallery \(b2b-saas, data-dense\)/m);
    assert.ok(!existsSync(path.join(root, '.vitrina', 'runs')));
    r = run([root, '--start', '--count', '3'], sandbox);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /--- C · Nocturne\nBuild direction C/);
    assert.ok(existsSync(path.join(root, '.vitrina', 'runs', '001-explore', 'nocturne', 'tokens.css')));
    r = run(['--json', '--only', 'ledger,signal,studio'], root);
    const out = JSON.parse(r.stdout);
    assert.deepEqual(out.directions.map((d) => d.id), ['ledger', 'signal', 'studio']);
    assert.equal(out.run, null);
    assert.equal(out.directions[0].tokens, undefined);
  });

  it('refuses a missing or invalid brief and bad options', () => {
    const empty = path.join(sandbox, 'empty');
    mkdirSync(empty, { recursive: true });
    let r = run([], empty);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /No readable brief/);
    const brief = exampleBrief();
    brief.product = ['b2b-saas', 'crypto'];
    r = run([], project(brief));
    assert.equal(r.status, 1);
    assert.match(r.stderr, /"product" tag "crypto"/);
    for (const bad of [['--density', 'airy'], ['--count', '5'], ['--fast']]) {
      r = run(bad, project());
      assert.equal(r.status, 1, bad.join(' '));
      assert.match(r.stderr, /Usage/);
    }
  });
});

describe('from plan to gate', () => {
  /** Builds every direction the way build.md says: styles.css plus previews linking tokens.css, each composed its own way. */
  function buildAll(root, runDir, brief, plan) {
    plan.directions.forEach((d, i) => {
      const dir = path.join(runDir, d.id);
      const tokens = JSON.parse(readFileSync(path.join(dir, 'tokens.json'), 'utf8'));
      for (const s of brief.screens) writeComposed(dir, LAYOUTS[i % LAYOUTS.length], tokens, { screen: s.id, title: `${s.name} · ${d.name}` });
    });
  }

  it('passes the static gate, distance included', async () => {
    const root = project();
    const brief = exampleBrief();
    const plan = planExplore(brief, { only: ['ledger', 'nocturne', 'harbor', 'console'] });
    const { runId, runDir } = startRun(root, brief, plan);
    buildAll(root, runDir, brief, plan);
    const report = await runGate(root, runId, { capture: false });
    assert.deepEqual(report.directions.map((d) => [d.id, d.status, d.findings.map((f) => f.check)]), plan.directions.map((d) => [d.id, 'pass', []]));
    const tokens = JSON.parse(readFileSync(path.join(runDir, 'console', 'tokens.json'), 'utf8'));
    tokens.axes = { ...tokens.axes, density: 'regular', typography: 'single-sans', depth: 'one-shadow' };
    writeFileSync(path.join(runDir, 'console', 'tokens.json'), JSON.stringify(tokens));
    const again = await runGate(root, runId, { capture: false });
    const findings = again.directions.find((d) => d.id === 'console').findings;
    assert.equal(findings[0].check, 'Too close');
    assert.deepEqual(findings.filter((f) => f.check === 'Axis mismatch').map((f) => f.detail.split(':')[0]), ['density', 'density', 'depth', 'typography'], 'relabelled axes no longer match the tokens');
  });

  const executable = findBrowser();
  it('passes the rendered gate', { skip: executable ? false : 'no Chromium-based browser found' }, async () => {
    const brief = exampleBrief();
    brief.screens = brief.screens.slice(0, 2);
    const root = project(brief);
    const plan = planExplore(brief, { count: 3 });
    const { runId, runDir } = startRun(root, brief, plan);
    buildAll(root, runDir, brief, plan);
    const report = await runGate(root, runId, { executable });
    for (const d of report.directions) {
      assert.deepEqual(d.findings, [], d.id);
      assert.equal(d.sheets.length, 2);
    }
  });
});

describe('navigation past 5 areas', () => {
  const TOP_BAR = ['atelier', 'clinic', 'console', 'gallery', 'marquee', 'pop', 'poster', 'prism', 'signal'];
  const areas = ['Inicio', 'Vacantes', 'Analytics', 'Calibración', 'Disponibilidad', 'Equipo', 'Empresa'];

  it("gives every top-bar recipe its sidebar form when the brief has 7 areas, and its top bar at 5", () => {
    for (const id of TOP_BAR) {
      const design = recipeDesign(id);
      assert.doesNotMatch(design.composition.navigation, /Sidebar form/, id);
      assert.match(navigationLine(design, { areas }), /^- Navigation: the brief has 7 areas, past the 5 a top bar holds, so use the recipe's sidebar form: a `sidebar` \d+ px/, id);
      assert.equal(navigationLine(design, { areas: areas.slice(0, 5) }), `- Navigation: ${design.composition.navigation}.`, id);
      assert.equal(navigationLine(design, {}), `- Navigation: ${design.composition.navigation}.`, `${id}: a brief with no areas keeps the top bar`);
    }
  });

  it('keeps the navigation of a recipe that already has a sidebar', () => {
    for (const id of ['ledger', 'harbor', 'halo']) {
      const design = recipeDesign(id);
      assert.equal(design.sidebarForm, null, id);
      assert.equal(navigationLine(design, { areas }), `- Navigation: ${design.composition.navigation}.`, id);
    }
  });
});
