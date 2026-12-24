# Building a direction

How one direction of a run is built, by the agent itself or by a subagent. `node scripts/explore.mjs --start` writes the run and prints one task per direction: its folder, recipe, adaptations, brief and the files to write. The task and this file are all a builder needs.

## Time budget

The first gallery opens within 15 minutes of the request on a typical project. The time goes to design, not to ceremony: a direction that reads as a recolor of the current screen fails, however fast it was built.

| Step | Budget |
| --- | --- |
| Discover and write the brief ([discovery.md](discovery.md)) | 3 min |
| Plan and start the run (`explore.mjs`) | 1 min |
| Build every direction, critique pass included, in parallel when the agent can run subagents | 8 min |
| Gate, fixes and opening the gallery ([gate.md](gate.md)) | 3 min |

Within a direction: write `styles.css` once, then the default variant of each screen, then the critique pass, then derive the three states from the critiqued default by replacing only the data region. Never write a state from scratch.

## Files

```
<direction>/
  tokens.json     the direction's values; already written, with its adaptations applied
  tokens.css      generated from tokens.json: font import, token blocks, phone sizes, base layer; never edited by hand
  styles.css      this direction's components, written once and linked by every preview
  <screen>.html  <screen>.loading.html  <screen>.empty.html  <screen>.error.html
  fonts/          only when a font must be copied from the project (see Fonts)
```

## Page

Every preview starts the same way:

```html
<!DOCTYPE html>
<html lang="es-MX" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pipeline de candidatos · Ledger</title>
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="styles.css">
</head>
<body>
  <!-- the screen's regions -->
</body>
</html>
```

- `lang` and `dir` come from the brief's `constraints`. Do not set `data-theme`: the gallery and the gate set it to show each mode.
- No JavaScript and no external files besides the font import in `tokens.css`. A state is a separate file, not a script toggle.
- A `<style>` block in a preview holds only what that one screen needs; anything shared goes in `styles.css`.

## styles.css

- Every value comes from a variable named in [tokens.md](tokens.md). Inside spacing, type, radius, border, outline and shadow properties the only px literals are 0, ±1 and ±2; layout sizes that are not tokens (grid tracks, `max-width`, breakpoints) stay in px.
- `tokens.css` already sets box sizing, body text, the `:focus-visible` ring and the reduced-motion block. Do not repeat them; do not remove an outline anywhere.
- Each component implements the states in [states.md](states.md): hover inside `@media (hover: hover) and (pointer: fine)`, active, focus-visible, selected, disabled.
- One `@media (max-width: 767px)` block applies the mobile structure in [layout.md](layout.md). At 390 px nothing scrolls sideways except a table of more than 5 columns or a comparison, inside its own scroll container with its first column sticky; no text is cut without an ellipsis, no navigation item is cut by an edge, and the primary action sits in the first 2 screens or in a sticky bar ([anti-slop.md](anti-slop.md), Mobile at 390 px).
- The recipe's signature element, build notes and every Craft bullet are followed to the number. The signature is visible on every default screen without scrolling, at 1440 × 900.

## Design the screen

A direction designs the screen; it is not a skin over the current layout. The brief says what each screen holds, the recipe says how it is arranged, and the task names the archetype of each screen (table, board, detail, comparison, dashboard, form, landing) with the recipe's layout and hero moment for it.

- **Content is fixed.** Every region of `brief.screens[].regions` appears with its records and copy. Nothing is invented and nothing is dropped; a region may merge into another or move into a drawer, panel or tab when the composition says so. Never add a person, owner, avatar, date, time, score, ranking or label the brief does not hold: a layout that wants more than the records give takes the closest form they support, and the reply names what was left out. A tag that ranks or recommends a record also needs the product's rules to allow it; a product where the person decides gets no "best match" badge from the screen.
- **Arrangement is free.** Lay the screen out as the recipe's Composition row for its archetype, and the app's navigation as its `navigation` row, or as its sidebar form when the task names it (more than 5 areas, [layout.md](layout.md), Navigation). Keep the app's destinations: every navigation item, tab and primary action the regions list, with the current page marked `aria-current="page"`. Their shape and place come from the recipe, not from the current app.
- **One hero moment.** Each default screen carries the recipe's hero moment for its archetype, built from the brief's own records, visible without scrolling at 1440 × 900 and marked with a `data-hero` attribute on its outer element (one per screen; the gate measures it). It is the one element that reads first: nothing else on the screen matches its size or its share of the accent. When the records cannot fill it as written, build the closest form they support and say so in the reply. Start from the patterns the task names after the hero moment ([patterns.md](patterns.md)): their HTML and CSS are measured and already pass the gate in both modes.
- **Hero and job.** The hero leads; it never hides the job. Mark the region that does the screen's job with `data-primary` (one per default screen; the gate measures it):

  | Archetype | The job (`data-primary`) | Hero size |
  | --- | --- | --- |
  | table | the rows, cards or product grid | a band of 40% of the first 1440 × 900 screen or less, or a tile inside the grid |
  | board | the columns | a band of 40% or less, or inside the board |
  | comparison | the plans or the matrix | a band of 40% or less above it, or the winning column itself |
  | detail | the record: its key facts and its main action | free, as long as the job starts in the first screen |
  | form | the fields | free, as long as the first field starts in the first screen |
  | dashboard | the first chart or figure group; the hero may be it | free |
  | landing | the offer: the hero and its call to action may be it | free |

  At 1440 × 900 and at 390 × 844 the job starts in the first screen. When the recipe's hero moment is tall (a full-bleed opener, a long verdict, a cover), shorten it to the band on table, board and comparison screens instead of pushing the records down.
- **Craft.** Implement every Craft bullet of the recipe wherever the screen has the element it describes; skip a bullet only when the screen has no such element.
- **Sector.** When the task names a sector note ([sectors.md](sectors.md)), its imagery, materials, motifs, copy and palette moves apply inside the recipe's tokens. Photos are the project's own, copied into the folder; without them, build the note's stand-in from the brief's records. Colors the note derives are `color-mix()` of the direction's variables, never new literals.
- **Type contrast.** The hero figure or page title is set at `3xl` or larger (`display` where the recipe has it), at least twice the body size; a region uses at most 3 sizes and 2 weights.
- **Directions differ in shape.** Every recipe composes each archetype differently, so following the composition literally is what keeps the directions of a run apart. Never fall back to the current app's layout when a row seems hard to fit; adapt the row to the content instead.

## Screens

- **Content.** Text from `brief.content.strings` and records from `brief.content.entities`, in the brief's locale. Rows per table: the page size the brief gives, otherwise 12 for `compact`, 8 for `regular`, 6 for `spacious`; 6–9 cards; 12 or more points per chart series. Write numbers, dates and money already formatted for the locale.
- **Icons.** One set: the project's (`brief.stack.icons`) when it has one, as inline SVG at `var(--icon)`, stroke 1.5–2, `aria-hidden="true"`, next to a visible label or inside a button with `aria-label`.
- **Semantics.** One `h1`; headings in order; tables with `th scope`; `<button type="button">` for actions and `<a href>` for navigation; a `<label>` for every field.

## Critique

After the default screens and before the states, look at what was built, not at the code.

1. Capture each default screen at desktop size in its designed mode: `node scripts/capture.mjs <folder>/<screen>.html --theme <light|dark> --out <folder>/critique-<screen>.png`, with `dark` for a recipe whose theme is `dark`. Without a browser, use the agent's own screenshots; with neither, re-read the markup against the questions below.
2. Score each screen 1–5 on the eight rubric criteria of [gate.md](gate.md). The gate needs 4 or more on every one, so this is the rehearsal: **Focal point** is the hero moment reading first, **Craft** is every Craft bullet that applies visible in the capture, and **Composition** is the recipe's layout, not the current app recolored.
3. Check the content: does every name, date, figure and label on the screen come from the brief? Each one that does not is removed, or kept as an inference and named in the reply.
4. Fix the lowest score, capture again and score once more. A low **Composition** or **Distinctive** is fixed in the layout and the signature, never in the colors. With a sector note, read its Slop list against the capture: each item seen there is a finding.
5. Delete the `critique-*.png` files and report the final scores in the reply, lowest first.

## States

Copy the default file and change only the data region. Navigation, page title, toolbars and filters stay in every state. The data region keeps its `data-primary` mark: the gate judges a variant's type weight on that region alone, since its chrome is the default screen's.

| File | Data region |
| --- | --- |
| `<screen>.html` | filled with the brief's records |
| `<screen>.loading.html` | skeleton blocks in the same layout, as [states.md](states.md) sizes them; `aria-busy="true"` on the region and a visually hidden loading label in the locale |
| `<screen>.empty.html` | the empty state from [states.md](states.md), with the title from `brief.screens[].states.empty` when it exists, built from the [empty illustration](patterns/empty-illustration.md) pattern |
| `<screen>.error.html` | the error state from [states.md](states.md), with the title from `brief.screens[].states.error` when it exists and a retry button |

## Changing tokens

Change `tokens.json` only for an adaptation the task names or a gate fix. After any change:

```
node scripts/tokens-css.mjs <folder>/tokens.json --write
node scripts/contrast.mjs <folder>/tokens.json
```

Report each change in the reply, as `token before → after` and why, so it is recorded in `run.json`.

## Fonts

Fonts load through the `@import` at the top of `tokens.css`. When the project's own font is not on Google Fonts, copy its `woff2` files from the project into `fonts/` in the direction folder and declare them with `@font-face` at the top of `styles.css`, by relative URL. Never link fonts from the project's folders or from another site.

## Variations

In a `refine` run the folder starts as a copy of the picked direction, already built, with `tokens.json` and `tokens.css` changed. Edit; do not rebuild from scratch.

- Keep the screens, the content, the copy and the picked direction's layout. The user compares the three variations with the direction they picked, so only what the variation changes may differ.
- Make `styles.css` and the previews follow the new tokens: the task lists what each change needs on screen, such as rows per table after a density move or the new signature element.
- subtle: change no markup. If something looks wrong with the new values, report it instead of fixing it outside the tokens.
- medium and bold: change markup only where the moved axis or the new signature needs it.
- Apply the user's notes, quoted in the task, to every variation.
- Do not change `axes` in `tokens.json`; the gate checks each variation against its rule ([refine.md](refine.md)).

## Done

1. `node scripts/slop-check.mjs <folder>` reports no block. Fix every warn, or keep it and give the reason in the reply.
2. Every file the task lists exists, and no `critique-*.png` is left in the folder.
3. Reply in one line: letter, name, axis positions, signature, critique scores, each kept warning with its reason, and each inference kept (a record, label or figure the brief does not state), or "no inferences". Do not edit `run.json`; the agent that started the run records warnings and token changes there.
