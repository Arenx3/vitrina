import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  SHADCN,
  cssBlocks,
  contrastLine,
  cssDeclarations,
  designDoc,
  detectTarget,
  faceOf,
  findHardcoded,
  fontTodo,
  formatLike,
  history,
  importedWeights,
  kindOf,
  namesFor,
  planApply,
  putRegion,
  rulesFor,
  stagePlan,
  stylesheetFor,
  tailwindPreset,
  textContrast,
  tokensJson,
  unifiedDiff,
  withLoadedFace,
  writeStaged,
} from '../skills/vitrina/scripts/apply.mjs';
import { parseColor } from '../skills/vitrina/scripts/contrast.mjs';
import { scan } from '../skills/vitrina/scripts/discover.mjs';
import { planExplore, startRun } from '../skills/vitrina/scripts/explore.mjs';
import { findSource, planVariations, startRefine } from '../skills/vitrina/scripts/refine.mjs';
import { parseSubtle } from '../skills/vitrina/scripts/axes.mjs';
import { recipe } from './helpers/preview.mjs';
import { BUTTON, BUTTON_PORTED, CARD, CARD_PORTED, STAGE_STRIP, TABLE } from './helpers/components.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const script = path.join(here, '..', 'skills', 'vitrina', 'scripts', 'apply.mjs');

function exampleBrief() {
  const md = readFileSync(path.join(here, '..', 'skills', 'vitrina', 'reference', 'discovery.md'), 'utf8');
  return JSON.parse(/## Brief format[\s\S]*?```json\n([\s\S]*?)\n```/.exec(md)[1]);
}

const SHADCN_V4 = `@import "tailwindcss";

@custom-variant dark (&:is(.dark *));

@theme inline {
  --color-background: var(--background);
  --color-primary: var(--primary);
  --font-sans: var(--font-geist-sans);
  --radius-sm: calc(var(--radius) - 4px);
  --radius-lg: var(--radius);
}

:root {
  --radius: 0.625rem;
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --primary: oklch(0.205 0 0);
  --primary-foreground: oklch(0.985 0 0);
  --border: oklch(0.922 0 0);
}

.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --primary: oklch(0.922 0 0);
  --primary-foreground: oklch(0.205 0 0);
  --border: oklch(1 0 0 / 10%);
}
`;

const SHADCN_V3 = `@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 0 0% 100%;
    --primary: 222.2 47.4% 11.2%;
    --radius: 0.5rem;
  }
  .dark {
    --background: 222.2 84% 4.9%;
    --primary: 210 40% 98%;
  }
}
`;

/** A Vite app with shadcn on Tailwind v4: fonts from Fontsource, a heading font, colors of its own, a print override. */
const PRINT = `@media print {
  .dark {
    --background: oklch(1 0 0);
    --foreground: oklch(0.2 0.01 60);
  }
}
`;

const VITE_V4 = `@import "tailwindcss";
@import "@fontsource-variable/geist";
@import "@fontsource-variable/bricolage-grotesque";

@custom-variant dark (&:is(.dark *));

@theme inline {
  --font-heading: "Bricolage Grotesque Variable", "Geist Variable", sans-serif;
  --font-sans: "Geist Variable", system-ui, sans-serif;
  --color-marker: var(--marker);
  --color-success: var(--success);
  --color-sidebar: var(--sidebar);
  --radius-sm: calc(var(--radius) * 0.6);
}

:root {
  --background: oklch(0.985 0.004 85);
  --foreground: oklch(0.2 0.01 60);
  --primary: oklch(0.8 0.155 68);
  --primary-edge: oklch(0.6 0.15 58);
  --ring: oklch(0.6 0.15 58);
  --success: oklch(0.5 0.11 155);
  --marker: oklch(0.86 0.15 82 / 60%);
  --chart-1: oklch(0.8 0.155 68);
  --radius: 0.625rem;
  --sidebar: oklch(0.985 0.004 85);
  --sidebar-foreground: oklch(0.2 0.01 60);
}

.dark {
  --background: oklch(0.175 0.006 70);
  --foreground: oklch(0.95 0.008 85);
  --primary: oklch(0.8 0.155 68);
  --primary-edge: oklch(0.8 0.155 68);
  --ring: oklch(0.8 0.155 68);
  --success: oklch(0.74 0.12 152);
  --marker: oklch(0.8 0.155 68 / 92%);
  --chart-1: oklch(0.8 0.155 68);
  --sidebar: oklch(0.175 0.006 70);
  --sidebar-foreground: oklch(0.95 0.008 85);
}

${PRINT}`;

const FIXTURES = {
  'shadcn-v4': {
    'package.json': JSON.stringify({ name: 'reclutia', dependencies: { next: '15.1.0', react: '19.0.0', tailwindcss: '^4.0.0', 'next-themes': '^0.4.0' } }),
    'components.json': JSON.stringify({ style: 'new-york', tailwind: { config: '', css: 'app/globals.css', cssVariables: true } }),
    'app/globals.css': SHADCN_V4,
    'app/layout.tsx': "import { Inter } from 'next/font/google';\nconst inter = Inter({ subsets: ['latin'], variable: '--font-geist-sans' });\nexport default function Layout({ children }) { return <html lang=\"es\"><body className={inter.variable}>{children}</body></html>; }\n",
  },
  'shadcn-v3': {
    'package.json': JSON.stringify({ name: 'reclutia', dependencies: { react: '18.2.0', vite: '5.0.0', tailwindcss: '^3.4.0' } }),
    'tailwind.config.ts': "export default { darkMode: ['class'], content: ['./src/**/*.tsx'], theme: { extend: { colors: { background: 'hsl(var(--background))' } } } };\n",
    'components.json': JSON.stringify({ style: 'default', tailwind: { config: 'tailwind.config.ts', css: 'src/index.css', cssVariables: true } }),
    'src/index.css': SHADCN_V3,
  },
  'tailwind-v4': {
    'package.json': JSON.stringify({ name: 'reclutia', dependencies: { vite: '5.0.0', tailwindcss: '^4.0.0' } }),
    'src/app.css': '@import "tailwindcss";\n\n@theme {\n  --color-primary: #1d4ed8;\n  --font-sans: "Inter", sans-serif;\n}\n',
  },
  'tailwind-v3': {
    'package.json': JSON.stringify({ name: 'reclutia', dependencies: { vite: '5.0.0', tailwindcss: '^3.4.0' } }),
    'tailwind.config.js': "module.exports = { content: ['./src/**/*.jsx'], theme: { extend: { colors: { brand: '#1d4ed8' } } } };\n",
    'src/index.css': '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n',
  },
  css: {
    'package.json': JSON.stringify({ name: 'reclutia', dependencies: { vite: '5.0.0' } }),
    'src/styles/theme.css': ':root {\n  --color-primary: hsl(221 83% 53%);\n  --bg: #ffffff;\n}\n\n@media (prefers-color-scheme: dark) {\n  :root {\n    --color-primary: hsl(213 94% 68%);\n    --bg: #0b0f19;\n  }\n}\n',
  },
  'shadcn-vite': {
    'package.json': JSON.stringify({ name: 'reclutia', dependencies: { react: '19.0.0', vite: '6.0.0', tailwindcss: '^4.0.0' } }),
    'components.json': JSON.stringify({ style: 'base-nova', tailwind: { config: '', css: 'src/index.css', cssVariables: true } }),
    'src/index.css': VITE_V4,
  },
  none: {
    'package.json': JSON.stringify({ name: 'reclutia', dependencies: { express: '4.0.0' } }),
    'server.js': 'module.exports = {};\n',
  },
};

let sandbox;
let counter = 0;
before(() => { sandbox = mkdtempSync(path.join(os.tmpdir(), 'vitrina-apply-')); });
after(() => rmSync(sandbox, { recursive: true, force: true }));

const writeJson = (value, ...p) => writeFileSync(path.join(...p), JSON.stringify(value, null, 2));
const read = (root, rel) => readFileSync(path.join(root, rel), 'utf8');

function writeFiles(root, files) {
  for (const [rel, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    writeFileSync(path.join(root, rel), text);
  }
}

/** A project of one fixture with a built explore run whose pick is ledger. */
function project(kind, { action = 'choose', notes = 'Menos azul en los botones', extra = {}, brief = exampleBrief() } = {}) {
  const root = path.join(sandbox, `${kind}-${++counter}`);
  writeFiles(root, { ...FIXTURES[kind], ...extra });
  mkdirSync(path.join(root, '.vitrina'), { recursive: true });
  writeJson(brief, root, '.vitrina', 'brief.json');
  const plan = planExplore(brief, { only: ['ledger', 'nocturne', 'harbor'] });
  const { runId } = startRun(root, brief, plan);
  pick(root, runId, 'ledger', 0, action, notes);
  return { root, runId, plan };
}

function pick(root, runId, direction, index, action, notes = '') {
  writeJson({ version: 1, run: runId, direction, letter: String.fromCharCode(65 + index), name: direction, action, notes, context: {}, at: '2026-12-07T10:00:00.000Z' }, root, '.vitrina', 'runs', runId, 'choice.json');
}

const target = (root, options) => detectTarget(root, scan(root), options);

describe('detectTarget', () => {
  it('picks the format and file from the stack', () => {
    assert.deepEqual(target(project('shadcn-v4').root), { format: 'shadcn', file: 'app/globals.css', tailwind: 4, config: null });
    assert.deepEqual(target(project('shadcn-v3').root), { format: 'shadcn', file: 'src/index.css', tailwind: 3, config: 'tailwind.config.ts' });
    assert.deepEqual(target(project('tailwind-v4').root), { format: 'tailwind-v4', file: 'src/app.css', tailwind: 4, config: null });
    assert.deepEqual(target(project('tailwind-v3').root), { format: 'tailwind-v3', file: 'src/index.css', tailwind: 3, config: 'tailwind.config.js' });
    assert.deepEqual(target(project('css').root), { format: 'css', file: 'src/styles/theme.css', tailwind: null, config: null });
    assert.deepEqual(target(project('none').root), { format: 'json', file: 'tokens.json', tailwind: null, config: null });
  });

  it('takes a forced format and file', () => {
    const { root } = project('tailwind-v4');
    assert.deepEqual(target(root, { format: 'css', out: 'src/tokens.css' }), { format: 'css', file: 'src/tokens.css', tailwind: null, config: null });
    assert.throws(() => target(project('none').root, { format: 'tailwind-v4' }), /No CSS file imports Tailwind/);
    assert.throws(() => target(root, { format: 'scss' }), /Unknown format "scss"/);
    assert.throws(() => target(root, { format: 'css', out: '../elsewhere.css' }), /--out must name a file inside the project/);
    assert.equal(target(root, { format: 'json', out: path.join(root, 'design', 'tokens.json') }).file, 'design/tokens.json');
  });
});

describe('reading a stylesheet', () => {
  it('finds light and dark token blocks, a :root inside a dark media query counting as dark', () => {
    const css = FIXTURES.css['src/styles/theme.css'];
    assert.deepEqual(cssBlocks(css).map((b) => [b.mode, b.selector]), [['light', ':root'], ['dark', '@media (prefers-color-scheme: dark)']]);
    const declared = cssDeclarations(css);
    assert.deepEqual(declared.get('--bg').map((d) => [d.mode, d.value]), [['light', '#ffffff'], ['dark', '#0b0f19']]);
    assert.deepEqual(cssBlocks(SHADCN_V4).map((b) => [b.mode, b.selector]), [['light', '@theme inline'], ['light', ':root'], ['dark', '.dark']]);
  });

  it('leaves theme blocks inside a condition out, and can list them', () => {
    assert.deepEqual(cssBlocks(VITE_V4).map((b) => [b.mode, b.selector]), [['light', '@theme inline'], ['light', ':root'], ['dark', '.dark']]);
    assert.deepEqual(cssBlocks(VITE_V4, { nested: true }).filter((b) => b.nested).map((b) => [b.selector, b.within]), [['.dark', '@media print']]);
    assert.deepEqual(cssDeclarations(VITE_V4).get('--background').map((d) => d.mode), ['light', 'dark'], 'the print override is not a declaration of the theme');
    const media = '@media (prefers-color-scheme: dark) {\n  :root { --bg: #000; }\n}\n@media (min-width: 40em) {\n  :root { --pad: 24px; }\n}\n';
    assert.deepEqual(cssBlocks(media).map((b) => [b.mode, b.selector]), [['dark', '@media (prefers-color-scheme: dark)']]);
  });

  it('tells colors from sizes', () => {
    for (const v of ['oklch(1 0 0)', 'oklch(0.2 0.01 60 / 9%)', '222.2 47.4% 11.2%', '29 78 216', '#fff', 'hsl(221 83% 53%)', 'white']) assert.equal(kindOf(v), 'color', v);
    for (const v of ['224px', '0.625rem', '0', 'calc(var(--radius) - 4px)']) assert.equal(kindOf(v), 'size', v);
    for (const v of ['var(--primary)', '"Inter", sans-serif', '0 1px 2px oklch(0 0 0 / 0.1)', '']) assert.equal(kindOf(v), null, v);
  });

  it('maps tokens onto shadcn names, aliases, then their own name', () => {
    const declared = new Set(['--background', '--foreground', '--card-foreground', '--color-primary']);
    assert.deepEqual(namesFor('--color-bg', declared), ['--background']);
    assert.deepEqual(namesFor('--color-text', declared), ['--foreground', '--card-foreground']);
    assert.deepEqual(namesFor('--color-accent', declared), ['--color-primary']);
    assert.deepEqual(namesFor('--color-success', declared), ['--color-success']);
    assert.deepEqual(namesFor('--color-bg', declared, { '--color-bg': '--page' }), ['--page']);
    assert.deepEqual(namesFor('--color-bg', declared, { '--color-bg': null }), []);
    assert.deepEqual(namesFor('--font-display', new Set(['--font-heading'])), ['--font-heading']);
    assert.ok(Object.values(SHADCN).every((names) => names.every((n) => n.startsWith('--'))));
  });

  it('writes colors the way the replaced value was written', () => {
    const value = 'oklch(0.55 0.19 262)';
    assert.match(formatLike('222.2 47.4% 11.2%', value), /^\d+(\.\d)? \d+(\.\d)?% \d+(\.\d)?%$/);
    assert.match(formatLike('29 78 216', value), /^\d+ \d+ \d+$/);
    assert.match(formatLike('hsl(221 83% 53%)', value), /^hsl\(\d+(\.\d)? \d+(\.\d)?% \d+(\.\d)?%\)$/);
    assert.match(formatLike('#1d4ed8', value), /^#[0-9a-f]{6}$/);
    assert.equal(formatLike('oklch(1 0 0)', value), value);
    assert.equal(formatLike('0.5rem', '6px'), '6px');
    assert.match(formatLike('0 0% 100% / 0.5', 'oklch(0.5 0 0 / 0.12)'), / \/ 0\.12$/);
    const back = parseColor(formatLike('#000000', value));
    const want = parseColor(value);
    for (const k of ['r', 'g', 'b']) assert.ok(Math.abs(back[k] - want[k]) < 0.005, k);
  });
});

describe('stylesheetFor', () => {
  const tokens = recipe('ledger');
  const label = 'Ledger (001-explore/ledger)';
  const sheet = (kind, css, options = {}) => {
    const { root } = project(kind);
    const info = scan(root);
    return stylesheetFor(css, tokens, detectTarget(root, info), { info, brief: exampleBrief(), label, ...options });
  };

  it('fills shadcn v4 variables in place and adds the rest to a Vitrina block', () => {
    const out = sheet('shadcn-v4', SHADCN_V4);
    const declared = cssDeclarations(out.text);
    assert.deepEqual(declared.get('--background').map((d) => d.value), [tokens.modes.light.color.bg, tokens.modes.dark.color.bg]);
    assert.deepEqual(declared.get('--primary').map((d) => d.value), [tokens.modes.light.color.accent, tokens.modes.dark.color.accent]);
    assert.equal(declared.get('--radius')[0].value, `${tokens.radius.lg}px`);
    assert.equal(declared.get('--radius-sm')[0].value, `${tokens.radius.sm}px`);
    assert.deepEqual(declared.get('--color-background').map((d) => d.value), ['var(--background)'], '@theme inline references stay');
    assert.deepEqual(declared.get('--font-sans').map((d) => d.value), ['var(--font-geist-sans)'], 'a font set by the loader stays');
    assert.match(out.text, /\/\* vitrina:start: Ledger \(001-explore\/ledger\)\. .* \*\/\n@theme \{\n/);
    assert.match(out.text, /  --color-success: oklch\([^)]+\);\n/);
    assert.match(out.text, /  --text-base: 13px;\n  --text-base--line-height: 20px;\n  --text-base--letter-spacing: 0em;\n  --text-base--font-weight: 400;\n/);
    assert.match(out.text, /\n:root \{\n  --weight-xs: 500;[\s\S]*  --control-h: 32px;/);
    const dark = /@layer base \{\n  \.dark \{\n((?: {4}--[\w-]+: [^\n]+\n)+) {2}\}\n\}/.exec(out.text)?.[1] ?? '';
    assert.match(dark, /^ {4}--color-success: /m);
    assert.ok(!/--space-/.test(out.text), 'Tailwind keeps its own spacing scale');
    assert.ok(!/--color-bg:|--color-accent:/.test(out.text), 'mapped roles are not declared twice');
    assert.deepEqual(out.mapping.slice(0, 2), [['--radius-lg', '--radius'], ['--color-bg', '--background']]);
    assert.equal((out.text.match(/vitrina:start/g) ?? []).length, 1);
  });

  it('is stable when run again, and replaces its own block for another direction', () => {
    const once = sheet('shadcn-v4', SHADCN_V4).text;
    assert.equal(sheet('shadcn-v4', once).text, once);
    const { root } = project('shadcn-v4');
    const info = scan(root);
    const other = stylesheetFor(once, recipe('signal'), detectTarget(root, info), { info, brief: exampleBrief(), label: 'Signal' });
    assert.equal((other.text.match(/vitrina:start/g) ?? []).length, 1);
    assert.match(other.text, /vitrina:start: Signal\./);
    assert.equal(cssDeclarations(other.text).get('--primary')[0].value, recipe('signal').modes.light.color.accent);
  });

  it('keeps HSL channels in a shadcn v3 stylesheet and layers the block', () => {
    const out = sheet('shadcn-v3', SHADCN_V3);
    const declared = cssDeclarations(out.text);
    for (const d of declared.get('--background')) assert.match(d.value, /^[\d.]+ [\d.]+% [\d.]+%$/);
    assert.match(out.text, /@layer base \{\n  :root \{\n    --font-sans: /);
    assert.match(out.text, /\n  \.dark \{\n    --color-surface: /);
    assert.ok(!/@theme/.test(out.text.slice(out.text.indexOf('vitrina:start'))));
  });

  it('follows a dark media query, and says when it cannot reach a value', () => {
    const css = FIXTURES.css['src/styles/theme.css'].replace('--bg: #ffffff;', '--bg: #ffffff;\n  --color-surface: var(--panel);');
    const out = sheet('css', css);
    const declared = cssDeclarations(out.text);
    assert.deepEqual(declared.get('--bg').map((d) => d.value), declared.get('--bg').map((d) => d.value).map((v) => (/^#[0-9a-f]{6}$/.test(v) ? v : 'not hex')));
    assert.match(declared.get('--color-primary')[0].value, /^hsl\(/);
    assert.match(out.text, /@media \(prefers-color-scheme: dark\) \{\n {2}:root \{\n {4}--color-surface-2: /);
    assert.ok(!/^ {2}--color-surface: /m.test(out.text.slice(out.text.indexOf('vitrina:start'))), 'a value it cannot reach is not declared again');
    assert.ok(out.todo.some((t) => t === `\`--color-surface\` takes its value from \`--panel\`, which is set outside src/styles/theme.css: make it ${tokens.modes.light.color.surface}.`));
  });

  it('writes one token per variable, never a size over a color, and leaves conditions alone', () => {
    const out = sheet('shadcn-vite', VITE_V4);
    const declared = cssDeclarations(out.text);
    const { light: l, dark: d } = tokens.modes;
    assert.deepEqual(declared.get('--sidebar').map((x) => x.value), [l.color.surface, d.color.surface], 'the color stays a color');
    assert.deepEqual(declared.get('--sidebar-foreground').map((x) => x.value), [l.color.text, d.color.text], 'the next declaration is whole');
    for (const line of out.text.split('\n').filter((x) => /^\s+--[\w-]+\s*:/.test(x))) assert.match(line, /^\s+--[\w-]+: [^;]+;$/, line);
    assert.ok(out.text.includes(PRINT), 'the print override is untouched');
    assert.equal(declared.get('--font-heading')[0].value, tokens.font.sans, 'the heading font gets the stack, not a reference');
    assert.ok(out.todo.includes(`\`--sidebar\` keeps the project's color (oklch(0.985 0.004 85)): the direction's \`--sidebar\` is a size (224px). To write it too, give it a name of its own with --map, e.g. {"--sidebar": "--sidebar-size"}.`));
    const left = out.todo.find((t) => /keep the old palette/.test(t));
    assert.match(left, /^3 project colors no token maps to keep the old palette\. 2 held the same values as a variable apply fills/, '--success is reached through --color-success');
    assert.match(left, /`--primary-edge` as `--ring`, `--chart-1` as `--primary`/);
    assert.match(left, /--map \{"--color-focus":\["--ring","--primary-edge"\],"--color-accent":\["--primary","--chart-1"\]\}/);
    assert.match(left, /Set the rest by hand or map them too: `--marker`\.$/);
    assert.ok(out.todo.includes('`@media print` sets its own .dark values, left as they were: check they still fit the direction.'));
  });

  it('writes the phone sizes after the light block, except where the project sets its own or would win', () => {
    const phoneOf = (text) => /@media \(max-width: 767px\) \{\n {2}:root \{\n((?: {4}--[\w-]+: [^\n]+\n)+) {2}\}\n\}/.exec(text.slice(text.indexOf('vitrina:start')))?.[1] ?? '';
    const out = sheet('shadcn-v4', SHADCN_V4);
    assert.equal(phoneOf(out.text), '    --control-h: 44px;\n    --row-h: 44px;\n    --pad-page: 16px;\n');
    const region = out.text.slice(out.text.indexOf('vitrina:start'));
    assert.ok(region.indexOf('@media (max-width: 767px)') > region.indexOf('  --control-h: 32px;'), 'after the desktop value');
    assert.ok(!out.todo.some((t) => /phone|767px/.test(t)));
    assert.match(sheet('css', FIXTURES.css['src/styles/theme.css']).text, /\n@media \(max-width: 767px\) \{\n {2}:root \{\n {4}--control-h: 44px;\n/, 'a plain stylesheet too');

    const own = sheet('shadcn-v4', `${SHADCN_V4}\n@media (max-width: 767px) {\n  :root {\n    --control-h: 48px;\n  }\n}\n`);
    assert.equal(phoneOf(own.text), '    --row-h: 44px;\n    --pad-page: 16px;\n', "the project's own phone value stays alone");
    assert.ok(own.text.includes('--control-h: 48px;'));
    assert.ok(!own.todo.some((t) => /sets its own/.test(t)), 'and needs no note');

    const after = sheet('shadcn-v4', `${out.text}\n:root {\n  --control-h: 30px;\n}\n`);
    assert.equal(phoneOf(after.text), '    --row-h: 44px;\n    --pad-page: 16px;\n');
    assert.ok(after.todo.includes('`--control-h` is set after the Vitrina block in app/globals.css, so a phone value inside the block would lose: below 768 px make it 44px.'));
  });

  it('moves a leftover color along when the map says so', () => {
    const map = { '--color-focus': ['--ring', '--primary-edge'] };
    const out = sheet('shadcn-vite', VITE_V4, { map });
    const declared = cssDeclarations(out.text);
    assert.deepEqual(declared.get('--primary-edge').map((x) => x.value), declared.get('--ring').map((x) => x.value));
    assert.ok(!out.todo.some((t) => /--primary-edge/.test(t)));
  });

  it('adds a dark block only where the project has dark mode or the brief asks for it', () => {
    const brief = { ...exampleBrief(), constraints: { ...exampleBrief().constraints, modes: ['light'] } };
    const light = sheet('tailwind-v3', FIXTURES['tailwind-v3']['src/index.css'], { brief });
    assert.ok(!/\.dark|prefers-color-scheme/.test(light.text));
    const asked = sheet('tailwind-v3', FIXTURES['tailwind-v3']['src/index.css']);
    assert.match(asked.text, /\n  \.dark \{\n/);
    assert.ok(asked.todo.some((t) => /no switch for it/.test(t)));
  });
});

describe('other outputs', () => {
  it('writes a Tailwind v3 preset for the tokens the project did not have', () => {
    const preset = tailwindPreset(recipe('ledger'), [['--color-bg', '--background']], { esm: false, label: 'Ledger' });
    assert.match(preset, /^\/\/ vitrina:start: Ledger\./);
    assert.match(preset, /\nmodule\.exports = \{\n  theme: \{\n    extend: \{\n      colors: \{\n        surface: 'var\(--color-surface\)',/);
    assert.ok(!/\bbg: /.test(preset));
    assert.match(preset, /base: \['var\(--text-base\)', \{\n\s+lineHeight: 'var\(--leading-base\)',/);
    assert.match(preset, /'control-h': 'var\(--control-h\)'/);
    assert.match(preset, /transitionTimingFunction: \{\n\s+out: 'var\(--ease-out\)'/);
    assert.match(tailwindPreset(recipe('ledger'), [], { esm: true, label: 'Ledger' }), /\nexport default \{/);
  });

  it('writes both modes in the Design Tokens format', () => {
    const json = JSON.parse(tokensJson(recipe('ledger'), { label: 'Ledger' }));
    assert.match(json.$description, /^vitrina:start: Ledger\./);
    assert.deepEqual(json.color.light.accent, { $type: 'color', $value: recipe('ledger').modes.light.color.accent });
    assert.equal(json.color.dark.bg.$value, recipe('ledger').modes.dark.color.bg);
    assert.deepEqual(json.density['control-h'], { $type: 'dimension', $value: '32px' });
    assert.deepEqual(json.motion['ease-out'], { $type: 'cubicBezier', $value: [0.22, 1, 0.36, 1] });
    assert.deepEqual(json.motion.fast, { $type: 'duration', $value: `${recipe('ledger').motion.fast}ms` });
    assert.equal(json.text.base.$value.fontSize, '13px');
    assert.deepEqual(json.font.mono.$value.slice(0, 2), ['IBM Plex Mono', 'ui-monospace']);
  });

  it('puts a marked block into a file, replacing only its own', () => {
    const marks = { open: '<!-- vitrina:start', close: '<!-- vitrina:end -->' };
    const block = (n) => `<!-- vitrina:start ${n} -->\nbody ${n}\n<!-- vitrina:end -->\n`;
    assert.equal(putRegion(null, block(1), marks), block(1));
    const mine = putRegion('# Notes\n\nKeep this.\n', block(1), marks);
    assert.equal(mine, `# Notes\n\nKeep this.\n\n${block(1)}`);
    assert.equal(putRegion(mine, block(2), marks), `# Notes\n\nKeep this.\n\n${block(2)}`);
  });
});

describe('DESIGN.md', () => {
  it('records the system, the rounds and the rules', () => {
    const { root } = project('shadcn-v4', { action: 'refine' });
    const source = findSource(root, { from: '001-explore' });
    const { runId } = startRefine(root, source, planVariations(source, { subtle: [parseSubtle('radius:+2')], medium: [{ axis: 'density', to: 'regular' }], bold: [{ axis: 'depth', to: 'borders' }, { axis: 'typography', to: 'serif-display' }] }));
    pick(root, runId, 'ledger-medium', 1, 'choose', 'Esta, con más aire');
    const plan = planApply(root);
    const doc = plan.files.find((f) => f.path === 'DESIGN.md').after;
    assert.match(doc, /^<!-- vitrina:start: written by Vitrina's apply/);
    assert.match(doc, /\n# Design system: Ledger · medium\n/);
    assert.match(doc, /\| density \| regular \| controls 40 px, rows 48 px, card padding 20 px \|/);
    assert.match(doc, /\| 001-explore \| A · Ledger \| refine \| Menos azul en los botones \|\n\| 002-refine \| B · Ledger · medium \| choose \| Esta, con más aire \|/);
    assert.match(doc, /  - density compact → regular: control-h 32 → 40/);
    assert.match(doc, /\| accent \| `oklch[^|]+` \| `oklch[^|]+` \| `--primary` \| primary buttons/);
    assert.match(doc, /- Controls 40 px high with 16 px side padding; table rows 48 px\./);
    assert.match(doc, /### From the Ledger recipe\n\nThis direction moved density away from the recipe: where a number below disagrees with the tables above, the tables win\./);
    assert.match(doc, /\| `--color-bg` \| `--background` \|/);
    assert.ok(doc.trimEnd().endsWith('<!-- vitrina:end -->'));
  });

  it('turns axis positions into rules', () => {
    const borders = rulesFor({ ...recipe('signal') }, (n) => n);
    assert.ok(borders.do.some((r) => /^Separate in-page surfaces with 1 px `--color-border`/.test(r)));
    assert.ok(borders.dont.includes('No shadow on cards or panels.'));
    const serif = rulesFor(recipe('atelier'), (n) => n);
    assert.ok(serif.do.some((r) => /^Fraunces for headings from xl up/.test(r)));
    assert.ok(serif.dont.some((r) => /^No Fraunces below the xl step\./.test(r)));
    const dark = rulesFor(recipe('console'), (n) => n);
    assert.ok(dark.do.includes('Dark is the default mode; check every screen in dark first.'));
  });

  it('lists every pick from explore on', () => {
    const { root, runId } = project('none');
    assert.deepEqual(history(root, runId).map((s) => [s.run, s.letter, s.action, s.notes]), [['001-explore', 'A', 'choose', 'Menos azul en los botones']]);
  });

  it('quotes the recipe signature only while the direction keeps it', () => {
    const tokens = recipe('ledger');
    const args = { source: { letter: 'A', runId: '001-explore' }, steps: [], brief: exampleBrief(), target: { format: 'css', file: 'a.css' }, mapping: [], nameOf: (n) => n };
    const recipeInfo = { name: 'Ledger', intro: 'For people.', fit: null, signature: 'Long signature paragraph.', notes: [], tokens };
    assert.match(designDoc({ ...args, tokens, recipe: recipeInfo }), /Long signature paragraph\./);
    assert.ok(!designDoc({ ...args, tokens: { ...tokens, signature: 'Totals in a band' }, recipe: recipeInfo }).includes('Long signature paragraph.'));
  });
});

describe('findHardcoded', () => {
  it("counts raw colors, palette classes and arbitrary values outside the tokens, not copy, comments or a field's phone floor", () => {
    const { root } = project('tailwind-v4', {
      extra: {
        'src/Badge.tsx': 'export const Badge = () => <span className="bg-blue-500 text-[13px] rounded-[6px]" style={{ color: "#b45309" }}>!</span>;\nconst ok = "bg-accent text-text";\nexport const Tag = () => <b className="text-[0.8rem] leading-[1.15] tracking-[0.02em] h-[.5rem]">?</b>;\n',
        'src/panel.css': '.panel {\n  --local: #fff;\n  color: rgb(10 20 30);\n  background: oklch(var(--x));\n}\n',
        'src/Badge.test.tsx': 'const c = "#ffffff";\n',
        'src/Field.tsx': 'export const Field = () => <input className="text-base max-md:text-[16px] pointer-coarse:text-[1rem]" />;\n',
        'tailwind.config.js': "module.exports = { theme: { colors: { brand: '#1d4ed8' } } };\n",
        'src/i18n/locales/en.ts': 'export const en = { blind: "Candidate #A7F3" };\n',
        'src/lib/ref.ts': '/**\n * A reference such as "#A7F3", the same for the whole team.\n */\n// e.g. #fff is not used here\nexport const ref = (id: string) => `#${id}`;\n',
      },
    });
    const found = findHardcoded(root, { exclude: ['src/app.css'] });
    assert.deepEqual(found.files.map((f) => [f.file, f.count, f.kinds, f.lines]), [
      ['src/Badge.tsx', 6, { color: 1, palette: 1, arbitrary: 4 }, [1, 3]],
      ['src/panel.css', 1, { color: 1, palette: 0, arbitrary: 0 }, [3]],
    ]);
    assert.equal(found.total, 7);
  });
});

describe('unifiedDiff', () => {
  it('writes hunks with context, removals before additions', () => {
    const before = Array.from({ length: 20 }, (_, i) => `line ${i + 1}`).join('\n') + '\n';
    const after = before.replace('line 3\n', 'line three\n').replace('line 18\n', 'line 18\nline 18b\n');
    const { text, added, removed } = unifiedDiff(before, after, 'a.css');
    assert.equal(added, 2);
    assert.equal(removed, 1);
    assert.equal(text, [
      '--- a/a.css', '+++ b/a.css',
      '@@ -1,6 +1,6 @@', ' line 1', ' line 2', '-line 3', '+line three', ' line 4', ' line 5', ' line 6',
      '@@ -16,5 +16,6 @@', ' line 16', ' line 17', ' line 18', '+line 18b', ' line 19', ' line 20',
    ].join('\n'));
  });

  it('shows a new file whole and an unchanged one as nothing', () => {
    assert.equal(unifiedDiff(null, 'a\nb\n', 'n.md').text, '--- /dev/null\n+++ b/n.md\n@@ -0,0 +1,2 @@\n+a\n+b');
    assert.equal(unifiedDiff('a\n', 'a\n', 'x').text, '');
  });
});

describe('planApply, stage and write', () => {
  it('stages, writes exactly what was diffed, then has nothing left to change', () => {
    const { root } = project('shadcn-v4');
    const plan = planApply(root);
    assert.deepEqual(plan.files.map((f) => [f.path, f.kind]), [['app/globals.css', 'edit'], ['DESIGN.md', 'create']]);
    assert.deepEqual(plan.todo.filter((t) => !t.startsWith('Lay out ')), ['Load IBM Plex Mono with next/font/google in the root layout, and point --font-mono at it.'], 'Inter is loaded already');
    assert.equal(plan.notes[0], 'The gate has no report for ledger in 001-explore.');
    assert.equal(read(root, 'app/globals.css'), SHADCN_V4, 'planning writes nothing');
    stagePlan(root, plan);
    assert.ok(existsSync(path.join(root, '.vitrina', 'apply', 'files', 'app', 'globals.css')));
    assert.deepEqual(writeStaged(root), ['app/globals.css', 'DESIGN.md']);
    assert.equal(read(root, 'app/globals.css'), plan.files[0].after);
    assert.throws(() => writeStaged(root), /already written/);
    assert.deepEqual(planApply(root).files, []);
  });

  it('applying again keeps the values the project changed after the last write', () => {
    const { root } = project('shadcn-v4');
    stagePlan(root, planApply(root));
    writeStaged(root);
    const record = JSON.parse(read(root, '.vitrina/applied.json'));
    const wrote = record.tokens['app/globals.css']['dark --primary'];
    assert.ok(wrote, 'the dark primary apply wrote is on record');
    assert.ok(record.files['app/globals.css'] && record.files['DESIGN.md']);

    // The team darkens the dark primary to carry light text.
    const css = read(root, 'app/globals.css');
    const dark = css.indexOf('.dark');
    const at = css.indexOf(`--primary: ${wrote};`, dark);
    assert.ok(at > dark);
    writeFileSync(path.join(root, 'app/globals.css'), css.slice(0, at) + '--primary: oklch(0.53 0.12 245);' + css.slice(at + `--primary: ${wrote};`.length));

    const again = planApply(root);
    assert.deepEqual(again.files.map((f) => f.path), [], 'nothing to undo');
    const kept = again.todo.find((t) => t.includes('changed in the project after apply wrote'));
    assert.equal(kept, `One value was changed in the project after apply wrote it, so it stays: \`--primary\` (dark) keeps oklch(0.53 0.12 245), where apply wrote ${wrote}. To take the direction's value, set it by hand.`);
  });

  it('keeps edits inside the Vitrina block, the text of a value only reformatted, and with no record trusts a block of the same direction', () => {
    const { root } = project('shadcn-v4');
    stagePlan(root, planApply(root));
    writeStaged(root);
    const file = path.join(root, 'app/globals.css');
    const block = () => {
      const css = read(root, 'app/globals.css');
      const start = css.indexOf('/* vitrina:start');
      return { css, start, end: css.indexOf('/* vitrina:end */', start) };
    };
    const swap = (re, to) => {
      const { css, start, end } = block();
      const m = re.exec(css.slice(start, end));
      assert.ok(m, String(re));
      const at = start + m.index;
      writeFileSync(file, css.slice(0, at) + to(m) + css.slice(at + m[0].length));
      return m;
    };

    // The team tunes a role the block holds, and Prettier splits a shadow over two lines.
    const tuned = swap(/(--color-[\w-]+): ([^;\n]+);/, (m) => `${m[1]}: oklch(0.5 0.1 200);`);
    swap(/(--shadow-[\w-]+): ([^;\n]+);/, (m) => `${m[1]}:\n    ${m[2]};`);
    const again = planApply(root);
    assert.deepEqual(again.files.map((f) => f.path), [], 'nothing to undo or reformat, and DESIGN.md still names the same variables');
    assert.match(again.todo.find((t) => t.includes('changed in the project after apply wrote')), new RegExp(`\`${tuned[1]}\` keeps oklch\\(0\\.5 0\\.1 200\\), where apply wrote`));

    // Applied before there was a record: the block names this same direction and run.
    rmSync(path.join(root, '.vitrina', 'applied.json'));
    const css = read(root, 'app/globals.css');
    const dark = css.indexOf('.dark {');
    const primary = /--primary: ([^;]+);/.exec(css.slice(dark));
    writeFileSync(file, css.slice(0, dark + primary.index) + '--primary: oklch(0.53 0.12 245);' + css.slice(dark + primary.index + primary[0].length));
    const legacy = planApply(root);
    assert.deepEqual(legacy.files.map((f) => f.path), []);
    assert.ok(legacy.todo.some((t) => t.startsWith("apply has no record of its last write") && t.endsWith("values that differ from that direction count as the project's.")));
    const kept = legacy.todo.find((t) => t.includes('changed in the project after apply wrote'));
    assert.match(kept, /^2 values were changed/);
    assert.match(kept, /`--primary` \(dark\) keeps oklch\(0\.53 0\.12 245\)/);

    // Another direction's block is no record of this one: its values are replaced.
    const other = read(root, 'app/globals.css').replace(/vitrina:start: [^.]+\./, 'vitrina:start: Ledger (009-explore/ledger).');
    writeFileSync(file, other);
    const replaced = planApply(root);
    assert.deepEqual(replaced.files.map((f) => f.path), ['app/globals.css']);
    assert.ok(!replaced.files[0].after.includes('oklch(0.53 0.12 245)') && !replaced.files[0].after.includes('oklch(0.5 0.1 200)'));
  });

  it('loads fonts the way the project does, and names the packages no font uses any more', () => {
    const { root } = project('shadcn-vite');
    const plan = planApply(root);
    const load = plan.todo.find((t) => t.startsWith('Load '));
    assert.match(plan.source.tokens.font.import, /family=Inter:wght@400\.\.700/, 'the example brief brings its brand font, as a variable range');
    assert.equal(load, 'Load Inter, IBM Plex Mono the way the project loads its other fonts: add @fontsource/inter, @fontsource/ibm-plex-mono to the dependencies, and next to the current @fontsource imports put @import "@fontsource/inter/400.css"; @import "@fontsource/inter/500.css"; @import "@fontsource/inter/600.css"; @import "@fontsource/inter/700.css"; @import "@fontsource/ibm-plex-mono/400.css"; @import "@fontsource/ibm-plex-mono/500.css";');
    assert.ok(!plan.todo.some((t) => /googleapis/.test(t)), 'no outside server');
    assert.ok(plan.todo.includes('No --font-* variable names @fontsource-variable/geist, @fontsource-variable/bricolage-grotesque any more: drop their imports and packages once nothing else uses them.'));
  });

  it('reads weights and italics from a font import', () => {
    const tokens = { font: { import: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:ital,wght@0,400;0,600;1,400&family=Fraunces&family=Inter:wght@400..600&display=swap' } };
    assert.deepEqual(importedWeights(tokens), { 'IBM Plex Sans': ['400', '600', '400-italic'], Fraunces: [], Inter: ['400', '500', '600'] });
    const info = { stack: { framework: 'vite' }, fonts: [{ family: 'Geist', source: '@fontsource-variable/geist' }] };
    const sans = { font: { sans: '"Fraunces", serif', import: tokens.font.import } };
    assert.match(fontTodo(sans, info, '--font-sans: "Fraunces", serif;')[0], /@import "@fontsource\/fraunces";$/);
    assert.deepEqual(fontTodo({ font: { sans: '"Geist", sans-serif' } }, info, '--font-sans: "Geist Variable", sans-serif;'), []);
  });

  it('names a Fontsource variable family the way the package registers it', () => {
    assert.equal(faceOf({ family: 'Geist', source: '@fontsource-variable/geist' }), 'Geist Variable');
    assert.equal(faceOf({ family: 'Geist', source: '@fontsource/geist' }), 'Geist');
    assert.equal(faceOf({ family: 'Inter', source: 'next/font/google' }), 'Inter');
    const variable = [{ family: 'Geist', source: '@fontsource-variable/geist' }];
    assert.equal(withLoadedFace('"Geist", system-ui, sans-serif', variable), '"Geist Variable", "Geist", system-ui, sans-serif');
    assert.equal(withLoadedFace('"Geist Variable", sans-serif', variable), '"Geist Variable", sans-serif', 'already the registered name');
    assert.equal(withLoadedFace('"Inter", sans-serif', variable), '"Inter", sans-serif', 'a family the project does not load');
    assert.equal(withLoadedFace('"Geist", sans-serif', [...variable, { family: 'Geist', source: '@fontsource/geist' }]), '"Geist", sans-serif', 'the static package registers the plain name');
    assert.deepEqual(fontTodo({ font: { sans: '"Geist", sans-serif' } }, { stack: {}, fonts: variable }, '--font-sans: "Geist", sans-serif;'), ['No --font-* variable names @fontsource-variable/geist any more: drop its import and package once nothing else uses it.'], 'a stack naming only "Geist" does not use the variable package');
  });

  it('writes the family a Fontsource variable package registers, keeping the plain name after it', () => {
    const brief = exampleBrief();
    brief.stack.fonts = [{ family: 'Geist', source: '@fontsource-variable/geist', file: 'src/index.css' }];
    const geist = (options) => {
      const { root, runId } = project('shadcn-vite', options);
      pick(root, runId, 'nocturne', 1);
      return planApply(root);
    };
    const variable = geist({ brief });
    const sans = (plan) => /--font-sans:\s*([^;]+);/.exec(plan.files.find((f) => f.path === 'src/index.css').after)[1];
    assert.match(sans(variable), /^"Geist Variable", "Geist", /);
    const heading = /--font-heading:\s*([^;]+);/.exec(variable.files.find((f) => f.path === 'src/index.css').after)[1];
    assert.match(heading, /"Geist Variable"/, 'a heading stack that follows the sans stack names the loaded family too');
    assert.ok(!variable.todo.some((t) => t.startsWith('Load ')), 'Geist is loaded already');
    assert.ok(!variable.todo.some((t) => t.includes('@fontsource-variable/geist,') || t.includes('@fontsource-variable/geist any')), 'the variable package is still used');

    brief.stack.fonts = [{ family: 'Geist', source: '@fontsource/geist', file: 'src/index.css' }];
    const extra = { 'src/index.css': VITE_V4.replace('@fontsource-variable/geist";', '@fontsource/geist";') };
    const plain = geist({ brief, extra });
    assert.match(sans(plain), /^"Geist", /);
  });

  it('asks to make dark the default only when the project does not open in dark already', () => {
    const darkTodo = (extra) => {
      const { root, runId } = project('shadcn-vite', { extra });
      pick(root, runId, 'nocturne', 1);
      return planApply(root).todo.filter((t) => t.startsWith('The direction is designed dark first'));
    };
    assert.deepEqual(darkTodo({ 'index.html': '<!doctype html>\n<html lang="es" class="dark">\n</html>\n' }), [], 'dark already');
    assert.deepEqual(darkTodo({ 'src/theme.tsx': 'export const DEFAULT_THEME = "light"\n' }), ['The direction is designed dark first: make dark the default mode, light the alternative.']);
    assert.deepEqual(darkTodo({}), ['The direction is designed dark first: if dark is not the default yet, make it the default; light is the alternative.'], 'nothing says');
  });

  it('reports project text under 4.5:1 on the surfaces it sits on, with the lightness that reads', () => {
    const sheet = (faint, darkFaint) => `:root {
  --background: oklch(0.985 0.002 250);
  --card: oklch(1 0 250);
  --muted: oklch(0.965 0.004 250);
  --foreground: oklch(0.21 0.012 250);
  --muted-foreground: oklch(0.48 0.012 250);
  --faint-foreground: ${faint};
  --primary: oklch(0.52 0.13 245);
  --primary-foreground: oklch(0.99 0 0);
  --chart-5: oklch(0.6 0.01 250);
  --color-faint-foreground: var(--faint-foreground);
}
.dark {
  --background: oklch(0.18 0.018 250);
  --card: oklch(0.21 0.018 250);
  --muted: oklch(0.24 0.018 250);
  --foreground: oklch(0.94 0.006 250);
  --muted-foreground: oklch(0.73 0.012 250);
  --faint-foreground: ${darkFaint};
}
`;
    const mapping = [['--color-text-subtle', '--faint-foreground'], ['--color-text-subtle', '--chart-5'], ['--color-surface-2', '--muted']];
    const written = ['--faint-foreground', '--chart-5', '--muted', '--primary-foreground'];
    const found = textContrast(sheet('oklch(0.6 0.01 250)', 'oklch(0.6 0.012 250)'), { mapping, written });
    assert.deepEqual(found.map((c) => [c.mode, c.text]), [['light', '--faint-foreground'], ['dark', '--faint-foreground']], 'not the chart color, not the alias, not the button label on its own surface');
    assert.deepEqual(found[0].surfaces.map((s) => s.name), ['--background', '--card', '--muted']);
    assert.equal(found[0].surfaces.find((s) => s.name === '--muted').ratio, 3.56);
    assert.equal(found[0].fix, 'oklch(0.54 0.01 250)');
    assert.equal(found[1].fix, 'oklch(0.62 0.012 250)', 'no popover in dark here, so less is enough');
    assert.equal(contrastLine(found[0]), '--faint-foreground (light) is 3.78:1 on --background, 3.94:1 on --card, 3.56:1 on --muted: oklch(0.54 0.01 250) reaches 4.5:1 on every surface it sits on.');
    assert.deepEqual(textContrast(sheet('oklch(0.54 0.01 250)', 'oklch(0.64 0.012 250)'), { mapping, written }), [], 'the readable values');
    assert.deepEqual(textContrast(sheet('oklch(0.6 0.01 250)', 'oklch(0.6 0.012 250)'), { mapping, written: [] }), [], 'apply wrote neither color');
    const label = textContrast(sheet('oklch(0.54 0.01 250)', 'oklch(0.64 0.012 250)').replace('--primary-foreground: oklch(0.99 0 0)', '--primary-foreground: oklch(0.7 0.05 245)'), { mapping, written });
    assert.deepEqual(label.map((c) => [c.text, c.surfaces.map((s) => s.name)]), [['--primary-foreground', ['--primary']]], 'a foreground sits on the surface it is named after');
  });

  it('puts the contrast of mapped text in the plan', () => {
    const extra = { 'src/index.css': VITE_V4.replace('  --radius: 0.625rem;\n', '  --radius: 0.625rem;\n  --muted: oklch(0.97 0.003 85);\n  --faint-foreground: oklch(0.5 0.01 70);\n') };
    const { root, runId } = project('shadcn-vite', { extra });
    pick(root, runId, 'harbor', 2);
    const plan = planApply(root, { map: { '--color-text-subtle': '--faint-foreground' } });
    assert.ok(plan.mapping.some(([t, h]) => t === '--color-text-subtle' && h === '--faint-foreground'));
    const faint = plan.contrast.filter((c) => c.text === '--faint-foreground');
    assert.ok(faint.length, 'the subtle text mapped onto running text is under 4.5:1');
    assert.ok(faint.every((c) => c.fix && c.surfaces.every((s) => s.ratio < 4.5)));
  });

  it('refuses to write over a file that changed after the diff', () => {
    const { root } = project('shadcn-v4');
    stagePlan(root, planApply(root));
    writeFileSync(path.join(root, 'app', 'globals.css'), `${SHADCN_V4}\n.x { color: red; }\n`);
    assert.throws(() => writeStaged(root), /Changed since the diff was shown: app\/globals\.css\. Run apply again/);
    assert.ok(!existsSync(path.join(root, 'DESIGN.md')), 'nothing is written when one file changed');
  });

  it('keeps Windows line endings and the content of an existing DESIGN.md', () => {
    const { root } = project('shadcn-v3', { extra: { 'src/index.css': SHADCN_V3.replace(/\n/g, '\r\n'), 'DESIGN.md': '# Our design notes\r\n\r\nWritten by the team.\r\n' } });
    const plan = planApply(root);
    const css = plan.files.find((f) => f.path === 'src/index.css').after;
    assert.ok(!/[^\r]\n/.test(css), 'every line ends in CRLF');
    const doc = plan.files.find((f) => f.path === 'DESIGN.md').after;
    assert.ok(doc.startsWith('# Our design notes\r\n\r\nWritten by the team.\r\n\r\n<!-- vitrina:start'));
    assert.deepEqual(plan.files.map((f) => f.path), ['src/index.css', 'tailwind.vitrina.mjs', 'DESIGN.md']);
    assert.ok(plan.todo.some((t) => t.startsWith("Add the preset to tailwind.config.ts: import vitrina from './tailwind.vitrina.mjs'")));
  });

  it('writes JSON tokens, and leaves a tokens file it did not write alone', () => {
    const { root } = project('none');
    const plan = planApply(root);
    assert.deepEqual(plan.files.map((f) => f.path), ['tokens.json', 'DESIGN.md']);
    const theirs = project('none', { extra: { 'tokens.json': '{ "color": { "brand": "#000" } }\n' } }).root;
    assert.throws(() => planApply(theirs), /tokens\.json exists and Vitrina did not write it: pass --out <file>/);
    assert.deepEqual(planApply(theirs, { out: 'design/tokens.json' }).files.map((f) => f.path), ['design/tokens.json', 'DESIGN.md']);
  });

  it('applies only a final pick unless the run is named', () => {
    const { root, runId } = project('none', { action: 'refine' });
    assert.throws(() => planApply(root), /is to refine: run refine\. Pass --from 001-explore to apply it anyway\./);
    assert.equal(planApply(root, { from: runId }).source.id, 'ledger');
    assert.equal(planApply(root, { direction: 'harbor' }).source.id, 'harbor');
  });

  it('notes a direction the gate did not pass', () => {
    const { root, runId } = project('none');
    mkdirSync(path.join(root, '.vitrina', 'gate', runId), { recursive: true });
    writeJson({ directions: [{ id: 'ledger', status: 'fail', blocks: 1, openWarnings: 0 }] }, root, '.vitrina', 'gate', runId, 'gate.json');
    assert.deepEqual(planApply(root).notes, ["The gate's last report fails ledger (1 block, 0 open warn)."]);
    writeJson({ directions: [{ id: 'ledger', status: 'pass', blocks: 0, openWarnings: 0 }] }, root, '.vitrina', 'gate', runId, 'gate.json');
    assert.deepEqual(planApply(root).notes, []);
  });
});

describe('component pass', () => {
  const COMPONENT_FILES = { 'components/ui/button.tsx': BUTTON, 'components/ui/card.tsx': CARD, 'components/ui/table.tsx': TABLE };
  const writePort = (root, runId, files) => writeFiles(path.join(root, '.vitrina', 'runs', runId, 'ledger', 'port'), files);
  const PIPELINE = 'app/(app)/jobs/[id]/pipeline/page.tsx';

  it("measures the project's components and lists every screen to lay out", () => {
    const { root } = project('shadcn-v4', { extra: { ...COMPONENT_FILES, 'app/(app)/settings/page.tsx': 'export default () => <form><Button className="h-9">Guardar</Button></form>;\n' } });
    const plan = planApply(root);
    assert.deepEqual(plan.sized, [{ file: 'app/(app)/settings/page.tsx', line: 1, component: 'Button', classes: ['h-9'] }]);
    assert.deepEqual(plan.components.map((c) => [c.kind, c.file, c.ported, c.findings.map((f) => f.check)]), [
      ['button', 'components/ui/button.tsx', false, ['Height', 'Padding', 'Depth', 'Focus', 'Hover', 'Motion']],
      ['card', 'components/ui/card.tsx', false, ['Padding', 'Radius', 'Depth']],
      ['table', 'components/ui/table.tsx', false, ['Height', 'Selection', 'Figures', 'Motion']],
    ]);
    assert.deepEqual(plan.port, { dir: '.vitrina/runs/001-explore/ledger/port', files: [] });
    const screens = plan.todo.filter((t) => t.startsWith('Lay out '));
    assert.equal(screens.length, 3);
    assert.match(screens[0], /^Lay out Candidate pipeline \(app\/\(app\)\/jobs\/\[id\]\/pipeline\/page\.tsx\) as its preview does, the Ledger board layout: A full-width stage strip on top.+\. Lead with its hero moment: The stage strip: .+\.$/);
    assert.deepEqual(plan.screens.map((s) => s.archetype), ['board', 'table', 'detail']);
    assert.ok(plan.screens[0].patterns.includes('stage-strip'));

    const doc = plan.files.find((f) => f.path === 'DESIGN.md').after;
    assert.match(doc, /\n## Components\n\nThe classes each of the project's components takes, on this project's names\./);
    assert.match(doc, /\n### Button\n\n- Base: `h-\(--control-h\) px-\(--control-px\) rounded-md text-base font-medium transition-colors duration-\(--duration-fast\) ease-out focus-visible:ring-2 focus-visible:ring-focus shadow-none`\n- Primary: `bg-primary text-primary-foreground hover:bg-accent-hover`\n/);
    assert.match(doc, /\n### Craft\n\nThe details that make the components Ledger's own:\n\n- \*\*Hairline grid:\*\*/);
    assert.match(doc, /\n## Screens\n\n.+\n\n\| Screen \| File \| Layout \| Hero moment \|\n\| --- \| --- \| --- \| --- \|\n\| Candidate pipeline \| `app\/\(app\)\/jobs\/\[id\]\/pipeline\/page\.tsx` \| A full-width stage strip on top/);
    assert.match(doc, /\n- \*\*Stage strip:\*\* A pipeline or funnel/);
  });

  it('leaves out a port file apply already wrote when the project has changed it since', () => {
    const { root, runId } = project('shadcn-v4', { extra: COMPONENT_FILES });
    writePort(root, runId, { 'components/ui/button.tsx': BUTTON_PORTED, 'components/ui/card.tsx': CARD_PORTED });
    stagePlan(root, planApply(root));
    writeStaged(root);

    // The project keeps building on the ported button; the card stays as apply wrote it.
    writeFileSync(path.join(root, 'components/ui/button.tsx'), `${BUTTON_PORTED}\nexport const ICON_GAP = 6\n`);
    const again = planApply(root);
    assert.deepEqual(again.files.map((f) => f.path), [], 'the button keeps its new export');
    assert.ok(again.todo.includes('.vitrina/runs/001-explore/ledger/port/components/ui/button.tsx is what apply wrote before, and the project has changed components/ui/button.tsx since, so it is left out. To port it again, copy the current file into the port and change it there.'));
    assert.deepEqual(again.components.filter((c) => c.kind === 'button').map((c) => [c.ported, c.findings.length]), [[false, 0]], 'measured as the project has it');

    // Ported again from the current file: staged like any port.
    writePort(root, runId, { 'components/ui/button.tsx': `${BUTTON_PORTED}\nexport const ICON_GAP = 8\n` });
    assert.deepEqual(planApply(root).files.map((f) => f.path), ['components/ui/button.tsx']);
  });

  it('with no record, leaves out a port file older than the project file it would replace', () => {
    const { root, runId } = project('shadcn-v4', { extra: COMPONENT_FILES });
    writePort(root, runId, { 'components/ui/button.tsx': BUTTON_PORTED });
    stagePlan(root, planApply(root));
    writeStaged(root);
    // Applied before there was a record; the project then built on the button.
    rmSync(path.join(root, '.vitrina', 'applied.json'));
    const portFile = path.join(root, '.vitrina', 'runs', runId, 'ledger', 'port', 'components', 'ui', 'button.tsx');
    const old = new Date(Date.now() - 86400000);
    utimesSync(portFile, old, old);
    writeFileSync(path.join(root, 'components/ui/button.tsx'), `${BUTTON_PORTED}\nexport const ICON_GAP = 6\n`);
    const again = planApply(root);
    assert.deepEqual(again.files.map((f) => f.path), []);
    assert.ok(again.todo.includes('.vitrina/runs/001-explore/ledger/port/components/ui/button.tsx is older than components/ui/button.tsx, which the project has changed since this direction was last applied (before .vitrina/applied.json kept a record), so it is left out. To port it again, copy the current file into the port and change it there.'));
    // A port file written after the project's (the component pass just ran) is staged.
    writePort(root, runId, { 'components/ui/button.tsx': `${BUTTON_PORTED}\nexport const ICON_GAP = 8\n` });
    assert.deepEqual(planApply(root).files.map((f) => f.path), ['components/ui/button.tsx']);
  });

  it('keeps leaving out a port file from before the last write that apply did not write, once the project changes it', () => {
    const { root, runId } = project('shadcn-v4', { extra: COMPONENT_FILES });
    writePort(root, runId, { 'components/ui/button.tsx': BUTTON_PORTED });
    // The project already has the ported button, so the write records the stylesheet and DESIGN.md only.
    writeFileSync(path.join(root, 'components/ui/button.tsx'), BUTTON_PORTED);
    stagePlan(root, planApply(root));
    const written = writeStaged(root);
    assert.ok(!written.includes('components/ui/button.tsx') && written.length > 0);
    const portFile = path.join(root, '.vitrina', 'runs', runId, 'ledger', 'port', 'components', 'ui', 'button.tsx');
    const old = new Date(Date.now() - 86400000);
    utimesSync(portFile, old, old);
    const recorded = new Date(Date.now() - 3600000);
    utimesSync(path.join(root, '.vitrina', 'applied.json'), recorded, recorded);

    writeFileSync(path.join(root, 'components/ui/button.tsx'), `${BUTTON_PORTED}\nexport const ICON_GAP = 6\n`);
    const again = planApply(root);
    assert.deepEqual(again.files.map((f) => f.path), [], 'the button keeps its new export');
    assert.ok(again.todo.includes('.vitrina/runs/001-explore/ledger/port/components/ui/button.tsx was in the port when apply last wrote and was not written then, and components/ui/button.tsx differs from it now, so it is left out. To port it again, copy the current file into the port and change it there.'));
    // Ported again after that write: staged like any port.
    writePort(root, runId, { 'components/ui/button.tsx': `${BUTTON_PORTED}\nexport const ICON_GAP = 8\n` });
    assert.deepEqual(planApply(root).files.map((f) => f.path), ['components/ui/button.tsx']);
  });

  it('stages the port with the tokens: component variants change, and the diff shows every change before it is written', () => {
    const { root, runId } = project('shadcn-v4', { extra: COMPONENT_FILES });
    writePort(root, runId, { 'components/ui/button.tsx': BUTTON_PORTED, 'components/ui/card.tsx': CARD_PORTED, 'components/stage-strip.tsx': STAGE_STRIP });
    const plan = planApply(root);
    assert.deepEqual(plan.files.map((f) => [f.path, f.kind, Boolean(f.port)]), [
      ['app/globals.css', 'edit', false],
      ['DESIGN.md', 'create', false],
      ['components/stage-strip.tsx', 'create', true],
      ['components/ui/button.tsx', 'edit', true],
      ['components/ui/card.tsx', 'edit', true],
    ]);
    const diff = (p) => plan.files.find((f) => f.path === p).diff.text;
    assert.match(diff('app/globals.css'), /^\+ {2}--primary: oklch\(/m);
    assert.match(diff('components/ui/button.tsx'), /^- {8}default: "h-9 px-4 py-2 has-\[>svg\]:px-3",$/m);
    assert.match(diff('components/ui/button.tsx'), /^\+ {8}default: "h-\(--control-h\) px-\(--control-px\) has-\[>svg\]:px-2",$/m);
    assert.match(diff('components/ui/button.tsx'), /^\+ {8}default: "bg-primary text-primary-foreground hover:bg-accent-hover",$/m);
    assert.match(diff('components/ui/card.tsx'), /^\+.*rounded-lg bg-surface py-\(--pad-card\) text-foreground shadow-1/m);
    assert.match(diff('components/stage-strip.tsx'), /^--- \/dev\/null\n\+\+\+ b\/components\/stage-strip\.tsx/);
    assert.deepEqual(plan.components.map((c) => [c.kind, c.ported, c.findings.length]), [['button', true, 0], ['card', true, 0], ['table', false, 4]]);
    assert.deepEqual(plan.port.files, [
      { path: 'components/stage-strip.tsx', kind: 'create', hardcoded: null },
      { path: 'components/ui/button.tsx', kind: 'edit', hardcoded: null },
      { path: 'components/ui/card.tsx', kind: 'edit', hardcoded: null },
    ]);
    assert.equal(read(root, 'components/ui/button.tsx'), BUTTON, 'planning writes nothing');

    stagePlan(root, plan);
    assert.deepEqual(writeStaged(root), plan.files.map((f) => f.path));
    assert.equal(read(root, 'components/ui/button.tsx'), BUTTON_PORTED);
    assert.equal(read(root, 'components/stage-strip.tsx'), STAGE_STRIP);
    assert.deepEqual(planApply(root).files, [], 'the port is in the project now');
  });

  it("drops a screen from the to-do once the port lays it out, and measures the port's hard-coded values", () => {
    const { root, runId } = project('shadcn-v4');
    writePort(root, runId, { [PIPELINE]: 'export default function Page() {\n  return <main className="bg-[#fafafa]" />;\n}\n' });
    const plan = planApply(root);
    const screens = plan.todo.filter((t) => t.startsWith('Lay out '));
    assert.equal(screens.length, 2);
    assert.ok(!screens.some((t) => t.includes('Candidate pipeline')));
    assert.deepEqual(plan.port.files, [{ path: PIPELINE, kind: 'create', hardcoded: { file: PIPELINE, count: 2, kinds: { color: 1, palette: 0, arbitrary: 1 }, lines: [2] } }]);
  });

  it('refuses a port that would replace a file apply writes', () => {
    const { root, runId } = project('shadcn-v4');
    writePort(root, runId, { 'DESIGN.md': '# Ours\n' });
    assert.throws(() => planApply(root), /\.vitrina\/runs\/001-explore\/ledger\/port\/DESIGN\.md would replace a file apply writes itself/);
  });

  it('writes component recipes as CSS where the project has no Tailwind', () => {
    const { root } = project('css', { extra: { 'src/components/button.jsx': 'export const Button = () => <button className="btn" />;\n' } });
    const plan = planApply(root);
    assert.deepEqual(plan.components.map((c) => [c.kind, c.findings]), [['button', []]]);
    assert.match(plan.files.find((f) => f.path === 'DESIGN.md').after, /\n- Base: `height: var\(--control-h\); padding-inline: var\(--control-px\);/);
  });
});

describe('command line', () => {
  const run = (args, cwd) => spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' });

  it('prints the components to port and where', () => {
    const { root } = project('shadcn-v4', { extra: { 'components/ui/button.tsx': BUTTON } });
    const r = run([], root);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /\nComponents, measured against the direction:\n {2}button {3}components\/ui\/button\.tsx {2}6 to change\n {4}- Height: controls are 32 px \(control-h\); the default size is 36 px \(h-9\) → h-\(--control-h\)\n/);
    assert.match(r.stdout, /\nComponent pass: write each component that changes and each screen's hero moment in \.vitrina\/runs\/001-explore\/ledger\/port\/, at its path in the project \(reference\/apply\.md\), then run apply again\.\n/);
    assert.match(r.stdout, /\n {2}- Lay out Candidate pipeline /);
    const json = JSON.parse(run(['--json'], root).stdout);
    assert.equal(json.components[0].findings[0].check, 'Height');
    assert.equal(json.port.dir, '.vitrina/runs/001-explore/ledger/port');
    assert.equal(json.screens.length, 3);
  });

  it('prints the diff and stages, then writes with --write', () => {
    const { root } = project('tailwind-v4', { extra: { 'src/Badge.tsx': 'export const B = () => <b className="bg-blue-500" />;\n' } });
    let r = run([], root);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^Applying A · Ledger from 001-explore\.\nFormat: tailwind-v4, in src\/app\.css\.\nOnto the project's names: --color-accent → --color-primary\./);
    assert.match(r.stdout, /\n {2}edit {3}src\/app\.css {2}\+\d+ -2\n {2}create DESIGN\.md {2}\+\d+ -0\n/);
    assert.match(r.stdout, /\n--- a\/src\/app\.css\n\+\+\+ b\/src\/app\.css\n@@ /);
    assert.match(r.stdout, /Hard-coded values that bypass the tokens: 1 in 1 file\.\n {2}src\/Badge\.tsx {2}1 \(palette 1\) lines 1/);
    assert.match(r.stdout, /Show the diff to the user; once they confirm, run again with --write\.$/m);
    assert.ok(!existsSync(path.join(root, 'DESIGN.md')));
    r = run(['--write'], root);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout.trim(), 'Wrote src/app.css, DESIGN.md.');
    assert.match(read(root, 'src/app.css'), /--color-primary: #[0-9a-f]{6};/);
    r = run([], root);
    assert.match(r.stdout, /Nothing to change: the project already matches this direction\./);
  });

  it('takes a name map and prints JSON', () => {
    const { root } = project('css');
    writeJson({ '--color-bg': '--bg', '--color-surface': null }, root, 'map.json');
    const r = run(['--map', 'map.json', '--json'], root);
    assert.equal(r.status, 0, r.stderr);
    const out = JSON.parse(r.stdout);
    assert.deepEqual(out.mapping.slice(0, 2), [['--color-bg', '--bg'], ['--color-accent', '--color-primary']]);
    assert.equal(out.target.format, 'css');
    assert.ok(!out.files[0].diff.includes('--color-surface:'));
    assert.equal(out.staged, '.vitrina/apply');
  });

  it('refuses bad options and an empty stage', () => {
    const { root } = project('none');
    let r = run(['--format', 'scss'], root);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /--format is one of tailwind-v4, tailwind-v3, shadcn, css, json\nUsage/);
    r = run(['--write'], root);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /Nothing is staged: run apply without --write first and show the diff\./);
    r = run(['--map', 'missing.json'], root);
    assert.match(r.stderr, /missing\.json is not a JSON object/);
  });
});
