# Building a direction

How one direction of a run is built, by the agent itself or by a subagent. `node scripts/explore.mjs --start` writes the run and prints one task per direction: its folder, recipe, adaptations, brief and the files to write. The task and this file are all a builder needs.

## Time budget

The first gallery opens within 10 minutes of the request on a typical project.

| Step | Budget |
| --- | --- |
| Discover and write the brief ([discovery.md](discovery.md)) | 3 min |
| Plan and start the run (`explore.mjs`) | 1 min |
| Build every direction, in parallel when the agent can run subagents | 4 min |
| Gate, fixes and opening the gallery ([gate.md](gate.md)) | 2 min |

Within a direction: write `styles.css` once, then the default variant of each screen, then derive the three states from it by replacing only the data region. Never write a state from scratch.

## Files

```
<direction>/
  tokens.json     the direction's values; already written, with its adaptations applied
  tokens.css      generated from tokens.json: font import, token blocks, base layer; never edited by hand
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
- One `@media (max-width: 767px)` block applies the mobile structure in [layout.md](layout.md). At 390 px nothing scrolls sideways except a table inside its own scroll container.
- The recipe's signature element and build notes are followed to the number. The signature is visible on every default screen without scrolling, at 1440 × 900.

## Screens

- **Structure.** Render the regions of `brief.screens[].regions` in their order, with the components each one names. Keep the real app's chrome (sidebar, top bar, tabs) with the current page marked `aria-current="page"`.
- **Content.** Text from `brief.content.strings` and records from `brief.content.entities`, in the brief's locale. Rows per table: the page size the brief gives, otherwise 12 for `compact`, 8 for `regular`, 6 for `spacious`; 6–9 cards; 12 or more points per chart series. Write numbers, dates and money already formatted for the locale.
- **Icons.** One set: the project's (`brief.stack.icons`) when it has one, as inline SVG at `var(--icon)`, stroke 1.5–2, `aria-hidden="true"`, next to a visible label or inside a button with `aria-label`.
- **Semantics.** One `h1`; headings in order; tables with `th scope`; `<button type="button">` for actions and `<a href>` for navigation; a `<label>` for every field.

## States

Copy the default file and change only the data region. Navigation, page title, toolbars and filters stay in every state.

| File | Data region |
| --- | --- |
| `<screen>.html` | filled with the brief's records |
| `<screen>.loading.html` | skeleton blocks in the same layout, as [states.md](states.md) sizes them; `aria-busy="true"` on the region and a visually hidden loading label in the locale |
| `<screen>.empty.html` | the empty state from [states.md](states.md), with the title from `brief.screens[].states.empty` when it exists |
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

- Keep the screens, the content, the copy and the order of the regions. The user compares the three variations with the direction they picked, so only what the variation changes may differ.
- Make `styles.css` and the previews follow the new tokens: the task lists what each change needs on screen, such as rows per table after a density move or the new signature element.
- subtle: change no markup. If something looks wrong with the new values, report it instead of fixing it outside the tokens.
- medium and bold: change markup only where the moved axis or the new signature needs it.
- Apply the user's notes, quoted in the task, to every variation.
- Do not change `axes` in `tokens.json`; the gate checks each variation against its rule ([refine.md](refine.md)).

## Done

1. `node scripts/slop-check.mjs <folder>` reports no block. Fix every warn, or keep it and give the reason in the reply.
2. Every file the task lists exists.
3. Reply in one line: letter, name, axis positions, signature, and each kept warning with its reason. Do not edit `run.json`; the agent that started the run records warnings and token changes there.
