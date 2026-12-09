# Apply

`apply` writes the chosen direction into the project: its tokens in the format the stack already uses, on the names the project already declares, and `DESIGN.md` with the system, why it fits and the rules that keep later work consistent. Nothing outside `.vitrina/` changes until the user has seen the diff.

## Contents

- [Run it](#run-it)
- [Formats](#formats)
- [Names](#names)
- [The Vitrina block](#the-vitrina-block)
- [DESIGN.md](#designmd)
- [After writing](#after-writing)

## Run it

1. Run `node scripts/apply.mjs` from the project root. It reads the latest `choice.json` (its `action` must be `choose`), maps the tokens, and stages every file in `.vitrina/apply/` without touching the project. It prints the format and target, the names it mapped, one unified diff per file, a to-do list and the components that still hard-code values.
2. Show the user the diff, every file, as printed. Point out each line of the to-do list and any `Note:` line, such as a gate report that did not pass.
3. Wait for the user to confirm. Then run `node scripts/apply.mjs --write`: it writes exactly the staged files, and refuses when a target changed after the diff was printed. In that case run step 1 again and show the new diff.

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

A value is written the way the value it replaces was written: HSL channels (`222.2 47.4% 11.2%`) stay channels, RGB channels stay channels, `hsl()` stays `hsl()`, hex stays hex; everything else is OKLCH. When the project's name points at another variable (`--color-primary: var(--primary)`), the value goes into the variable it points at. When that variable is set outside the file, such as a font from `next/font`, the script leaves it and adds a to-do line, unless the project already loads that font. A value written under a project name never points at a Vitrina name the project may lack: `--font-heading` gets the font stack itself, not `var(--font-sans)`.

## The Vitrina block

Everything Vitrina adds to a stylesheet sits between two comments:

```css
/* vitrina:start: Ledger (003-refine/ledger-medium). Written by Vitrina's apply, which replaces this block when it runs again. */
…
/* vitrina:end */
```

The block goes at the end of the file the first time and stays where it is afterwards; the next apply replaces only what is between the comments. Values written in place, outside the block, are replaced in place again. Generated files (`tailwind.vitrina.*`, `tokens.json`) carry the same marker at the top; a file of that name without it is never overwritten.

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
| Tokens in code | the format and file, and the table of names mapped onto the project's |

## After writing

The to-do list names what the script does not change itself:

- fonts the direction uses that the project does not load yet, and how to load them the way the project loads its fonts: Fontsource packages and their per-weight imports when it uses Fontsource, `next/font/google` in Next.js, else the stylesheet link; and the Fontsource packages no `--font-*` variable names any more
- project colors no token maps to, which keep the old palette; when one held the same color as a variable apply fills, in every mode, the `--map` that moves it along with that role
- a token left out because its project variable took another, or holds another kind of value
- theme blocks inside a condition, left as they were
- a project variable whose value is set outside the stylesheet
- the Tailwind v3 preset line to add to the config
- a new stylesheet to import, or a dark mode switch the project lacks
- a dark-first direction: make dark the default mode

Each of these changes a project file: show its diff and wait for confirmation, as for the files the script wrote.

Then list the components that still bypass the tokens, from the script's report: raw hex, `rgb()`, `hsl()` and `oklch()` values, Tailwind palette classes (`bg-blue-500`) and arbitrary values (`text-[13px]`, `bg-[#fff]`), with counts and line numbers. Declarations of custom properties, test files and the Tailwind config are not counted. Offer to replace them with the roles in `DESIGN.md`; do not change them without asking.
