# Quality gate

Nothing reaches the gallery until every direction in the run passes the gate. The gate has two halves: scripts that measure what can be measured, and a rubric the agent applies to the screenshots the scripts take. A direction that fails is rebuilt, never shown with a caveat.

## Run it

From the project root, after every direction of the run is built:

```
node scripts/gate.mjs                 # the latest run
node scripts/gate.mjs 002-refine      # a run by id, or by its folder path
```

For each direction it runs, in order:

1. **Token contrast**, `scripts/contrast.mjs`: every text and surface pair in [color.md](color.md) "Contrast minimums", in both modes, from `tokens.json`. Text roles must be opaque and every color must be inside the sRGB gamut.
2. **Static checks**, `scripts/slop-check.mjs`: the anti-slop signals that can be read from HTML and CSS, plus the preview rules below.
3. **Rendered checks**, `scripts/capture.mjs`: each screen loaded in a headless browser with reduced motion, measured, and captured: the default variant in its designed mode on desktop (1440 × 900) and mobile (390 × 844), the other mode on desktop, and the loading, empty and error variants. On the default desktop capture it also measures the design: type contrast, the hero moment, the surface treatments and the template fingerprint, and resizes the page to 768, 1024 and 1280 px to measure overflow at the widths in between; in an `explore` run it then compares the directions' layouts. Then one contact sheet per screen.

It prints one line per direction, `pass` or `FAIL`, with each open finding as `level check · file:line · detail`, then the contact sheet paths. The full report is `.vitrina/gate/<run>/gate.json`, next to the captures. It exits 1 when any direction fails.

While fixing, run one part at a time:

```
node scripts/slop-check.mjs .vitrina/runs/001-explore/ledger
node scripts/contrast.mjs .vitrina/runs/001-explore/ledger/tokens.json
node scripts/capture.mjs .vitrina/runs/001-explore/ledger/pipeline.html --theme dark --viewport mobile
node scripts/capture.mjs http://localhost:5173/jobs --viewport mobile
node scripts/tokens-css.mjs .vitrina/runs/001-explore/ledger/tokens.json --write
```

The fourth captures a page of the running app instead of a preview, once its requests settle ([apply.md](apply.md), Check the real screens). The last one rewrites the direction's `tokens.css` after a change to its `tokens.json`, so the previews and the tokens never drift apart.

## Levels

| Level | Means | To pass |
| --- | --- | --- |
| block | the direction is not shown as built | fix it; blocks are never accepted, whatever the recipe says |
| warn | a pattern that is usually a shortcut | fix it, or keep it with a reason in `run.json` `directions[].warnings` as [runs.md](runs.md) shows; the gate reads that list and marks the finding accepted |

A reason names something about this product ("the candidate panel floats over the board and the blur keeps the board legible"), not about taste ("it looks nice"). At most two accepted warnings per direction: the gate blocks a third as "Too many exceptions", because by then the direction is wrong for the product.

## Preview rules

Besides the patterns in [anti-slop.md](anti-slop.md), the gate checks the rules every preview follows:

| Check | Signal | Level |
| --- | --- | --- |
| Too close | in an `explore` run, two directions that differ on fewer than 3 of the 5 axes | block |
| Accent clash | in an `explore` run, two accent hues less than 40° apart | block |
| Axis mismatch | a direction's tokens outside the positions its `axes` claim: control and row height for density, background chroma for theme, shadows for depth, accent chroma and spring easing for expressiveness, faces for typography | block |
| Variation rule | in a `refine` run, a variation that breaks its rule against `runs/<parent>/<from>/tokens.json` ([refine.md](refine.md)), or `run.json` without `parent`, `from` or the direction's `variation` | block |
| Token contrast | a pair below its minimum in [color.md](color.md), a translucent text role, a color outside sRGB | block |
| Tokens out of sync | a color role of `tokens.json` missing from the preview or declared with another value, no `[data-theme="dark"]` block, or no `tokens.json` | block |
| Hard-coded values | outside the two token blocks: a raw color, a raw duration, or a px value in a spacing, type, radius, border or shadow property other than 0, ±1 or ±2 px ([tokens.md](tokens.md)) | block |
| Missing states | a key screen without its default, loading, empty and error files | block |
| Missing viewport | no `<meta name="viewport" content="width=device-width, initial-scale=1">` | block |
| Reduced motion | no `@media (prefers-reduced-motion: reduce)` block ([motion.md](motion.md)) | block |
| Horizontal overflow | a capture is wider than its viewport, or the desktop page, resized without a screenshot to 768, 1024 and 1280 px, is wider than the window at any of them: the tablet and laptop widths, where a sidebar beside the content leaves it the least room | block |
| Clipped text | on the mobile capture, text cut by an `overflow: hidden` or `clip` box or by the viewport, without an ellipsis or line clamp ([anti-slop.md](anti-slop.md)) | block |
| Hidden columns | on the mobile capture, a table that scrolls sideways with columns cut or out of view and no sticky first column; a section header spanning the whole row need not be sticky ([layout.md](layout.md)) | block |
| Field zoom | on the mobile capture, a field a person types in (text input, native select, textarea, editable region; not disabled or read-only) whose text is under 16 px: Safari on an iPhone zooms the page in on focus ([layout.md](layout.md)) | block |
| Small tap size | on the mobile capture, a field a person types in, or a labelled button with a solid fill (3:1 or more against what it sits on: the primary action), under 44 px tall; a bare field is measured by the box its parent draws. Icon-only buttons (under 1.5 times wider than tall) and ghost, outline or soft buttons are left to the 24 px floor ([layout.md](layout.md)) | warn |
| Cut-off chrome | on the mobile capture, a navigation item cut by the edge of a sideways scroller with no fade; a warn when items are wholly out of view with nothing showing the row scrolls | block |
| Text contrast | a rendered text below 4.5:1 against what it actually sits on; 3:1 for large text and `text-subtle` | block |
| Text on loud color | a rendered text on a saturated mid-tone, L 0.50–0.90 and C over 0.10, whatever its contrast: the surface's computed color, or for a linear gradient the color under the start, middle or end of the text. Controls and marks under 4,000 px², such as a tag or a sticker, are left to the contrast pairs ([color.md](color.md), Text on color) | block |
| No hero moment | a default screen with no element carrying `data-hero`, or with more than one ([build.md](build.md)) | block |
| No primary region | a default screen with no element carrying `data-primary`, or with more than one ([build.md](build.md), Hero and job) | block |
| Job below the fold | the `data-primary` element hidden, or starting below the first screen: 900 px on desktop, 844 px on mobile | block |
| Hero moment | the `data-hero` element hidden, or starting below the first 900 px of the desktop capture; it warns instead when it covers less than 2.5% of that first screen | block |
| Weak type contrast | on the desktop capture, the largest text under 2× the body size (the size that carries the most characters) | block |
| Template fingerprint | on the desktop capture, all three: one default sans family (Inter, Roboto, Arial, Helvetica, Segoe UI, `system-ui` and the like), one radius on every rounded box and control, grey-bordered boxes on one background as the only surface; two of the three warn | block |
| Same structure | in an `explore` run, two directions whose desktop captures share 75% or more of their layout lines on the screens they both have, after aligning for a change of density. The navigation (each `nav` landmark, or the `aside` that holds one) is left out: every direction carries the brief's areas | block |
| Uneven control row | on any capture, boxed controls side by side (a button, field, select or toggle with its own border or fill; ghost buttons, checkboxes, tabs and textareas left out), overlapping vertically and at most 24 px apart, whose heights differ by more than 2 px ([anti-slop.md](anti-slop.md)) | warn |
| Crowded top bar | on the desktop capture of a default screen, a top bar whose navigation holds more than 5 area links in one run; section tabs inside `main` are not the top bar ([layout.md](layout.md), Navigation) | warn |
| Rubric score | a score in `run.json` `directions[].rubric` under 4, outside 1–5, a criterion missing or one that is not in the rubric below | block |
| Language | `<html lang>` missing or different from the brief's locale | warn |
| Loading state | the loading variant has no `aria-busy="true"` region | warn |
| Error state | the error variant has no retry or recovery button | warn |
| Oversized hero | on the desktop capture of a table, board or comparison screen, the hero moment takes more than 40% of the first 1440 × 900 screen, unless it sits inside the `data-primary` element or holds it | warn |
| Primary action out of reach | on the mobile capture, the first `accent` control starts more than 1688 px down (2 screens) and none is fixed or sticky | warn |
| Repeated heading | on the mobile capture, the `h1` text twice in the first 844 px, outside navigation and controls | warn |
| Single surface | on the desktop capture, one surface treatment or none: every region sits on the same box (background, border, shadow and radius) | warn |
| Script error | a preview throws while loading | warn |
| Capture failed | the browser could not load or capture a preview | warn |

## The browser

`scripts/capture.mjs` drives a Chromium-based browser already on the machine (Chrome, Edge, Brave or Chromium, or Playwright's Chromium) through its DevTools protocol; nothing is installed. `node scripts/capture.mjs --find` prints the one it will use. Set `VITRINA_BROWSER` to a browser's executable path to choose another.

With no browser, the gate still runs the token and static checks; the report lists the rendered checks it skipped in `notChecked`. If the agent has its own way to take screenshots, capture each preview with it at the two viewport sizes and apply the rubric to those. If it has none, say so in one line when showing the gallery: which checks did not run, and that setting `VITRINA_BROWSER` turns them on.

## Rubric

After the scripts pass, open each contact sheet (`.vitrina/gate/<run>/<direction>/sheet-<screen>.png`) and score each criterion from 1 to 5. The sheet shows, in its first row, the desktop capture in the designed mode, the mobile capture and the same desktop capture blurred and greyed for the squint test; in its second row, the other mode and the loading, empty and error variants.

| Criterion | Look at | Passes when |
| --- | --- | --- |
| Focal point | desktop and squint | one element per screen reads first: the page title, the primary action or the key data. In the squint cell, exactly one region stands out by size, weight or contrast; none of the others competes with it |
| Hierarchy | squint | three distinct levels are visible when blurred: page title, section headings, body and data. If headings and body merge into one grey, the steps are too close |
| Spacing rhythm | desktop and mobile | space inside a group is visibly smaller than space between groups ([layout.md](layout.md) proximity rule); no region is crammed while a neighbor floats in empty space; the mobile capture keeps the same grouping |
| Alignment | desktop | content blocks start on at most 3 vertical lines ([layout.md](layout.md)); numeric columns and row actions align right; nothing is off by a few pixels from the line beside it |
| States | second row | the other mode keeps the same hierarchy with no washed-out or glaring surface; loading mirrors the layout it replaces; empty and error follow [states.md](states.md), with their message centered in the data region (or beside its drawing) and the toolbar still visible |
| Distinctive | desktop, with the product name and logo covered | the direction is recognizable by its signature, type and composition alone; next to the other directions of the run it could not be mistaken for one of them recolored. When the brief has a sector, the screen still reads as that sector: its imagery or stand-in, motifs and words come from the [sector note](sectors.md), and nothing from the note's Slop list shows |
| Craft | desktop at full size | every Craft detail of the recipe that applies to the screen is visible: the numerals, rules, states of rows and controls, the small marks the recipe names |
| Composition | desktop and mobile | the screen is laid out by its recipe's composition and its hero moment, not a stack of equal boxes filled with the brief's regions; the mobile capture recomposes it rather than shrinking it |

A score of 5 means nothing to fix, 4 a detail to polish, 3 or less a visible problem. Every criterion needs 4 or more. Record the scores in `run.json` `directions[].rubric` as [runs.md](runs.md) shows and run the gate again: it blocks any score under 4 as "Rubric score".

Also check the direction against its own recipe: the signature element is present and visible at first glance, and the axis positions in `run.json` are what the captures show. A direction that passes every script but fails a criterion is rebuilt like any other failure; score it again after the rebuild.

## Rebuilding

1. Fix every block and every open warn, then run the gate again on the same run.
2. Rebuild a failing direction at most twice. If it still fails, replace it with the first recipe in the plan's "Next in line": run `node scripts/explore.mjs --only <kept ids>,<new id> --start`, replace the kept directions' folders and `run.json` entries with the ones from the old run, so their built previews and adaptations carry over, build only the new direction, and gate the new run. The gallery always shows the latest run. In a `refine` run, replace a failing variation by starting the round again with another adjustment or move for it, as [refine.md](refine.md) describes.
3. Open the gallery only when every direction passes, scripts and rubric. Each new gate run replaces the previous captures, so the gallery and the sheets always show the same build.
