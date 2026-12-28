# Vitrina

**Design directions you can see, built from your real product.**

[Español](README.es.md)

Vitrina is an agent skill for frontend design. It reads your project, then opens a gallery in your browser with 3–4 distinct, production-grade directions for **your actual screens, filled with your own domain data**. Pick one, refine it, and Vitrina writes the design tokens and a `DESIGN.md` back into your repo.

> Status: work in progress (v1). Follow the [roadmap](https://github.com/Arenx3/vitrina/issues).

## Install

```bash
npx skills add Arenx3/vitrina
```

Works with Claude Code, Cursor, Codex and other agents supported by the [skills CLI](https://github.com/vercel-labs/skills). The installer needs Node.js 22.20+; the skill's own scripts run on Node.js 18+.

## Usage

| Command | What it does |
| --- | --- |
| `explore` | Generates 3–4 directions for your key screens and opens the gallery |
| `refine` | Takes the winner and produces subtle, medium and bold variations |
| `apply` | Writes tokens (shadcn theme, Tailwind v4 `@theme`, Tailwind v3 preset, CSS variables or `tokens.json`), carries the direction into your components and hero moments, and writes `DESIGN.md` |

Ask your agent in plain language, e.g. *"use vitrina to explore a new look for the dashboard"*. On a typical project the first gallery opens within about 15 minutes; agents that can run subagents build the directions in parallel.

## The gallery

`explore` and `refine` open a local gallery at `http://127.0.0.1:4400/`:

- **Grid** shows every direction at once, labeled A, B, C, D; **Focus** shows one at full size; **Compare** puts two under a split slider with synced scrolling.
- Switch screen, state (default, loading, empty, error), light or dark, and desktop (1440 × 900) or mobile (390 × 844).
- **Choose** or **Refine** with optional notes saves your pick to `.vitrina/`, where your agent picks it up.
- Previews reload as the agent rebuilds them. Everything is keyboard accessible; press `?` for shortcuts.

The server is a single Node.js script with no dependencies. It only listens on your machine and stops itself after an hour without an open tab.

## The quality gate

Before the gallery opens, every direction goes through `scripts/gate.mjs`:

- **Contrast** of every text and surface pair in the tokens, in light and dark, against WCAG minimums.
- **Template patterns** read from the HTML and CSS: violet-blue hero gradients, emoji as icons, glows, gradient text, lorem ipsum and placeholder names, hard-coded values, missing focus rings, hover-only actions and more.
- **Rendered checks** in a headless browser: everything centered, flat hierarchy, uniform spacing, targets under 24 px, horizontal overflow on mobile and at tablet and laptop widths, fields small enough to make an iPhone zoom in, fields and primary buttons under 44 px on a phone, controls of different heights side by side, real text contrast, text on loud color.
- **Screenshots and a contact sheet** per screen (desktop, mobile, the other theme, every state, a blurred squint test) that the agent reviews for focal point, hierarchy, rhythm and alignment.

Every direction's `tokens.css` also raises controls and rows to 44 px and narrows the page gutter to 16 px below 768 px, and apply writes the same into the project. Directions that fail are rebuilt. The rendered checks use Chrome, Edge, Brave or Chromium if one is installed (nothing is downloaded); set `VITRINA_BROWSER` to pick one. Without a browser, the gate runs the rest and says what it skipped.

## Refining

Pick **Refine** on a direction, say what to keep and what to change, and your agent builds three variations of it on the same screens:

- **Subtle**: same character, values nudged by one step (type size, accent chroma, hue, radius, spacing).
- **Medium**: one axis moves one position, e.g. compact to regular density.
- **Bold**: two axes move, or the signature element is replaced.

Each refine run records the run and direction it came from and your notes, and passes the same quality gate, which also checks that each variation keeps to its rule. Most choices settle in two or three rounds.

## How it is different

- **Recipes, not adjectives.** Every direction is defined by measurable values: type scale, tracking, OKLCH palettes, border alpha, radius, elevation model, density, motion curves.
- **Designs, not skins.** Each recipe lays out every kind of screen its own way (tables, boards, detail pages, comparisons, dashboards, forms, landings), names the one hero moment each screen leads with, and lists the craft details to build to the pixel. The hero never hides the screen's job: on lists, boards and pricing it stays a band of 40% of the first screen or less, and the gate blocks any screen whose rows, plans or fields start below the fold. A direction rearranges your screen; it does not recolor it. Hero moments start from a library of ten measured patterns (KPI strips with sparklines, stage strips, meters, timelines, board cards, comparison matrices, score rings, command bars, filter chips, drawn empty states) that take each direction's tokens and pass the quality gate in light and dark.
- **Real distance between options.** Directions must differ on at least 3 of 5 axes (theme, density, typography, depth, expressiveness), so you never get four copies with a different accent color. Every run includes one bold option when a bold recipe fits your product; on dense screens it stays loud in the chrome and quiet in the data.
- **Designs that know your sector.** Vitrina reads what world your product serves from its name, README, routes and models: a coffee roaster, a car dealer, a clinic, a plant shop. Twelve sector notes set the imagery (or a stand-in drawn from your records when you have no photos), materials, motifs, copy tone and color moves, each with its own list of clichés to avoid, and the sector shifts which recipes are picked. Two stores in different sectors get different runs, and the gate checks that a screen still reads as its sector with the logo covered.
- **Your screens, your data.** Previews render the screens that matter in your product with content taken from your domain. No lorem ipsum, no generic landing page.
- **Quality gate before you see anything.** Each direction is screenshotted and checked for hierarchy, contrast (WCAG), spacing rhythm and generic "template" patterns. Weak ones are rebuilt first.
- **Complete states.** Hover, press, focus, loading skeletons, empty and error states, motion tokens.
- **Light process.** At most two questions. Everything else is inferred from your code.

## What it writes in your project

- `.vitrina/`: gallery runs and your choices (add it to `.gitignore`).
- Design tokens in the format your stack uses, written onto the names your project already declares (`--primary`, `--background`, `--color-brand`…), in place. Anything new goes in one block marked `vitrina:start` / `vitrina:end`, which the next apply replaces.
- Your components (button, card, badge, input, select, tabs, toggle, table, sidebar) with the direction's heights, radius, depth, focus, hover and motion, measured against it before you see the diff, and each key screen's hero moment as a component of your stack.
- `DESIGN.md`: the chosen system with every value, the classes each component takes, why it fits your product, your notes from each round, and do/don't rules measured in px and roles, so future work stays consistent.

Nothing outside `.vitrina/` is written until you have seen the diff: `apply` stages the files and prints the diff first, and writes only after you confirm, exactly what you saw. It also lists the components that still hard-code colors or sizes, and the buttons and fields given a height of their own where they are used. Then it checks your real pages on the running dev server, by URL, with the same rendered checks as the gate (pass a session cookie for pages behind a sign-in). Run it again after a `refine` or a new pick and it keeps the token values and ported files your project changed since.

## Development

The skill lives in [`skills/vitrina/`](skills/vitrina/). Scripts use only the Node.js standard library.

```bash
npm test    # validates the skill, then runs the unit tests
```

`scripts/validate-skill.mjs` checks the frontmatter against the [Agent Skills spec](https://agentskills.io/specification) and makes sure every file the skill points to exists.

[`evals/`](evals/) measures the skill against the same agent without it: five sample projects (SaaS dashboard, ATS, e-commerce, landing page, mobile web app), screenshots compared blind by a person, and the skill's own checks run on both. Results are recorded per commit in [`evals/results/`](evals/results/), so a change to the recipes can be measured before it ships. The protocol is in [`evals/README.md`](evals/README.md).

## License

[MIT](LICENSE)
