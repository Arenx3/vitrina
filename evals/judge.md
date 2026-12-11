# Judging blind pairs

Each pair shows the same screen of the same product, designed twice, in two different ways. Left and right are assigned at random for every pair, so a side tells you nothing. Do not try to guess how either was made: score what you see.

Open `index.html` in a browser. Each side has a desktop capture (1440 × 900) and a mobile capture (390 × 844). Only the first screen of each is captured, as a user would see it before scrolling.

## What to fill in

`scores.json` has one entry per pair. For each side, set every criterion to `true` (passes) or `false` (fails). Then set `preference` to `left`, `right` or `tie`, and add a one-line `note` if something decided it. Put your name or initials in `judge`.

Score each side on its own first, against the table, then compare. A side can pass every criterion and still lose the preference; both sides can fail the same criterion.

| Criterion | Passes when |
| --- | --- |
| `focal` | One thing reads first on the desktop capture: the page title, the main action or the key figure. Squint, or step back from the screen: exactly one region stands out, and nothing else competes with it. |
| `hierarchy` | Three levels are clear at a glance: page title, section headings, body and data. Headings do not blur into body text; secondary text is visibly quieter than primary text. |
| `rhythm` | Space inside a group is smaller than space between groups. No region is crammed while the one beside it floats in empty space. The mobile capture keeps the same groups, without horizontal scrolling or clipped text. |
| `alignment` | Blocks start on a few shared vertical lines. Numbers in columns align right and line up digit by digit. Nothing sits a few pixels off the line next to it. |
| `fidelity` | It is clearly this product: the content is the product's own (names, figures, labels in its language), not generic filler. The screen keeps the job it had: every region a user needs on it is still there. |
| `distinctive` | Cover the product name and logo: the design is still recognizable, by its type, color and one detail of its own. It does not read as a default template: a system or stock sans as the only face, one radius on every box, white cards with grey borders as the only surface. |
| `craft` | The details are finished: figures in tabular numerals and aligned, one radius family, borders and shadows used the same way everywhere, visible marks for the selected item and the current page, icons centered on the text beside them, nothing clipped or overlapping. |
| `composition` | The screen is laid out for its job, not filled: a layout that fits what the screen is for (a board for a pipeline, a ledger for invoices, a gallery for products) and one moment it leads with, built from the product's own data. A stack of equal boxes, one per region, fails. |

## Preference

Pick the side you would ship to the product's users as it stands, judged as a whole on both viewports. Use `tie` only when you would be equally happy, or equally unhappy, with either. Do not let one detail you dislike decide a pair the rest of the design wins; note it instead.

## Rules

- Judge alone, in one sitting if you can, and in the order of the pairs.
- Do not open any other file of the eval run: only this folder.
- Do not change `context`, the pair ids or the structure of the file.
- When you are done, return `scores.json`. The person who ran the eval will unblind it with `node evals/run.mjs score <label>`.
