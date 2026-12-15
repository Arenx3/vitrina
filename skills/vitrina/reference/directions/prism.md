# Prism

For products that make complex work clear and want to look it: payments and billing, B2B platforms, analytics sold to a whole company.

| Axis | Position |
| --- | --- |
| theme | `light-neutral` |
| density | `regular` |
| typography | `sans-accent` |
| depth | `layered` |
| expressiveness | `bold` |

- **Best fit:** `b2b-saas`, `analytics`, `marketing`, `data-dense`. Payments and billing, revenue and product analytics, developer platforms with a public face, product sites.
- **Avoid for:** `public-service`, `health`.
- **Families:** Manrope for the interface, Red Hat Mono for amounts, IDs and code.
- **Accent:** rose, hue 355, in solid fills with white text on controls; the ramp runs from rose through coral to saffron in thin marks, over a pale tint of the same hues.

## Signature

One ramp in two strengths, interpolated in oklch. The band behind the top bar and the page header is its tint: pale rose (`--prism-tint-1`, oklch(0.93 0.032 355)) to peach (`--prism-tint-2`, oklch(0.94 0.025 35)) to cream (`--prism-tint-3`, oklch(0.95 0.04 80)), with text in `text`. The full ramp, rose (`--prism-1`, oklch(0.66 0.17 355)) to coral (`--prism-2`, oklch(0.72 0.13 35)) to saffron (`--prism-3`, oklch(0.8 0.12 80)), appears only in thin marks: a 4 px rule along the top of the band, 3 px segments, the 2 px border of the recommended column and progress bars. No text sits on the full ramp. Data below the band stays neutral.

## Build notes

- Declare `--prism-1`, `--prism-2`, `--prism-3` and `--prism-tint-1`, `--prism-tint-2`, `--prism-tint-3` in `:root` of `styles.css`. In `[data-theme="dark"]` the ramp stays and the tints turn deep: oklch(0.25 0.05 355), oklch(0.26 0.045 35) and oklch(0.27 0.035 80).
- When the accent is recolored (brand or rotation), the ramp follows it: `--prism-1` takes the accent's hue and the other two step 40° and 85° from it, on the side away from hues 250–330; when the accent itself lies in 250–330, they step 15° and 30° instead, so the gradient spans 30°, inside the 40° limit ([anti-slop.md](../anti-slop.md), violet-blue gradient). The tints take the same hues at the same lightness, with the largest chroma up to 0.04 that stays 0.005 inside sRGB ([color.md](../color.md), Maximum chroma).
- Write the band as `linear-gradient(100deg in oklch, var(--prism-tint-1), var(--prism-tint-2), var(--prism-tint-3))` and every mark as the same over `--prism-1` to `--prism-3`. The band is the only gradient area on a screen; a mark is 4 px thick or less, or a progress bar.
- Tinted chrome, quiet data: rows, cells, figures and chart axes use neutrals and status colors only; neither gradient sits behind a table or a form field.
- Cards take `radius-lg` 12 px with `shadow-1`; the panel that rises over the band takes `shadow-2`.
- Amounts and IDs in Red Hat Mono with `tabular-nums`; currency symbols in `text-muted`.

## Composition

| Archetype | Layout |
| --- | --- |
| navigation | A `topbar` 56 px top bar on the band with area tabs in `text` at weight 500, the current one at weight 600 over a 3 px ramp underline, and the page header on the same band 120 px tall, the whole band topped by a 4 px ramp rule; the content panel (`surface`, `radius-lg`, `shadow-2`) rises over the band by 56 px. Sidebar form, past 5 areas: a `sidebar` 240 px on `surface` topped by the 4 px ramp rule, areas as 36 px rows in `text` at weight 500, the current one at weight 600 beside a 3 px ramp bar on its left edge; the band stays as the page header, 120 px tall, beside it, and the content panel still rises over it by 56 px |
| table | The table inside the rising panel: header on `surface-2`, rows at `row-h` 48 px in neutrals only, and above it a row of pill filters with their counts in mono |
| board | Columns 280 px inside the panel; each column header carries a 3 px segment of the ramp at its stage's place along it, first stage rose, last saffron |
| detail | The band holds the record's name at `3xl` in `text` and its key figure; below, a timeline (1fr) beside a 320 px summary card that rises over the band by 56 px |
| comparison | Columns 300 px; the recommended one framed by a 2 px ramp border with a tag on top in `accent-soft` and `accent-text`, the rest with a 1 px `border` |
| dashboard | A hero chart card rising over the band across 8 of 12 columns, with 4 KPI cards stacked 2 × 2 in the other 4 |
| form | A 560 px card rising over the band, step progress as a 6 px bar filled with the ramp up to the current step |
| landing | The headline at `display` weight 800 on `bg`, with the band slanted −6° across the full width behind the product capture and a 4 px ramp rule along its top edge |

## Craft

- **Interpolation:** every gradient is `linear-gradient(100deg in oklch, ...)`, so the ramp stays clean through coral instead of greying out.
- **Text on the band:** `text` and `text-muted` on the tint and no text on the full ramp; every tint stop stays at C 0.04 or less, so the band reads as warm paper rather than color ([color.md](../color.md), Text on color).
- **Ramp border:** a 2 px frame of the full ramp drawn as 2 px of padding around a `surface` child, radius 14 px outside and 12 px inside.
- **Chart series:** series take `--prism-1`, `--prism-2` and `--prism-3` in order, areas at 16% opacity; comparison periods in `text-subtle`, dashed 4 4.
- **Living band:** the band's angle drifts from 100° to 112° and back over 16 s through a registered `@property --prism-angle`; static under reduced motion.
- **Press:** primary buttons scale to 0.98 with `ease-spring` over `duration-fast`.
- **Figures:** amounts in Red Hat Mono weight 500 with `tabular-nums`; negatives with a minus sign in `danger`.
- **Neutral tables:** header `xs` weight 600 in `text-muted` with tracking 0.04 em, row hover on `surface-2`, no colored fills inside the grid.

## Hero moments

| Archetype | Hero moment |
| --- | --- |
| table | Three figures at `2xl` in mono on the band above the panel: total, open and overdue, each over a 3 px ramp segment |
| board | The ramp segments across the column headers, so the board reads as one sweep from rose to saffron, with counts at `lg` |
| detail | The record's key figure at `3xl` in mono on the band, with its change in a `surface` chip |
| comparison | The recommended column's 2 px ramp border and its tag |
| dashboard | The hero chart: the period's figure at `display` in mono and the 3-stop area beneath it |
| form | The 6 px ramp progress bar with the step name at `lg` |
| landing | The −6° band and its ramp rule behind the product capture |

## Tokens

```json
{
  "id": "prism",
  "name": "Prism",
  "axes": {
    "theme": "light-neutral",
    "density": "regular",
    "typography": "sans-accent",
    "depth": "layered",
    "expressiveness": "bold"
  },
  "signature": "a pale rose to cream band in the chrome, the full rose to saffron ramp only in thin marks, plain neutral data below",
  "font": {
    "sans": "\"Manrope\", system-ui, sans-serif",
    "display": null,
    "mono": "\"Red Hat Mono\", ui-monospace, SFMono-Regular, Menlo, monospace",
    "import": "https://fonts.googleapis.com/css2?family=Manrope:wght@400..800&family=Red+Hat+Mono:wght@400;500&display=swap"
  },
  "text": {
    "xs": {"size": 12, "line": 16, "tracking": 0.01, "weight": 500},
    "sm": {"size": 13, "line": 20, "tracking": 0, "weight": 400},
    "base": {"size": 14, "line": 20, "tracking": 0, "weight": 400},
    "lg": {"size": 16, "line": 24, "tracking": -0.01, "weight": 600},
    "xl": {"size": 20, "line": 26, "tracking": -0.015, "weight": 700},
    "2xl": {"size": 24, "line": 30, "tracking": -0.02, "weight": 700},
    "3xl": {"size": 30, "line": 36, "tracking": -0.025, "weight": 800},
    "display": {"size": 40, "line": 44, "tracking": -0.03, "weight": 800}
  },
  "space": [0, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96],
  "density": {
    "control-h": 40,
    "control-px": 16,
    "row-h": 48,
    "gap-item": 12,
    "gap-group": 24,
    "gap-section": 48,
    "pad-card": 24,
    "pad-page": 32,
    "icon": 18,
    "sidebar": 240,
    "topbar": 56
  },
  "radius": {"sm": 6, "md": 8, "lg": 12, "full": 9999},
  "border-width": 1,
  "motion": {
    "fast": 150,
    "base": 220,
    "slow": 320,
    "ease-out": "cubic-bezier(0.22, 1, 0.36, 1)",
    "ease-in": "cubic-bezier(0.5, 0, 0.75, 0)",
    "ease-in-out": "cubic-bezier(0.65, 0, 0.35, 1)",
    "ease-spring": "linear(0, 0.058, 0.192, 0.357, 0.522, 0.67, 0.792, 0.885, 0.952, 0.997, 1.023, 1.036, 1.04, 1.038, 1.033, 1.026, 1.019, 1.014, 1.009, 1.005, 1)"
  },
  "modes": {
    "light": {
      "color": {
        "bg": "oklch(0.985 0.002 250)",
        "surface": "oklch(1 0 250)",
        "surface-2": "oklch(0.968 0.004 250)",
        "overlay": "oklch(1 0 0)",
        "text": "oklch(0.21 0.012 250)",
        "text-muted": "oklch(0.48 0.012 250)",
        "text-subtle": "oklch(0.6 0.01 250)",
        "border": "oklch(0.21 0.012 250 / 0.12)",
        "border-strong": "oklch(0.6 0.01 250)",
        "accent": "oklch(0.52 0.2 355)",
        "accent-hover": "oklch(0.48 0.192 355)",
        "accent-soft": "oklch(0.95 0.022 355)",
        "accent-text": "oklch(0.52 0.2 355)",
        "on-accent": "oklch(1 0 0)",
        "focus": "oklch(0.52 0.2 355)",
        "success": "oklch(0.46 0.121 150)",
        "warning": "oklch(0.49 0.101 70)",
        "danger": "oklch(0.5 0.198 27)",
        "info": "oklch(0.48 0.115 245)",
        "success-soft": "oklch(0.95 0.05 150)",
        "warning-soft": "oklch(0.95 0.031 70)",
        "danger-soft": "oklch(0.95 0.019 27)",
        "info-soft": "oklch(0.95 0.02 245)",
        "on-danger": "oklch(1 0 0)"
      },
      "shadow": {
        "1": "0 1px 2px oklch(0.25 0.02 250 / 0.06), 0 2px 4px oklch(0.25 0.02 250 / 0.04)",
        "2": "0 2px 4px oklch(0.25 0.02 250 / 0.06), 0 8px 16px -2px oklch(0.25 0.02 250 / 0.1)",
        "3": "0 4px 8px oklch(0.25 0.02 250 / 0.06), 0 20px 40px -8px oklch(0.25 0.02 250 / 0.18)"
      }
    },
    "dark": {
      "color": {
        "bg": "oklch(0.17 0.008 250)",
        "surface": "oklch(0.2 0.008 250)",
        "surface-2": "oklch(0.23 0.008 250)",
        "overlay": "oklch(0.255 0.008 250)",
        "text": "oklch(0.95 0.008 250)",
        "text-muted": "oklch(0.73 0.012 250)",
        "text-subtle": "oklch(0.6 0.012 250)",
        "border": "oklch(1 0 0 / 0.1)",
        "border-strong": "oklch(0.58 0.012 250)",
        "accent": "oklch(0.74 0.17 355)",
        "accent-hover": "oklch(0.78 0.14 355)",
        "accent-soft": "oklch(0.28 0.05 355)",
        "accent-text": "oklch(0.74 0.17 355)",
        "on-accent": "oklch(0.2 0.03 355)",
        "focus": "oklch(0.74 0.17 355)",
        "success": "oklch(0.74 0.15 150)",
        "warning": "oklch(0.78 0.15 70)",
        "danger": "oklch(0.72 0.15 27)",
        "info": "oklch(0.74 0.138 245)",
        "success-soft": "oklch(0.28 0.05 150)",
        "warning-soft": "oklch(0.28 0.05 70)",
        "danger-soft": "oklch(0.28 0.05 27)",
        "info-soft": "oklch(0.28 0.05 245)",
        "on-danger": "oklch(0.2 0.03 27)"
      },
      "shadow": {
        "1": "inset 0 1px 0 oklch(1 0 0 / 0.06)",
        "2": "0 2px 4px oklch(0 0 0 / 0.3), 0 8px 16px -2px oklch(0 0 0 / 0.5)",
        "3": "0 4px 8px oklch(0 0 0 / 0.3), 0 20px 40px -8px oklch(0 0 0 / 0.6)"
      }
    }
  }
}
```
