import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { SUMMARY_MAX, areasOf, checkBrief, classifyRoute, productTags, readmeFacts, routeFromFile, scan, walk } from '../skills/vitrina/scripts/discover.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const script = path.join(repoRoot, 'skills', 'vitrina', 'scripts', 'discover.mjs');

let sandbox;
let counter = 0;
before(() => { sandbox = mkdtempSync(path.join(os.tmpdir(), 'vitrina-discover-')); });
after(() => rmSync(sandbox, { recursive: true, force: true }));

function project(files) {
  const dir = path.join(sandbox, String(++counter));
  for (const [rel, content] of Object.entries(files)) {
    const file = path.join(dir, rel);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, typeof content === 'string' ? content : JSON.stringify(content));
  }
  return dir;
}

const page = (lines) => `export default function Page() {\n${'  // content\n'.repeat(lines)}  return null;\n}\n`;
const routeOf = (facts, route) => facts.routes.find((r) => r.route === route);

describe('scan: Next.js app router, Tailwind v4, shadcn', () => {
  let facts;
  before(() => {
    facts = scan(project({
      'package.json': {
        name: 'reclutia', description: 'Applicant tracking for hiring teams',
        dependencies: { next: '15.1.0', react: '19.0.0', 'next-intl': '^3.0.0', 'lucide-react': '^0.460.0', '@radix-ui/react-dialog': '^1.1.0', 'next-themes': '^0.4.0' },
        devDependencies: { tailwindcss: '^4.0.0', 'eslint-plugin-jsx-a11y': '^6.10.0' },
      },
      'components.json': { style: 'new-york', tailwind: { css: 'app/globals.css', baseColor: 'zinc', cssVariables: true } },
      'app/globals.css': [
        '@import "tailwindcss";',
        '@custom-variant dark (&:is(.dark *));',
        '@theme inline { --color-primary: var(--primary); --font-sans: "Geist", sans-serif; }',
        ':root { --primary: oklch(0.55 0.2 262); --primary-foreground: oklch(0.98 0 0); --radius: 0.5rem; }',
        '.dark { --primary: oklch(0.7 0.15 262); }',
        '@media (prefers-reduced-motion: reduce) { * { animation: none; } }',
      ].join('\n'),
      'app/layout.tsx': "import { Inter, Roboto_Mono } from 'next/font/google';\nexport default function L({ children }) { return <html lang=\"es\"><body>{children}</body></html>; }\n",
      'app/page.tsx': page(2),
      'app/(app)/dashboard/page.tsx': page(80),
      'app/(app)/jobs/page.tsx': page(40),
      'app/(app)/jobs/[id]/page.tsx': page(60),
      'app/(app)/jobs/new/page.tsx': page(30),
      'app/(auth)/login/page.tsx': page(120),
      'app/_internal/page.tsx': page(5),
      'app/components/somepage.tsx': page(5),
      'app/api/jobs/route.ts': 'export async function GET() {}\n',
      'i18n/routing.ts': "export const routing = defineRouting({ locales: ['es', 'en'], defaultLocale: 'es' });\n",
      'messages/es.json': { nav: { jobs: 'Vacantes' } },
      'messages/en.json': { nav: { jobs: 'Jobs' } },
      'prisma/schema.prisma': 'model Candidate {\n  id String @id\n  name String\n  stage Stage\n  applications Application[]\n}\n\nmodel Job {\n  id String @id\n  title String\n}\n',
      'prisma/seed.ts': "await db.candidate.create({ data: { name: 'Mariana Robles' } });\n",
      '.env': "DATABASE_URL=postgres://secret\ndefaultLocale: 'fr'\n",
      'node_modules/next/package.json': { name: 'next' },
      'public/logo.svg': '<svg/>',
      'public/manifest.json': { theme_color: '#1d4ed8' },
      '.gitignore': 'node_modules\n.vitrina/\n',
      'README.md': '# Reclutia\n\nApplicant tracking for small hiring teams: post jobs, move candidates through stages and schedule interviews.\n',
    }));
  });

  it('detects the stack', () => {
    assert.equal(facts.stack.framework, 'next');
    assert.equal(facts.stack.frameworkVersion, '15.1.0');
    assert.equal(facts.stack.tailwind.major, 4);
    assert.equal(facts.stack.tailwind.css, 'app/globals.css');
    assert.ok(facts.stack.styling.includes('tailwind-v4'));
    assert.equal(facts.stack.shadcn.style, 'new-york');
    assert.deepEqual(facts.stack.componentLibraries, ['shadcn', 'radix']);
    assert.deepEqual(facts.stack.icons, ['lucide']);
    assert.equal(facts.stack.darkMode, 'class');
  });

  it('reads tokens and fonts', () => {
    assert.equal(facts.tokens.format, 'tailwind-v4-theme');
    const primary = facts.tokens.items.filter((t) => t.name === '--primary');
    assert.deepEqual(primary.map((t) => t.scope).sort(), ['dark', 'root']);
    const families = facts.fonts.map((f) => f.family);
    for (const family of ['Inter', 'Roboto Mono', 'Geist']) assert.ok(families.includes(family), family);
  });

  it('maps app router files to routes and ranks them', () => {
    const routes = facts.routes.map((r) => r.route).sort();
    assert.deepEqual(routes, ['/', '/dashboard', '/jobs', '/jobs/[id]', '/jobs/new', '/login']);
    assert.equal(facts.routes[0].route, '/dashboard');
    assert.equal(routeOf(facts, '/jobs/[id]').kind, 'detail');
    assert.equal(routeOf(facts, '/jobs/new').kind, 'form');
    assert.equal(routeOf(facts, '/login').kind, 'auth');
    assert.ok(routeOf(facts, '/login').score < 0, 'auth pages rank low even when large');
  });

  it('finds models, content sources and the locale', () => {
    const candidate = facts.models.find((m) => m.name === 'Candidate');
    assert.equal(candidate.source, 'prisma');
    assert.ok(candidate.fields.includes('stage: Stage'));
    assert.ok(facts.models.some((m) => m.name === 'Job'));
    const kinds = Object.fromEntries(facts.content.sources.map((s) => [s.file, s.kind]));
    assert.equal(kinds['prisma/seed.ts'], 'fixture');
    assert.equal(kinds['messages/es.json'], 'i18n');
    assert.equal(facts.locale.primary, 'es');
    assert.deepEqual(facts.locale.available, ['en', 'es']);
  });

  it('reports brand, accessibility and workspace signals', () => {
    assert.ok(facts.brand.colors.some((c) => c.name === '--primary' && c.value === 'oklch(0.55 0.2 262)'));
    assert.ok(!facts.brand.colors.some((c) => c.name === '--primary-foreground'));
    assert.deepEqual(facts.brand.themeColor, { value: '#1d4ed8', source: 'public/manifest.json' });
    assert.deepEqual(facts.brand.logos, ['public/logo.svg']);
    assert.ok(facts.accessibility.signals.some((s) => s.includes('eslint-plugin-jsx-a11y')));
    assert.ok(facts.accessibility.signals.some((s) => s.includes('prefers-reduced-motion')));
    assert.equal(facts.vitrina.ignored, true);
    assert.match(facts.project.readme.summary, /^Applicant tracking for small hiring teams/);
  });

  it('never reads secrets or dependencies', () => {
    assert.ok(!facts.locale.candidates.some((c) => c.locale === 'fr'), '.env must not be read');
    assert.ok(!JSON.stringify(facts).includes('postgres://secret'));
    const { files } = walk(facts.root);
    assert.ok(!files.some((f) => f.rel === '.env' || f.rel.startsWith('node_modules/')));
  });
});

describe('scan: Vite React SPA, Tailwind v3, code routes', () => {
  let facts;
  before(() => {
    facts = scan(project({
      'package.json': { dependencies: { react: '^18.3.1', 'react-router-dom': '^6.26.0', i18next: '^23.0.0', '@heroicons/react': '^2.1.0' }, devDependencies: { tailwindcss: '^3.4.1' } },
      'tailwind.config.js': "module.exports = { darkMode: 'class', theme: { extend: { colors: { brand: '#0f766e', ink: { 900: '#111111' } }, fontFamily: { sans: ['Manrope', 'sans-serif'] } } } };\n",
      'src/index.css': '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n',
      'src/main.tsx': "const router = createBrowserRouter([\n  { path: '/', element: <Home /> },\n  { path: '/orders', element: <Orders /> },\n  { path: '/orders/:orderId', element: <Order /> },\n  { path: 'settings', element: <Settings /> },\n  { path: '*', element: <NotFound /> },\n]);\n",
      'src/i18n.ts': "i18n.init({ lng: 'pt-BR', fallbackLng: 'en' });\n",
      'src/locales/pt-BR/common.json': { orders: 'Pedidos' },
      'src/mocks/orders.json': [{ id: 'PED-1042', customer: 'Lívia Andrade' }],
      'index.html': '<!doctype html><html lang="pt-BR"><head><link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600&display=swap" rel="stylesheet"></head></html>',
    }));
  });

  it('detects React with Tailwind v3 and its config tokens', () => {
    assert.equal(facts.stack.framework, 'react');
    assert.equal(facts.stack.tailwind.major, 3);
    assert.equal(facts.stack.tailwind.config, 'tailwind.config.js');
    assert.equal(facts.tokens.format, 'tailwind-v3-config');
    assert.ok(facts.tokens.items.some((t) => t.name === 'brand' && t.value === '#0f766e'));
    assert.equal(facts.stack.darkMode, 'class');
    assert.deepEqual(facts.stack.icons, ['heroicons']);
  });

  it('reads routes from router code', () => {
    assert.deepEqual(facts.routes.map((r) => r.route).sort(), ['/', '/orders', '/orders/:orderId', '/settings']);
    assert.equal(routeOf(facts, '/orders/:orderId').kind, 'detail');
    assert.equal(routeOf(facts, '/orders').kind, 'list');
    assert.equal(routeOf(facts, '/settings').kind, 'settings');
  });

  it('finds fonts, the locale and mock data', () => {
    const sources = facts.fonts.filter((f) => f.family === 'Manrope').map((f) => f.source).sort();
    assert.deepEqual(sources, ['google-fonts', 'tailwind-config']);
    assert.equal(facts.locale.primary, 'pt-BR');
    assert.ok(facts.locale.available.includes('pt-BR'));
    assert.ok(facts.content.sources.some((s) => s.file === 'src/mocks/orders.json' && s.kind === 'fixture'));
  });
});

describe('routeFromFile across frameworks', () => {
  const cases = [
    ['sveltekit', 'src/routes/+page.svelte', '/'],
    ['sveltekit', 'src/routes/(app)/invoices/[id]/+page.svelte', '/invoices/[id]'],
    ['sveltekit', 'src/routes/+layout.svelte', null],
    ['nuxt', 'pages/index.vue', '/'],
    ['nuxt', 'pages/patients/[id].vue', '/patients/[id]'],
    ['nuxt', 'app/pages/patients/index.vue', '/patients'],
    ['astro', 'src/pages/blog/index.astro', '/blog'],
    ['astro', 'src/pages/api/feed.ts', null],
    ['remix', 'app/routes/_index.tsx', '/'],
    ['remix', 'app/routes/jobs.$id.tsx', '/jobs/:id'],
    ['remix', 'app/routes/_auth.login.tsx', '/login'],
    ['remix', 'app/routes/jobs.$id/route.tsx', '/jobs/:id'],
    ['next', 'pages/index.tsx', '/'],
    ['next', 'pages/_app.tsx', null],
    ['next', 'pages/api/hello.ts', null],
    ['next', 'src/app/(marketing)/@modal/pricing/page.mdx', '/pricing'],
    ['next', 'app/components/somepage.tsx', null],
    ['solid-start', 'src/routes/(shop)/products/[slug].tsx', '/products/[slug]'],
    ['html', 'legal/privacy.html', '/legal/privacy'],
    ['html', 'index.html', '/'],
  ];
  for (const [framework, file, expected] of cases) {
    it(`${framework}: ${file} → ${expected}`, () => assert.equal(routeFromFile(file, framework), expected));
  }
});

describe('scan: plain HTML site', () => {
  it('treats html files as routes', () => {
    const facts = scan(project({ 'index.html': '<html lang="en"></html>', 'about.html': '<html></html>', 'legal/privacy.html': '<html></html>' }));
    assert.equal(facts.stack.framework, 'html');
    assert.deepEqual(facts.routes.map((r) => r.route).sort(), ['/', '/about', '/legal/privacy']);
    assert.equal(routeOf(facts, '/legal/privacy').kind, 'legal');
    assert.equal(facts.locale.primary, 'en');
  });
});

describe('scan: workspaces', () => {
  it('lists workspace apps with their frameworks', () => {
    const facts = scan(project({
      'package.json': { name: 'mono', workspaces: ['apps/*'] },
      'apps/web/package.json': { name: '@mono/web', dependencies: { next: '15.0.0' } },
      'apps/admin/package.json': { name: '@mono/admin', dependencies: { vue: '3.5.0' } },
    }));
    const byName = Object.fromEntries(facts.workspaces.map((w) => [w.name, w.framework]));
    assert.deepEqual(byName, { '@mono/web': 'next', '@mono/admin': 'vue' });
  });
});

describe('scan: a nested object route config', () => {
  it('joins child paths to their parents and ranks each route by its own page file', () => {
    const facts = scan(project({
      'package.json': { name: 'ats', dependencies: { react: '19.0.0', 'react-router': '7.0.0' } },
      'src/router.tsx': "import { createBrowserRouter } from \"react-router\"\nimport { lazy } from \"react\"\nimport { AppShell } from \"@/components/app-shell\"\nimport { HomePage } from \"@/pages/home-page\"\nimport JobsPage from \"./pages/jobs-page\"\nimport { JobCandidatesPage, ProfileSheet as Sheet } from \"@/pages/job-candidates-page\"\nimport { CareersLayout } from \"@/components/careers-layout\"\nconst CareersPage = lazy(() => import(\"./pages/careers-page\"))\n\nexport const router = createBrowserRouter([\n  {\n    element: <AppShell />,\n    children: [\n      { index: true, element: <HomePage /> },\n      // \"jobs\" { braces } in a comment do not count\n      { path: \"jobs\", element: <JobsPage /> },\n      { path: \"jobs/:jobId/candidates\", element: <JobCandidatesPage />, children: [{ path: \":applicationId\", element: <Sheet /> }] },\n      { path: \"reports\", lazy: () => import(\"./pages/reports-page\") },\n    ],\n  },\n  {\n    path: \"careers/:slug\",\n    element: <CareersLayout />,\n    children: [\n      { index: true, element: <CareersPage /> },\n      { path: \"privacy\", element: <p style={{ margin: 0 }}>Aviso de privacidad</p> },\n      { path: \"/login\", element: <p>Entrar</p> },\n    ],\n  },\n  { path: \"*\", element: <p>No encontrado</p> },\n])",
      'src/pages/home-page.tsx': 'export const HomePage = () => null\n',
      'src/pages/jobs-page.tsx': `export default function JobsPage() {\n${'  // table\n'.repeat(300)}}\n`,
      'src/pages/job-candidates-page.tsx': 'export const JobCandidatesPage = () => null\nexport const ProfileSheet = () => null\n',
      'src/pages/careers-page.tsx': 'export default function CareersPage() { return null }\n',
      'src/pages/reports-page/index.tsx': 'export const Component = () => null\n',
      'src/components/app-shell.tsx': 'export const AppShell = () => null\n',
      'src/components/careers-layout.tsx': 'export const CareersLayout = () => null\n',
    }));
    const byRoute = Object.fromEntries(facts.routes.map((r) => [r.route, r.file]));
    assert.deepEqual(byRoute, {
      '/': 'src/pages/home-page.tsx',
      '/jobs': 'src/pages/jobs-page.tsx',
      '/jobs/:jobId/candidates': 'src/pages/job-candidates-page.tsx',
      '/jobs/:jobId/candidates/:applicationId': 'src/pages/job-candidates-page.tsx',
      '/reports': 'src/pages/reports-page/index.tsx',
      '/careers/:slug': 'src/pages/careers-page.tsx',
      '/careers/:slug/privacy': 'src/router.tsx',
      '/login': 'src/router.tsx',
    });
    assert.equal(facts.routes.find((r) => r.route === '/jobs').score, facts.routes.find((r) => r.route === '/reports').score + 1, 'the big page ranks higher');
    assert.deepEqual(facts.areas, ['/jobs', '/reports', '/']);
  });
});

describe('scan: an app folder beside a backend', () => {
  const files = {
    '.git/HEAD': 'ref: refs/heads/main\n',
    'README.md': '# Terna\n\nApplicant tracking for small hiring teams.\n',
    'docs/index.html': '<html lang="en"><body>Docs</body></html>',
    'backend/core/models.py': 'from django.db import models\n\nclass TenantModel(models.Model):\n    class Meta:\n        abstract = True\n',
    'backend/jobs/models.py': 'from django.db import models\nfrom core.models import TenantModel\n\nclass StageKind(models.TextChoices):\n    APPLIED = "applied"\n\nclass JobManager(models.Manager):\n    pass\n\nclass Job(TenantModel):\n    title = models.CharField(max_length=200)\n',
    'backend/accounts/models.py': 'from django.contrib.auth.models import AbstractBaseUser\n\nclass User(AbstractBaseUser):\n    pass\n',
    'frontend/package.json': { name: 'terna-frontend', dependencies: { react: '19.0.0', i18next: '^24.0.0' } },
    'frontend/index.html': '<!doctype html>\n<html lang="en" class="dark"><body><div id="root"></div></body></html>\n',
    'frontend/src/i18n/index.ts': 'export const LANGUAGES = ["es", "en"] as const\ni18n.init({ supportedLngs: LANGUAGES, fallbackLng: "en" })\n',
    'frontend/src/i18n/locales/es.ts': 'export const es = { jobs: "Vacantes" }\n',
    'frontend/src/i18n/locales/en.ts': 'export const en = { jobs: "Jobs" }\n',
    'frontend/src/lib/format.ts': 'export const regional = (language: string) => (language.startsWith("es") ? "es-MX" : language)\n',
    'frontend/playwright.config.ts': "export default { use: { locale: 'en-US' } }\n",
  };
  let repo;
  before(() => { repo = project(files); });

  it('lists the app folder when the repository root has no package.json', () => {
    const facts = scan(repo);
    assert.deepEqual(facts.workspaces, [{ path: 'frontend', name: 'terna-frontend', framework: 'react', app: true }]);
  });

  it('reads the locale from the i18n setup and its regional format, not the template or the fallback', () => {
    const facts = scan(path.join(repo, 'frontend'));
    assert.equal(facts.locale.primary, 'es-MX');
    assert.deepEqual(facts.locale.available, ['en', 'es']);
    assert.ok(!facts.locale.candidates.some((c) => c.locale === 'en-US'), 'test config is not the app');
  });

  it("reports the repository's models outside the app, marked as such", () => {
    const facts = scan(path.join(repo, 'frontend'));
    const job = facts.models.find((m) => m.name === 'Job');
    assert.deepEqual(job, { name: 'Job', source: 'django', file: '../backend/jobs/models.py', outside: true });
    assert.ok(facts.models.some((m) => m.name === 'User' && m.outside));
    assert.ok(!facts.models.some((m) => ['StageKind', 'JobManager'].includes(m.name)), 'choices and managers are not models');
  });
});

describe('scan: locale from the copy', () => {
  it('lets plain Spanish copy outweigh a template html lang', () => {
    const line = '<p>Revisa las postulaciones del equipo que llegaron por correo, con sus notas y una fecha para la entrevista.</p>\n';
    const facts = scan(project({
      'index.html': `<html lang="en"><body>\n${line.repeat(4)}</body></html>`,
      'about.html': `<html lang="en"><body>\n${line.repeat(2)}</body></html>`,
    }));
    assert.equal(facts.locale.primary, 'es');
    assert.ok(facts.locale.candidates.some((c) => c.signal === 'copy' && c.locale === 'es'));
  });
});

describe('scan: Fontsource imports', () => {
  it('finds Fontsource packages imported from a stylesheet or a module, without them in package.json', () => {
    const facts = scan(project({
      'package.json': { name: 'ats', dependencies: { vite: '6.0.0' } },
      'src/index.css': '@import "tailwindcss";\n@import "@fontsource-variable/geist-mono";\n@import url("@fontsource/ibm-plex-sans/500.css");\n',
      'src/main.tsx': "import '@fontsource/fraunces';\nimport App from './App';\n",
    }));
    const found = facts.fonts.filter((f) => f.source.startsWith('@fontsource')).map((f) => [f.family, f.source]);
    assert.deepEqual(found, [['Geist Mono', '@fontsource-variable/geist-mono'], ['IBM Plex Sans', '@fontsource/ibm-plex-sans'], ['Fraunces', '@fontsource/fraunces']]);
  });
});

describe('scan: test code', () => {
  it('ignores config inside tests but keeps their fixtures and real routes named test', () => {
    const facts = scan(project({
      'package.json': { name: 'shop', dependencies: { next: '15.1.0' } },
      'app/layout.tsx': 'export default function Root({ children }) { return <html lang="es">{children}</html>; }\n',
      'app/page.tsx': page(10),
      'app/test/page.tsx': page(10),
      'tests/setup.test.ts': "import { Inter } from 'next/font/google';\nexport const config = { defaultLocale: 'fr' };\n",
      'src/__tests__/theme.ts': "export const fonts = { sans: ['Manrope'] }; const lng = { lng: 'de' };\n",
      'e2e/fixtures/theme.css': ':root { --color-primary: oklch(0.6 0.2 30); }\n',
      'components/cart.spec.tsx': "import { Lora } from 'next/font/google';\n",
      'tests/fixtures/orders.json': [{ id: 'A-1042', total: 1290 }],
      'tests/fixtures/locales/fr.json': { title: 'Panier' },
    }));
    assert.deepEqual(facts.fonts, []);
    assert.equal(facts.tokens.items.length, 0);
    assert.equal(facts.locale.primary, 'es');
    assert.ok(!facts.locale.candidates.some((c) => c.locale !== 'es'));
    assert.deepEqual(facts.locale.available, []);
    assert.ok(routeOf(facts, '/test'));
    assert.ok(facts.content.sources.some((s) => s.file === 'tests/fixtures/orders.json' && s.kind === 'fixture'));
    assert.equal(facts.stats.testFiles, 6);
  });
});

describe('README', () => {
  const readme = [
    '# Terna',
    '',
    '[![CI](https://example.org/badge.svg)](https://example.org/ci)',
    '',
    '**From 300 résumés to your shortlist, with evidence.**',
    '',
    'Terna is a multi-tenant applicant tracking system (ATS) built on one idea: every hiring decision should rest on evidence you can see. It screens résumés requirement by requirement.',
    '',
    '[Leer en español](README.es.md)',
    '',
    '> **Status:** all five phases have shipped.',
    '',
  ].join('\n');

  it('reads the summary past a one-line tagline, without emphasis, links or quotes', () => {
    const { title, summary } = readmeFacts(readme);
    assert.equal(title, 'Terna');
    assert.match(summary, /^From 300 résumés to your shortlist, with evidence\. Terna is a multi-tenant applicant tracking system \(ATS\)/);
    assert.doesNotMatch(summary, /\*|Leer en español|Status/);
    assert.ok(summary.length <= SUMMARY_MAX);
  });

  it('keeps a single long paragraph as it is', () => {
    const text = '# Ledgerly\n\nInvoicing for freelancers: send invoices, chase late payments and see what each client owes, in one list.\n';
    assert.equal(readmeFacts(text).summary, 'Invoicing for freelancers: send invoices, chase late payments and see what each client owes, in one list.');
  });

  it('reads the repository README from an app folder that has none, and the sector with it', () => {
    const repo = project({ 'README.md': readme, 'frontend/package.json': { name: 'terna-frontend', dependencies: { react: '19.0.0' } } });
    mkdirSync(path.join(repo, '.git'));
    const facts = scan(path.join(repo, 'frontend'));
    assert.equal(facts.project.readme.file, '../README.md');
    assert.equal(facts.project.readme.title, 'Terna');
    assert.match(facts.project.readme.summary, /applicant tracking system/);
    assert.equal(facts.sector.id, 'hr-recruiting');
    assert.ok(facts.sector.evidence.includes('readme summary: applicant'), facts.sector.evidence.join(', '));
  });

  it('never reads a parent README outside a git repository, nor above its top', () => {
    const loose = project({ 'README.md': readme, 'frontend/package.json': { name: 'web' } });
    assert.equal(scan(path.join(loose, 'frontend')).project.readme, null);
    const outer = project({ 'README.md': readme, 'repo/frontend/package.json': { name: 'web' } });
    mkdirSync(path.join(outer, 'repo', '.git'));
    assert.equal(scan(path.join(outer, 'repo', 'frontend')).project.readme, null, 'the README sits above the repository');
  });
});

describe('classifyRoute', () => {
  const cases = { '/': 'home', '/dashboard': 'dashboard', '/sign-in': 'auth', '/auth/callback': 'auth', '/terms': 'legal', '/404': 'error', '/settings/billing': 'settings', '/invoices': 'list', '/invoices/[id]': 'detail', '/jobs/:id': 'detail', '/jobs/$id': 'detail', '/invoices/new': 'form', '/about': 'page', '/check-email': 'auth', '/invitations/accept': 'auth' };
  for (const [route, kind] of Object.entries(cases)) it(`${route} is ${kind}`, () => assert.equal(classifyRoute(route), kind));
});

describe('areasOf', () => {
  it('lists the first fixed segment of each in-app page, leaving out auth, legal and public links', () => {
    const routes = ['/jobs', '/jobs/:jobId', '/jobs/new', '/analytics', '/portal/:token', '/:applicationId', '/team', '/settings/emails', '/login', '/privacy', '/invitations/accept']
      .map((route) => ({ route, kind: classifyRoute(route) }));
    assert.deepEqual(areasOf(routes), ['/jobs', '/analytics', '/team', '/settings']);
  });
});

describe('checkBrief', () => {
  const discovery = readFileSync(path.join(repoRoot, 'skills', 'vitrina', 'reference', 'discovery.md'), 'utf8').replace(/\r\n/g, '\n');
  const example = JSON.parse(/```json\n([\s\S]*?)\n```/.exec(discovery)[1]);
  const variant = (change) => { const copy = structuredClone(example); change(copy); return checkBrief(copy); };

  it('reads the 12 product tags from directions.md', () => {
    const tags = productTags();
    assert.equal(tags.length, 12);
    assert.ok(tags.includes('b2b-saas') && tags.includes('public-service'));
  });

  it('accepts the example brief in discovery.md', () => {
    assert.deepEqual(checkBrief(example), []);
  });

  it('accepts a rejected look with the user\'s words', () => {
    assert.deepEqual(variant((b) => { b.rejected = { why: 'El grafito con naranja se ve viejo', accent: 'oklch(0.75 0.16 70)', fonts: ['Bricolage Grotesque'] }; }), []);
  });

  it('accepts a known archetype on a screen', () => {
    assert.deepEqual(variant((b) => { b.screens[0].archetype = 'board'; }), []);
  });

  const rejections = {
    'an unknown product tag': (b) => { b.product = ['saas']; },
    'four product tags': (b) => { b.product = ['b2b-saas', 'data-dense', 'analytics', 'consumer']; },
    'a single screen': (b) => { b.screens = b.screens.slice(0, 1); },
    'four screens': (b) => { b.screens = [...b.screens, ...b.screens].slice(0, 4).map((s, i) => ({ ...s, id: `s-${i}` })); },
    'a screen without regions': (b) => { b.screens[0].regions = []; },
    'repeated screen ids': (b) => { b.screens[1].id = b.screens[0].id; },
    'placeholder people': (b) => { Object.values(b.content.entities)[0][0].name = 'John Doe'; },
    'lorem ipsum strings': (b) => { b.content.strings = { title: 'Lorem ipsum dolor' }; },
    'junk values': (b) => { Object.values(b.content.entities)[0][0].name = 'test'; },
    'no records': (b) => { b.content.entities = {}; },
    'three questions': (b) => { b.questions = [{ q: 'a', a: 'b' }, { q: 'c', a: 'd' }, { q: 'e', a: 'f' }]; },
    'a malformed locale': (b) => { b.constraints.locale = 'Spanish'; },
    'an unreadable brand color': (b) => { b.constraints.brand.colors = [{ name: 'primary', value: 'blue-ish' }]; },
    'an unknown framework': (b) => { b.stack.framework = 'jquery'; },
    'an unknown archetype': (b) => { b.screens[0].archetype = 'kanban'; },
    'empty areas': (b) => { b.areas = []; },
    'a rejected look without the user\'s words': (b) => { b.rejected = { accent: '#f59e0b' }; },
    'a rejected accent that is not a color': (b) => { b.rejected = { why: 'muy naranja', accent: 'marigold' }; },
    'areas that are not names': (b) => { b.areas = ['Jobs', 3]; },
  };
  for (const [label, change] of Object.entries(rejections)) {
    it(`rejects ${label}`, () => assert.notDeepEqual(variant(change), []));
  }
});

describe('command line', () => {
  const run = (args, cwd = repoRoot) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', cwd });

  it('prints facts as JSON', () => {
    const dir = project({ 'package.json': { dependencies: { vue: '^3.5.0' } }, 'src/router.ts': "createRouter({ routes: [{ path: '/patients' }] })\n" });
    const result = run([dir]);
    assert.equal(result.status, 0, result.stderr);
    const facts = JSON.parse(result.stdout);
    assert.equal(facts.stack.framework, 'vue');
    assert.deepEqual(facts.routes.map((r) => r.route), ['/patients']);
  });

  it('checks a brief and sets the exit code', () => {
    const good = path.join(sandbox, 'good.json');
    const bad = path.join(sandbox, 'bad.json');
    const discovery = readFileSync(path.join(repoRoot, 'skills', 'vitrina', 'reference', 'discovery.md'), 'utf8').replace(/\r\n/g, '\n');
    writeFileSync(good, /```json\n([\s\S]*?)\n```/.exec(discovery)[1]);
    writeFileSync(bad, JSON.stringify({ version: 1 }));
    assert.equal(run(['--check', good]).status, 0);
    const failed = run(['--check', bad]);
    assert.equal(failed.status, 1);
    assert.match(failed.stdout, /error: "product" must list 1–3 tags/);
  });
});

describe('scan: the mode the app opens in', () => {
  const base = { 'package.json': { name: 'ats', dependencies: { vite: '6.0.0' } }, 'src/index.css': '@import "tailwindcss";\n@custom-variant dark (&:is(.dark *));\n' };
  const opensIn = (files) => scan(project({ ...base, ...files })).stack.defaultMode;

  it('reads the root element, a theme provider and the app\'s own constant', () => {
    assert.equal(opensIn({ 'index.html': '<!doctype html>\n<html lang="es" class="dark">\n<body></body>\n</html>\n' }), 'dark');
    assert.equal(opensIn({ 'app/layout.tsx': 'export default function Root({ children }) {\n  return <html lang="en" className={cn(inter.variable, "dark")}>{children}</html>\n}\n' }), 'dark');
    assert.equal(opensIn({ 'index.html': '<html data-theme="dark"></html>\n' }), 'dark');
    assert.equal(opensIn({ 'src/components/theme-provider.tsx': 'const DEFAULT_THEME: Theme = "dark"\n' }), 'dark');
    assert.equal(opensIn({ 'src/main.tsx': '<ThemeProvider attribute="class" defaultTheme="system" enableSystem>\n' }), 'system');
    assert.equal(opensIn({ 'src/App.svelte': '<ModeWatcher defaultMode="light" />\n' }), 'light');
    assert.equal(opensIn({ 'nuxt.config.ts': "export default defineNuxtConfig({ colorMode: { classSuffix: '', preference: 'dark' } })\n" }), 'dark');
  });

  it('lets a provider\'s default win over the root class, and says nothing when the code disagrees or is silent', () => {
    assert.equal(opensIn({ 'index.html': '<html class="dark"></html>\n', 'src/main.tsx': '<ThemeProvider defaultTheme="light">\n' }), 'light');
    assert.equal(opensIn({ 'src/a.tsx': 'const DEFAULT_THEME = "dark"\n', 'src/b.tsx': 'const DEFAULT_THEME = "light"\n' }), null);
    assert.equal(opensIn({ 'index.html': '<html lang="es"><body class="dark"></body></html>\n' }), null, 'only the root element counts');
    assert.equal(opensIn({ 'e2e/theme.spec.ts': 'const DEFAULT_THEME = "dark"\n' }), null, 'test code does not count');
    assert.equal(scan(project({ 'package.json': base['package.json'], 'index.html': '<html class="dark"></html>\n' })).stack.defaultMode, null, 'no dark mode at all');
  });
});
