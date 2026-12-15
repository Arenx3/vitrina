#!/usr/bin/env node
/**
 * Reads a frontend project and reports the facts a Vitrina brief needs:
 * sector, stack, styling, tokens, fonts, routes, models, content sources, locale,
 * brand signals and accessibility signals. It only reads files; judgment
 * (which screens matter, which content to use) stays with the agent.
 *
 * Usage:
 *   node scripts/discover.mjs [project-dir]           prints the facts as JSON
 *   node scripts/discover.mjs --check <brief.json>    validates a brief, exits 1 on errors
 *
 * Node 18+, no dependencies. Never reads .env files, keys or credentials.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const SKIP_DIRS = new Set([
  'node_modules', '.git', '.hg', '.svn', '.next', '.nuxt', '.svelte-kit', '.output', '.vercel', '.netlify', '.turbo',
  '.cache', '.parcel-cache', '.angular', '.expo', 'dist', 'build', 'out', 'coverage', 'vendor', 'storybook-static',
  'target', '__pycache__', '.venv', 'venv', 'tmp', '.vitrina', '.claude', '.agents', '.idea', '.vscode',
]);
const SECRET_FILE = /(^\.env(\..*)?$)|\.(pem|key|p12|pfx|crt|cer|keystore|jks|dump)$|(^|[-_.])(secrets?|credentials?|private[-_]?key)([-_.]|$)/i;
// Test code embeds fake config (fonts, locales, tokens) that must not read as project facts.
// `test/` and `tests/` count only at a package root, so a route such as app/test/page.tsx survives.
const TEST_FILE = /^((packages|apps)\/[^/]+\/)?tests?\/|(^|\/)(__tests__|e2e|cypress|playwright)\/|\.(test|spec|e2e|cy)\.[cm]?[jt]sx?$|(^|\/)(playwright|vitest|jest|cypress|karma)\.config\.[cm]?[jt]s$/;
const MAX_FILES = 20000;
const MAX_READ_BYTES = 1_000_000;

// ---------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------

const toPosix = (p) => p.split(path.sep).join('/');

/** Lists project files, skipping build output, dependencies, VCS folders, symlinks and secrets. */
export function walk(root, { skip = [] } = {}) {
  const files = [];
  const skipped = new Set(skip);
  const stack = [''];
  let truncated = false;
  while (stack.length) {
    const relDir = stack.pop();
    let entries;
    try {
      entries = readdirSync(path.join(root, relDir), { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      const rel = relDir ? `${relDir}/${entry.name}` : entry.name;
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name) && !skipped.has(toPosix(rel))) stack.push(rel);
        continue;
      }
      if (!entry.isFile() || SECRET_FILE.test(entry.name)) continue;
      if (files.length >= MAX_FILES) {
        truncated = true;
        continue;
      }
      let size = 0;
      try {
        size = statSync(path.join(root, rel)).size;
      } catch {
        continue;
      }
      files.push({ rel: toPosix(rel), size });
    }
  }
  files.sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0));
  return { files, truncated };
}

/** Per-scan cache: several detectors read the same source files. */
let textCache = new Map();

function readText(root, rel) {
  const key = `${root}\0${rel}`;
  if (textCache.has(key)) return textCache.get(key);
  let text = '';
  try {
    const abs = path.join(root, rel);
    if (statSync(abs).size <= MAX_READ_BYTES) text = readFileSync(abs, 'utf8');
  } catch {
    // unreadable files count as empty
  }
  textCache.set(key, text);
  return text;
}

function readJson(root, rel) {
  try {
    return JSON.parse(readText(root, rel));
  } catch {
    return null;
  }
}

const ext = (rel) => path.posix.extname(rel).toLowerCase();
const base = (rel) => path.posix.basename(rel);
const unique = (items, key = (x) => x) => {
  const seen = new Set();
  return items.filter((item) => {
    const k = key(item);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

// ---------------------------------------------------------------------------
// Stack
// ---------------------------------------------------------------------------

const FRAMEWORKS = [
  ['next', 'next'], ['nuxt', 'nuxt'], ['sveltekit', '@sveltejs/kit'], ['astro', 'astro'], ['remix', '@remix-run/react'],
  ['react-router', '@react-router/dev'], ['gatsby', 'gatsby'], ['angular', '@angular/core'], ['solid-start', '@solidjs/start'],
  ['svelte', 'svelte'], ['vue', 'vue'], ['solid', 'solid-js'], ['preact', 'preact'], ['react', 'react'],
];
const COMPONENT_LIBRARIES = {
  '@radix-ui/': 'radix', '@headlessui/': 'headlessui', '@mui/material': 'mui', '@chakra-ui/react': 'chakra', '@mantine/core': 'mantine',
  antd: 'antd', 'react-bootstrap': 'react-bootstrap', bootstrap: 'bootstrap', daisyui: 'daisyui', vuetify: 'vuetify', primevue: 'primevue',
  primereact: 'primereact', '@nextui-org/react': 'nextui', '@heroui/react': 'heroui', flowbite: 'flowbite', '@ark-ui/': 'ark-ui',
  'element-plus': 'element-plus', 'naive-ui': 'naive-ui', quasar: 'quasar', 'bits-ui': 'bits-ui', 'reka-ui': 'reka-ui', 'radix-vue': 'radix-vue',
  '@skeletonlabs/skeleton': 'skeleton', '@angular/material': 'angular-material', '@fluentui/react-components': 'fluent', '@ariakit/react': 'ariakit',
  'react-aria-components': 'react-aria',
};
const ICON_SETS = {
  'lucide-react': 'lucide', 'lucide-vue-next': 'lucide', 'lucide-svelte': 'lucide', '@lucide/svelte': 'lucide', '@heroicons/react': 'heroicons',
  '@heroicons/vue': 'heroicons', '@phosphor-icons/react': 'phosphor', '@phosphor-icons/vue': 'phosphor', 'react-icons': 'react-icons',
  '@tabler/icons-react': 'tabler', '@tabler/icons-vue': 'tabler', '@radix-ui/react-icons': 'radix-icons', '@mdi/js': 'material-design-icons',
  '@fortawesome/fontawesome-svg-core': 'font-awesome', '@iconify/react': 'iconify', '@iconify/vue': 'iconify', 'unplugin-icons': 'iconify',
  '@remixicon/react': 'remixicon',
};
const STYLING = {
  'styled-components': 'styled-components', '@emotion/react': 'emotion', '@emotion/styled': 'emotion', '@vanilla-extract/css': 'vanilla-extract',
  '@stitches/react': 'stitches', '@pandacss/dev': 'panda', unocss: 'unocss', sass: 'scss', 'sass-embedded': 'scss', less: 'less',
};
const A11Y_DEPS = ['eslint-plugin-jsx-a11y', '@axe-core/react', '@axe-core/playwright', 'axe-core', 'jest-axe', 'vitest-axe', 'pa11y', 'eslint-plugin-vuejs-accessibility', 'eslint-plugin-svelte', '@storybook/addon-a11y'];

const cleanVersion = (v) => (typeof v === 'string' ? (/\d+(\.\d+){0,2}/.exec(v) || [null])[0] : null);
const majorOf = (v) => (v ? Number(v.split('.')[0]) : null);

function dependencies(pkg) {
  if (!pkg) return {};
  return { ...pkg.peerDependencies, ...pkg.devDependencies, ...pkg.dependencies };
}

function detectFramework(deps, files) {
  for (const [name, dep] of FRAMEWORKS) if (deps[dep]) return { framework: name, version: cleanVersion(deps[dep]) };
  if (files.some((f) => ext(f.rel) === '.html')) return { framework: 'html', version: null };
  return { framework: 'other', version: null };
}

// Folders that hold the app when the repository root has no package.json (a Django or Rails backend beside it).
const APP_DIRS = ['frontend', 'web', 'app', 'client', 'ui', 'site', 'webapp', 'www'];

function detectWorkspaces(root, pkg) {
  if (!pkg) {
    const dirs = safeList(root).filter((d) => !SKIP_DIRS.has(d) && !d.startsWith('.'));
    dirs.sort((a, b) => (APP_DIRS.indexOf(a) + 1 || 99) - (APP_DIRS.indexOf(b) + 1 || 99) || (a < b ? -1 : 1));
    return dirs.flatMap((rel) => {
      const child = readJson(root, `${rel}/package.json`);
      return child ? [{ path: rel, name: child.name || rel, framework: detectFramework(dependencies(child), []).framework, app: true }] : [];
    });
  }
  const patterns = [];
  if (Array.isArray(pkg?.workspaces)) patterns.push(...pkg.workspaces);
  else if (Array.isArray(pkg?.workspaces?.packages)) patterns.push(...pkg.workspaces.packages);
  const pnpm = readText(root, 'pnpm-workspace.yaml');
  for (const match of pnpm.matchAll(/^\s*-\s*['"]?([^'"#\n]+?)['"]?\s*$/gm)) patterns.push(match[1]);
  const result = [];
  for (const pattern of unique(patterns)) {
    if (pattern.startsWith('!')) continue;
    const dir = pattern.replace(/\/\*\*?$/, '');
    const dirs = pattern.endsWith('*') ? safeList(path.join(root, dir)).map((d) => `${dir}/${d}`) : [dir];
    for (const rel of dirs) {
      const child = readJson(root, `${rel}/package.json`);
      if (!child) continue;
      result.push({ path: rel, name: child.name || rel, framework: detectFramework(dependencies(child), []).framework });
    }
  }
  return result;
}

function safeList(abs) {
  try {
    return readdirSync(abs, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Styling, tokens, fonts
// ---------------------------------------------------------------------------

const STYLE_EXT = new Set(['.css', '.scss', '.sass', '.less', '.pcss', '.postcss']);
const CODE_EXT = new Set(['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.vue', '.svelte', '.astro', '.html']);

/** Returns the text inside the braces that open at `start` (index of "{"). */
function blockAt(text, start) {
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}' && --depth === 0) return text.slice(start + 1, i);
  }
  return text.slice(start + 1);
}

function customProperties(block) {
  return [...block.matchAll(/(--[\w-]+)\s*:\s*([^;{}]+);/g)].map((m) => ({ name: m[1], value: m[2].trim() }));
}

export function extractCssTokens(css, file) {
  const items = [];
  const scopes = [
    [/@theme\b[^{]*\{/g, 'theme'],
    [/(^|[\s,}])(:root|html)\s*\{/g, 'root'],
    [/(\.dark|\[data-theme=["']?dark["']?\]|:root\.dark|html\.dark|\[data-mode=["']?dark["']?\])\s*\{/g, 'dark'],
  ];
  for (const [regex, scope] of scopes) {
    for (const match of css.matchAll(regex)) {
      const open = match.index + match[0].length - 1;
      for (const prop of customProperties(blockAt(css, open))) items.push({ ...prop, scope, file });
    }
  }
  const media = /@media\s*\(\s*prefers-color-scheme\s*:\s*dark\s*\)\s*\{/g;
  for (const match of css.matchAll(media)) {
    for (const prop of customProperties(blockAt(css, match.index + match[0].length - 1))) items.push({ ...prop, scope: 'dark', file });
  }
  return items;
}

function tailwindConfigColors(text, file) {
  const items = [];
  const colors = /colors\s*:\s*\{/g.exec(text);
  if (!colors) return items;
  const block = blockAt(text, colors.index + colors[0].length - 1);
  for (const m of block.matchAll(/['"]?([\w-]+)['"]?\s*:\s*['"`]((?:#[0-9a-fA-F]{3,8})|(?:(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|color)\([^'"`]*\)))['"`]/g)) {
    items.push({ name: m[1], value: m[2], scope: 'tailwind-config', file });
  }
  return items;
}

const titleCase = (s) => s.split(/[-_ ]+/).filter(Boolean).map((w) => (/^(ibm|dm|pt|jetbrains)$/i.test(w) ? w.toUpperCase().replace('JETBRAINS', 'JetBrains') : w[0].toUpperCase() + w.slice(1))).join(' ');

/**
 * The mode the app opens in before the user picks one: 'dark', 'light', 'system', or null when nothing says.
 * A theme provider's default or the app's own constant wins over a class on the root element; when they disagree, null.
 */
export function detectDefaultMode(root, files) {
  const found = [];
  for (const f of files) {
    if (!CODE_EXT.has(ext(f.rel))) continue;
    const text = readText(root, f.rel);
    if (!text) continue;
    // next-themes defaultTheme, mode-watcher defaultMode, and constants like DEFAULT_THEME = "dark".
    for (const m of text.matchAll(/\b(?:defaultTheme|defaultMode|defaultColorScheme)\s*[=:]\s*\{?\s*['"`](dark|light|system)['"`]/g)) found.push({ rank: 0, mode: m[1] });
    for (const m of text.matchAll(/\bDEFAULT_(?:THEME|MODE|COLOR_SCHEME)\b[^=\n;]*=\s*['"`](dark|light|system)['"`]/g)) found.push({ rank: 0, mode: m[1] });
    // Nuxt color-mode: colorMode: { preference: 'dark' }.
    for (const m of text.matchAll(/\bcolorMode\s*:\s*\{[^}]*\bpreference\s*:\s*['"`](dark|light|system)['"`]/g)) found.push({ rank: 0, mode: m[1] });
    // The root element rendered dark: <html class="dark">, <html className={cn(font, "dark")}>, <html data-theme="dark">.
    const html = /<html\b[^>]*>/i.exec(text)?.[0];
    if (html && (/\bclass(?:Name)?\s*=\s*(?:\{[^}]*['"`][^'"`]*\bdark\b|['"`][^'"`]*\bdark\b)/.test(html) || /\bdata-(?:theme|mode|color-scheme)\s*=\s*['"]dark['"]/.test(html))) found.push({ rank: 1, mode: 'dark' });
  }
  if (!found.length) return null;
  const best = Math.min(...found.map((s) => s.rank));
  const modes = new Set(found.filter((s) => s.rank === best).map((s) => s.mode));
  return modes.size === 1 ? [...modes][0] : null;
}

function detectFonts(root, files, deps) {
  const fonts = [];
  for (const dep of Object.keys(deps)) {
    const m = /^@fontsource(?:-variable)?\/(.+)$/.exec(dep);
    if (m) fonts.push({ family: titleCase(m[1]), source: dep });
  }
  for (const f of files) {
    const e = ext(f.rel);
    if (!CODE_EXT.has(e) && !STYLE_EXT.has(e)) continue;
    const text = readText(root, f.rel);
    if (!text) continue;
    for (const m of text.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]next\/font\/google['"]/g)) {
      for (const name of m[1].split(',').map((s) => s.trim().split(/\s+as\s+/)[0]).filter(Boolean)) {
        fonts.push({ family: name.replace(/_/g, ' '), source: 'next/font/google', file: f.rel });
      }
    }
    if (/from\s*['"]next\/font\/local['"]/.test(text)) fonts.push({ family: '(local font)', source: 'next/font/local', file: f.rel });
    // Fontsource imported from a stylesheet or a module, for apps whose package.json is not at the root.
    for (const m of text.matchAll(/(?:@import\s+(?:url\(\s*)?|\bimport\s+|\brequire\(\s*)['"](@fontsource(?:-variable)?\/([\w-]+))/g)) {
      fonts.push({ family: titleCase(m[2]), source: m[1], file: f.rel });
    }
    for (const m of text.matchAll(/fonts\.googleapis\.com\/css2?\?([^"'`)\s>]+)/g)) {
      for (const fam of m[1].matchAll(/family=([^&:]+)/g)) {
        fonts.push({ family: decodeURIComponent(fam[1].replace(/\+/g, ' ')), source: 'google-fonts', file: f.rel });
      }
    }
    for (const m of text.matchAll(/@font-face\s*\{[^}]*font-family\s*:\s*['"]?([^'";]+)['"]?/g)) {
      fonts.push({ family: m[1].trim(), source: '@font-face', file: f.rel });
    }
    for (const m of text.matchAll(/--font-[\w-]+\s*:\s*['"]([^'"]+)['"]/g)) {
      fonts.push({ family: m[1], source: 'css-variable', file: f.rel });
    }
    if (/tailwind\.config\.[cm]?[jt]s$/.test(f.rel)) {
      const ff = /fontFamily\s*:\s*\{/.exec(text);
      if (ff) for (const m of blockAt(text, ff.index + ff[0].length - 1).matchAll(/\[\s*['"]([^'"]+)['"]/g)) fonts.push({ family: m[1], source: 'tailwind-config', file: f.rel });
    }
  }
  const generic = /^(var\(|system-ui|sans-serif|serif|monospace|ui-|inherit|-apple-system|BlinkMacSystemFont)/;
  return unique(fonts.filter((f) => !generic.test(f.family)), (f) => `${f.family.toLowerCase()}|${f.source}`);
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

const PAGE_EXT = /\.(tsx|jsx|ts|js|mdx|md|vue|svelte|astro|html)$/;

/** The most top-level areas a top bar holds; past it, the navigation becomes a sidebar (layout.md, Navigation). */
export const MAX_TOP_BAR_AREAS = 5;

/**
 * The product's top-level areas, from its routes: the first fixed segment of each in-app page, in rank order.
 * Auth, legal, error and detail-only paths (a public link such as /portal/:token) are not areas.
 */
export function areasOf(routes) {
  const inApp = new Set(['home', 'dashboard', 'list', 'page', 'settings', 'form']);
  return unique(routes.filter((r) => inApp.has(r.kind)).map((r) => r.route.split('/').filter(Boolean)[0] ?? '').filter((first) => !/^(\[|:|\$|\{|\()/.test(first)).map((first) => `/${first}`));
}

export function classifyRoute(route) {
  const segments = route.split('/').filter(Boolean);
  const last = (segments[segments.length - 1] || '').toLowerCase();
  const all = segments.join('/').toLowerCase();
  if (/(^|\/)(login|log-in|signin|sign-in|signup|sign-up|register|forgot[\w-]*|reset[\w-]*|verify[\w-]*|check-email|confirm-email|logout|auth|callback|oauth|sso)(\/|$)|(^|\/)invit(e|ations?)\/accept(\/|$)/.test(all)) return 'auth';
  if (/(^|\/)(terms|privacy|cookies?|legal|imprint|tos|gdpr)(\/|$)/.test(all)) return 'legal';
  if (/(^|\/)(404|500|not-found|error|offline|maintenance)(\/|$)/.test(all)) return 'error';
  if (/(^|\/)(settings|preferences|billing|account)(\/|$)/.test(all)) return 'settings';
  if (segments.length === 0) return 'home';
  if (/^(new|create|edit|compose|checkout|apply|onboarding|wizard)$/.test(last)) return 'form';
  if (/^(\[.+\]|:.+|\$.+|\{.+\})$/.test(last)) return 'detail';
  if (/^(dashboard|overview|home|app|inicio|panel)$/.test(last)) return 'dashboard';
  if (/s$/.test(last)) return 'list';
  return 'page';
}

const KIND_SCORE = { home: 2, dashboard: 3, list: 2, detail: 2, form: 1, page: 1, settings: -3, auth: -4, legal: -4, error: -4 };

const dropGroups = (segments) => segments.filter((s) => !/^\(.+\)$/.test(s) && !s.startsWith('@'));

/** Maps a file to its route under the framework's file-based routing, or null. */
export function routeFromFile(rel, framework) {
  const strip = (s) => s.replace(PAGE_EXT, '');
  const join = (segments) => `/${segments.filter(Boolean).join('/')}`;
  let m;
  if (framework === 'next') {
    if ((m = /^(?:src\/)?app\/(?:(.*)\/)?page\.(tsx|jsx|ts|js|mdx)$/.exec(rel))) {
      const segments = m[1] ? m[1].split('/') : [];
      if (segments.some((s) => s.startsWith('_'))) return null;
      return join(dropGroups(segments));
    }
    if ((m = /^(?:src\/)?pages\/(.+)$/.exec(rel)) && PAGE_EXT.test(rel)) {
      const segments = strip(m[1]).split('/');
      if (segments[0] === 'api' || segments.some((s) => s.startsWith('_'))) return null;
      if (segments[segments.length - 1] === 'index') segments.pop();
      return join(segments);
    }
    return null;
  }
  if (framework === 'sveltekit') {
    if (!(m = /^src\/routes\/(?:(.*)\/)?\+page\.svelte$/.exec(rel))) return null;
    return join(dropGroups(m[1] ? m[1].split('/') : []));
  }
  if (framework === 'nuxt') {
    if (!(m = /^(?:app\/)?pages\/(.+)\.vue$/.exec(rel))) return null;
    const segments = m[1].split('/');
    if (segments[segments.length - 1] === 'index') segments.pop();
    return join(segments);
  }
  if (framework === 'astro' || framework === 'gatsby') {
    if (!(m = /^src\/pages\/(.+)$/.exec(rel)) || !/\.(astro|md|mdx|html|tsx|jsx|js)$/.test(rel)) return null;
    if (framework === 'astro' && /\.(tsx|jsx|js)$/.test(rel)) return null;
    const segments = strip(m[1]).split('/');
    if (segments.some((s) => s.startsWith('_'))) return null;
    if (segments[segments.length - 1] === 'index') segments.pop();
    return join(segments);
  }
  if (framework === 'remix' || framework === 'react-router') {
    if (!(m = /^app\/routes\/([^/]+?)(?:\/route)?\.(tsx|jsx|ts|js|mdx)$/.exec(rel))) return null;
    const segments = m[1].split('.')
      .filter((s) => s !== '_index' && !(s.startsWith('_') && s !== '_index'))
      .map((s) => s.replace(/_$/, '').replace(/^\$(.*)$/, (_, id) => (id ? `:${id}` : '*')));
    return join(segments);
  }
  if (framework === 'solid-start') {
    if (!(m = /^src\/routes\/(.+)\.(tsx|jsx)$/.exec(rel))) return null;
    const segments = dropGroups(m[1].split('/'));
    if (segments[segments.length - 1] === 'index') segments.pop();
    return join(segments);
  }
  if (framework === 'html') {
    if (ext(rel) !== '.html') return null;
    const segments = rel.replace(/\.html$/, '').split('/');
    if (segments[segments.length - 1] === 'index') segments.pop();
    return join(segments);
  }
  return null;
}

const ROUTER_CODE = /createBrowserRouter|createHashRouter|createMemoryRouter|<Route\b|createRouter\s*\(|RouterModule|provideRouter|\bRoutes\s*=|routes\s*:\s*\[|path\s*:\s*['"`]\//;

const ROUTE_KEY = /(?<![\w$.])(path|index|element|component|Component|lazy)\s*:\s*/y;

/**
 * The routes of an object route config (React Router, Vue Router) as a tree: a child's path joins its parents'
 * (an absolute one starts over) and an index route takes its parent's path. Each route names its component, or
 * the module a lazy route imports. Strings and comments are skipped, so their braces do not count.
 */
export function objectRoutes(text) {
  const routes = [];
  const stack = [];
  const n = text.length;
  for (let i = 0; i < n; ) {
    const c = text[i];
    if (c === '/' && text[i + 1] === '/') {
      const end = text.indexOf('\n', i);
      i = end < 0 ? n : end;
      continue;
    }
    if (c === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2);
      i = end < 0 ? n : end + 2;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1;
      while (j < n && text[j] !== c) j += text[j] === '\\' ? 2 : 1;
      i = j + 1;
      continue;
    }
    if (c === '{' || c === '[') {
      stack.push({ type: c });
      i++;
      continue;
    }
    if (c === '}' || c === ']') {
      const frame = stack.pop();
      if (frame?.type === '{' && (frame.path !== undefined || frame.index)) {
        let segments = [];
        for (const p of [...stack.filter((x) => x.type === '{' && x.path !== undefined).map((x) => x.path), frame.path ?? '']) {
          if (p.startsWith('/')) segments = [p];
          else segments.push(p);
        }
        const route = `/${segments.join('/')}`.replace(/\/{2,}/g, '/').replace(/(.)\/$/, '$1');
        routes.push({ route, component: frame.component ?? null, module: frame.module ?? null });
      }
      i++;
      continue;
    }
    const top = stack[stack.length - 1];
    ROUTE_KEY.lastIndex = i;
    const key = top?.type === '{' ? ROUTE_KEY.exec(text) : null;
    if (!key) {
      i++;
      continue;
    }
    const rest = text.slice(ROUTE_KEY.lastIndex, ROUTE_KEY.lastIndex + 200);
    if (key[1] === 'path') {
      const m = /^['"`]([^'"`]*)['"`]/.exec(rest);
      if (m) top.path = m[1];
    } else if (key[1] === 'index') {
      if (/^true\b/.test(rest)) top.index = true;
    } else {
      const lazy = /^(?:async\s*)?\(\s*\)\s*=>\s*import\(\s*['"`]([^'"`]+)['"`]/.exec(rest);
      const name = /^<\s*([A-Z][\w.]*)|^([A-Z]\w*)\b/.exec(rest);
      if (lazy) top.module = lazy[1];
      else if (name && (key[1] !== 'element' || name[1])) top.component = name[1] ?? name[2];
    }
    i = ROUTE_KEY.lastIndex;
  }
  return routes;
}

/** The file a module specifier names, among the project's files: `@/` and `~/` read as `src/`. Null for a package. */
function resolveModule(spec, from, known) {
  let base;
  if (/^[@~]\//.test(spec)) base = `src/${spec.slice(2)}`;
  else if (spec.startsWith('.')) base = path.posix.normalize(path.posix.join(path.posix.dirname(from), spec));
  else return null;
  for (const suffix of ['', '.tsx', '.ts', '.jsx', '.js', '.vue', '.svelte', '/index.tsx', '/index.ts', '/index.jsx', '/index.js']) {
    if (known.has(base + suffix)) return base + suffix;
  }
  return null;
}

/** What each imported name points to: `import { A, B as C } from 'x'`, `import D from 'x'`, `const E = lazy(() => import('x'))`. */
function importsOf(text) {
  const names = new Map();
  for (const m of text.matchAll(/import\s+(?:type\s+)?(?:([A-Za-z_$][\w$]*)\s*,?\s*)?(?:\{([^}]*)\})?\s*from\s*['"]([^'"]+)['"]/g)) {
    if (m[1]) names.set(m[1], m[3]);
    for (const part of (m[2] ?? '').split(',')) {
      const name = part.trim().split(/\s+as\s+/).pop();
      if (name) names.set(name, m[3]);
    }
  }
  for (const m of text.matchAll(/(?:const|let)\s+([A-Z][\w$]*)\s*=\s*(?:React\.)?lazy\(\s*(?:async\s*)?\(\s*\)\s*=>\s*import\(\s*['"`]([^'"`]+)['"`]/g)) names.set(m[1], m[2]);
  return names;
}

function codeRoutes(root, files) {
  const routes = [];
  const known = new Set(files.map((f) => f.rel));
  for (const f of files) {
    if (!/\.(tsx|jsx|ts|js|vue)$/.test(f.rel) || !/^(src|app|client|frontend|web)\//.test(f.rel)) continue;
    const text = readText(root, f.rel);
    if (!ROUTER_CODE.test(text)) continue;
    // A route config: each route ranks by its own component's file, else by the router file.
    const tree = objectRoutes(text).filter((r) => !/(^|\/)\*\*?$/.test(r.route));
    if (tree.length) {
      const imports = importsOf(text);
      for (const r of tree) {
        const spec = r.module ?? (r.component ? imports.get(r.component.split('.')[0]) : null);
        routes.push({ route: r.route, file: (spec && resolveModule(spec, f.rel, known)) || f.rel });
      }
      continue;
    }
    for (const m of text.matchAll(/\bpath\s*[:=]\s*\{?\s*['"`]([^'"`\s]*)['"`]/g)) {
      if (m[1] === '*' || m[1] === '**') continue;
      const route = m[1].startsWith('/') ? m[1] : `/${m[1]}`;
      routes.push({ route: route.replace(/\/+$/, '') || '/', file: f.rel });
    }
  }
  return unique(routes, (r) => r.route);
}

function detectRoutes(root, files, framework) {
  let routes = [];
  for (const f of files) {
    const route = routeFromFile(f.rel, framework);
    if (route !== null) routes.push({ route, file: f.rel });
  }
  if (routes.length === 0) routes = codeRoutes(root, files);
  const sizes = new Map(files.map((f) => [f.rel, f.size]));
  const sorted = [...routes].map((r) => sizes.get(r.file) || 0).sort((a, b) => a - b);
  const topQuartile = sorted[Math.floor(sorted.length * 0.75)] ?? Infinity;
  return unique(routes, (r) => r.route)
    .map((r) => {
      const kind = classifyRoute(r.route);
      const bytes = sizes.get(r.file) || 0;
      const score = KIND_SCORE[kind] + (bytes >= topQuartile && bytes > 0 && kind !== 'auth' ? 1 : 0);
      return { route: r.route, file: r.file, kind, score, bytes };
    })
    .sort((a, b) => b.score - a.score || b.bytes - a.bytes || (a.route < b.route ? -1 : 1))
    .slice(0, 80);
}

// ---------------------------------------------------------------------------
// Models and content
// ---------------------------------------------------------------------------

function detectModels(root, files) {
  const models = [];
  for (const f of files) {
    const e = ext(f.rel);
    if (e === '.prisma') {
      const text = readText(root, f.rel);
      for (const m of text.matchAll(/^model\s+(\w+)\s*\{([\s\S]*?)^\}/gm)) {
        const fields = [...m[2].matchAll(/^\s+(\w+)\s+([\w[\]?]+)/gm)].map((x) => `${x[1]}: ${x[2]}`);
        models.push({ name: m[1], source: 'prisma', file: f.rel, fields });
      }
      continue;
    }
    if (!/\.(ts|tsx|js|mjs|py|rb|php)$/.test(e)) continue;
    const text = readText(root, f.rel);
    if (!text) continue;
    const add = (name, source) => models.push({ name, source, file: f.rel });
    for (const m of text.matchAll(/\b(?:pgTable|mysqlTable|sqliteTable)\(\s*['"](\w+)['"]/g)) add(m[1], 'drizzle');
    for (const m of text.matchAll(/@Entity\([^)]*\)\s*(?:export\s+)?class\s+(\w+)/g)) add(m[1], 'typeorm');
    for (const m of text.matchAll(/\bmodel\(\s*['"](\w+)['"]\s*,/g)) add(m[1], 'mongoose');
    for (const m of text.matchAll(/\.define\(\s*['"](\w+)['"]/g)) add(m[1], 'sequelize');
    // Django: any top-level class whose bases end in Model (models.Model, a project's TenantModel) or a Django user base.
    if (e === '.py' && /\bfrom\s+django\b|\bmodels\.Model\b/.test(text)) {
      for (const m of text.matchAll(/^class\s+(\w+)\(([^)]*)\)\s*:/gm)) {
        if (/(^|[\s.,])(\w*Model|AbstractBaseUser|AbstractUser)\s*(,|$)/.test(m[2])) add(m[1], 'django');
      }
    }
    for (const m of text.matchAll(/^class\s+(\w+)\s*<\s*ApplicationRecord/gm)) add(m[1], 'rails');
    for (const m of text.matchAll(/^class\s+(\w+)\s+extends\s+Model\b/gm)) add(m[1], 'eloquent');
    for (const m of text.matchAll(/export\s+const\s+(\w+?)Schema\s*=\s*z\.object/g)) add(m[1], 'zod');
    if (/(^|\/)(types|models|entities|domain|interfaces)(\/|\.)/.test(f.rel) && /\.(ts|tsx)$/.test(e)) {
      for (const m of text.matchAll(/export\s+(?:interface|type)\s+([A-Z]\w+)/g)) add(m[1], 'typescript');
    }
  }
  return unique(models, (m) => `${m.name}|${m.source}`).slice(0, 60);
}

const LOCALE_FILE = /^([a-z]{2,3}(?:[-_][A-Za-z]{2,4})?)\.(json|ya?ml|po|ts|js)$/;
const I18N_DIR = /(^|\/)(locales?|i18n|lang|langs|languages|messages|translations?|dictionaries)\//i;
const FIXTURE = /(^|\/)(seeds?|fixtures?|mocks?|__mocks__|fakes?|faker|samples?|demo|stubs?|testdata|test-data|mock-data|dummy)(\/|\.|-|_|$)/i;

function detectContent(root, files) {
  const sources = [];
  const locales = new Set();
  for (const f of files) {
    const name = base(f.rel);
    if (I18N_DIR.test(f.rel) && /\.(json|ya?ml|po|ts|js)$/.test(name)) {
      sources.push({ file: f.rel, kind: 'i18n', bytes: f.size });
      // A locale file (es.json) or a locale folder right under the i18n folder (locales/pt-BR/common.json).
      const dir = I18N_DIR.exec(f.rel);
      const m = LOCALE_FILE.exec(name) || /^([a-z]{2,3}(?:[-_][A-Za-z]{2,4})?)\/[^/]+$/.exec(f.rel.slice(dir.index + dir[0].length));
      if (m && !TEST_FILE.test(f.rel)) locales.add(m[1].replace('_', '-'));
    } else if (/\.stories\.(tsx|jsx|ts|js|mdx|svelte|vue)$/.test(name)) {
      sources.push({ file: f.rel, kind: 'story', bytes: f.size });
    } else if ((FIXTURE.test(f.rel) || /^seed\./.test(name)) && /\.(json|ts|js|mjs|sql|ya?ml|csv|rb|py)$/.test(name)) {
      sources.push({ file: f.rel, kind: 'fixture', bytes: f.size });
    } else if (/(^|\/)data\//.test(f.rel) && /\.(json|csv)$/.test(name) && f.size < 500_000) {
      sources.push({ file: f.rel, kind: 'data', bytes: f.size });
    }
  }
  const order = { fixture: 0, i18n: 1, data: 2, story: 3 };
  sources.sort((a, b) => order[a.kind] - order[b.kind] || b.bytes - a.bytes);
  return { sources: sources.slice(0, 60), locales: [...locales].sort() };
}

const LOCALE = '[a-z]{2,3}(?:[-_][A-Za-z]{2,4})?';
// What each signal weighs toward a language. An explicit default wins; the languages a project lists first, the
// regional formats its code uses and the copy its screens render come next; a template's <html lang> and the
// fallback language weigh least, since starters ship "en" for both.
export const LOCALE_WEIGHTS = { defaultLocale: 6, 'i18n-config': 5, copy: 3, 'listed-first': 2, 'regional-format': 2, 'html-lang': 1, fallback: 0.5 };
const LOCALE_SIGNALS = [
  ['defaultLocale', new RegExp(`\\b(?:defaultLocale|defaultLanguage|defaultLang|DEFAULT_LOCALE|DEFAULT_LANGUAGE)\\s*[:=]\\s*['"](${LOCALE})['"]`, 'g')],
  ['i18n-config', new RegExp(`\\b(?:lng|locale)\\s*:\\s*['"](${LOCALE})['"]`, 'g')],
  ['fallback', new RegExp(`\\b(?:fallbackLng|fallbackLocale)\\s*:\\s*['"](${LOCALE})['"]`, 'g')],
  ['listed-first', new RegExp(`\\b(?:supportedLngs|locales|languages|LOCALES|LANGUAGES|SUPPORTED_\\w*)\\s*[:=]\\s*\\[\\s*['"](${LOCALE})['"]`, 'g')],
  ['html-lang', new RegExp(`<html[^>]*\\slang=["'{]+(${LOCALE})["'}]`, 'g')],
  // A regional tag in code (toLocaleString("es-MX"), Intl.NumberFormat('pt-BR')) names the market the copy speaks to.
  ['regional-format', /['"`]([a-z]{2}-[A-Z]{2})['"`]/g],
];
// Words that mark a language in UI copy, chosen so no word belongs to two of them.
const STOPWORDS = {
  en: 'the and your with this you are from have will what which there their when been',
  es: 'los las del que con una por sin más está aún tus sus pero como cuando también desde hasta',
  pt: 'não você dos seu sua também são isso pelo pela ainda muito',
  fr: 'les des vous avec dans pour pas est une sur aux votre vos cette',
  de: 'der die und nicht mit für ist ein eine auf sie ihre wird oder',
};
const STOPWORD_LANG = new Map(Object.entries(STOPWORDS).flatMap(([lang, words]) => words.split(' ').map((w) => [w, lang])));

/** The language of the copy a screen renders: text between tags and quoted strings, comments left out. */
function copyVotes(text, votes) {
  const code = text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
  const pieces = [...code.matchAll(/>([^<>{}]*[A-Za-zÀ-ÿ][^<>{}]*)</g), ...code.matchAll(/(["'`])((?:(?!\1)[^\n\\]){6,200})\1/g)].map((m) => m[2] ?? m[1]);
  for (const piece of pieces) {
    for (const word of piece.toLowerCase().split(/[^a-zà-ÿ]+/)) {
      const lang = STOPWORD_LANG.get(word);
      if (lang) votes[lang] = (votes[lang] ?? 0) + 1;
    }
  }
}

function detectLocale(root, files, available) {
  const candidates = [];
  const votes = {};
  for (const f of files) {
    if (!CODE_EXT.has(ext(f.rel)) && !/\.(json)$/.test(f.rel)) continue;
    if (f.size > 200_000) continue;
    const text = readText(root, f.rel);
    if (!text) continue;
    for (const [signal, re] of LOCALE_SIGNALS) {
      if (signal === 'regional-format' && (I18N_DIR.test(f.rel) || ext(f.rel) === '.json')) continue;
      for (const m of text.matchAll(re)) candidates.push({ locale: m[1].replace('_', '-'), source: f.rel, signal });
    }
    if (CODE_EXT.has(ext(f.rel)) && !I18N_DIR.test(f.rel)) copyVotes(text, votes);
  }
  // Copy counts once it is plain: 20 marker words or more, the leading language at least twice the next.
  const [lead, second] = Object.entries(votes).sort((a, b) => b[1] - a[1]);
  if (lead && lead[1] >= 20 && lead[1] >= 2 * (second?.[1] ?? 0)) candidates.push({ locale: lead[0], source: `${lead[1]} marker words in the screens' copy`, signal: 'copy' });
  const found = unique(candidates, (c) => `${c.locale}|${c.signal}`);
  const lang = (l) => l.split('-')[0].toLowerCase();
  const score = {};
  for (const c of found) score[lang(c.locale)] = (score[lang(c.locale)] ?? 0) + LOCALE_WEIGHTS[c.signal];
  const ranked = Object.entries(score).sort((a, b) => b[1] - a[1]);
  let primary = ranked[0]?.[0] ?? (available.length === 1 ? available[0] : null);
  if (ranked.length) {
    // The language's most specific tag: a regional one from the strongest signal that gives one.
    const tags = found.filter((c) => lang(c.locale) === primary).sort((a, b) => LOCALE_WEIGHTS[b.signal] - LOCALE_WEIGHTS[a.signal]);
    const regional = tags.find((c) => c.locale.includes('-')) ?? available.map((l) => ({ locale: l })).find((c) => lang(c.locale) === primary && c.locale.includes('-'));
    primary = regional?.locale ?? tags[0].locale;
  }
  const rank = (c) => LOCALE_WEIGHTS[c.signal];
  found.sort((a, b) => rank(b) - rank(a));
  return { primary, candidates: found.slice(0, 10), available };
}

// ---------------------------------------------------------------------------
// Sector
// ---------------------------------------------------------------------------

const REFERENCE_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'reference');
let sectorCache = null;

/** Lowercase words without accents, split on anything that is not a letter or digit, camelCase split too. */
export const foldText = (text) => String(text ?? '')
  .replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2')
  .normalize('NFD')
  .replace(/\p{M}/gu, '')
  .toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, ' ')
  .trim();

/** Sectors from reference/sectors.md, the single source: id, name, note, signals, fits, avoid. */
export function loadSectors() {
  if (sectorCache) return sectorCache;
  const md = readFileSync(path.join(REFERENCE_DIR, 'sectors.md'), 'utf8').replace(/\r\n/g, '\n');
  const section = (title) => md.split(`## ${title}\n`)[1]?.split('\n## ')[0] ?? '';
  const list = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);
  const affinity = new Map();
  for (const m of section('Recipe affinity').matchAll(/^\| `([a-z-]+)` \| ([a-z, -]+) \| ([a-z, -]+) \|$/gm)) affinity.set(m[1], { fits: list(m[2]), avoid: list(m[3]) });
  sectorCache = [...section('Vocabulary').matchAll(/^\| `([a-z-]+)` \| \[([^\]]+)\]\((sectors\/[a-z-]+\.md)\) \| (.+) \|$/gm)].map((m) => {
    const signals = list(m[4]).map((raw) => {
      const prefix = raw.endsWith('*');
      // Folded words hold only letters, digits and single spaces, so they need no escaping.
      const words = foldText(prefix ? raw.slice(0, -1) : raw);
      return { raw, re: new RegExp(`(?:^| )(${words}${prefix ? '[\\p{L}\\p{N}]*' : ''})(?= |$)`, 'u') };
    });
    return { id: m[1], name: m[2], note: m[3], signals, ...(affinity.get(m[1]) ?? { fits: [], avoid: [] }) };
  });
  return sectorCache;
}

/** Points per place a signal appears in, once per place (reference/sectors.md, Detection). */
export const SECTOR_WEIGHTS = { name: 3, description: 3, 'readme title': 2, 'readme summary': 1, route: 1, model: 1, image: 1 };
export const SECTOR_MIN_SCORE = 3;

/**
 * The sector the project's words point to: { id, name, score, evidence, runnerUp } or null when no sector
 * scores SECTOR_MIN_SCORE. places maps a place in SECTOR_WEIGHTS to its text or a list of texts.
 */
export function sectorOf(places, sectors = loadSectors()) {
  const texts = Object.entries(places)
    .filter(([place]) => SECTOR_WEIGHTS[place])
    .map(([place, value]) => [place, foldText([].concat(value ?? []).join(' ; '))])
    .filter(([, text]) => text);
  const scored = sectors.map((s) => {
    let score = 0;
    const evidence = [];
    for (const [place, text] of texts) {
      const seen = new Set();
      for (const signal of s.signals) {
        const hit = signal.re.exec(text);
        if (!hit || seen.has(hit[1])) continue;
        seen.add(hit[1]);
        score += SECTOR_WEIGHTS[place];
        evidence.push(`${place}: ${hit[1]}`);
      }
    }
    return { id: s.id, name: s.name, score, evidence };
  }).sort((a, b) => b.score - a.score);
  const [top, next] = scored;
  if (!top || top.score < SECTOR_MIN_SCORE) return null;
  return { ...top, runnerUp: next?.score ? { id: next.id, score: next.score } : null };
}

const IMAGE_FILE = /\.(png|jpe?g|webp|avif|gif|svg)$/i;

// ---------------------------------------------------------------------------
// README
// ---------------------------------------------------------------------------

const README_FILE = /^readme(\.md|\.markdown)?$/i;
/** The summary joins README paragraphs until it holds this many characters, so a one-line tagline is not all of it. */
export const SUMMARY_MIN = 160;
export const SUMMARY_MAX = 400;
/** How many folders up discover looks for the top of the git repository. */
const REPO_DEPTH = 6;

/** Title and summary of a README's text: the first heading, then its prose paragraphs joined up to SUMMARY_MIN characters. */
export function readmeFacts(text) {
  const title = /^#\s+(.+)$/m.exec(text)?.[1]?.trim() ?? null;
  const paragraphs = text
    .replace(/^#.*$/gm, '')
    .replace(/<[^>]+>|!\[[^\]]*\]\([^)]*\)|\[!\[.*$/gm, '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 30 && !/^(```|\||>)/.test(p) && !/^\[[^\]]+\]\([^)]*\)$/.test(p));
  let summary = '';
  for (const p of paragraphs) {
    summary = summary ? `${summary} ${p}` : p;
    if (summary.length >= SUMMARY_MIN) break;
  }
  summary = summary.replace(/[*`]/g, '').replace(/\s+/g, ' ').trim().slice(0, SUMMARY_MAX);
  return { title, summary: summary || null };
}

/** The git repository the folder sits in: its top folder (or null) and the folders from root up to it. */
function repositoryOf(root) {
  const chain = [];
  for (let dir = root, i = 0; i <= REPO_DEPTH; i++) {
    chain.push(dir);
    if (existsSync(path.join(dir, '.git'))) return { top: dir, chain };
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return { top: null, chain };
}

/**
 * Models of the repository outside the scanned app folder (a Django backend beside a React frontend), each
 * marked outside: true with its path relative to the app. Empty when the folder is the repository's top.
 */
function modelsOutside(root) {
  const { top } = repositoryOf(root);
  if (!top || top === root) return [];
  const own = toPosix(path.relative(top, root));
  const { files } = walk(top, { skip: [own] });
  const code = files.filter((f) => !TEST_FILE.test(f.rel) && /\.(prisma|ts|js|mjs|py|rb|php)$/.test(f.rel) && f.size <= 200_000);
  return detectModels(top, code).map((m) => ({ ...m, file: toPosix(path.relative(root, path.join(top, m.file))), outside: true }));
}

/**
 * The README of the scanned folder, else of the nearest parent folder inside the same git repository.
 * A folder outside any repository never reads a parent's README. Returns { abs, rel } or null.
 */
function findReadme(root, files) {
  const own = files.find((f) => README_FILE.test(f.rel));
  if (own) return { abs: path.join(root, own.rel), rel: own.rel };
  const { top, chain } = repositoryOf(root);
  if (!top || top === root) return null;
  for (const dir of chain.slice(1)) {
    let names = [];
    try {
      names = readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name);
    } catch {
      // unreadable folder
    }
    const name = names.find((n) => README_FILE.test(n));
    if (name) return { abs: path.join(dir, name), rel: toPosix(path.relative(root, path.join(dir, name))) };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Scan
// ---------------------------------------------------------------------------

export function scan(projectDir) {
  textCache = new Map();
  const root = path.resolve(projectDir);
  const { files: allFiles, truncated } = walk(root);
  // Fixtures under test folders still feed content sources; everything else ignores test code.
  const files = allFiles.filter((f) => !TEST_FILE.test(f.rel));
  const pkg = readJson(root, 'package.json');
  const deps = dependencies(pkg);
  const { framework, version } = detectFramework(deps, files);

  // styling
  let tailwind = null;
  const twVersion = cleanVersion(deps.tailwindcss);
  const twConfig = files.find((f) => /^tailwind\.config\.[cm]?[jt]s$/.test(f.rel))?.rel ?? null;
  const styleFiles = files.filter((f) => STYLE_EXT.has(ext(f.rel)));
  let twCss = null;
  let twMajorFromCss = null;
  const tokens = [];
  let darkMode = 'none';
  const a11ySignals = [];
  for (const f of styleFiles) {
    const css = readText(root, f.rel);
    if (/@import\s+['"]tailwindcss['"]/.test(css)) { twMajorFromCss = 4; twCss = f.rel; }
    else if (/@tailwind\s+(base|components|utilities)/.test(css)) { twMajorFromCss = twMajorFromCss ?? 3; twCss = twCss ?? f.rel; }
    tokens.push(...extractCssTokens(css, f.rel));
    if (/@custom-variant\s+dark|\.dark\s*\{|\.dark\s+&|\[data-theme=["']?dark/.test(css)) darkMode = 'class';
    else if (darkMode === 'none' && /prefers-color-scheme\s*:\s*dark/.test(css)) darkMode = 'media';
    if (/prefers-reduced-motion/.test(css)) a11ySignals.push(`prefers-reduced-motion in ${f.rel}`);
  }
  if (twVersion || twMajorFromCss || twConfig) {
    tailwind = { version: twVersion, major: majorOf(twVersion) ?? twMajorFromCss ?? (twConfig ? 3 : null), config: twConfig, css: twCss };
  }
  if (twConfig) {
    const text = readText(root, twConfig);
    tokens.push(...tailwindConfigColors(text, twConfig));
    const dm = /darkMode\s*:\s*\[?\s*['"](class|media|selector)['"]/.exec(text);
    if (dm) darkMode = dm[1] === 'media' ? 'media' : 'class';
  }
  if (deps['next-themes'] || deps['@nuxtjs/color-mode'] || deps['mode-watcher']) darkMode = darkMode === 'none' ? 'class' : darkMode;

  const shadcnConfig = readJson(root, 'components.json');
  const shadcn = shadcnConfig ? { style: shadcnConfig.style ?? null, css: shadcnConfig.tailwind?.css ?? null, baseColor: shadcnConfig.tailwind?.baseColor ?? null, cssVariables: shadcnConfig.tailwind?.cssVariables ?? null } : null;
  const componentLibraries = unique(Object.keys(deps).flatMap((dep) => Object.entries(COMPONENT_LIBRARIES).filter(([k]) => (k.endsWith('/') ? dep.startsWith(k) : dep === k)).map(([, v]) => v)));
  if (shadcn) componentLibraries.unshift('shadcn');
  const icons = unique(Object.keys(deps).filter((d) => ICON_SETS[d]).map((d) => ICON_SETS[d]));
  const styling = unique([
    ...(tailwind ? [`tailwind-v${tailwind.major ?? '?'}`] : []),
    ...Object.keys(deps).filter((d) => STYLING[d]).map((d) => STYLING[d]),
    ...(files.some((f) => /\.module\.(css|scss)$/.test(f.rel)) ? ['css-modules'] : []),
    ...(styleFiles.length && !tailwind ? ['css'] : []),
  ]);

  const tokenFiles = files.filter((f) => /(^|\/)(tokens?|design-tokens)(\/[^/]+)?\.json$|\.tokens\.json$/.test(f.rel)).map((f) => f.rel);
  let format = 'none';
  if (tokens.some((t) => t.scope === 'theme')) format = 'tailwind-v4-theme';
  else if (shadcn) format = 'shadcn';
  else if (tokens.some((t) => t.scope === 'tailwind-config')) format = 'tailwind-v3-config';
  else if (tokens.length) format = 'css-variables';
  else if (tokenFiles.length) format = 'tokens-json';

  // brand
  const brandColors = tokens.filter((t) => /(primary|brand|accent)(?!-foreground)/i.test(t.name) && !/foreground/i.test(t.name) && t.scope !== 'dark').slice(0, 12);
  let themeColor = null;
  for (const rel of ['public/manifest.json', 'public/site.webmanifest', 'static/manifest.json', 'manifest.json', 'site.webmanifest']) {
    const manifest = readJson(root, rel);
    if (manifest?.theme_color) { themeColor = { value: manifest.theme_color, source: rel }; break; }
  }
  const logos = files.filter((f) => /(^|\/)(logo|brand|wordmark|logomark)[\w-]*\.(svg|png|webp)$/i.test(f.rel)).map((f) => f.rel).slice(0, 10);

  for (const dep of A11Y_DEPS) if (deps[dep]) a11ySignals.push(`dependency ${dep}`);

  const content = detectContent(root, allFiles);
  const readme = findReadme(root, files);
  let readmeInfo = null;
  if (readme) {
    let text = '';
    try {
      if (statSync(readme.abs).size <= MAX_READ_BYTES) text = readFileSync(readme.abs, 'utf8');
    } catch {
      // unreadable files count as empty
    }
    readmeInfo = { file: readme.rel, ...readmeFacts(text) };
  }

  const gitignore = readText(root, '.gitignore');
  const project = { name: pkg?.name ?? path.basename(root), description: pkg?.description ?? null, readme: readmeInfo };
  const routes = detectRoutes(root, files, framework);
  const own = detectModels(root, files);
  const models = unique([...own, ...modelsOutside(root)], (m) => `${m.name}|${m.source}`).slice(0, 60);
  // Logos and icons name the brand, not the world it sells in.
  const images = files.filter((f) => IMAGE_FILE.test(f.rel) && !/(^|\/)(logo|brand|wordmark|logomark|favicon|icons?|apple-touch)[\w-]*\./i.test(f.rel)).map((f) => base(f.rel).replace(IMAGE_FILE, '')).slice(0, 200);
  const sector = sectorOf({
    name: project.name,
    description: project.description,
    'readme title': readmeInfo?.title,
    'readme summary': readmeInfo?.summary,
    route: routes.map((r) => r.route),
    model: models.map((m) => m.name),
    image: images,
  });
  const result = {
    root: toPosix(root),
    project,
    sector,
    workspaces: detectWorkspaces(root, pkg),
    stack: { framework, frameworkVersion: version, styling, tailwind, shadcn, componentLibraries: unique(componentLibraries), icons, darkMode, defaultMode: darkMode === 'none' ? null : detectDefaultMode(root, files) },
    tokens: { format, files: unique([...tokens.map((t) => t.file), ...tokenFiles]), items: tokens.slice(0, 150) },
    fonts: detectFonts(root, files, deps),
    routes,
    areas: areasOf(routes),
    models,
    content: { sources: content.sources },
    locale: detectLocale(root, files, content.locales),
    brand: { colors: brandColors, themeColor, logos },
    accessibility: { signals: unique(a11ySignals) },
    vitrina: { ignored: /^\/?\.vitrina\/?\s*$/m.test(gitignore), briefExists: existsSync(path.join(root, '.vitrina', 'brief.json')) },
    stats: { files: allFiles.length, testFiles: allFiles.length - files.length, truncated },
  };
  textCache = new Map();
  return result;
}

// ---------------------------------------------------------------------------
// Brief check
// ---------------------------------------------------------------------------

/** Screen archetypes the recipes compose (reference/directions/<id>.md, Composition and Hero moments). */
export const ARCHETYPES = ['table', 'board', 'detail', 'comparison', 'dashboard', 'form', 'landing'];

export const FRAMEWORK_IDS = [...FRAMEWORKS.map(([name]) => name), 'html', 'other'];

const PLACEHOLDER = [
  /\blorem\b|\bipsum\b|dolor sit/i,
  /\b(john|jane) doe\b/i,
  /\bacme\b/i,
  /\bexample\.(com|org|net)\b/i,
  /\b123 main st/i,
  /\b(your company|company name|placeholder|sample text)\b/i,
];
const JUNK_VALUE = /^(foo|bar|baz|qux|test|asdf|xxx|tbd|todo)$/i;

/** Product tags from the skill's directions reference, the single source of the vocabulary. */
export function productTags() {
  const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'reference', 'directions.md');
  const section = readFileSync(file, 'utf8').split('## Product tags')[1]?.split('\n## ')[0] ?? '';
  return [...section.matchAll(/^\| `([a-z0-9-]+)` \|/gm)].map((m) => m[1]);
}

function strings(value, out = []) {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => strings(v, out));
  return out;
}

const isColor = (v) => typeof v === 'string' && /^(#[0-9a-f]{3,8}|(rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|color)\(.+\))$/i.test(v.trim());

/** Validates a brief object. Returns a list of error messages; empty means valid. */
export function checkBrief(brief, tags = productTags()) {
  const errors = [];
  const err = (msg) => errors.push(msg);
  if (!brief || typeof brief !== 'object') return ['brief must be a JSON object'];

  if (brief.version !== 1) err('"version" must be 1');
  if (!brief.project?.name) err('"project.name" is required');
  if (!brief.project?.description) err('"project.description" is required: one sentence on what the product does');

  if (!Array.isArray(brief.product) || brief.product.length < 1 || brief.product.length > 3) err('"product" must list 1–3 tags');
  else for (const tag of brief.product) if (!tags.includes(tag)) err(`"product" tag "${tag}" is not in the vocabulary: ${tags.join(', ')}`);

  if (brief.sector !== undefined) {
    const ids = loadSectors().map((s) => s.id);
    if (!ids.includes(brief.sector?.id)) err(`"sector.id" must be one of ${ids.join(', ')}; leave "sector" out when none fits`);
    if (!Array.isArray(brief.sector?.evidence) || !brief.sector.evidence.length || brief.sector.evidence.some((e) => typeof e !== 'string' || !e.trim())) err('"sector.evidence" must list the words that point to the sector, such as "description: café"');
  }

  if (!FRAMEWORK_IDS.includes(brief.stack?.framework)) err(`"stack.framework" must be one of ${FRAMEWORK_IDS.join(', ')}`);
  if (!brief.stack?.tokens?.format) err('"stack.tokens.format" is required (use "none" when the project has no tokens)');

  if (brief.rejected !== undefined) {
    const r = brief.rejected;
    if (typeof r?.why !== 'string' || !r.why.trim()) err('"rejected.why" must hold the user\'s words about the current look they reject');
    if (r?.accent !== undefined && !isColor(r.accent)) err('"rejected.accent" must be a color such as "oklch(0.74 0.16 60)" or "#f59e0b"');
    if (r?.fonts !== undefined && (!Array.isArray(r.fonts) || r.fonts.some((x) => typeof x !== 'string' || !x.trim()))) err('"rejected.fonts" must list font family names');
  }
  if (brief.areas !== undefined && (!Array.isArray(brief.areas) || !brief.areas.length || brief.areas.some((a) => typeof a !== 'string' || !a.trim()))) {
    err('"areas" must list the product\'s top-level areas by the names its navigation shows, such as "Vacantes"');
  }
  const screens = brief.screens;
  if (!Array.isArray(screens) || screens.length < 2 || screens.length > 3) err('"screens" must list 2–3 key screens');
  else {
    const ids = new Set();
    for (const [i, s] of screens.entries()) {
      const where = `screens[${i}]`;
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s?.id ?? '')) err(`${where}.id must be kebab-case`);
      else if (ids.has(s.id)) err(`${where}.id "${s.id}" is repeated`);
      else ids.add(s.id);
      if (!s?.name) err(`${where}.name is required`);
      if (!s?.route && !s?.file) err(`${where} needs a route or a file`);
      if (!s?.why) err(`${where}.why is required: why this screen matters`);
      if (!Array.isArray(s?.regions) || s.regions.length === 0) err(`${where}.regions must list the screen's layout regions`);
      if (s?.archetype !== undefined && !ARCHETYPES.includes(s.archetype)) err(`${where}.archetype must be one of ${ARCHETYPES.join(', ')}`);
    }
  }

  const entities = brief.content?.entities;
  const records = entities && typeof entities === 'object' ? Object.values(entities).filter(Array.isArray).reduce((n, list) => n + list.length, 0) : 0;
  if (records === 0) err('"content.entities" must hold real records for the key screens');
  if (!Array.isArray(brief.content?.sources) || brief.content.sources.length === 0) err('"content.sources" must name the files the content came from');

  for (const text of strings(brief.content)) {
    const hit = PLACEHOLDER.find((re) => re.test(text));
    if (hit) { err(`content contains placeholder text: "${text.slice(0, 60)}"`); break; }
    if (JUNK_VALUE.test(text.trim())) { err(`content contains a junk value: "${text}"`); break; }
  }

  const c = brief.constraints ?? {};
  if (!/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(c.locale ?? '')) err('"constraints.locale" must be a BCP 47 tag such as "es-MX"');
  if (!['ltr', 'rtl'].includes(c.dir)) err('"constraints.dir" must be "ltr" or "rtl"');
  if (!Array.isArray(c.modes) || c.modes.length === 0 || c.modes.some((m) => !['light', 'dark'].includes(m))) err('"constraints.modes" must list "light", "dark" or both');
  for (const color of c.brand?.colors ?? []) if (!isColor(color?.value)) err(`brand color "${color?.name ?? '?'}" has an unreadable value "${color?.value}"`);

  if (!Array.isArray(brief.assumptions)) err('"assumptions" must be a list (empty if none)');
  if (!Array.isArray(brief.questions)) err('"questions" must be a list (empty if none were asked)');
  else if (brief.questions.length > 2) err(`"questions" has ${brief.questions.length} entries; ask at most 2`);

  return errors;
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

export function main(args, { log = console.log, cwd = process.cwd() } = {}) {
  const checkAt = args.indexOf('--check');
  if (checkAt !== -1) {
    const file = path.resolve(cwd, args[checkAt + 1] ?? '.vitrina/brief.json');
    let brief;
    try {
      brief = JSON.parse(readFileSync(file, 'utf8'));
    } catch (error) {
      log(`FAIL ${toPosix(path.relative(cwd, file))}\n  error: cannot read JSON: ${error.message}`);
      return 1;
    }
    const errors = checkBrief(brief);
    log(`${errors.length ? 'FAIL' : 'ok  '} ${toPosix(path.relative(cwd, file))}`);
    for (const message of errors) log(`  error: ${message}`);
    return errors.length ? 1 : 0;
  }
  const dir = path.resolve(cwd, args.find((a) => !a.startsWith('-')) ?? '.');
  if (!existsSync(dir)) {
    log(`Folder not found: ${dir}`);
    return 1;
  }
  log(JSON.stringify(scan(dir), null, 2));
  return 0;
}

function isEntryPoint() {
  if (!process.argv[1]) return false;
  const self = fileURLToPath(import.meta.url);
  const invoked = path.resolve(process.argv[1]);
  return process.platform === 'win32' ? self.toLowerCase() === invoked.toLowerCase() : self === invoked;
}

if (isEntryPoint()) process.exitCode = main(process.argv.slice(2));
