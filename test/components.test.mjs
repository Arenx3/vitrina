import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  checkComponent,
  classTokens,
  componentRecipes,
  cvaEntry,
  findComponents,
  findSizedControls,
  parseClass,
  partOf,
  recipeText,
  sizedControls,
  vocabulary,
} from '../skills/vitrina/scripts/components.mjs';
import { BUTTON, BUTTON_PORTED, CARD, CARD_PORTED, SELECT, SELECT_PORTED, SIDEBAR, TABLE, TOGGLE, TOGGLE_PORTED } from './helpers/components.mjs';
import { recipe } from './helpers/preview.mjs';

const SHADCN = { '--color-accent': ['--primary', '--sidebar-primary'], '--color-accent-soft': ['--accent', '--sidebar-accent'], '--color-focus': ['--ring'], '--color-border': ['--border'], '--color-surface-2': ['--secondary', '--muted'] };
const shadcnVocab = (tokens, options = {}) => vocabulary(tokens, { tailwind: 4, nameOf: (t) => SHADCN[t]?.[0] ?? t, namesOf: (t) => SHADCN[t] ?? [], ...options });
const checks = (kind, text, tokens = recipe('ledger'), vocab = shadcnVocab(tokens)) => checkComponent(kind, text, { tokens, vocab, monoFigures: true });
const names = (findings) => findings.map((f) => f.check);

describe('finding components', () => {
  it('takes the file named after each component, ui/ first, never a test', () => {
    const files = ['src/components/button.tsx', 'src/components/ui/button.tsx', 'src/components/ui/button.test.tsx', 'src/components/ui/card.jsx', 'components/ui/sidebar.tsx', 'components/ui/toggle.tsx', 'components/ui/toggle-group.tsx', 'app/page.tsx', 'src/table.tsx'];
    assert.deepEqual(findComponents(files), { button: 'src/components/ui/button.tsx', card: 'src/components/ui/card.jsx', toggle: 'components/ui/toggle.tsx', sidebar: 'components/ui/sidebar.tsx' });
  });

  it('takes select.tsx as the select, never a component that wraps one', () => {
    const files = ['src/components/choice-select.tsx', 'src/components/role-select.tsx', 'src/components/ui/select.tsx'];
    assert.deepEqual(findComponents(files), { select: 'src/components/ui/select.tsx' });
  });
});

describe('reading classes', () => {
  it('splits variants from the utility, brackets kept whole', () => {
    assert.deepEqual(parseClass('dark:hover:bg-primary/90'), { token: 'dark:hover:bg-primary/90', variants: ['dark', 'hover'], utility: 'bg-primary/90' });
    assert.deepEqual(parseClass("[&_svg:not([class*='size-'])]:size-4").variants, ["[&_svg:not([class*='size-'])]"]);
    assert.equal(parseClass('data-[state=open]:!p-2').utility, 'p-2');
    assert.ok(classTokens(CARD).some((c) => c.utility === 'rounded-xl'));
  });

  it('reads one cva variant', () => {
    assert.equal(cvaEntry(BUTTON, 'size', 'default'), 'h-9 px-4 py-2 has-[>svg]:px-3');
    assert.equal(cvaEntry(BUTTON, 'variant', 'ghost'), 'hover:bg-accent hover:text-accent-foreground');
    assert.equal(cvaEntry(CARD, 'size', 'default'), null);
  });
});

describe('vocabulary', () => {
  const ledger = recipe('ledger');

  it('writes tokens the way each kind of project reads them', () => {
    const v4 = shadcnVocab(ledger);
    assert.equal(v4.color('accent'), 'primary');
    assert.deepEqual(v4.colors('accent-soft'), ['accent', 'sidebar-accent']);
    assert.equal(v4.color('accent-hover'), 'accent-hover');
    assert.equal(v4.space('control-h'), '(--control-h)');
    assert.equal(v4.duration('fast'), '(--duration-fast)');
    const v3 = vocabulary(ledger, { tailwind: 3 });
    assert.equal(v3.space('control-h'), 'control-h');
    assert.equal(v3.duration('fast'), 'fast');
    const css = vocabulary(ledger, { tailwind: null });
    assert.equal(css.cssSpace('row-h'), 'var(--row-h)');
  });

  it('writes a token apply could not write as its value', () => {
    const v = shadcnVocab(ledger, { skipped: new Set(['--sidebar']) });
    assert.equal(v.space('sidebar'), '56');
    assert.equal(v.cssSpace('sidebar'), '224px');
  });
});

describe('component recipes', () => {
  const part = (recipes, kind, name, tailwind = 4) => recipeText(recipes.find((r) => r.kind === kind).parts.find(([p]) => p === name)[1], tailwind);

  it('follow the depth axis', () => {
    const ledger = componentRecipes(recipe('ledger'), shadcnVocab(recipe('ledger')));
    assert.match(part(ledger, 'card', 'Surface'), /^rounded-lg bg-surface text-text p-\(--pad-card\) shadow-1$/);
    assert.match(part(ledger, 'tabs', 'Trigger'), /aria-selected:border-primary/);
    const signal = componentRecipes(recipe('signal'), shadcnVocab(recipe('signal')));
    assert.match(part(signal, 'card', 'Surface'), /border border-border shadow-none$/);
    const atelier = componentRecipes(recipe('atelier'), shadcnVocab(recipe('atelier')));
    assert.match(part(atelier, 'tabs', 'List'), /bg-secondary/);
    assert.match(part(atelier, 'tabs', 'Trigger'), /aria-selected:shadow-1/);
  });

  it('give the select trigger the same control values as the input', () => {
    const r = componentRecipes(recipe('ledger'), shadcnVocab(recipe('ledger')));
    assert.match(part(r, 'select', 'Trigger'), /^h-\(--control-h\) px-\(--control-px\) rounded-md .*focus-visible:ring-2/);
  });

  it('keep the input at 16 px on phones when the body size is under it', () => {
    const ledger = componentRecipes(recipe('ledger'), shadcnVocab(recipe('ledger')));
    assert.match(part(ledger, 'input', 'Field'), / text-base max-md:text-\[16px\] /);
    assert.match(part(ledger, 'input', 'Field', null), /@media \(max-width: 767px\) \{ font-size: 16px \}/);
    assert.doesNotMatch(part(ledger, 'select', 'Trigger'), /max-md/, 'a select trigger is a button: it takes no keyboard');
    const clinic = componentRecipes(recipe('clinic'), shadcnVocab(recipe('clinic')));
    assert.doesNotMatch(part(clinic, 'input', 'Field'), /max-md/, 'a 16 px body needs no floor');
  });

  it('give a toggle the control height and a pressed state on accent-soft', () => {
    const r = componentRecipes(recipe('ledger'), shadcnVocab(recipe('ledger')));
    assert.match(part(r, 'toggle', 'Base'), /^h-\(--control-h\) px-\(--control-px\) rounded-md text-sm font-medium text-text-muted hover:bg-secondary hover:text-text .*focus-visible:ring-2/);
    assert.equal(part(r, 'toggle', 'Pressed'), 'aria-pressed:bg-accent aria-pressed:text-accent-text');
    assert.equal(part(r, 'toggle', 'Pressed', null), '[aria-pressed="true"] { background: var(--accent) } [aria-pressed="true"] { color: var(--color-accent-text) }');
  });

  it('carry focus, hover, motion and figures as measured values', () => {
    const r = componentRecipes(recipe('ledger'), shadcnVocab(recipe('ledger')), { monoFigures: true });
    assert.equal(part(r, 'button', 'Base'), 'h-(--control-h) px-(--control-px) rounded-md text-base font-medium transition-colors duration-(--duration-fast) ease-out focus-visible:ring-2 focus-visible:ring-ring shadow-none');
    assert.equal(part(r, 'button', 'Primary'), 'bg-primary text-on-accent hover:bg-accent-hover');
    assert.equal(part(r, 'table', 'Figures'), 'text-right font-mono');
    assert.equal(part(r, 'table', 'Row'), 'border-b border-border hover:bg-secondary data-[state=selected]:bg-accent');
    const bold = componentRecipes(recipe('poster'), shadcnVocab(recipe('poster')));
    assert.match(part(bold, 'button', 'Base'), /active:scale-\[0\.98\]$/);
  });

  it('come as CSS for a project without Tailwind', () => {
    const r = componentRecipes(recipe('ledger'), vocabulary(recipe('ledger')));
    const base = part(r, 'button', 'Base', null);
    assert.match(base, /^height: var\(--control-h\); padding-inline: var\(--control-px\); border-radius: var\(--radius-md\);/);
    assert.match(base, /:focus-visible \{ outline: 2px solid var\(--color-focus\); outline-offset: 2px \}/);
    assert.match(part(r, 'button', 'Primary', null), /^background: var\(--color-accent\); color: var\(--color-on-accent\) :hover \{ background: var\(--color-accent-hover\) \}$/);
  });
});

describe('component check', () => {
  it('measures a shadcn button against the direction, and passes its port', () => {
    const found = checks('button', BUTTON);
    assert.deepEqual(names(found), ['Height', 'Padding', 'Depth', 'Focus', 'Hover', 'Motion']);
    const by = Object.fromEntries(found.map((f) => [f.check, f]));
    assert.equal(by.Height.detail, 'controls are 32 px (control-h); the default size is 36 px (h-9)');
    assert.equal(by.Height.fix, 'h-(--control-h)');
    assert.equal(by.Padding.detail, 'controls pad 10 px a side (control-px); this one pads 16 px (px-4)');
    assert.equal(by.Depth.detail, 'shadow-xs: the direction keeps shadows for cards and overlays');
    assert.equal(by.Focus.detail, "the focus ring is 3 px in a faded color (focus-visible:ring-ring/50); the direction's is 2 px, solid");
    assert.equal(by.Hover.detail, 'the accent hovers by opacity (hover:bg-primary/90)');
    assert.equal(by.Hover.fix, 'hover:bg-accent-hover');
    assert.equal(by.Motion.detail, "transition-all also animates layout; transitions run at Tailwind's 150 ms default; no ease-out");
    assert.deepEqual(checks('button', BUTTON_PORTED), []);
  });

  it('measures a card: radius, padding and depth', () => {
    const found = checks('card', CARD);
    assert.deepEqual(names(found), ['Padding', 'Radius', 'Depth']);
    assert.equal(found[0].detail, 'cards pad 16 px (pad-card); this one pads 24 px (py-6), 24 px (px-6)');
    assert.equal(found[1].detail, "rounded-xl is outside the direction's radii (sm 2 px, md 4 px, lg 6 px, full)");
    assert.equal(found[2].detail, 'cards cast shadow-1; this one has shadow-sm');
    assert.deepEqual(checks('card', CARD_PORTED), []);
    const signal = recipe('signal');
    const borders = checks('card', CARD_PORTED.replace(/py-\(--pad-card\)/, `py-${signal.density['pad-card'] / 4}`).replace('"px-(--pad-card)"', `"px-${signal.density['pad-card'] / 4}"`).replace(/rounded-lg/, 'rounded-md'), signal);
    assert.deepEqual(names(borders), ['Depth']);
    assert.match(borders[0].detail, /^cards sit on a 1 px border with no shadow; this one has no border, shadow-1$/);
    assert.deepEqual(names(checks('card', `cn("rounded-md ring-1 ring-border p-(--pad-card) shadow-none")`, signal)), [], 'a 1 px ring is an edge');
  });

  it('finds an input under 16 px on phones, from the classes that apply at 390 px', () => {
    const field = (cls) => `function Input() { return <input className={cn("${cls}")} /> }`;
    const zoom = (cls, tokens = recipe('ledger')) => checks('input', field(cls), tokens).find((f) => f.check === 'Field zoom');
    const shadcn = zoom('h-8 px-2.5 text-base md:text-sm placeholder:text-muted-foreground');
    assert.equal(shadcn.detail, 'fields are 13 px on phones (text-base); Safari on an iPhone zooms the page in on focus under 16 px');
    assert.equal(shadcn.fix, 'max-md:text-[16px]');
    assert.equal(zoom('h-8 px-2.5').detail, 'fields are 13 px on phones (the body size); Safari on an iPhone zooms the page in on focus under 16 px');
    assert.equal(zoom('h-8 text-base max-md:text-[16px] md:text-sm'), undefined);
    assert.equal(zoom('h-8 text-sm max-sm:text-[1rem]'), undefined);
    assert.equal(zoom('h-8 text-lg md:text-sm', recipe('harbor')), undefined, "harbor's lg is 16 px");
    assert.equal(zoom('h-8 text-base', recipe('clinic')), undefined, 'a 16 px body needs no floor');
  });

  it('measures a toggle like a button, and its pressed state like a selection', () => {
    const found = checks('toggle', TOGGLE);
    assert.deepEqual(names(found), ['Height', 'Padding', 'Depth', 'Focus', 'Selection', 'Motion']);
    const by = Object.fromEntries(found.map((f) => [f.check, f]));
    assert.equal(by.Height.detail, 'controls are 32 px (control-h); the default size is 36 px (h-9)');
    assert.equal(by.Padding.detail, 'controls pad 10 px a side (control-px); this one pads 8 px (px-2)');
    assert.equal(by.Selection.detail, 'the pressed toggle takes data-[state=on]:bg-muted; the direction selects with accent-soft');
    assert.equal(by.Selection.fix, 'aria-pressed:bg-accent');
    assert.deepEqual(checks('toggle', TOGGLE_PORTED), []);
    assert.equal(checks('toggle', TOGGLE.replace(' data-[state=on]:bg-muted', '')).find((f) => f.check === 'Selection').detail, 'no background for the pressed toggle');
  });

  it('measures a table: row height, selection, figures and motion', () => {
    const found = checks('table', TABLE);
    assert.deepEqual(names(found), ['Height', 'Selection', 'Figures', 'Motion']);
    assert.equal(found[0].detail, 'rows are 36 px (row-h); this one is 40 px (h-10)');
    assert.equal(found[1].detail, 'the selected row takes data-[state=selected]:bg-muted; the direction selects with accent-soft');
    assert.equal(found[1].fix, 'data-[state=selected]:bg-accent');
    assert.equal(found[2].fix, 'tabular-nums font-mono');
  });

  it('reads a sidebar width constant, takes every name of a role, and leaves line shadows alone', () => {
    const found = checks('sidebar', SIDEBAR);
    assert.deepEqual(names(found), ['Width', 'Motion']);
    assert.equal(found[0].detail, "the sidebar is 256 px (SIDEBAR_WIDTH 16rem); the direction's is 224 px");
    assert.equal(found[0].fix, 'SIDEBAR_WIDTH = "14rem"');
    assert.equal(found[1].detail, "duration-200 is not one of the direction's durations (120, 180, 240 ms); no ease-out");
  });

  it('measures only the trigger of a select: its default size, start padding, focus and motion', () => {
    const harbor = recipe('harbor');
    const found = checks('select', SELECT, harbor, shadcnVocab(harbor));
    assert.deepEqual(names(found), ['Height', 'Padding', 'Focus', 'Motion'], 'the menu keeps its overlay shadow, radius and transition');
    const by = Object.fromEntries(found.map((f) => [f.check, f]));
    assert.equal(by.Height.detail, 'controls are 36 px (control-h); this one is 32 px (data-[size=default]:h-8)', 'the icons inside are not its height');
    assert.equal(by.Height.fix, 'data-[size=default]:h-(--control-h)');
    assert.equal(by.Padding.detail, 'controls pad 12 px a side (control-px); this one pads 10 px (pl-2.5)');
    assert.equal(by.Padding.fix, 'pl-(--control-px)');
    assert.deepEqual(checks('select', SELECT_PORTED, harbor, shadcnVocab(harbor)), []);
  });

  it('reads one part of a component file, up to the next declaration', () => {
    const trigger = partOf(SELECT, 'SelectTrigger');
    assert.match(trigger, /^function SelectTrigger\(/);
    assert.ok(trigger.includes('data-[size=default]:h-8') && !trigger.includes('SelectContent'));
    assert.equal(partOf('const x = 1', 'SelectTrigger'), 'const x = 1', 'the whole file when the part is not there');
  });

  it('accepts radii built on the radius tokens and flags the rest', () => {
    assert.deepEqual(names(checks('badge', 'cn("rounded-[min(var(--radius-md),10px)] text-xs")')), []);
    assert.deepEqual(names(checks('badge', 'cn("rounded-4xl text-xs")')), ['Radius']);
  });

  it('measures nothing without Tailwind', () => {
    assert.deepEqual(checkComponent('button', BUTTON, { tokens: recipe('ledger'), vocab: vocabulary(recipe('ledger')) }), []);
  });
});

describe('controls sized where they are used', () => {
  const PAGE = [
    'export function Availability() {',
    '  return (',
    '    <form>',
    '      <Input',
    '        value={zone}',
    '        onChange={(event) => setZone(event.target.value)}',
    '        className="h-8 w-64"',
    '      />',
    '      <Button className={cn("sm:h-10 px-2", wide && "h-auto")} onClick={() => save()}>Guardar</Button>',
    '      <SelectTrigger className="h-full" />',
    '      <Inputs className="h-8" />',
    "      <Input className='h-[38px]' />",
    '      <Badge className="h-6" />',
    '      <ToggleGroupItem value="7" className="h-7 px-2">7 d</ToggleGroupItem>',
    '      <ToggleGroup className="h-8" />',
    '    </form>',
    '  )',
    '}',
  ].join('\n');

  it('finds a fixed height on a Button, Input, SelectTrigger or toggle, past arrow functions in its props', () => {
    assert.deepEqual(sizedControls(PAGE), [
      { line: 4, component: 'Input', classes: ['h-8'] },
      { line: 9, component: 'Button', classes: ['sm:h-10'] },
      { line: 12, component: 'Input', classes: ['h-[38px]'] },
      { line: 14, component: 'ToggleGroupItem', classes: ['h-7'] },
    ]);
    assert.deepEqual(sizedControls(PAGE, ['button']), [{ line: 9, component: 'Button', classes: ['sm:h-10'] }], 'only the components the project has');
  });

  it("reads every file that uses them except the components' own and tests", () => {
    const files = { 'src/pages/availability.tsx': PAGE, 'src/components/ui/input.tsx': '<Input className="h-8" />', 'src/pages/availability.test.tsx': PAGE, 'src/styles.css': '.x { height: 8px }' };
    const found = findSizedControls(Object.keys(files), (rel) => files[rel], { button: 'src/components/ui/button.tsx', input: 'src/components/ui/input.tsx' });
    assert.deepEqual(found.map((f) => `${f.file}:${f.line} ${f.component}`), ['src/pages/availability.tsx:4 Input', 'src/pages/availability.tsx:9 Button', 'src/pages/availability.tsx:12 Input']);
    assert.deepEqual(findSizedControls(Object.keys(files), (rel) => files[rel], { card: 'src/components/ui/card.tsx' }), [], 'no control components, nothing to check');
  });
});
