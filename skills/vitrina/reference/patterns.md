# Patterns

Measured building blocks for hero moments and for the dense parts of a screen. Each one is plain HTML and CSS written only with the token custom properties of `tokens.css`, so it takes the look of the direction that loads it: the radius, the shadows, the families, the accent and both modes come from the tokens, not from the pattern.

## How to use one

1. Find the pattern for the screen's hero moment in the table below. The build task already names the patterns that match the recipe's hero moment; open only those.
2. Copy its HTML into the screen and its CSS into the direction's `styles.css`. Replace the example records with the brief's own records, in the project's language.
3. Keep the anatomy sizes and every accessibility attribute. Restyle the rest by the recipe: its Craft bullets and its Composition row win over the pattern's defaults (figures in mono for Ledger, `border` instead of `shadow-1` in Poster, a heavier figure weight in a bold direction).
4. Add no raw color, duration or pixel size outside the token blocks. When a value is missing, take the nearest token: `slop-check.mjs` blocks the rest.
5. Build its states. Each pattern lists the loading, empty and error forms it needs; the screen's variants use them.

The gate's tests build every pattern on one page with each recipe's tokens and require no block and no open warning in light and dark, at 1440 and 390 px wide.

## Library

| Pattern | Use | Archetypes | Matches |
| --- | --- | --- | --- |
| [KPI strip](patterns/kpi-strip.md) | 3–6 headline figures sharing hairlines, each with a delta against a named period and a 32 px sparkline | `dashboard`, `table`, `landing` | `kpi`, `sparkline`, `delta`, `totals band`, `figures at`, `lead figure`, `key figure`, `period total` |
| [Meters and distribution bars](patterns/meters.md) | One value on a known scale (4 px meter), or one total split by category (8 px stacked bar with a legend) | `table`, `detail`, `comparison`, `board` | `meter`, `stacked bar`, `distribution`, `share`, `progress`, `px bar` |
| [Stage strip](patterns/stage-strip.md) | A pipeline or funnel: each stage's count, its share of the first stage and the conversion from the previous one | `board`, `dashboard` | `stage strip`, `funnel`, `conversion`, `segmented bar`, `pipeline`, `stage counts` |
| [Timeline](patterns/timeline.md) | Events of one record in time order on a 1 px rail with 10 px dots | `detail` | `timeline`, `activity`, `history`, `rail` |
| [Board card](patterns/board-card.md) | One record in a board column: name, one key figure, a meter and two facts, the whole card one target | `board` | `card`, `lane`, `kanban` |
| [Comparison matrix](patterns/comparison-matrix.md) | Records side by side over criteria, sticky first column, the best value per row marked by fill, bar and text | `comparison` | `matrix`, `side by side`, `best value`, `criteria`, `criterion` |
| [Score ring](patterns/score-ring.md) | One score out of 100 as a ring at 20, 64 or 120 px with the figure in its center | `detail`, `comparison`, `dashboard`, `landing` | `ring`, `score`, `gauge`, `dial`, `completeness` |
| [Command bar](patterns/command-bar.md) | A search field that opens a keyboard-first palette of records and actions with key hints | `landing`, `table`, `dashboard` | `command`, `palette`, `search`, `shortcut`, `keycap` |
| [Filter chips](patterns/filter-chips.md) | Toggle chips with counts over a list, and the applied filters as removable tokens | `table`, `board`, `dashboard` | `filter`, `facet`, `toggle chips` |
| [Empty illustration](patterns/empty-illustration.md) | An empty state with a 160 × 120 SVG drawn from the direction's colors, one sentence and one action | every archetype | `empty`, `first run`, `illustration`, `no results` |

## Rules for every pattern

- **Tokens only.** Colors are `var(--color-*)` or a `color-mix()` of them; spacing, type, radius, borders and shadows are `var(--space-*)`, `var(--text-*)`, `var(--radius-*)` and the layout tokens; motion uses `var(--duration-*)` and `var(--ease-*)`. Component dimensions (a column's width, a ring's size, a field's height) are pixels, as each anatomy table gives them, and uppercase labels keep their `0.06em` tracking. The display step and the display family may be missing in compact recipes: write `var(--text-display, var(--text-3xl))` and `var(--family-3xl, var(--font-sans))`.
- **Text on safe pairs.** Status colors sit on `surface` or their own `*-soft`; `accent-text` sits on `bg`, `surface`, `overlay` or `accent-soft`; `text-muted` never sits on `accent-soft`. These are the pairs `color.md` guarantees in both modes.
- **SVG through classes.** Fills and strokes are set in CSS from the tokens, never as `fill` attributes with a color, so the drawing switches with the mode. Decorative SVG carries `aria-hidden="true"`; an SVG that is the content carries `role="img"` and a label with the numbers.
- **Icons are SVG.** No emoji or symbol glyphs as icons: arrows, checks and triangles are paths.
- **Real figures.** A delta names its comparison period (`+3 vs Q3`), never a bare percentage; a sparkline plots the records it summarizes.
- **Targets of 24 px or more,** and every scroll container that holds content is focusable with `tabindex="0"` and a label.
