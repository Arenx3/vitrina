# Poster

For products with a point of view: publishing and website tools, culture and events, studios, schools and brands that sell an idea.

| Axis | Position |
| --- | --- |
| theme | `light-tinted` |
| density | `regular` |
| typography | `serif-display` |
| depth | `borders` |
| expressiveness | `bold` |

- **Best fit:** `marketing`, `editorial`, `creative`, `education`. Website and publishing tools, magazines with an app, museums and festivals, design schools, launch pages.
- **Avoid for:** `health`, `public-service`, `data-dense`.
- **Families:** Archivo at 125% width for headings from `xl` up, Work Sans for everything else.
- **Accent:** vermilion, hue 32, in flat blocks: `accent` with `on-accent` on controls, a deep brick shade with white text on wider blocks; danger moves to crimson, hue 0, so the two never meet.

## Signature

Headings in Archivo at `font-stretch: 125%`, weight 800–900, on a ruled 12-column grid: sections and rows split by 1 px rules in `text`, not grey, and the grid's column lines visible in every page header. Vermilion appears only as flat rectangles, never tinted, faded or rounded: `accent` on controls, and its deep shade behind white text on anything wider.

## Build notes

- `radius` 0 on every surface and control; avatars stay round. Borders only: no shadow on any in-page surface.
- Grid: 12 columns with 24 px gutters; content starts and ends on column edges.
- Labels at `xs` uppercase with tracking 0.08 em and weight 600.
- Vermilion covers 10–20% of the screen: the primary action, the current area's cell and 1 index number per section.
- Declare the deep shade `--poster-block`, oklch(0.4 0.14 32) in both modes, in `:root` of `styles.css`, for every vermilion block wider than a control.
- Danger is crimson (hue 0) with an icon and a word; vermilion never means an error.

## Composition

| Archetype | Layout |
| --- | --- |
| navigation | A `topbar` 56 px top bar cut into cells by 1 px `text` rules: the wordmark, 1 cell per area with its index (`01`–`05`) in the corner, the account; the current area is a vermilion cell with white text. Sidebar form, past 5 areas: a `sidebar` 240 px cut into 48 px cells by 1 px `text` rules, one cell per area with its index (`01`–`12`) in the corner, the current one a vermilion cell with white text; a 56 px top bar keeps the wordmark and the account |
| table | An index: rows at `row-h` 48 px split by 1 px `text` rules, an index column in Archivo at `lg`, titles at `lg` weight 600, the other columns at `sm` uppercase on the 12-column grid |
| board | Columns as strips a quarter of the page wide, each headed by its stage in Archivo at `2xl` uppercase over its count; cards as text blocks split by 1 px rules, no boxes |
| detail | A spread: 5 columns hold the title at `display` and the facts as label and value pairs split by 1 px rules; 7 columns hold the content |
| comparison | One column per item with its name at `3xl`, criteria as rows ruled in `text`, each row's best value in a vermilion block |
| dashboard | A front page: the lead figure at `display` across 8 columns with a 1-line headline about it, 4 figures at `3xl` in a ruled row, and bars in `text` with the latest in vermilion |
| form | Numbered sections across the grid: the number in Archivo at `3xl` in 2 columns, label and field in 6, help in 4 |
| landing | The headline in Archivo at `display` uppercase across 10 columns over 3 lines, ending in a vermilion block that holds the call to action, the grid lines visible behind |

## Craft

- **Rules:** 1 px `text` rules between sections and rows; `border` only for the grid's column lines.
- **Width:** `font-stretch: 125%` on every Archivo heading, uppercase from `2xl` up, tracking −0.015 em at `display`.
- **Index numbers:** 2-digit indexes (`01`) in Archivo weight 800 at `lg` on every ranked row, card and section.
- **Inversion:** hovered rows invert to a `text` fill with `bg` text over `duration-fast` (120 ms); focused rows do too, outline included.
- **Blocks:** vermilion blocks are plain `--poster-block` rectangles padded 8 px by 16 px, with white text at weight 600.
- **Reveal:** headlines reveal line by line, clipped from the bottom, 60 ms apart over `duration-slow`; none under reduced motion.
- **Figures:** `tabular-nums` everywhere; figures at `3xl` and up in Archivo at 125% width.

## Hero moments

| Archetype | Hero moment |
| --- | --- |
| table | The index's first row at 96 px tall with its title in Archivo at `2xl` |
| board | Stage counts as Archivo numerals at `display` heading each strip |
| detail | The title at `display` across 5 columns with the status as a vermilion block beside it |
| comparison | The winner's name in a vermilion block at `3xl` above its column |
| dashboard | The lead figure at `display` with its 1-line headline |
| form | The section numbers at `3xl` running down the first 2 columns |
| landing | The 3-line uppercase headline ending in the vermilion call-to-action block |

## Tokens

```json
{
  "id": "poster",
  "name": "Poster",
  "axes": {
    "theme": "light-tinted",
    "density": "regular",
    "typography": "serif-display",
    "depth": "borders",
    "expressiveness": "bold"
  },
  "signature": "expanded Archivo headings on a ruled 12-column grid, flat vermilion blocks",
  "font": {
    "sans": "\"Work Sans\", system-ui, sans-serif",
    "display": "\"Archivo\", system-ui, sans-serif",
    "mono": "ui-monospace, SFMono-Regular, Menlo, monospace",
    "import": "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@125,700..900&family=Work+Sans:wght@400..600&display=swap"
  },
  "text": {
    "xs": {"size": 12, "line": 16, "tracking": 0.01, "weight": 500},
    "sm": {"size": 13, "line": 20, "tracking": 0, "weight": 400},
    "base": {"size": 14, "line": 20, "tracking": 0, "weight": 400},
    "lg": {"size": 16, "line": 24, "tracking": 0, "weight": 600},
    "xl": {"size": 20, "line": 26, "tracking": 0, "weight": 800, "family": "display"},
    "2xl": {"size": 24, "line": 30, "tracking": -0.005, "weight": 800, "family": "display"},
    "3xl": {"size": 30, "line": 36, "tracking": -0.01, "weight": 800, "family": "display"},
    "display": {"size": 44, "line": 48, "tracking": -0.015, "weight": 900, "family": "display"}
  },
  "space": [0, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96],
  "density": {
    "control-h": 40,
    "control-px": 16,
    "row-h": 48,
    "gap-item": 8,
    "gap-group": 24,
    "gap-section": 48,
    "pad-card": 24,
    "pad-page": 24,
    "icon": 18,
    "sidebar": 240,
    "topbar": 56
  },
  "radius": {"sm": 0, "md": 0, "lg": 0, "full": 9999},
  "border-width": 1,
  "motion": {
    "fast": 120,
    "base": 200,
    "slow": 360,
    "ease-out": "cubic-bezier(0.22, 1, 0.36, 1)",
    "ease-in": "cubic-bezier(0.5, 0, 0.75, 0)",
    "ease-in-out": "cubic-bezier(0.65, 0, 0.35, 1)",
    "ease-spring": "linear(0, 0.058, 0.192, 0.357, 0.522, 0.67, 0.792, 0.885, 0.952, 0.997, 1.023, 1.036, 1.04, 1.038, 1.033, 1.026, 1.019, 1.014, 1.009, 1.005, 1)"
  },
  "modes": {
    "light": {
      "color": {
        "bg": "oklch(0.955 0.012 95)",
        "surface": "oklch(0.975 0.008 95)",
        "surface-2": "oklch(0.935 0.014 95)",
        "overlay": "oklch(1 0 0)",
        "text": "oklch(0.17 0.01 95)",
        "text-muted": "oklch(0.48 0.012 95)",
        "text-subtle": "oklch(0.6 0.01 95)",
        "border": "oklch(0.21 0.01 95 / 0.16)",
        "border-strong": "oklch(0.6 0.01 95)",
        "accent": "oklch(0.55 0.18 32)",
        "accent-hover": "oklch(0.5 0.18 32)",
        "accent-soft": "oklch(0.94 0.025 32)",
        "accent-text": "oklch(0.52 0.17 32)",
        "on-accent": "oklch(1 0 0)",
        "focus": "oklch(0.52 0.17 32)",
        "success": "oklch(0.46 0.121 150)",
        "warning": "oklch(0.49 0.101 70)",
        "danger": "oklch(0.5 0.197 0)",
        "info": "oklch(0.48 0.115 245)",
        "success-soft": "oklch(0.95 0.05 150)",
        "warning-soft": "oklch(0.95 0.031 70)",
        "danger-soft": "oklch(0.95 0.02 0)",
        "info-soft": "oklch(0.95 0.02 245)",
        "on-danger": "oklch(1 0 0)"
      },
      "shadow": {
        "1": "none",
        "2": "0 2px 4px oklch(0.25 0.02 95 / 0.06), 0 8px 16px -2px oklch(0.25 0.02 95 / 0.1)",
        "3": "0 4px 8px oklch(0.25 0.02 95 / 0.06), 0 20px 40px -8px oklch(0.25 0.02 95 / 0.18)"
      }
    },
    "dark": {
      "color": {
        "bg": "oklch(0.16 0.008 95)",
        "surface": "oklch(0.19 0.008 95)",
        "surface-2": "oklch(0.22 0.008 95)",
        "overlay": "oklch(0.245 0.008 95)",
        "text": "oklch(0.95 0.008 95)",
        "text-muted": "oklch(0.73 0.012 95)",
        "text-subtle": "oklch(0.6 0.012 95)",
        "border": "oklch(1 0 0 / 0.1)",
        "border-strong": "oklch(0.58 0.012 95)",
        "accent": "oklch(0.68 0.18 32)",
        "accent-hover": "oklch(0.72 0.17 32)",
        "accent-soft": "oklch(0.28 0.06 32)",
        "accent-text": "oklch(0.74 0.15 32)",
        "on-accent": "oklch(0.17 0.03 32)",
        "focus": "oklch(0.74 0.15 32)",
        "success": "oklch(0.74 0.15 150)",
        "warning": "oklch(0.78 0.15 70)",
        "danger": "oklch(0.72 0.15 0)",
        "info": "oklch(0.74 0.138 245)",
        "success-soft": "oklch(0.28 0.05 150)",
        "warning-soft": "oklch(0.28 0.05 70)",
        "danger-soft": "oklch(0.28 0.05 0)",
        "info-soft": "oklch(0.28 0.05 245)",
        "on-danger": "oklch(0.2 0.03 0)"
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
