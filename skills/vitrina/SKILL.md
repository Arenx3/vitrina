---
name: vitrina
description: Shows frontend design directions instead of describing them. Reads the project, renders its key screens with real domain data in 3-4 measurably distinct visual directions, opens a local gallery to compare them, refines the chosen one, and writes the result back as design tokens (Tailwind v4 @theme, Tailwind v3 config, CSS variables, shadcn theme) plus a DESIGN.md. Use when the user wants to redesign or restyle an existing app, explore a new look or visual direction, compare design options, build a theme or design system from an existing codebase, or mentions vitrina.
license: MIT
compatibility: Requires Node.js 18 or later to run the bundled scripts.
---

# Vitrina

Show, don't describe. Vitrina turns "make it look better" into 3–4 concrete directions rendered on the project's own screens, filled with the project's own data, side by side in the browser. The user picks with their eyes; Vitrina writes the decision back into the code.

## Commands

Users rarely say the command name. Map the request:

| The user says something like | Run |
| --- | --- |
| "redesign the dashboard", "show me options", "explore a new look" | `explore` |
| "I like B", "this one but calmer", "push it further" | `refine` |
| "go with this one", "apply it", "write the theme" | `apply` |

When the request is ambiguous, look at `.vitrina/runs/` first:

- no runs: `explore`
- latest run has no `choice.json`: reopen its gallery and wait for a pick
- latest run has a `choice.json`: its `action` says what comes next, `refine` or `choose` (then `apply`)

## Rules for every command

1. **Values, not adjectives.** Every visual decision is a token with a number: size in px, weight, tracking in em, color in OKLCH, border alpha, radius, shadow layers, spacing step, duration in ms, easing curve. "Clean" or "modern" is never a spec.
2. **Real distance.** Every pair of directions shown together differs on at least 3 of the 5 axes below. A different accent color alone is not a different direction.
3. **The project's screens, the project's data.** Previews reproduce the structure of the real screens (same regions, same components, same copy) and fill them with content from the codebase: models, fixtures, seed data, i18n strings, in the project's locale. No lorem ipsum, no "John Doe" or "Acme", no invented product.
4. **Complete states.** Interactive elements implement hover, active, focus-visible and disabled. Each screen also has loading (skeleton), empty and error variants.
5. **Gate before showing.** Nothing reaches the user without passing the quality gate. A failing direction is rebuilt, never shown with a caveat.
6. **Two questions at most** per command, only for what the code cannot answer. Infer the rest and state each assumption in one line.
7. **Never overwrite silently.** Any write outside `.vitrina/` is shown as a diff and confirmed first.

## The five axes

Each axis has three positions. Two directions differ on an axis when they sit in different positions.

| Axis | Positions | Measured by |
| --- | --- | --- |
| theme | `light-neutral` · `light-tinted` · `dark` | lightness and chroma of the page background, and which mode is shown first |
| density | `compact` · `regular` · `spacious` | control height (28–32 · 36–40 · 44–48 px), row height and gaps |
| typography | `single-sans` · `sans-accent` · `serif-display` | families used and the role each one plays |
| depth | `borders` · `one-shadow` · `layered` | how in-page surfaces separate: borders, one shadow level, several |
| expressiveness | `restrained` · `signature` · `bold` | accent chroma and share of the screen, decoration, motion budget |

The values behind each position are in the references.

## References and scripts

Load a reference when the step needs it, not before. Paths to scripts are relative to the folder that holds this file; run them with `node` from the project root. They need Node.js 18+ and nothing else.

| File | Load when |
| --- | --- |
| [reference/discovery.md](reference/discovery.md) | reading the project and writing `.vitrina/brief.json` |
| [reference/runs.md](reference/runs.md) | starting a run, naming preview files, opening the gallery, reading `choice.json` |
| [reference/build.md](reference/build.md) | building a direction's previews, yourself or in a subagent |
| [reference/patterns.md](reference/patterns.md) | building a hero moment or a dense region: measured HTML and CSS for KPI strips, meters, stage strips, timelines, board cards, matrices, score rings, command bars, filter chips and empty states |
| [reference/directions.md](reference/directions.md) | picking directions; then load only the recipes picked from `reference/directions/` |
| [reference/sectors.md](reference/sectors.md) | the world the product serves: how the sector is read, its recipe affinity; then load only the brief's sector note from `reference/sectors/` |
| [reference/tokens.md](reference/tokens.md) | writing or reading any `tokens.json` or preview CSS |
| [reference/color.md](reference/color.md) | building the light and dark palettes, checking contrast |
| [reference/typography.md](reference/typography.md) | choosing families and setting the type scale |
| [reference/layout.md](reference/layout.md) | setting density, spacing, grid and the mobile layout |
| [reference/depth.md](reference/depth.md) | elevation, shadows, borders, radius, overlays |
| [reference/motion.md](reference/motion.md) | transitions, loading timing, reduced motion |
| [reference/states.md](reference/states.md) | interactive states and the loading, empty and error variants |
| [reference/anti-slop.md](reference/anti-slop.md) | before building, to avoid the patterns, and at the gate, to check for them |
| [reference/refine.md](reference/refine.md) | choosing the three variations of a refine round, reading its lineage |
| [reference/apply.md](reference/apply.md) | writing the chosen direction into the project: formats, names, DESIGN.md |
| [reference/gate.md](reference/gate.md) | running the quality gate, applying the screenshot rubric, deciding what to rebuild |

## explore

1. **Discover.** Follow `reference/discovery.md`: run `node scripts/discover.mjs` on the project, decide the product tags, the sector and the 2–3 key screens, gather real content, ask at most two questions, then write `.vitrina/brief.json` and check it with `node scripts/discover.mjs --check .vitrina/brief.json`. Skip this step when a brief already exists and the user has not asked to redo it.
2. **Pick directions.** Run `node scripts/explore.mjs`. It applies `reference/directions.md` to the brief: excludes and scores the recipes by product tags, density and sector, picks 3–4 that differ on at least 3 axes, with one bold option whenever a bold recipe fits the product, gives direction A the brand hue and the project's font, and keeps accents 40° apart. If the user asked for something the plan ignores (only dark directions, a recipe by name), run it again with `--only`, `--density` or `--count`. Then run it with `--start`: it creates the run with each direction's adapted `tokens.json` and `tokens.css`, and prints one build task per direction.
3. **Build.** Follow `reference/build.md`. If the agent can run subagents, give each task to its own subagent, all in parallel, with the task text as it was printed; otherwise build the directions one after another. Previews are plain HTML and CSS that carry the real screen's content in the direction's own layout; they never import the project's code. Record in `run.json` the warnings and token changes the builders report, and tell the user each inference a builder kept (a record, label or figure the brief does not state). Aim to open the gallery within 15 minutes of the request; the builders spend that time on composition, hero moments and craft (`reference/build.md`).
4. **Gate.** Follow `reference/gate.md`: run `node scripts/gate.mjs`, fix every block and every open warn, then score each contact sheet on the eight rubric criteria (4 or more on each), record the scores in `run.json` and run the gate once more. Rebuild failures, at most twice; after that, replace the direction with another that keeps the distance rule.
5. **Show.** Run `node scripts/serve.mjs --open --lang <code>`, with the language you speak to the user in, and give the user its URL, then one line per direction: its letter and name, its axis positions and its signature element. Then start `node scripts/serve.mjs --wait` as a background command and end the turn: when the user picks, it exits with the pick, the notes and the next step, and you carry on from there without them writing to you. `reference/runs.md` has the details and the fallback for agents without background commands.

## refine

1. **Read the pick.** Run `node scripts/refine.mjs`. It reads the latest `choice.json` and prints the picked direction, the user's notes, the round, and every legal move. Follow `reference/refine.md` to choose three variations that answer the notes:
   - **subtle**: same axis positions; values move one step at most (type, accent chroma ±0.03, hue ±15°, radius ±2 px, spacing).
   - **medium**: one axis moves one position.
   - **bold**: two axes move, or the signature element is replaced.
2. **Start.** Run it again with the three choices and `--start`: it copies the picked direction's build into each variation, rewrites `tokens.json` and `tokens.css`, records the lineage in `run.json`, and prints one build task per variation.
3. **Build, gate and show** as in `explore`. The gate also checks each variation against its rule. Aim to converge in 2–3 rounds; after the third, suggest `apply`.

## apply

1. **Stage.** Run `node scripts/apply.mjs`. It reads the final pick, detects the format (shadcn theme, Tailwind v4 `@theme`, Tailwind v3 preset, CSS variables, or `tokens.json`), writes each token onto the name the project already uses for it, adds the rest in a marked Vitrina block, and drafts `DESIGN.md`: the system with its values, why it fits this product, and do/don't rules. It stages everything in `.vitrina/apply/`, measures the project's components against the direction and prints the diff. Follow `reference/apply.md` for the options and what each format writes.
2. **Component pass.** Follow `reference/apply.md` "Component pass": port each component that changes and each key screen's hero moment into the direction's `port/` folder, then stage again until every component matches.
3. **Confirm.** Show the user every diff and the to-do list, and wait for confirmation.
4. **Write.** Run `node scripts/apply.mjs --write`. It writes exactly the staged files and refuses if one changed since the diff.
5. **Finish.** Do the to-do items (fonts, a preset line, a dark mode switch, the layout of each screen the port left out), each shown as a diff first. Then list the components the script reports as still hard-coding values, and the controls sized by hand where they are used, and offer to move them onto the tokens.
6. **Check the real screens.** With the project's dev server running, capture each key screen by URL at desktop and mobile, as `reference/apply.md` "Check the real screens" shows, and fix what it blocks before calling the work done.

## Workspace

Everything Vitrina generates lives in `.vitrina/` at the project root. The first time it is created, suggest adding it to `.gitignore`.

```
.vitrina/
  brief.json              discovery output
  runs/
    001-explore/
      run.json            command, parent run, screens, directions in display order
      choice.json         written by the gallery when the user picks
      <direction>/
        tokens.json       source of truth for the direction's values
        tokens.css        generated from tokens.json; every preview links it
        styles.css        the direction's components
        <screen>.html     one standalone preview per key screen
        <screen>.<state>.html   loading, empty and error variants
        port/             the component pass: project files at their paths, staged by apply
    002-refine/
  applied.json            what --write put in the project: token values and file hashes, so the next apply keeps later changes
  apply/
    plan.json             the files apply staged, with the hash of each target as diffed
    files/                the staged copies; --write copies them into the project
  gate/
    001-explore/
      gate.json           the gate's findings per direction
      <direction>/        screenshots and one contact sheet per screen
  live/                   captures of the running app's pages, by URL path
  server.json             the running gallery's port; removed when it stops
  waiting.json            the run an agent's --wait is listening to, and its process; removed when it exits
  heard.json              the last pick a --wait received, so the gallery can say the agent has it
```
