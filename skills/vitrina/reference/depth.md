# Depth, borders and shape

How surfaces separate from each other. Token names come from [tokens.md](tokens.md); border colors and alphas come from [color.md](color.md).

## Elevation models

The depth axis decides how surfaces inside the page separate. Overlays (menus, popovers, dialogs) always float with a shadow, in every model, because they cover content.

| Level | Used for | `borders` | `one-shadow` | `layered` |
| --- | --- | --- | --- | --- |
| 0 | page, inline content | — | — | — |
| 1 | cards, panels, table containers | `border` | `shadow-1`, optional `border` | `shadow-1` |
| 2 | raised in-page: sticky header while scrolling, dragged item, selected card | `border-strong` or `accent` border | `shadow-1` + `border-strong` | `shadow-2` |
| overlay | menus, popovers, selects, toasts | `border` + `shadow-2` | `border` + `shadow-2` | `shadow-2` |
| modal | dialogs, drawers, command palette | `border` + `shadow-3` | `shadow-3` | `shadow-3` |

Checks:

- `borders`: no shadow on any in-page surface.
- `one-shadow`: in-page surfaces use `shadow-1` and nothing stronger.
- `layered`: in-page surfaces use at least two shadow levels, and surfaces at higher levels are lighter (dark mode) or equal (light mode).
- Every surface separates from its parent with at least one and at most two of: a border, a shadow, a lightness step of at least 0.02.

## Shadows

Light mode. `S` is the shadow color: `oklch(0.25 0.02 H)` with the palette's neutral hue `H`, never pure black.

| Token | Value |
| --- | --- |
| `shadow-1` | `0 1px 2px S / 0.06, 0 2px 4px S / 0.04` |
| `shadow-2` | `0 2px 4px S / 0.06, 0 8px 16px -2px S / 0.10` |
| `shadow-3` | `0 4px 8px S / 0.06, 0 20px 40px -8px S / 0.18` |

(`S / a` means `oklch(0.25 0.02 H / a)`.)

- Two layers per shadow: a tight contact layer and a wide ambient layer.
- Light comes from above: x offset 0, y offset > 0.
- Blur is at least 2 × the y offset. Negative spread on the ambient layer keeps the edge from spilling sideways.
- Exception: a recipe whose signature is a hard offset shadow uses one layer with blur 0, offset equal on x and y (3–4 px at level 1, 5–6 px at level 2, 8 px at level 3), in the `text` color. It replaces the two-layer shadows everywhere in that direction.
- No colored glows: shadows take the neutral hue, chroma ≤ 0.03.

Dark mode. Shadows barely read on dark backgrounds, so lightness carries elevation:

- Each level up is lighter: level 1 uses `surface`, level 2 and overlays use `overlay` (L steps from [color.md](color.md)).
- `shadow-1` is `none`, except in `layered`, where it is a top highlight: `inset 0 1px 0 oklch(1 0 0 / 0.04–0.06)`.
- `shadow-2` and `shadow-3` use `oklch(0 0 0 / 0.40–0.60)` on the ambient layer, so overlays still detach from the content below.

## Borders

- Width 1 px. 2 px only for focus rings, selected states and recipes whose signature is a heavy line.
- Surface edges and dividers use `border`. Form control boundaries use `border-strong`.
- Table rows separate with horizontal dividers only. Vertical dividers only in spreadsheet-like grids with more than 8 columns.
- A divider between two groups that already have `gap-group` between them is redundant; use one or the other.

## Radius

Each direction picks one family:

| Family | `radius-sm` | `radius-md` | `radius-lg` |
| --- | --- | --- | --- |
| sharp | 0–2 | 2–4 | 4–6 |
| soft | 4 | 6–8 | 10–12 |
| round | 6 | 10–12 | 16–20 |

| Token | Used for |
| --- | --- |
| `radius-sm` | checkboxes, badges, tags, tooltips, skeleton bars |
| `radius-md` | buttons, inputs, selects, menu items, segmented controls |
| `radius-lg` | cards, panels, popovers, dialogs |
| `radius-full` | avatars, switches, status dots; buttons only in the round family |

- At most 3 radius values on a screen, not counting `radius-full`.
- Nested corners: inner radius = outer radius − the padding between them, never below 0 (sharp) or 2 (soft and round). A card with `radius-lg` 12 and 8 px of padding holds children with radius 4.
- Elements flush against a container edge (table inside a card, image at the top of a card) take the container's radius on the touching corners and 0 on the others, or the container clips them with `overflow: hidden`.

## Overlays

| Element | Value |
| --- | --- |
| dialog backdrop | `oklch(0.15 0.01 H / 0.40–0.50)` in light mode, `/ 0.60–0.70` in dark mode |
| backdrop blur | none; 4–8 px only when the recipe's signature is translucency |
| sticky header over scrolling content | opaque `bg` with a `border` that appears once content scrolls under it, or `bg` at 85–92% alpha with an 8–12 px backdrop blur |
| popover offset from its trigger | 4–8 px |
| dialog position | centered horizontally, top edge at 10–20% of viewport height for long content, centered for short |

## Stacking

`z-index` scale: content 0, sticky 10, dropdown and popover 20, drawer 30, dialog 40, toast 50, tooltip 60. No other values.
