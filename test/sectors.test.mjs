import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { SECTOR_MIN_SCORE, checkBrief, foldText, loadSectors, scan, sectorOf } from '../skills/vitrina/scripts/discover.mjs';
import { loadLibrary } from '../skills/vitrina/scripts/explore.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const reference = path.join(repoRoot, 'skills', 'vitrina', 'reference');
/** The sections of a sector note and the fewest bullets each holds. */
const SECTIONS = { Imagery: 5, Materials: 3, Motifs: 2, Copy: 3, Palette: 3, Slop: 4 };

describe('sector vocabulary', () => {
  const sectors = loadSectors();
  const recipes = loadLibrary().map((r) => r.id);

  it('reads 12 sectors from sectors.md, each with signals, fits and avoids', () => {
    assert.equal(sectors.length, 12);
    for (const s of sectors) {
      assert.ok(s.signals.length >= 15, `${s.id} has ${s.signals.length} signals`);
      assert.ok(s.fits.length >= 3 && s.avoid.length >= 1, s.id);
    }
  });

  it('names only real recipes, never one as both a fit and an avoid', () => {
    for (const s of sectors) {
      for (const id of [...s.fits, ...s.avoid]) assert.ok(recipes.includes(id), `${s.id}: ${id}`);
      assert.deepEqual(s.fits.filter((id) => s.avoid.includes(id)), [], s.id);
    }
  });

  it('gives no word to two sectors', () => {
    const owner = new Map();
    for (const s of sectors) {
      for (const signal of s.signals) {
        assert.ok(!owner.has(signal.raw), `${signal.raw} is in ${owner.get(signal.raw)} and ${s.id}`);
        owner.set(signal.raw, s.id);
      }
    }
  });

  it('has a note per sector with the six sections, each with content, and its own title', () => {
    for (const s of sectors) {
      const md = readFileSync(path.join(reference, s.note), 'utf8').replace(/\r\n/g, '\n');
      assert.match(md, new RegExp(`^# ${s.name}\\n\\n\\S`), s.id);
      assert.deepEqual([...md.matchAll(/^## (.+)$/gm)].map((m) => m[1]), Object.keys(SECTIONS), s.id);
      for (const [title, fewest] of Object.entries(SECTIONS)) {
        const body = md.split(`## ${title}\n`)[1].split('\n## ')[0];
        assert.ok(body.split('\n').filter((l) => l.startsWith('- ')).length >= fewest, `${s.id} ${title}`);
      }
      assert.match(md, /\*\*Stand-in:\*\*/, `${s.id} says what to draw without photos`);
      assert.match(md, /\d/, `${s.id} is measured`);
    }
  });

  it('derives colors from the direction\'s variables, never literals', () => {
    for (const s of sectors) {
      const md = readFileSync(path.join(reference, s.note), 'utf8');
      assert.doesNotMatch(md, /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch)\(/i, s.id);
    }
  });
});

describe('sectorOf', () => {
  it('folds accents, case and camelCase before matching', () => {
    assert.equal(foldText('Café TostadorDeVinos/ÁRBOL'), 'cafe tostador de vinos arbol');
  });

  it('reads the sector of each eval project from its own description', () => {
    const expected = { ats: 'hr-recruiting', ecommerce: 'food-drink', landing: 'health', 'mobile-web': 'garden', 'saas-dashboard': 'finance' };
    for (const [dir, id] of Object.entries(expected)) {
      const pkg = JSON.parse(readFileSync(path.join(repoRoot, 'evals', 'projects', dir, 'package.json'), 'utf8'));
      assert.equal(sectorOf({ name: pkg.name, description: pkg.description })?.id, id, dir);
    }
  });

  it('reads Spanish and Portuguese and phrases', () => {
    const of = (description) => sectorOf({ description })?.id ?? null;
    assert.equal(of('Concesionario de coches de segunda mano en Monterrey'), 'automotive');
    assert.equal(of('Inmobiliaria: departamentos en renta en Guadalajara'), 'real-estate');
    assert.equal(of('Portal de trámites del ayuntamiento para ciudadanos'), 'public-service');
    assert.equal(of('Agenda e prontuário para clínicas de fisioterapia'), 'health');
    assert.equal(of('Used cars with a test drive at home'), 'automotive');
  });

  it('reports nothing for developer tools that use the words of other worlds', () => {
    for (const description of [
      'A CLI to tail logs from your Kubernetes cluster, with health checks and filters. Investigate incidents faster.',
      'Feature flags for teams, running in production. Tutorials and recipes included, as a last resort.',
      'Leader election and lease management for a fleet of servers.',
      'Template engine for Spanish teams: motor de plantillas con ejemplos.',
    ]) assert.equal(sectorOf({ description }), null, description);
  });

  it('weighs where a word appears and counts a word once per place', () => {
    assert.equal(sectorOf({ 'readme summary': 'Coffee subscriptions' }), null, 'one word in the summary is 1 point');
    const low = sectorOf({ route: ['/coffees', '/coffees/[id]'], model: ['Roast'], image: ['espresso-bar'] });
    assert.equal(low.id, 'food-drink');
    assert.equal(low.score, SECTOR_MIN_SCORE);
    assert.deepEqual(low.evidence, ['route: coffees', 'model: roast', 'image: espresso']);
    const clinic = sectorOf({ description: 'Clínicas de fisioterapia' });
    assert.deepEqual(clinic.evidence, ['description: clinicas', 'description: fisioterapia'], 'clinic* and clinica* both match "clinicas"; it counts once');
    assert.equal(clinic.score, 6);
  });

  it('names the runner-up so the agent can weigh a close call', () => {
    const r = sectorOf({ description: 'Allotment plot booking for residents: book a season and log harvest days.' });
    assert.equal(r.id, 'garden');
    assert.deepEqual(r.runnerUp, { id: 'public-service', score: 3 });
  });
});

describe('scan: sector', () => {
  let sandbox;
  before(() => { sandbox = mkdtempSync(path.join(os.tmpdir(), 'vitrina-sector-')); });
  after(() => rmSync(sandbox, { recursive: true, force: true }));

  it('reports the sector from package.json, routes and images, ignoring logos', () => {
    const write = (rel, content) => {
      const file = path.join(sandbox, rel);
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, content);
    };
    write('package.json', JSON.stringify({ name: 'raiz', description: 'Online nursery: indoor plants and pots delivered in Mexico City.', dependencies: { next: '15.1.0' } }));
    write('app/plantas/page.tsx', 'export default function Page() { return null; }\n');
    write('public/hero-greenhouse.webp', '');
    write('public/logo-car.svg', '');
    const { sector } = scan(sandbox);
    assert.equal(sector.id, 'garden');
    assert.deepEqual(sector.evidence, ['description: plants', 'route: plantas', 'image: greenhouse']);
    assert.equal(sector.runnerUp, null, 'the logo file name does not count');
  });
});

describe('checkBrief: sector', () => {
  const discovery = readFileSync(path.join(reference, 'discovery.md'), 'utf8').replace(/\r\n/g, '\n');
  const example = JSON.parse(/```json\n([\s\S]*?)\n```/.exec(discovery)[1]);
  const variant = (change) => { const copy = structuredClone(example); change(copy); return checkBrief(copy); };

  it('accepts the documented sector, and a brief with none', () => {
    assert.equal(example.sector.id, 'hr-recruiting');
    assert.deepEqual(checkBrief(example), []);
    assert.deepEqual(variant((b) => { delete b.sector; }), []);
  });

  it('rejects an unknown sector and a sector with no evidence', () => {
    assert.match(variant((b) => { b.sector.id = 'coffee'; }).join('\n'), /"sector\.id" must be one of finance, health, food-drink/);
    assert.match(variant((b) => { b.sector.evidence = []; }).join('\n'), /"sector\.evidence" must list the words/);
    assert.match(variant((b) => { b.sector = 'finance'; }).join('\n'), /"sector\.id"/);
  });
});
