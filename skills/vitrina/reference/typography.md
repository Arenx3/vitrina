# Typography

Token names and units come from [tokens.md](tokens.md).

## Families

| Typography position | Families | Rule |
| --- | --- | --- |
| `single-sans` | 1 sans | hierarchy from size, weight and color only |
| `sans-accent` | 1 sans + 1 mono or 1 display face | the accent face appears in at most two roles (for example numbers and page titles) |
| `serif-display` | serif or display face for headings, sans or serif for text | display face only at `xl` and above |

- At most 2 families per direction, 3 when the third is a mono used only for code or figures.
- Two faces in one direction differ in structure: serif against sans, mono against proportional, or condensed against normal width. Two neo-grotesque sans side by side count as one family and waste a request.
- Load at most 3 weights per family (or one variable file). Every `font` stack ends in a system fallback: `system-ui, sans-serif`, `ui-serif, Georgia, serif` or `ui-monospace, monospace`.
- Within one run, no two directions share their primary family.
- If the project already ships a font, at least one direction keeps it, so the user can compare against what they know.
- If the domain content includes scripts beyond Latin (Cyrillic, Greek, Arabic, Hebrew, Devanagari, CJK), every family must cover them. Check by rendering the real strings: no character may fall back to another font.

Candidates on Google Fonts, by role. Recipes pick from here; the list is a starting point, not a limit.

| Role | Families |
| --- | --- |
| Neutral UI sans | Inter, IBM Plex Sans, Public Sans, Source Sans 3, Geist |
| Sans with character | Instrument Sans, Schibsted Grotesk, Hanken Grotesk, Onest, Albert Sans, Familjen Grotesk |
| Geometric sans | DM Sans, Plus Jakarta Sans, Outfit, Sora, Red Hat Display |
| Text serif | Source Serif 4, Newsreader, Literata, Spectral |
| Display serif | Fraunces, Instrument Serif, Young Serif, Gloock, Libre Caslon Display |
| Display sans | Bricolage Grotesque, Syne, Unbounded |
| Mono | JetBrains Mono, IBM Plex Mono, Geist Mono, DM Mono, Martian Mono |

## Scale

Presets by density (size / line height in px). Between consecutive steps from `base` up, sizes grow by a factor of 1.125–1.33.

| Step | `compact` | `regular` | `spacious` |
| --- | --- | --- | --- |
| `xs` | 11 / 16 | 12 / 16 | 12 / 16 |
| `sm` | 12 / 16 | 13 / 20 | 14 / 20 |
| `base` | 13 / 20 | 14 / 20 | 16 / 24 |
| `lg` | 15 / 20 | 16 / 24 | 18 / 26 |
| `xl` | 18 / 24 | 20 / 26 | 22 / 28 |
| `2xl` | 22 / 28 | 24 / 30 | 28 / 34 |
| `3xl` | 28 / 34 | 30 / 36 | 36 / 42 |
| `display` | — | 40 / 44 | 48 / 52 |

- `single-sans` and `sans-accent` use the presets as they are.
- `serif-display` keeps the presets up to `lg`, then recomputes each step above as the previous one × 1.25–1.333, rounded to a whole px; the `display` step alone may be up to 1.5 × `3xl`.
- Content-first products (docs, editors, reading, marketing pages) use a `base` of 16–18 px whatever the density.

Checks:

- No text below 11 px. Text at 11 px is uppercase or medium weight (≥ 500).
- A screen uses at most 6 distinct font sizes.
- Exactly one element per screen sits at the largest step used on that screen.
- Line heights are whole even numbers of px.

## Line height

| Text | Line height ÷ size |
| --- | --- |
| UI text and headings under 20 px: labels, table cells, buttons, card titles | 1.3–1.55 |
| running text of 2 lines or more | 1.5–1.65 |
| headings 20–39 px | 1.15–1.3 |
| display 40 px and above | 1.0–1.15 |

From `xl` upward the ratio never grows from one step to the next. Paragraphs of running text override their step's line height with a unitless value in the running-text range, for example `line-height: 1.6`.

## Tracking

Letter spacing in em, by rendered size. Sans and proportional faces:

| Size | Tracking |
| --- | --- |
| uppercase labels, any size | +0.04 to +0.08 |
| ≤ 12 px | +0.01 to +0.02 |
| 13–16 px | 0 |
| 17–24 px | −0.005 to −0.01 |
| 25–40 px | −0.015 to −0.02 |
| 41–64 px | −0.02 to −0.03 |
| > 64 px | −0.03 to −0.04 |

Serif faces take half of the negative values above. Mono is always 0.

## Weight

| Use | Sans | Serif display |
| --- | --- | --- |
| body | 400 | 400 |
| emphasis, labels, table headers | 500–600 | 500 |
| headings | 600–700 | 400–500 |
| display | 600–800 | 300–500 |

- At most 3 weights of one family on a screen.
- No weight below 400 under 20 px.
- Light text on dark surfaces renders heavier: with a variable font, lower body weight by 25–50 in dark mode (for example 400 to 370).
- Adjacent hierarchy levels differ by at least one full step: one size step, or 200 of weight, or `text` against `text-muted`. A heading that differs from body only by 100 of weight is not a level.

## Measure and wrapping

- Running text: 45–75 characters per line; set `max-width` between `60ch` and `72ch`.
- Headings: `text-wrap: balance`. Paragraphs: `text-wrap: pretty`.
- Text in fixed-width cells truncates with an ellipsis and exposes the full value on hover or focus (`title` or tooltip). Never truncate a value the user needs to compare, such as amounts or dates.

## Numbers

- Figures in tables, metrics, prices, durations and timers use `font-variant-numeric: tabular-nums`, or the mono family.
- Numeric columns align right; their header aligns right with them.
- Format numbers, currency, dates and units with the project's locale (`Intl.NumberFormat`, `Intl.DateTimeFormat`), never by hand.

## Case

- Sentence case for headings, buttons and menu items, unless the project's own strings use another convention.
- Uppercase only on labels of 3 words or fewer, at `xs` or `sm`, with the uppercase tracking above.

## Rendering

- On dark surfaces set `-webkit-font-smoothing: antialiased` and `-moz-osx-font-smoothing: grayscale`.
- Load fonts with `display=swap` and include the fallback in the stack so text renders before the font arrives.
