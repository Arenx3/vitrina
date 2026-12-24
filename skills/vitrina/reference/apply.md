# Apply

`apply` writes the chosen direction into the project: its tokens in the format the stack already uses, on the names the project already declares; the project's components and each key screen's hero moment, ported in the component pass; and `DESIGN.md` with the system, why it fits and the rules that keep later work consistent. Nothing outside `.vitrina/` changes until the user has seen the diff.

## Contents

- [Run it](#run-it)
- [Formats](#formats)
- [Names](#names)
- [The Vitrina block](#the-vitrina-block)
- [Component pass](#component-pass)
- [DESIGN.md](#designmd)
- [After writing](#after-writing)
- [Check the real screens](#check-the-real-screens)

## Run it

1. Run `node scripts/apply.mjs` from the project root. It reads the latest `choice.json` (its `action` must be `choose`), maps the tokens, and stages every file in `.vitrina/apply/` without touching the project. It prints the format and target, the names it mapped, one unified diff per file, the project's components measured against the direction, a to-do list and the components that still hard-code values.
2. Do the [component pass](#component-pass) and run step 1 again, until every component it lists reads `matches`.
3. Fix every line under "Text under 4.5:1" first (see [Text contrast](#text-contrast)) and run step 1 again. Then show the user the diff, every file, as printed, the port included. Point out each line of the to-do list and any `Note:` line, such as a gate report that did not pass.
4. Wait for the user to confirm. Then run `node scripts/apply.mjs --write`: it writes exactly the staged files, and refuses when a target changed after the diff was printed. In that case run step 1 again and show the new diff.

Every write is recorded in `.vitrina/applied.json`: the value apply put on each token, declared or inside the Vitrina block, per stylesheet and mode, and the hash of each file it wrote. When apply runs again, after a `refine` or a new pick, the project's later work stays:

- A token whose value in the project differs from the one apply last wrote keeps the project's value, in place or inside the Vitrina block. The to-do list names it with both values; set the direction's by hand if the user wants it.
- A value that only differs in how it is written (a formatter split a shadow over lines) keeps the project's text.
- With no record (the project was applied before `applied.json` existed), a Vitrina block that names this same direction and run (`/* vitrina:start: Harbor (002-explore/harbor).`) stands in for one: apply wrote that direction's values, so a value that differs from them is the project's, and the to-do list says so. A block from another direction or run is no record, and its values are replaced. Port files have no marker: under the same condition, a port file older than the project file it would replace, and different from it, was changed in the project since, so it is left out and named in the to-do list.
- A port file that was already in the port at the last write (older than `.vitrina/applied.json`), that apply did not write then, and that differs from the project file now, was left out or matched the project then: the project has moved on since, so it stays out, named in the to-do list. A port file changed after the last write is staged as usual.
- A port file that is exactly what apply last wrote, when the project has changed that file since, is left out and named in the to-do list. The component is measured as the project has it. To carry the direction into it again, copy the current file into the port and change it there.

| Situation | Option |
| --- | --- |
| the user said which direction in chat instead of picking in the gallery | `--direction <id>`, with `--from <run>` if it is not in the latest run |
| the latest pick was made to refine, but the user now wants it applied | `--from <run>` |
| the detected format is wrong | `--format tailwind-v4`, `tailwind-v3`, `shadcn`, `css` or `json` |
| the tokens belong in another file | `--out <file>`, a path inside the project, relative to its root |
| the project names a role in a way the script does not recognise | `--map <file.json>`, see [Names](#names) |
| the agent needs to read the result | `--json`: the same plan, diffs included |

Running apply again with nothing new prints "Nothing to change". Running it after another pick replaces what Vitrina wrote before and leaves the rest of each file as it is.

## Formats

The format comes from the scan of the project, in this order:

| Format | Chosen when | Writes |
| --- | --- | --- |
| `shadcn` | `components.json` exists | the variables shadcn/ui declares (`--background`, `--primary`, `--radius`, …) in the CSS file `components.json` names, in place, in both modes; the other tokens in a Vitrina block, as `tailwind-v4` or `tailwind-v3` below |
| `tailwind-v4` | a CSS file has `@import "tailwindcss"`, or an `@theme` block | the Vitrina block in that file: `@theme` for the namespaces Tailwind turns into utilities (`--color-*`, `--font-*`, `--text-*` with its line height, tracking and weight, `--leading-*`, `--tracking-*`, `--radius-*`, `--shadow-*`, `--ease-*`), `:root` for the rest, dark values in `@layer base` |
| `tailwind-v3` | a `tailwind.config.*` or `@tailwind` directives | the Vitrina block as `@layer base` in the CSS file with the directives, and `tailwind.vitrina.cjs` or `.mjs`, a preset whose theme reads those variables |
| `css` | other CSS custom properties, or plain CSS | the Vitrina block in the file that already declares variables, or a new `src/styles/tokens.css` |
| `json` | a tokens JSON file, or no styling at all | `tokens.json` in the Design Tokens Community Group format, both modes |

Tailwind projects keep Tailwind's spacing scale: `--space-*` is not written there, and `DESIGN.md` lists the scale.

Dark values go where the project keeps its dark mode: the selector it already uses (`.dark`, `[data-theme="dark"]`), or `@media (prefers-color-scheme: dark)`. A project without dark mode gets no dark values in code unless the brief lists dark among its modes; then `.dark` is used and the to-do list says the project needs a switch.

Only top-level theme blocks hold the tokens. A theme block inside a condition, such as `@media print { .dark { … } }` or a breakpoint, is the project's own override: it stays as it is and the to-do list names it.

The block also carries the phone sizes ([layout.md](layout.md), Viewports and breakpoints): `@media (max-width: 767px) { :root { … } }` after the light values, on the names that hold `control-h`, `row-h` and `pad-page`, only for the tokens out of range. A name the project already sets under a `max-width` query keeps its own phone value, with no note. A name the project declares after the block would win over it, so apply leaves its phone value out and the to-do list gives the value to set.

## Names

Each token is written once, under the name the project already uses for it, in this order:

1. `--map <file.json>`: an object from the Vitrina name to the project's name, such as `{ "--color-bg": "--page-bg", "--color-overlay": null }`. `null` leaves the token out.
2. The shadcn/ui names in the table below, when the project declares them.
3. The token's own name (`--color-bg`), when the project declares it.
4. Common aliases: `--color-background`, `--color-primary`, `--color-brand`, `--color-destructive`, `--color-ring`, `--font-heading` for `--font-display`, and similar.
5. Otherwise the token's own name, in the Vitrina block.

| Vitrina | shadcn/ui |
| --- | --- |
| `--color-bg` | `--background` |
| `--color-text` | `--foreground`, `--card-foreground`, `--popover-foreground`, `--secondary-foreground`, `--accent-foreground`, `--sidebar-foreground`, `--sidebar-accent-foreground` |
| `--color-surface` | `--card`, `--sidebar` |
| `--color-overlay` | `--popover` |
| `--color-surface-2` | `--secondary`, `--muted` |
| `--color-text-muted` | `--muted-foreground` |
| `--color-accent` | `--primary`, `--sidebar-primary` |
| `--color-on-accent` | `--primary-foreground`, `--sidebar-primary-foreground` |
| `--color-accent-soft` | `--accent`, `--sidebar-accent` |
| `--color-danger` | `--destructive` |
| `--color-on-danger` | `--destructive-foreground` |
| `--color-border` | `--border`, `--sidebar-border` |
| `--color-border-strong` | `--input` |
| `--color-focus` | `--ring`, `--sidebar-ring` |
| `--radius-lg` | `--radius` |

One project variable takes one token per mode. When two tokens land on the same variable, the earlier step in the list above wins, and the to-do list names the token left out. A value never changes kind: a size is not written over a color, nor a color over a size, so a recipe's `--sidebar` width leaves shadcn's `--sidebar` color alone. Give such a token a name of its own with `--map`.

A value is written the way the value it replaces was written: HSL channels (`222.2 47.4% 11.2%`) stay channels, RGB channels stay channels, `hsl()` stays `hsl()`, hex stays hex; everything else is OKLCH. When the project's name points at another variable (`--color-primary: var(--primary)`), the value goes into the variable it points at. When that variable is set outside the file, such as a font from `next/font`, the script leaves it and adds a to-do line, unless the project already loads that font. A value written under a project name never points at a Vitrina name the project may lack: `--font-heading` gets the font stack itself, not `var(--font-sans)`. A font stack leads with the name the project's loaded font registers: a `@fontsource-variable/geist` package registers "Geist Variable", so the stack is `"Geist Variable", "Geist", system-ui, sans-serif`. A family loaded from a static `@fontsource/*` package keeps its plain name.

### Text contrast

The gate judges a direction on its own surfaces, but a mapped token lands on the project's: a direction's subtle text, meant for placeholders and meta, can end up as text the project uses everywhere. So after writing the stylesheet, apply measures every project text color against the surfaces it sits on, in light and dark:

- `--x-foreground` sits on `--x` when the stylesheet declares that color (`--primary-foreground` on `--primary`).
- `--foreground`, `--muted-foreground`, any other foreground (`--faint-foreground`) and each text-like name a `--color-text*` token was mapped onto sit on every surface: `--background`, `--card`, `--popover`, `--muted`, `--secondary`, `--sidebar` and the names a surface token was mapped onto.
- A pair is judged only when apply wrote one of its two colors. A pair the dark block does not touch is judged once, in light.

Each pair under 4.5:1 is printed with its ratio and the color at the same hue and chroma, at the nearest lightness, that reaches 4.5:1 on every surface the text sits on. Fix it before the user confirms: map the token to another project name with `--map`, or set the token's value to it in the direction's `tokens.json` (build.md, Changing tokens) and stage again. Colors that only exist in component classes (an outline button's translucent fill, a tinted badge) are outside the stylesheet: check them in the rendered app.

## The Vitrina block

Everything Vitrina adds to a stylesheet sits between two comments:

```css
/* vitrina:start: Ledger (003-refine/ledger-medium). Written by Vitrina's apply, which replaces this block when it runs again. */
…
/* vitrina:end */
```

The block goes at the end of the file the first time and stays where it is afterwards; the next apply replaces only what is between the comments. Values written in place, outside the block, are replaced in place again. Generated files (`tailwind.vitrina.*`, `tokens.json`) carry the same marker at the top; a file of that name without it is never overwritten.

## Component pass

Tokens alone leave the project looking like its component library with new colors. The component pass carries the direction into the components themselves and gives each key screen its hero moment.

The port is the folder `.vitrina/runs/<run>/<direction>/port/`. A file there, at the path it has in the project (`port/src/components/ui/button.tsx`), replaces that file; a path the project lacks creates it. Apply stages every port file with the tokens and prints its diff, so nothing in the port reaches the project before the user confirms. A port file may not replace a file apply writes itself: the stylesheet, `DESIGN.md` or the Tailwind preset.

1. **Components.** For each component apply lists with changes, copy the project's file into the port and change its classes, not its structure, props or exports. Take the values from the Components section of the staged `DESIGN.md` (`.vitrina/apply/files/DESIGN.md`, or the project's own when apply has nothing new for it): height, padding, radius, depth, focus ring, hover, selection and motion, on the project's names. Then add every Craft bullet of the recipe that applies to the component, as the direction's `styles.css` builds it. Variants keep their names, so every screen that uses them changes with them; add a variant only for a Craft detail no existing variant can carry.
2. **Hero moments.** Build each key screen's hero moment, from the Screens section of `DESIGN.md`, as one component in the project's stack, next to its other components: the markup of the preview's `data-hero` element, the anatomy, states and accessibility of its [pattern](patterns.md), and the project's utilities or CSS on the tokens only. Name it after what it shows (`StageStrip`, `TotalsBand`), never after the direction.
3. **Screens.** A screen's file in the port takes its line off the to-do list. Port a screen only when the user asked for its layout too; otherwise the to-do list says what to change.
4. Run apply again. It measures the ported components and lists the hard-coded values in every port file; repeat until every component reads `matches`, or tell the user why one does not.

In a Tailwind project apply measures each component's classes:

| Check | Measured on | Needs |
| --- | --- | --- |
| Height | the default size of the button, the input, the select trigger, the tabs, the toggle; table rows | `control-h`; `row-h` |
| Padding | the default size of the button, the input, the select trigger (its start side counts), the toggle; the card | `control-px` a side; `pad-card` |
| Width | the sidebar's `SIDEBAR_WIDTH` | `sidebar` |
| Radius | every component | only the direction's radii, or a value built on a radius token |
| Depth | the card | `shadow-1` (`one-shadow`, `layered`), or a 1 px border or ring and no shadow (`borders`) |
| Depth | every other component | none of Tailwind's own shadows; no shadow at all unless the depth is `layered`. A line drawn with an inset or unblurred shadow is not depth |
| Field zoom | the input, when the direction's `base` is under 16 px | 16 px on phones: the last text size that applies at 390 px (a `max-sm:` or `max-md:` one over a plain one, else the body's). The recipe adds `max-md:text-[16px]` |
| Focus | the button, the input, the select trigger, the tabs, the toggle, the sidebar | a 2 px ring in the focus role, never faded |
| Hover | the button | the accent hovers to `accent-hover`, never by opacity |
| Selection | table rows, sidebar items, a pressed toggle | `accent-soft` |
| Figures | the table | `tabular-nums` |
| Motion | every component with a transition | one of the direction's durations and `ease-out`; never `transition-all` |

A select is measured on its trigger alone: the classes of the outer element of `SelectTrigger`. Its menu is an overlay and keeps its shadow, and the icons inside the trigger are not its height. A default size written as a variant (`data-[size=default]:h-8`) is the one measured, and the fix keeps that variant. A toggle is measured in `toggle.tsx`, whose variants a toggle group reuses: the default size of its `cva`, and its pressed state (`aria-pressed`, `data-pressed`, `data-[state=on]`).

Elsewhere the Components section of `DESIGN.md` is CSS, and the port is checked by reading it against that section.

## DESIGN.md

`DESIGN.md` at the project root gets a block between `<!-- vitrina:start … -->` and `<!-- vitrina:end -->`. If the file exists, the block goes after the existing content, which stays as it is. The block holds:

| Section | Content |
| --- | --- |
| title and intro | the direction's name, who its recipe is for, the run it was chosen in |
| Character | the five axis positions with the values that measure each one, and the signature element |
| Why it fits | the product's description and tags, what the recipe is made for, the user's notes from every pick, every adaptation, and a table of the rounds from `explore` on |
| Color | every role in light and dark, the name to use in code, and what the role is for |
| Type, Space and density, Shape and depth, Motion | every token value |
| Rules | do and don't, written from the direction's own values: control and row heights, gaps, the type steps, where shadows go, where the accent goes; then the recipe's build notes, with a warning when the direction moved axes away from the recipe |
| Components | the classes (Tailwind) or CSS of the button, card, badge, input, select, tabs, toggle, table and sidebar, part by part, on the project's names; then the recipe's Craft bullets |
| Screens | each key screen with its file, the recipe's layout for its archetype and its hero moment, and the patterns the hero moments use |
| Tokens in code | the format and file, and the table of names mapped onto the project's |

## After writing

The to-do list names what the script does not change itself:

- fonts the direction uses that the project does not load yet, and how to load them the way the project loads its fonts: Fontsource packages and their per-weight imports when it uses Fontsource, `next/font/google` in Next.js, else the stylesheet link; and the Fontsource packages no `--font-*` variable names any more
- project colors no token maps to, which keep the old palette; when one held the same color as a variable apply fills, in every mode, the `--map` that moves it along with that role
- a token left out because its project variable took another, or holds another kind of value
- theme blocks inside a condition, left as they were
- a phone size the block cannot set, because the project declares that name after the block
- a project variable whose value is set outside the stylesheet
- the Tailwind v3 preset line to add to the config
- a new stylesheet to import, or a dark mode switch the project lacks
- a dark-first direction on a project that does not open in dark already: make dark the default mode. Discover reads the default from a class or `data-theme` on `<html>`, a theme provider (`defaultTheme`, `defaultMode`, Nuxt `colorMode.preference`) or a constant such as `DEFAULT_THEME`; when none of them says, the line is worded as a condition
- each key screen the port does not lay out: the recipe's layout for its archetype and the hero moment it leads with

Each of these changes a project file: show its diff and wait for confirmation, as for the files the script wrote.

Then list the components that still bypass the tokens, from the script's report: raw hex, `rgb()`, `hsl()` and `oklch()` values, Tailwind palette classes (`bg-blue-500`) and arbitrary values in px or rem (`text-[13px]`, `text-[0.8rem]`, `bg-[#fff]`; `em` is left out, since tracking in `em` follows the font), with counts and line numbers. Declarations of custom properties, comment lines, test files, translation files (`i18n/`, `locales/`) and the Tailwind config are not counted. Offer to replace them with the roles in `DESIGN.md`; do not change them without asking. A field's 16 px phone floor (`max-md:text-[16px]`, or under `max-sm:` or `pointer-coarse:`, or as `1rem`) is left out: it is the platform's value, not the direction's.

Then list the controls sized by hand where they are used: a `Button`, `Input`, `SelectTrigger`, `Toggle` or `ToggleGroupItem` with a fixed height class at the call site (`<Input className="h-8">`, `sm:h-10`, `h-[38px]`), with file and line. The component pass sets the control height in the component; a call site that fixes its own height keeps it, so one form ends up with fields and buttons of different heights. Offer to remove the class so the control height applies; keep one only where a dense inline editor needs it, and say so. `h-auto`, `h-full` and `h-fit` follow the content and are not listed.

## Check the real screens

The previews show the direction; the project's own pages, with its data and its layout code, are what ship. With the dev server running, capture each key screen by URL, at desktop and mobile:

```
node scripts/capture.mjs http://localhost:5173/jobs --viewport mobile
node scripts/capture.mjs http://localhost:5173/settings/team --cookie session=<value>
```

It loads the page, waits until its requests settle (an app fetches its data after the load event), saves the screenshot in `.vitrina/live/`, and prints the same rendered findings the gate reports for a preview: overflow, cut-off chrome, hidden columns, tiny targets, clipped text and the rest. A page behind a sign-in needs the session: pass its cookie with `--cookie name=value` (repeatable), copied from the browser where the user is signed in; ask for it, never for a password. `--theme dark` sets the system preference; an app that keeps its own theme switch shows the mode it has stored. Fix what blocks, show each fix as a diff, and capture again.
