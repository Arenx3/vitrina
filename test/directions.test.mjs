import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const reference = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'vitrina', 'reference');
const read = (file) => readFileSync(path.join(reference, file), 'utf8').replace(/\r\n/g, '\n');

const AXES = {
  theme: ['light-neutral', 'light-tinted', 'dark'],
  density: ['compact', 'regular', 'spacious'],
  typography: ['single-sans', 'sans-accent', 'serif-display'],
  depth: ['borders', 'one-shadow', 'layered'],
  expressiveness: ['restrained', 'signature', 'bold'],
};
const SPACE = [0, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96];
// Ranges from reference/layout.md, density table.
const DENSITY = {
  compact: { 'control-h': [28, 32], 'control-px': [8, 10], 'row-h': [32, 36], 'gap-item': [4, 8], 'gap-group': [16, 20], 'gap-section': [24, 32], 'pad-card': [12, 16], 'pad-page': [16, 24], icon: [14, 16], sidebar: [200, 232], topbar: [44, 48] },
  regular: { 'control-h': [36, 40], 'control-px': [12, 16], 'row-h': [40, 48], 'gap-item': [8, 12], 'gap-group': [24, 24], 'gap-section': [40, 48], 'pad-card': [16, 24], 'pad-page': [24, 32], icon: [16, 18], sidebar: [232, 256], topbar: [52, 56] },
  spacious: { 'control-h': [44, 48], 'control-px': [16, 20], 'row-h': [52, 60], 'gap-item': [12, 16], 'gap-group': [32, 40], 'gap-section': [64, 80], 'pad-card': [24, 32], 'pad-page': [32, 48], icon: [18, 20], sidebar: [256, 288], topbar: [64, 72] },
};
const TAGS = ['data-dense', 'b2b-saas', 'devtools', 'analytics', 'ecommerce', 'marketing', 'editorial', 'health', 'public-service', 'education', 'consumer', 'creative'];
const inRange = (value, [min, max]) => value >= min && value <= max;
const ARCHETYPES = ['navigation', 'table', 'board', 'detail', 'comparison', 'dashboard', 'form', 'landing'];
// Measurable: a number, or a token or CSS value in backticks.
const MEASURABLE = /\d|`[^`]+`/;

/** A recipe's ## section body, up to the next ## heading. */
const section = (markdown, title) => new RegExp(`^## ${title}\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm').exec(markdown)?.[1] ?? null;
/** The rows of a two-column archetype table: [archetype, text]. */
const archetypeRows = (body) => (body ?? '').split('\n').map((l) => /^\| ([a-z]+) \| (.+) \|$/.exec(l)).filter(Boolean).map((m) => [m[1], m[2]]);

/** Color roles, read from the role table in tokens.md so the two cannot drift apart. */
function colorRoles() {
  const section = read('tokens.md').split('## Color roles')[1].split('\n## ')[0];
  const roles = [];
  for (const line of section.split('\n')) {
    const firstCell = /^\| ([^|]+) \|/.exec(line);
    if (firstCell && !/^(Role|-+)$/.test(firstCell[1].trim())) roles.push(...[...firstCell[1].matchAll(/`([^`]+)`/g)].map((m) => m[1]));
  }
  return roles;
}

function loadRecipe(file) {
  const markdown = read(path.join('directions', file));
  const blocks = [...markdown.matchAll(/```json\n([\s\S]*?)\n```/g)];
  assert.equal(blocks.length, 1, `${file} must contain exactly one json block`);
  const listItem = (label) => {
    const match = new RegExp(`^- \\*\\*${label}:\\*\\* (.*)$`, 'm').exec(markdown);
    return match ? [...match[1].matchAll(/`([^`]+)`/g)].map((m) => m[1]) : [];
  };
  return {
    file,
    markdown,
    title: /^# (.+)$/m.exec(markdown)?.[1],
    tokens: JSON.parse(blocks[0][1]),
    fit: listItem('Best fit'),
    avoid: listItem('Avoid for'),
  };
}

const files = readdirSync(path.join(reference, 'directions')).filter((f) => f.endsWith('.md')).sort();
const recipes = files.map(loadRecipe);
const ROLES = colorRoles();

describe('direction recipes', () => {
  it('has a library of at least 12 recipes', () => {
    assert.ok(recipes.length >= 12, `found ${recipes.length}`);
  });

  it('reads the color roles from tokens.md', () => {
    assert.ok(ROLES.length >= 20 && ROLES.includes('accent-text') && ROLES.includes('on-danger'), ROLES.join(', '));
  });

  for (const recipe of recipes) {
    describe(recipe.file, () => {
      const t = recipe.tokens;

      it('names itself after its file and title', () => {
        assert.equal(t.id, path.basename(recipe.file, '.md'));
        assert.equal(t.name, recipe.title);
      });

      it('sits on valid axis positions, matching its axis table', () => {
        assert.deepEqual(Object.keys(t.axes), Object.keys(AXES));
        for (const [axis, value] of Object.entries(t.axes)) {
          assert.ok(AXES[axis].includes(value), `${axis}: ${value}`);
          assert.match(recipe.markdown, new RegExp(`\\| ${axis} \\| \`${value}\` \\|`));
        }
      });

      it('declares fit and avoid tags from the vocabulary, without overlap', () => {
        assert.ok(recipe.fit.length >= 2, 'at least two fit tags');
        for (const tag of [...recipe.fit, ...recipe.avoid]) assert.ok(TAGS.includes(tag), tag);
        assert.deepEqual(recipe.fit.filter((tag) => recipe.avoid.includes(tag)), []);
      });

      it('has a signature and loads its fonts from Google Fonts with a fallback', () => {
        assert.ok(t.signature.length > 20);
        assert.match(t.font.import, /^https:\/\/fonts\.googleapis\.com\/css2\?family=.+&display=swap$/);
        assert.match(t.font.sans, /, (system-ui|sans-serif)/);
        assert.match(t.font.mono, /monospace$/);
        if (t.font.display !== null) assert.match(t.font.display, /, (ui-serif|system-ui|sans-serif)/);
        assert.equal(t.font.display === null, t.axes.typography === 'single-sans' || !Object.values(t.text).some((s) => s.family === 'display'));
      });

      it('follows the type rules', () => {
        for (const step of ['xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl']) assert.ok(t.text[step], `missing step ${step}`);
        let previous = Infinity;
        for (const [step, s] of Object.entries(t.text)) {
          assert.ok(s.size >= 11, `${step} below 11px`);
          assert.equal(s.line % 2, 0, `${step} line height is odd`);
          const ratio = s.line / s.size;
          const range = s.size >= 40 ? [1.0, 1.15] : s.size >= 20 ? [1.15, 1.3] : [1.3, 1.55];
          assert.ok(inRange(ratio, range), `${step} line ratio ${ratio.toFixed(2)}`);
          if (['xl', '2xl', '3xl', 'display'].includes(step)) {
            assert.ok(ratio <= previous + 1e-9, `${step} line ratio grows`);
            previous = ratio;
          }
          if (s.family) assert.ok(['display', 'mono'].includes(s.family) && t.font[s.family], `${step} family`);
        }
      });

      it('uses the spacing scale and its density column', () => {
        assert.deepEqual(t.space, SPACE);
        for (const [key, range] of Object.entries(DENSITY[t.axes.density])) {
          assert.ok(inRange(t.density[key], range), `${key} ${t.density[key]} outside ${range}`);
        }
        assert.ok(t.density['gap-group'] >= 2 * t.density['gap-item'], 'gap-group ≥ 2 × gap-item');
        assert.ok(t.density['gap-section'] >= 1.5 * t.density['gap-group'], 'gap-section ≥ 1.5 × gap-group');
      });

      it('defines radius, border width and motion', () => {
        assert.deepEqual(Object.keys(t.radius), ['sm', 'md', 'lg', 'full']);
        assert.ok(t.radius.sm <= t.radius.md && t.radius.md <= t.radius.lg);
        assert.ok([1, 2].includes(t['border-width']));
        for (const key of ['fast', 'base', 'slow']) assert.ok(inRange(t.motion[key], [100, 400]), key);
        for (const key of ['ease-out', 'ease-in', 'ease-in-out']) assert.match(t.motion[key], /^cubic-bezier\(/);
        assert.equal('ease-spring' in t.motion, t.axes.expressiveness === 'bold');
        if (t.motion['ease-spring']) assert.match(t.motion['ease-spring'], /^linear\(0, .*, 1\)$/);
      });

      it('defines every color role and shadow level in both modes', () => {
        for (const mode of ['light', 'dark']) {
          assert.deepEqual(Object.keys(t.modes[mode].color).sort(), [...ROLES].sort(), `${mode} roles`);
          for (const [role, value] of Object.entries(t.modes[mode].color)) {
            assert.match(value, /^oklch\(\d(\.\d+)? \d(\.\d+)? \d{1,3}( \/ \d?\.\d+)?\)$/, `${mode} ${role}`);
          }
          assert.deepEqual(Object.keys(t.modes[mode].shadow), ['1', '2', '3']);
        }
      });

      it('composes every screen archetype with measurable layouts', () => {
        const rows = archetypeRows(section(recipe.markdown, 'Composition'));
        assert.deepEqual(rows.map(([a]) => a), ARCHETYPES);
        for (const [a, text] of rows) assert.match(text, MEASURABLE, `${a}: ${text}`);
      });

      it('folds a fixed list pane on board and comparison screens, so 1440 px holds 4 columns', () => {
        const rows = new Map(archetypeRows(section(recipe.markdown, 'Composition')));
        const nav = rows.get('navigation');
        if (!/\ba list \d+ px\b/.test(nav)) return;
        assert.match(nav, /on board and comparison screens the list pane folds away/);
        const sidebar = Number(/`sidebar` (\d+) px/.exec(nav)[1]);
        for (const a of ['board', 'comparison']) {
          const text = rows.get(a);
          assert.match(text, /^The list pane folds away/, a);
          const [, column, gap] = /(\d+) px(?: wide)?, (\d+) px apart/.exec(text).map(Number);
          // The content beside the navigation, less a 24 px page gutter on each side.
          const room = 1440 - sidebar - 2 * 24;
          assert.ok(Math.floor((room + gap) / (column + gap)) >= 4, `${a}: ${room} px holds fewer than 4 columns of ${column} px`);
        }
      });

      it('gives a top bar a sidebar form past 5 areas, as wide as its sidebar token', () => {
        const nav = new Map(archetypeRows(section(recipe.markdown, 'Composition'))).get('navigation');
        const [own, form] = nav.split(/\. Sidebar form, past 5 areas: /);
        if (/`sidebar`|rail|navigation tree|three panes/i.test(own)) {
          assert.equal(form, undefined, 'a recipe with a sidebar needs no sidebar form');
          return;
        }
        assert.ok(form, 'a top-bar recipe says what its navigation becomes past 5 areas');
        assert.equal(Number(/^a `sidebar` (\d+) px/.exec(form)?.[1]), t.density.sidebar);
        assert.match(form, /current|active/, 'the form marks the current area');
      });

      it('names a hero moment for every archetype but navigation', () => {
        const rows = archetypeRows(section(recipe.markdown, 'Hero moments'));
        assert.deepEqual(rows.map(([a]) => a), ARCHETYPES.slice(1));
        for (const [a, text] of rows) assert.match(text, MEASURABLE, `${a}: ${text}`);
      });

      it('lists 6–10 craft details, each with a value', () => {
        const bullets = (section(recipe.markdown, 'Craft') ?? '').split('\n').filter((l) => l.startsWith('- '));
        assert.ok(bullets.length >= 6 && bullets.length <= 10, `${bullets.length} craft bullets`);
        for (const b of bullets) assert.match(b, /^- \*\*[^*]+:\*\* .*(\d|`[a-z-]+: [^`]+`)/, b);
      });

      it('keeps its sections in order, before the tokens', () => {
        const order = ['Signature', 'Build notes', 'Composition', 'Craft', 'Hero moments', 'Tokens'].map((s) => recipe.markdown.indexOf(`\n## ${s}\n`));
        assert.ok(order.every((at, i) => at > 0 && (i === 0 || at > order[i - 1])), order.join(', '));
      });

      it('uses the display step only when its type scale has one', () => {
        if (t.text.display) return;
        const design = ['Composition', 'Craft', 'Hero moments'].map((s) => section(recipe.markdown, s)).join('\n');
        assert.doesNotMatch(design, /`display`/);
      });
    });
  }
});

describe('direction library', () => {
  const distance = (a, b) => Object.keys(AXES).filter((axis) => a.tokens.axes[axis] !== b.tokens.axes[axis]).length;

  it('keeps every pair at least 2 axes apart, so no recipe is a near copy of another', () => {
    for (let i = 0; i < recipes.length; i++) {
      for (let j = i + 1; j < recipes.length; j++) {
        assert.ok(distance(recipes[i], recipes[j]) >= 2, `${recipes[i].tokens.id} and ${recipes[j].tokens.id}`);
      }
    }
  });

  it('has a bold recipe that fits dense products, for one loud option in their runs', () => {
    const loud = recipes.filter((r) => r.tokens.axes.expressiveness === 'bold' && r.fit.includes('data-dense') && !r.avoid.includes('data-dense'));
    assert.ok(loud.length >= 2, loud.map((r) => r.tokens.id).join(', '));
  });

  it('uses every axis position at least 3 times', () => {
    for (const [axis, positions] of Object.entries(AXES)) {
      for (const position of positions) {
        const count = recipes.filter((r) => r.tokens.axes[axis] === position).length;
        assert.ok(count >= 3, `${axis} ${position}: ${count}`);
      }
    }
  });

  it('gives every recipe its own primary family', () => {
    const primary = recipes.map((r) => r.tokens.font.sans.split(',')[0]);
    assert.equal(new Set(primary).size, primary.length);
  });

  it('offers at least 3 usable recipes that fit each product tag', () => {
    for (const tag of TAGS) {
      const fitting = recipes.filter((r) => r.fit.includes(tag) && !r.avoid.includes(tag));
      assert.ok(fitting.length >= 3, `${tag}: ${fitting.length}`);
    }
  });

  it('lays out navigation and every archetype differently in each recipe', () => {
    for (const a of ARCHETYPES) {
      const layouts = recipes.map((r) => new Map(archetypeRows(section(r.markdown, 'Composition'))).get(a));
      assert.equal(new Set(layouts).size, recipes.length, a);
    }
    const shells = recipes.map((r) => /sidebar|rail|top bar|command bar|three columns|three panes/i.exec(new Map(archetypeRows(section(r.markdown, 'Composition'))).get('navigation'))?.[0].toLowerCase());
    assert.ok(shells.every(Boolean), shells.join(', '));
    assert.ok(new Set(shells).size >= 5, `only ${new Set(shells).size} navigation shells: ${shells.join(', ')}`);
  });

  it('lists every recipe in directions.md with the same axes and tags', () => {
    const index = read('directions.md');
    for (const r of recipes) {
      const { name, id, axes } = r.tokens;
      const row = new RegExp(`^\\| \\[${name}\\]\\(directions/${id}\\.md\\) \\| ${Object.values(axes).join(' \\| ')} \\|`, 'm');
      assert.match(index, row, `${id} library row`);
      const tags = new RegExp(`^\\| ${name} \\| ${r.fit.join(', ')} \\| ${r.avoid.join(', ')} \\|$`, 'm');
      assert.match(index, tags, `${id} tag row`);
    }
  });
});
