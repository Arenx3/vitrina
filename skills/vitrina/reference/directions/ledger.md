# Ledger

For people who scan and compare numbers all day: finance and accounting back offices, admin consoles, pipelines with hundreds of rows.

| Axis | Position |
| --- | --- |
| theme | `light-neutral` |
| density | `compact` |
| typography | `sans-accent` |
| depth | `one-shadow` |
| expressiveness | `restrained` |

- **Best fit:** `data-dense`, `b2b-saas`, `analytics`, `public-service`. Accounting, billing, inventory, payroll, government back offices.
- **Avoid for:** `marketing`, `consumer`, `editorial`.
- **Families:** IBM Plex Sans for the interface, IBM Plex Mono for every figure.
- **Accent:** petrol blue, hue 225, low chroma; it marks actions and selection only.

## Signature

Every figure (amounts, quantities, dates, IDs) is set in IBM Plex Mono with `tabular-nums`, right-aligned in its column, so digits line up across rows. Totals rows carry a 2 px top border in `text`. Negative amounts use a minus sign and `danger`, never color alone.

## Build notes

- Tables carry the screen: `row-h` 36 px, horizontal `border` dividers only, sticky header row at `xs` uppercase (tracking 0.06 em, weight 500, `text-muted`).
- Cards (`shadow-1`, `radius-lg` 6 px) only group KPIs; a KPI value is `2xl` in mono, its label `xs` uppercase above it, its comparison `sm` `text-muted` below.
- A 32 px toolbar sits above each table: search field 240 px wide, filters next to it, export and bulk actions at the far right.
- The accent appears on the primary button, links, focus and the selected row (`accent-soft`), nowhere else; it covers under 5% of the screen.
- Charts: 1.5 px lines without fill, gridlines in `border`, axis labels mono `xs` in `text-muted`.

## Composition

| Archetype | Layout |
| --- | --- |
| navigation | A `sidebar` 224 px sidebar on `surface` with a 1 px `border` edge, groups labelled `xs` uppercase; a `topbar` 48 px top bar carries the breadcrumb, a 320 px search field and the page actions |
| table | The table is the page: a 32 px toolbar, a sticky header, the totals row pinned to the bottom of its scroll container; a record opens in a 480 px drawer from the right, never a new page |
| board | A full-width stage strip on top, then columns 248 px wide with 2-line cards (name, one key figure); each column header carries its count in mono and a 4 px distribution bar |
| detail | Record header 64 px with the ID in mono, underline tabs, then two columns: the record (1fr) and a 320 px sticky facts column of label and value pairs, values in mono |
| comparison | A matrix: criteria as rows, records as columns, the first column 240 px and sticky; figures right-aligned, the best value per row on an `accent-soft` cell |
| dashboard | A KPI strip of 4–6 cells sharing hairlines in one bordered row, then a chart grid of 8 and 4 columns, then the table that explains the numbers |
| form | Horizontal fields: a 200 px label column beside the inputs, sections split by 1 px rules, and a 280 px summary panel on the right that totals as fields change |
| landing | Headline at `3xl` left-aligned over a full-width capture of the product's main table, with a strip of three figures under it |

## Craft

- **Hairline grid:** table and KPI cells share 1 px `border` lines (`border-collapse: collapse`), never doubled; the outer frame takes `radius-lg` 6 px with `overflow: clip`.
- **Figures:** every number in `--font-mono` with `font-variant-numeric: tabular-nums slashed-zero`, right-aligned; currency symbols and units in `text-muted`.
- **Header row:** `surface-2` fill, `xs` uppercase with tracking 0.06 em, and a 1 px `border-strong` bottom line instead of the usual `border`.
- **Selection:** a selected row takes `accent-soft` plus `box-shadow: inset 2px 0 0 var(--color-accent)`, so the mark sits inside the grid.
- **Row hover:** `color-mix(in oklch, var(--color-text) 3%, transparent)` over `duration-fast`.
- **Deltas:** changes as `sm` mono with a ▲ or ▼ at `xs` before the number, `success` or `danger`, and the sign written out with 1 decimal (`+4.2%`).
- **Focus in grids:** a 2 px `focus` outline with `outline-offset: -2px`, so focused cells keep the grid's lines.
- **Totals:** the totals row has a 2 px `text` top rule, `surface-2` fill and weight 600.

## Hero moments

| Archetype | Hero moment |
| --- | --- |
| table | A totals band above the table: 3–5 figures at `2xl` mono under `xs` labels, sharing hairlines, with a 4 px stacked bar of the rows by status |
| board | The stage strip: one segmented bar across the page, each segment as wide as its count, with mono counts and the conversion between stages at `xs` |
| detail | A scorecard in the facts column: one row per criterion with a mono score, a 4 px meter on a shared scale and the total under a 2 px rule |
| comparison | Every cell carries a 4 px bar on a shared scale beside its figure: `accent` for the best value in the row, `border-strong` for the rest |
| dashboard | Each KPI cell holds its figure at `3xl` mono, a 32 px sparkline of the last 12 periods and a delta chip |
| form | The summary panel: running totals in mono that update with every field, and a 2 px rule above the final figure |
| landing | The table capture with three figures called out by 1 px leader lines and mono labels |

## Tokens

```json
{
  "id": "ledger",
  "name": "Ledger",
  "axes": {
    "theme": "light-neutral",
    "density": "compact",
    "typography": "sans-accent",
    "depth": "one-shadow",
    "expressiveness": "restrained"
  },
  "signature": "Every figure in mono with tabular numerals, right-aligned; totals carry a 2px rule",
  "font": {
    "sans": "\"IBM Plex Sans\", system-ui, sans-serif",
    "display": null,
    "mono": "\"IBM Plex Mono\", ui-monospace, SFMono-Regular, Menlo, monospace",
    "import": "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap"
  },
  "text": {
    "xs": {"size": 11, "line": 16, "tracking": 0.06, "weight": 500},
    "sm": {"size": 12, "line": 16, "tracking": 0.01, "weight": 400},
    "base": {"size": 13, "line": 20, "tracking": 0, "weight": 400},
    "lg": {"size": 15, "line": 20, "tracking": 0, "weight": 600},
    "xl": {"size": 18, "line": 24, "tracking": -0.01, "weight": 600},
    "2xl": {"size": 22, "line": 28, "tracking": -0.01, "weight": 600},
    "3xl": {"size": 28, "line": 34, "tracking": -0.02, "weight": 600}
  },
  "space": [0, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96],
  "density": {
    "control-h": 32,
    "control-px": 10,
    "row-h": 36,
    "gap-item": 8,
    "gap-group": 16,
    "gap-section": 32,
    "pad-card": 16,
    "pad-page": 24,
    "icon": 16,
    "sidebar": 224,
    "topbar": 48
  },
  "radius": {"sm": 2, "md": 4, "lg": 6, "full": 9999},
  "border-width": 1,
  "motion": {
    "fast": 120,
    "base": 180,
    "slow": 240,
    "ease-out": "cubic-bezier(0.22, 1, 0.36, 1)",
    "ease-in": "cubic-bezier(0.5, 0, 0.75, 0)",
    "ease-in-out": "cubic-bezier(0.65, 0, 0.35, 1)"
  },
  "modes": {
    "light": {
      "color": {
        "bg": "oklch(0.985 0.003 225)",
        "surface": "oklch(1 0 225)",
        "surface-2": "oklch(0.965 0.003 225)",
        "overlay": "oklch(1 0 0)",
        "text": "oklch(0.21 0.012 225)",
        "text-muted": "oklch(0.48 0.012 225)",
        "text-subtle": "oklch(0.6 0.01 225)",
        "border": "oklch(0.21 0.012 225 / 0.12)",
        "border-strong": "oklch(0.6 0.01 225)",
        "accent": "oklch(0.46 0.082 225)",
        "accent-hover": "oklch(0.42 0.075 225)",
        "accent-soft": "oklch(0.95 0.027 225)",
        "accent-text": "oklch(0.46 0.082 225)",
        "on-accent": "oklch(1 0 0)",
        "focus": "oklch(0.46 0.082 225)",
        "success": "oklch(0.46 0.122 150)",
        "warning": "oklch(0.49 0.101 70)",
        "danger": "oklch(0.5 0.199 27)",
        "info": "oklch(0.48 0.116 245)",
        "success-soft": "oklch(0.95 0.05 150)",
        "warning-soft": "oklch(0.95 0.032 70)",
        "danger-soft": "oklch(0.95 0.02 27)",
        "info-soft": "oklch(0.95 0.021 245)",
        "on-danger": "oklch(1 0 0)"
      },
      "shadow": {
        "1": "0 1px 2px oklch(0.25 0.02 225 / 0.06), 0 2px 4px oklch(0.25 0.02 225 / 0.04)",
        "2": "0 2px 4px oklch(0.25 0.02 225 / 0.06), 0 8px 16px -2px oklch(0.25 0.02 225 / 0.1)",
        "3": "0 4px 8px oklch(0.25 0.02 225 / 0.06), 0 20px 40px -8px oklch(0.25 0.02 225 / 0.18)"
      }
    },
    "dark": {
      "color": {
        "bg": "oklch(0.17 0.006 225)",
        "surface": "oklch(0.2 0.006 225)",
        "surface-2": "oklch(0.23 0.006 225)",
        "overlay": "oklch(0.25 0.006 225)",
        "text": "oklch(0.95 0.008 225)",
        "text-muted": "oklch(0.73 0.012 225)",
        "text-subtle": "oklch(0.6 0.012 225)",
        "border": "oklch(1 0 0 / 0.1)",
        "border-strong": "oklch(0.58 0.012 225)",
        "accent": "oklch(0.74 0.1 225)",
        "accent-hover": "oklch(0.78 0.1 225)",
        "accent-soft": "oklch(0.28 0.048 225)",
        "accent-text": "oklch(0.74 0.1 225)",
        "on-accent": "oklch(0.2 0.03 225)",
        "focus": "oklch(0.74 0.1 225)",
        "success": "oklch(0.74 0.15 150)",
        "warning": "oklch(0.78 0.15 70)",
        "danger": "oklch(0.72 0.15 27)",
        "info": "oklch(0.74 0.139 245)",
        "success-soft": "oklch(0.28 0.05 150)",
        "warning-soft": "oklch(0.28 0.05 70)",
        "danger-soft": "oklch(0.28 0.05 27)",
        "info-soft": "oklch(0.28 0.05 245)",
        "on-danger": "oklch(0.2 0.03 27)"
      },
      "shadow": {
        "1": "none",
        "2": "0 2px 4px oklch(0 0 0 / 0.3), 0 8px 16px -2px oklch(0 0 0 / 0.5)",
        "3": "0 4px 8px oklch(0 0 0 / 0.3), 0 20px 40px -8px oklch(0 0 0 / 0.6)"
      }
    }
  }
}
```
