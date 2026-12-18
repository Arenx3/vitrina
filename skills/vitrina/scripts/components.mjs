/**
 * The component pass of apply (reference/apply.md, "Component pass").
 *
 * A component recipe is what each of the project's components takes from the chosen
 * direction: height, padding, radius, depth, focus, hover, selection and motion, written as
 * Tailwind classes on the project's own names, or as CSS when the project does not use
 * Tailwind. The component check reads a component's Tailwind classes and measures them
 * against the same values, so the port can be checked before anything is written.
 *
 * Node 18+, no dependencies.
 */

/** The components the pass covers, by the file name the project gives them. */
export const COMPONENTS = ['button', 'card', 'badge', 'input', 'select', 'tabs', 'toggle', 'table', 'sidebar'];

const COMPONENT_FILE = /(?:^|\/)components\/(?:[^/]+\/)*(button|card|badge|input|select|tabs|toggle|table|sidebar)\.(tsx|jsx|vue|svelte|astro)$/;
const TEST_FILE = /(^|\/)(tests?|__tests__|e2e|stories)\/|\.(test|spec|stories)\.[cm]?[jt]sx?$/;

/** The project's file for each component: one named after it under a components folder, `ui/` first. */
export function findComponents(files) {
  const found = {};
  const rank = (p) => (/(^|\/)ui\//.test(p) ? 0 : 1000) + p.length;
  for (const rel of files) {
    const m = COMPONENT_FILE.exec(rel);
    if (!m || TEST_FILE.test(rel)) continue;
    if (!found[m[1]] || rank(rel) < rank(found[m[1]])) found[m[1]] = rel;
  }
  return Object.fromEntries(COMPONENTS.filter((k) => found[k]).map((k) => [k, found[k]]));
}

// ---------------------------------------------------------------------------
// Names: the direction's tokens as this project's utilities
// ---------------------------------------------------------------------------

/** Tailwind v3's default spacing steps; v4 takes any multiple of 0.25. */
const V3_STEPS = new Set([0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 72, 80, 96]);

/**
 * How the project writes each token in a class or a declaration. `tailwind` is 4, 3 or null;
 * `nameOf` gives the project name apply wrote a token under; `skipped` holds the tokens apply
 * could not write (a project variable of the same name holds another kind of value), which are
 * then written as their value.
 */
export function vocabulary(tokens, { tailwind = null, nameOf = (n) => n, namesOf = null, skipped = new Set() } = {}) {
  const roleName = (role) => nameOf(`--color-${role}`);
  const utility = (n) => (n.startsWith('--color-') ? n.slice(8) : n.slice(2));
  const color = (role) => utility(roleName(role));
  // Every utility a role was written under: shadcn gives one token several names (--accent, --sidebar-accent).
  const colors = (role) => {
    const names = namesOf ? namesOf(`--color-${role}`) : [];
    return [...new Set([color(role), ...names.map(utility)])];
  };
  const written = (key) => !skipped.has(`--${key}`);
  const space = (key) => {
    const value = tokens.density?.[key] ?? 0;
    if (written(key)) return tailwind === 3 ? key : `(--${key})`;
    const step = value / 4;
    return (tailwind === 4 && Number.isInteger(step * 4)) || V3_STEPS.has(step) ? String(step) : `[${value}px]`;
  };
  const cssSpace = (key) => (written(key) ? `var(--${key})` : `${tokens.density?.[key] ?? 0}px`);
  const duration = (key) => (tailwind === 3 ? key : `(--duration-${key})`);
  const radiusVar = (key) => `var(${nameOf(`--radius-${key}`)})`;
  return { tailwind, roleName, color, colors, space, cssSpace, duration, radiusVar };
}

const WEIGHT = { 400: 'normal', 500: 'medium', 600: 'semibold', 700: 'bold' };
const SIDE = { b: 'bottom', r: 'right', t: 'top', l: 'left' };
const STATE = {
  hover: ['hover', ':hover'],
  active: ['active', ':active'],
  selected: ['data-[state=selected]', '[data-state="selected"]'],
  current: ['aria-selected', '[aria-selected="true"]'],
  pressed: ['aria-pressed', '[aria-pressed="true"]'],
  item: ['data-[active=true]', '[data-active="true"]'],
  placeholder: ['placeholder', '::placeholder'],
};

/** One recipe value: [Tailwind classes, CSS declarations]. */
function atoms(v) {
  return {
    h: (k) => [`h-${v.space(k)}`, `height: ${v.cssSpace(k)}`],
    w: (k) => [`w-${v.space(k)}`, `width: ${v.cssSpace(k)}`],
    px: (k) => [`px-${v.space(k)}`, `padding-inline: ${v.cssSpace(k)}`],
    p: (k) => [`p-${v.space(k)}`, `padding: ${v.cssSpace(k)}`],
    rounded: (k) => [`rounded-${k}`, `border-radius: ${v.radiusVar(k)}`],
    text: (step) => [`text-${step}`, `font-size: var(--text-${step}); line-height: var(--leading-${step})`],
    weight: (n) => [`font-${WEIGHT[n]}`, `font-weight: ${n}`],
    bg: (role) => [`bg-${v.color(role)}`, `background: var(${v.roleName(role)})`],
    fg: (role) => [`text-${v.color(role)}`, `color: var(${v.roleName(role)})`],
    border: (role, side = '') => [`border${side ? `-${side}` : ''} border-${v.color(role)}`, `border${side ? `-${SIDE[side]}` : ''}: var(--border-width) solid var(${v.roleName(role)})`],
    shadow: (level) => (level ? [`shadow-${level}`, `box-shadow: var(--shadow-${level})`] : ['shadow-none', 'box-shadow: none']),
    motion: () => [`transition-colors duration-${v.duration('fast')} ease-out`, 'transition: color, background-color, border-color, box-shadow var(--duration-fast) var(--ease-out)'],
    focus: () => [`focus-visible:ring-2 focus-visible:ring-${v.color('focus')}`, `:focus-visible { outline: 2px solid var(${v.roleName('focus')}); outline-offset: 2px }`],
    raw: (tw, css) => [tw, css],
  };
}

const on = (state, [tw, css]) => [tw.split(' ').map((c) => `${STATE[state][0]}:${c}`).join(' '), `${STATE[state][1]} { ${css} }`];

/** The text size under which Safari on an iPhone zooms the page into a field that gets focus. */
export const FIELD_FLOOR = 16;

/**
 * The recipe of every component the pass covers: for each, its parts (base, variants, slots)
 * as lists of [Tailwind, CSS] values. `monoFigures`: the direction sets figures in its mono face.
 */
export function componentRecipes(tokens, v, { monoFigures = false } = {}) {
  const A = atoms(v);
  const depth = tokens.axes?.depth;
  const bold = tokens.axes?.expressiveness === 'bold';
  const cardDepth = depth === 'borders' ? [A.border('border'), A.shadow(null)] : [A.shadow('1')];
  // A body size under the floor keeps fields at the floor on phones; it is the platform's value, not the direction's.
  const floor = (tokens.text?.base?.size ?? FIELD_FLOOR) < FIELD_FLOOR ? [A.raw(`max-md:text-[${FIELD_FLOOR}px]`, `@media (max-width: 767px) { font-size: ${FIELD_FLOOR}px }`)] : [];
  const status = ['success', 'warning', 'danger', 'info'].filter((s) => tokens.modes?.light?.color?.[`${s}-soft`]).map((s) => [s[0].toUpperCase() + s.slice(1), [A.bg(`${s}-soft`), A.fg(s)]]);
  const tabs = depth === 'layered'
    ? [
      ['List', [A.h('control-h'), A.rounded('md'), A.bg('surface-2'), A.raw('p-0.5', 'padding: 2px')]],
      ['Trigger', [A.raw('h-full', 'height: 100%'), A.px('control-px'), A.rounded('sm'), A.text('sm'), A.weight(500), A.fg('text-muted'), A.motion(), A.focus(), on('current', A.bg('surface')), on('current', A.fg('text')), on('current', A.shadow('1'))]],
    ]
    : [
      ['List', [A.border('border', 'b')]],
      ['Trigger', [A.h('control-h'), A.px('control-px'), A.text('sm'), A.weight(500), A.fg('text-muted'), A.raw('-mb-px border-b-2 border-transparent', 'margin-bottom: -1px; border-bottom: 2px solid transparent'), on('hover', A.fg('text')), A.motion(), A.focus(), on('current', A.fg('text')), on('current', A.raw(`border-${v.color('accent')}`, `border-bottom-color: var(${v.roleName('accent')})`))]],
    ];
  return [
    { kind: 'button', name: 'Button', parts: [
      ['Base', [A.h('control-h'), A.px('control-px'), A.rounded('md'), A.text('base'), A.weight(500), A.motion(), A.focus(), ...(depth === 'layered' ? [] : [A.shadow(null)]), ...(bold ? [on('active', A.raw('scale-[0.98]', 'transform: scale(0.98)'))] : [])]],
      ['Primary', [A.bg('accent'), A.fg('on-accent'), on('hover', A.bg('accent-hover')), ...(depth === 'layered' ? [A.shadow('1')] : [])]],
      ['Secondary', [A.border('border-strong'), A.bg('surface'), A.fg('text'), on('hover', A.bg('surface-2'))]],
      ['Ghost', [A.fg('text'), on('hover', A.bg('surface-2'))]],
      ['Destructive', [A.bg('danger'), A.fg('on-danger')]],
    ] },
    { kind: 'card', name: 'Card', parts: [['Surface', [A.rounded('lg'), A.bg('surface'), A.fg('text'), A.p('pad-card'), ...cardDepth]]] },
    { kind: 'badge', name: 'Badge', parts: [
      ['Base', [A.rounded('sm'), A.text('xs'), A.weight(500), A.raw('px-1.5', 'padding-inline: 6px')]],
      ['Neutral', [A.bg('surface-2'), A.fg('text-muted')]],
      ['Accent', [A.bg('accent-soft'), A.fg('accent-text')]],
      ...status,
    ] },
    { kind: 'input', name: 'Input', parts: [['Field', [A.h('control-h'), A.px('control-px'), A.rounded('md'), A.border('border-strong'), A.bg('surface'), A.text('base'), ...floor, A.fg('text'), on('placeholder', A.fg('text-subtle')), A.shadow(null), A.motion(), A.focus()]]] },
    { kind: 'select', name: 'Select', parts: [['Trigger', [A.h('control-h'), A.px('control-px'), A.rounded('md'), A.border('border-strong'), A.bg('surface'), A.text('base'), A.fg('text'), A.shadow(null), A.motion(), A.focus()]]] },
    { kind: 'tabs', name: 'Tabs', parts: tabs },
    { kind: 'toggle', name: 'Toggle', parts: [
      ['Base', [A.h('control-h'), A.px('control-px'), A.rounded('md'), A.text('sm'), A.weight(500), A.fg('text-muted'), on('hover', A.bg('surface-2')), on('hover', A.fg('text')), A.motion(), A.focus()]],
      ['Pressed', [on('pressed', A.bg('accent-soft')), on('pressed', A.fg('accent-text'))]],
    ] },
    { kind: 'table', name: 'Table', parts: [
      ['Header cell', [A.h('row-h'), A.px('control-px'), A.text('xs'), A.weight(500), A.fg('text-muted'), A.bg('surface-2')]],
      ['Row', [A.border('border', 'b'), on('hover', A.bg('surface-2')), on('selected', A.bg('accent-soft'))]],
      ['Cell', [A.h('row-h'), A.px('control-px'), A.raw('tabular-nums', 'font-variant-numeric: tabular-nums')]],
      ['Figures', [A.raw('text-right', 'text-align: right'), ...(monoFigures ? [A.raw('font-mono', 'font-family: var(--font-mono)')] : [])]],
    ] },
    { kind: 'sidebar', name: 'Sidebar', parts: [
      ['Panel', [A.w('sidebar'), A.bg('surface'), A.border('border', 'r')]],
      ['Item', [A.h('control-h'), A.px('control-px'), A.rounded('md'), A.text('sm'), A.fg('text-muted'), on('hover', A.bg('surface-2')), on('hover', A.fg('text')), on('item', A.bg('accent-soft')), on('item', A.fg('accent-text')), A.focus()]],
      ['Group label', [A.text('xs'), A.weight(500), A.fg('text-muted')]],
    ] },
  ];
}

/** One recipe part as the project writes it: Tailwind classes, or CSS declarations then state rules. */
export function recipeText(values, tailwind) {
  if (tailwind) return values.map((x) => x[0]).join(' ');
  const plain = values.map((x) => x[1]).filter((c) => !/[{]/.test(c));
  const states = values.map((x) => x[1]).filter((c) => /[{]/.test(c));
  return [plain.join('; '), ...states].filter(Boolean).join(' ');
}

// ---------------------------------------------------------------------------
// Reading Tailwind classes
// ---------------------------------------------------------------------------

/** One class: its variants (hover, focus-visible, data-[…]) and the utility, `!` removed. */
export function parseClass(token) {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const ch of token) {
    if (ch === '[' || ch === '(') depth++;
    else if (ch === ']' || ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ':' && depth === 0) {
      parts.push(current);
      current = '';
    } else current += ch;
  }
  return { token, variants: parts, utility: current.replace(/^!|!$/g, '') };
}

const classesOf = (text) => String(text).split(/\s+/).filter(Boolean).map(parseClass);
const STRING = /(["'`])((?:\\.|(?!\1)[^\\])*?)\1/g;

/** Every class in the string literals of a component file. */
export function classTokens(text) {
  return [...String(text).matchAll(STRING)].flatMap((m) => classesOf(m[2]));
}

/** The string of one cva variant, such as size.default, or null. */
export function cvaEntry(text, group, key) {
  const open = new RegExp(`\\b${group}\\s*:\\s*\\{`).exec(text);
  if (!open) return null;
  let depth = 0;
  let end = open.index + open[0].length - 1;
  for (; end < text.length; end++) {
    if (text[end] === '{') depth++;
    else if (text[end] === '}' && --depth === 0) break;
  }
  const block = text.slice(open.index + open[0].length, end);
  const m = new RegExp(`(?:^|[\\s,{])["']?${key}["']?\\s*:\\s*(["'\`])((?:\\\\.|(?!\\1)[^\\\\])*?)\\1`).exec(block);
  return m ? m[2] : null;
}

/** A length in px from a utility value: spacing steps, [12px], [1rem], (--token), [var(--token)], --spacing(n). */
function lengthOf(value, ctx, depth = 0) {
  if (value == null || depth > 3) return null;
  let m;
  if ((m = /^(\d+(?:\.\d+)?)$/.exec(value))) return Number(m[1]) * 4;
  if (value === 'px') return 1;
  if ((m = /^\[?(\d+(?:\.\d+)?)(px|rem)\]?$/.exec(value))) return Number(m[1]) * (m[2] === 'rem' ? 16 : 1);
  if ((m = /^--spacing\((\d+(?:\.\d+)?)\)$/.exec(value))) return Number(m[1]) * 4;
  if ((m = /^(?:\((--[\w-]+)\)|\[var\((--[\w-]+)\)\])$/.exec(value))) {
    const name = m[1] ?? m[2];
    if (ctx.tokens.density?.[name.slice(2)] !== undefined) return ctx.tokens.density[name.slice(2)];
    return ctx.vars.has(name) ? lengthOf(ctx.vars.get(name), ctx, depth + 1) : null;
  }
  if (ctx.tokens.density?.[value] !== undefined) return ctx.tokens.density[value];
  return null;
}

/** A duration in ms from a utility value: 150, [150ms], (--duration-fast), or a preset key. */
function durationOf(value, tokens) {
  const motion = tokens.motion ?? {};
  let m;
  if ((m = /^(\d+)$/.exec(value))) return Number(m[1]);
  if ((m = /^\[(\d+(?:\.\d+)?)(ms|s)\]$/.exec(value))) return Number(m[1]) * (m[2] === 's' ? 1000 : 1);
  if ((m = /^(?:\(--duration-([\w-]+)\)|\[var\(--duration-([\w-]+)\)\])$/.exec(value))) return motion[m[1] ?? m[2]] ?? null;
  return typeof motion[value] === 'number' ? motion[value] : null;
}

/** Custom properties a component sets on itself with [--name:value], first without a variant. */
function localVars(classes) {
  const vars = new Map();
  for (const c of [...classes].sort((a, b) => a.variants.length - b.variants.length)) {
    const m = /^\[(--[\w-]+):(.+)\]$/.exec(c.utility);
    if (m && !vars.has(m[1])) vars.set(m[1], m[2]);
  }
  return vars;
}

const RADIUS = /^rounded(?:-(?:t|r|b|l|s|e|tl|tr|br|bl|ss|se|es|ee))?(?:-(.+))?$/;
const SHADOW_SIZES = new Set(['2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl']);
const FOCUS = (c) => c.variants.some((x) => /^(group-)?focus(-visible|-within)?$/.test(x));
const list = (xs) => [...new Set(xs)].join(', ');

/** What a shadow utility is: none, one of the direction's levels, a line, Tailwind's own, or not a shadow. */
function shadowKind(utility, levels) {
  const m = /^shadow(?:-(.+))?$/.exec(utility);
  if (!m) return null;
  const v = m[1];
  if (v === 'none') return 'none';
  if (v && (levels.has(v) || /var\(--shadow-|^\(--shadow-/.test(v))) return 'level';
  // An inset shadow, or one with no offset and no blur, draws a line, not depth.
  if (v && (/^\[.*inset/.test(v) || /^\[0(px)?_0(px)?_0(px)?_/.test(v))) return 'line';
  if (v === undefined || SHADOW_SIZES.has(v) || /^\[/.test(v)) return 'tailwind';
  return null;
}

// ---------------------------------------------------------------------------
// The component check
// ---------------------------------------------------------------------------

/** From the first className in a piece of source up to the next one: the classes of its outer element. */
function firstElement(text) {
  const at = text.indexOf('className=');
  if (at < 0) return text;
  const next = text.indexOf('className=', at + 'className='.length);
  return text.slice(at, next < 0 ? text.length : next);
}

/** The source of one part of a component file, such as SelectTrigger: up to the next top-level declaration, or the whole file. */
export function partOf(text, name) {
  const start = new RegExp(`^(?:export\\s+)?(?:function\\s+${name}\\b|const\\s+${name}\\s*=)`, 'm').exec(text);
  if (!start) return text;
  const rest = text.slice(start.index + start[0].length);
  const next = /^(?:export\s+)?(?:function\s+\w|const\s+\w|export\s*\{)/m.exec(rest);
  return text.slice(start.index, start.index + start[0].length + (next ? next.index : rest.length));
}

const CHECKS = {
  button: { height: 'control-h', padding: 'control-px', focus: true, motion: true, hover: true, radius: 'md' },
  input: { height: 'control-h', padding: 'control-px', field: true, focus: true, motion: true, radius: 'md' },
  select: { height: 'control-h', padding: 'control-px', focus: true, motion: true, radius: 'md', part: 'SelectTrigger' },
  tabs: { height: 'control-h', focus: true, motion: true, radius: 'md' },
  toggle: { height: 'control-h', padding: 'control-px', selected: true, focus: true, motion: true, radius: 'md' },
  badge: { motion: true, radius: 'sm' },
  card: { card: true, pad: 'pad-card', radius: 'lg' },
  table: { height: 'row-h', selected: true, figures: true, motion: true, radius: 'md' },
  sidebar: { width: 'sidebar', selected: true, focus: true, motion: true, radius: 'md' },
};

/** How each component marks its selected state, and what the check calls it. */
const SELECTION = {
  table: { what: 'selected row', marks: /^(data-\[state=selected\]|aria-selected)$/, mark: 'data-[state=selected]' },
  sidebar: { what: 'selected item', marks: /^(data-\[active=true\]|data-active|aria-\[current=page\])$/, mark: 'data-[active=true]' },
  toggle: { what: 'pressed toggle', marks: /^(aria-pressed|data-pressed|data-\[pressed\]|data-\[state=on\])$/, mark: 'aria-pressed' },
};

/**
 * Where one component's Tailwind classes depart from the direction: each finding names the check,
 * what was measured and the classes that fix it. `vocab` comes from vocabulary(); `monoFigures`
 * says the direction sets figures in mono.
 */
export function checkComponent(kind, whole, { tokens, vocab, monoFigures = false }) {
  const rule = CHECKS[kind];
  if (!rule || !vocab?.tailwind) return [];
  // A select's file also holds its menu, an overlay with its own shadow, and its trigger holds an
  // icon: only the trigger's own classes are the control.
  const text = rule.part ? firstElement(partOf(whole, rule.part)) : whole;
  const classes = classTokens(text);
  const ctx = { tokens, vars: localVars(classes) };
  const d = tokens.density ?? {};
  const depth = tokens.axes?.depth;
  const findings = [];
  const add = (check, detail, fix) => findings.push({ check, detail, fix });
  // A class for a child (an icon through [&_svg]:size-4) does not size the component itself.
  const own = (cs) => cs.filter((c) => !c.variants.some((x) => /^(file|placeholder|before|after|\*|has-|in-|\[&)/.test(x)));
  const measured = (cs, re) => own(cs).map((c) => ({ c, m: re.exec(c.utility) })).filter((x) => x.m).map(({ c, m }) => ({ token: c.token, utility: c.utility, plain: !c.variants.length, byDefault: c.variants.length === 1 && /^data-\[size=default\]$/.test(c.variants[0]), px: lengthOf(m[m.length - 1], ctx) })).filter((x) => x.px !== null);
  // Plain classes first, then the default size written as a variant (data-[size=default]:h-8).
  const prefer = (xs) => (xs.some((x) => x.plain) ? xs.filter((x) => x.plain) : xs.some((x) => x.byDefault) ? xs.filter((x) => x.byDefault) : xs);
  const variantOf = (x) => (x.plain ? '' : x.token.slice(0, x.token.length - x.utility.length));

  // Size: the default size of a cva component, else the component's own classes.
  const sized = kind === 'button' || kind === 'toggle' ? classesOf(cvaEntry(text, 'size', 'default') ?? '') : [];
  const sizeClasses = sized.length ? sized : classes;
  if (rule.height && d[rule.height] !== undefined) {
    const heights = prefer(measured(sizeClasses, /^(?:h|size)-(.+)$/));
    if (heights.length && !heights.some((h) => h.px === d[rule.height])) {
      const what = kind === 'table' ? 'rows' : 'controls';
      add('Height', `${what} are ${d[rule.height]} px (${rule.height}); ${sized.length ? 'the default size is' : 'this one is'} ${list(heights.map((h) => `${h.px} px (${h.token})`))}`, `${variantOf(heights[0])}h-${vocab.space(rule.height)}`);
    }
  }
  if (rule.padding && d[rule.padding] !== undefined) {
    // The start side counts too: a select pads less on its chevron's side.
    const pads = prefer(measured(sizeClasses, /^p(x|s|l)?-(.+)$/));
    const side = pads.length && pads.every((p) => /^p[sl]-/.test(p.utility)) ? 'pl' : 'px';
    if (pads.length && !pads.some((p) => p.px === d[rule.padding])) add('Padding', `controls pad ${d[rule.padding]} px a side (${rule.padding}); this one pads ${list(pads.map((p) => `${p.px} px (${p.token})`))}`, `${side}-${vocab.space(rule.padding)}`);
  }
  if (rule.pad && d[rule.pad] !== undefined) {
    const pads = prefer(measured(classes, /^p(?:x|y)?-(.+)$/));
    if (pads.length && !pads.some((p) => p.px === d[rule.pad])) add('Padding', `cards pad ${d[rule.pad]} px (${rule.pad}); this one pads ${list(pads.map((p) => `${p.px} px (${p.token})`))}`, `p-${vocab.space(rule.pad)}`);
  }
  if (rule.width && d[rule.width] !== undefined) {
    const constant = /SIDEBAR_WIDTH\s*=\s*["'`](\d+(?:\.\d+)?)(rem|px)["'`]/.exec(text);
    const px = constant ? Number(constant[1]) * (constant[2] === 'rem' ? 16 : 1) : null;
    if (px !== null && px !== d[rule.width]) add('Width', `the sidebar is ${px} px (SIDEBAR_WIDTH ${constant[1]}${constant[2]}); the direction's is ${d[rule.width]} px`, `SIDEBAR_WIDTH = "${d[rule.width] / 16}rem"`);
  }

  // Field text on phones: under the floor, Safari on an iPhone zooms the page in on focus. The size at
  // 390 px is the last class that applies there: a max-sm or max-md one over a plain one, else the body's.
  const base = tokens.text?.base?.size;
  if (rule.field && base !== undefined && base < FIELD_FLOOR) {
    const sizeOf = (v) => {
      if (tokens.text?.[v]) return tokens.text[v].size;
      const m = /^\[(\d+(?:\.\d+)?)(px|rem)\]$/.exec(v) ?? /^\((?:length:)?--text-([\w-]+)\)$/.exec(v);
      if (!m) return null;
      return m[2] ? Number(m[1]) * (m[2] === 'rem' ? 16 : 1) : tokens.text?.[m[1]]?.size ?? null;
    };
    const sizes = own(classes).map((c) => ({ c, px: /^text-(.+)$/.test(c.utility) ? sizeOf(c.utility.slice(5)) : null })).filter((x) => x.px !== null);
    const at = sizes.filter((x) => x.c.variants.length && x.c.variants.every((v) => /^max-(sm|md)$/.test(v))).at(-1) ?? sizes.filter((x) => !x.c.variants.length).at(-1);
    const px = at ? at.px : base;
    if (px < FIELD_FLOOR) add('Field zoom', `fields are ${px} px on phones (${at ? at.c.token : 'the body size'}); Safari on an iPhone zooms the page in on focus under ${FIELD_FLOOR} px`, `max-md:text-[${FIELD_FLOOR}px]`);
  }

  // Radius: only the direction's radii.
  const family = Object.entries(tokens.radius ?? {}).map(([k, v]) => `${k} ${v}${k === 'full' ? '' : ' px'}`.replace(' 9999', '')).join(', ');
  const offFamily = classes.filter((c) => {
    const m = RADIUS.exec(c.utility);
    if (!m) return false;
    const size = m[1];
    if (size === undefined || ['none', 'sm', 'md', 'lg', 'full'].includes(size)) return false;
    return !/var\(--radius|\(--radius/.test(size);
  });
  if (offFamily.length) add('Radius', `${list(offFamily.map((c) => c.utility))} ${offFamily.length === 1 ? 'is' : 'are'} outside the direction's radii (${family})`, `rounded-${rule.radius}`);

  // Depth: the direction's shadow levels, where its depth axis puts them.
  const levels = new Set(Object.keys(tokens.modes?.light?.shadow ?? {}));
  const shadows = classes.map((c) => ({ c, kind: shadowKind(c.utility, levels) })).filter((x) => x.kind);
  const tailwindShadows = shadows.filter((x) => x.kind === 'tailwind').map((x) => x.c.token);
  if (rule.card) {
    const level = shadows.some((x) => x.kind === 'level' && !x.c.variants.length);
    const edge = classes.some((c) => !c.variants.length && /^(border(-\d+)?|ring(-1)?)$/.test(c.utility)) || shadows.some((x) => x.kind === 'line' && !x.c.variants.length);
    if (depth === 'borders' && (!edge || level || tailwindShadows.length)) add('Depth', `cards sit on a 1 px border with no shadow; this one has ${[edge ? null : 'no border', ...shadows.filter((x) => x.kind === 'level' || x.kind === 'tailwind').map((x) => x.c.token)].filter(Boolean).join(', ')}`, `border border-${vocab.color('border')} shadow-none`);
    else if (depth !== 'borders' && (!level || tailwindShadows.length)) add('Depth', `cards cast shadow-1; this one has ${tailwindShadows.length ? list(tailwindShadows) : 'no shadow'}`, 'shadow-1');
  } else if (tailwindShadows.length) {
    add('Depth', depth === 'layered' ? `${list(tailwindShadows)}: Tailwind's shadows, not the direction's levels` : `${list(tailwindShadows)}: the direction keeps shadows for cards and overlays`, depth === 'layered' ? 'shadow-1' : 'shadow-none');
  }

  // Focus: a 2 px solid ring in the focus role.
  if (rule.focus) {
    const focus = classes.filter(FOCUS);
    const widths = focus.map((c) => /^(?:ring|outline)(?:-(\d+|\[(\d+)px\]))?$/.exec(c.utility)).filter(Boolean).map((m) => (m[2] ? Number(m[2]) : m[1] ? Number(m[1]) : 1));
    const faint = focus.filter((c) => /^(?:ring|outline)-[a-z][\w-]*\/\d+$/.test(c.utility)).map((c) => c.token);
    const fix = `focus-visible:ring-2 focus-visible:ring-${vocab.color('focus')}`;
    if (!widths.length) add('Focus', 'no focus-visible ring', fix);
    else if (!widths.includes(2) || faint.length) add('Focus', `the focus ring is ${list(widths.map((w) => `${w} px`))}${faint.length ? ` in a faded color (${list(faint)})` : ''}; the direction's is 2 px, solid`, fix);
  }

  // Hover and selection: roles, never opacity.
  if (rule.hover) {
    const accent = vocab.colors('accent');
    const faded = classes.filter((c) => c.variants.includes('hover') && accent.some((a) => c.utility.startsWith(`bg-${a}/`))).map((c) => c.token);
    if (faded.length) add('Hover', `the accent hovers by opacity (${list(faded)})`, `hover:bg-${vocab.color('accent-hover')}`);
  }
  if (rule.selected) {
    const { what, marks, mark } = SELECTION[kind];
    const soft = vocab.colors('accent-soft');
    const picks = classes.filter((c) => c.variants.some((x) => marks.test(x)) && /^bg-/.test(c.utility));
    const off = picks.filter((c) => !soft.includes(c.utility.slice(3))).map((c) => c.token);
    const fix = `${mark}:bg-${soft[0]}`;
    if (off.length) add('Selection', `the ${what} takes ${list(off)}; the direction selects with accent-soft`, fix);
    else if (!picks.length) add('Selection', `no background for the ${what}`, fix);
  }
  if (rule.figures && !classes.some((c) => c.utility === 'tabular-nums')) add('Figures', 'no tabular-nums: digits do not line up from row to row', `tabular-nums${monoFigures ? ' font-mono' : ''}`);

  // Motion: the direction's durations and ease-out, never transition-all.
  if (rule.motion) {
    const transitions = classes.filter((c) => /^transition(-(?!none$).+)?$/.test(c.utility));
    if (transitions.length) {
      const all = transitions.filter((c) => c.utility === 'transition-all').map((c) => c.token);
      const durations = classes.map((c) => /^duration-(.+)$/.exec(c.utility)).filter(Boolean).map((m) => ({ value: m[1], ms: durationOf(m[1], tokens) }));
      const allowed = Object.entries(tokens.motion ?? {}).filter(([, x]) => typeof x === 'number').map(([, x]) => x);
      const eased = classes.some((c) => /^ease-(out|\(--ease-out\)|\[var\(--ease-out\)\])$/.test(c.utility));
      const problems = [];
      if (all.length) problems.push('transition-all also animates layout');
      if (!durations.length) problems.push("transitions run at Tailwind's 150 ms default");
      else if (durations.some((x) => !allowed.includes(x.ms))) problems.push(`${list(durations.filter((x) => !allowed.includes(x.ms)).map((x) => `duration-${x.value}`))} is not one of the direction's durations (${allowed.join(', ')} ms)`);
      if (!eased) problems.push('no ease-out');
      if (problems.length) add('Motion', problems.join('; '), `transition-colors duration-${vocab.duration('fast')} ease-out`);
    }
  }
  return findings;
}

// ---------------------------------------------------------------------------
// Call sites: a control sized by hand where it is used
// ---------------------------------------------------------------------------

/** The elements each sized component is written as where it is used. */
const CONTROL_TAGS = { button: ['Button'], input: ['Input'], select: [CHECKS.select.part], toggle: ['Toggle', 'ToggleGroupItem'] };
const CALL_FILE = /\.(tsx|jsx)$/;
// A fixed height, with or without a variant: h-8, h-[38px], sm:h-10. h-auto, h-full and h-fit follow the content.
const FIXED_HEIGHT = /^(?:[\w-]+:|\[[^\]]+\]:)*h-(?:\d+(?:\.\d+)?|px|\[[^\]]+\])$/;

/** One JSX tag from its `<` to its closing `>`, past braces and strings; null when it never closes. */
function tagFrom(text, start) {
  let depth = 0;
  let quote = null;
  for (let i = start + 1; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === quote && text[i - 1] !== '\\') quote = null;
    } else if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{') depth++;
    else if (c === '}') depth--;
    else if (c === '>' && depth === 0) return text.slice(start, i + 1);
  }
  return null;
}

/**
 * Where a Button, Input, SelectTrigger, Toggle or ToggleGroupItem gets a fixed height in the file that uses it, so the
 * control height does not reach it: [{ line, component, classes }]. `kinds` are the components
 * the project has (findComponents); the component files themselves are not call sites.
 */
export function sizedControls(text, kinds = Object.keys(CONTROL_TAGS)) {
  const tags = kinds.flatMap((k) => CONTROL_TAGS[k] ?? []);
  if (!tags.length || !text) return [];
  const found = [];
  const open = new RegExp(`<(${tags.join('|')})(?=[\\s/>])`, 'g');
  for (let m = open.exec(text); m; m = open.exec(text)) {
    const tag = tagFrom(text, m.index);
    if (!tag) continue;
    // Class strings in className="…" or inside className={cn("…", …)}.
    const attr = /className=(?:"([^"]*)"|'([^']*)'|\{([\s\S]*?)\}(?=\s|\/?>))/g;
    const classes = [];
    for (let a = attr.exec(tag); a; a = attr.exec(tag)) {
      const strings = a[3] !== undefined ? [...a[3].matchAll(/"([^"]*)"|'([^']*)'|`([^`]*)`/g)].map((s) => s[1] ?? s[2] ?? s[3]) : [a[1] ?? a[2]];
      for (const s of strings) classes.push(...s.split(/\s+/).filter((c) => FIXED_HEIGHT.test(c)));
    }
    if (classes.length) found.push({ line: text.slice(0, m.index).split('\n').length, component: m[1], classes });
  }
  return found;
}

/** Each call site in the project that sizes a control by hand, file by file. */
export function findSizedControls(files, read, components) {
  const own = new Set(Object.values(components));
  const kinds = Object.keys(components).filter((k) => CONTROL_TAGS[k]);
  if (!kinds.length) return [];
  const out = [];
  for (const rel of files) {
    if (!CALL_FILE.test(rel) || own.has(rel) || TEST_FILE.test(rel)) continue;
    for (const site of sizedControls(read(rel), kinds)) out.push({ file: rel, ...site });
  }
  return out;
}
