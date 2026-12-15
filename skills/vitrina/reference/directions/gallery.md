# Gallery

For pages that must sell or present: product launches, stores with strong imagery, portfolios.

| Axis | Position |
| --- | --- |
| theme | `light-neutral` |
| density | `spacious` |
| typography | `serif-display` |
| depth | `one-shadow` |
| expressiveness | `bold` |

- **Best fit:** `marketing`, `ecommerce`, `creative`. Launch pages, brand stores, agency and portfolio sites.
- **Avoid for:** `data-dense`, `b2b-saas`, `devtools`.
- **Families:** Bricolage Grotesque condensed for headlines, Albert Sans for text.
- **Accent:** ultramarine, hue 265: `accent` on controls and marks, its deep shade in full-bleed sections with white text.

## Signature

Headlines in Bricolage Grotesque condensed (`font-stretch: 75%`, weight 800) at 60 px with tracking −0.03 em, over full-bleed sections in deep ultramarine with white text. One display headline per viewport.

## Build notes

- Declare the deep shade `--gallery-deep`, oklch(0.38 0.19 265) in both modes, in `:root` of `styles.css`. Every ultramarine section, panel and tile takes it rather than `accent`, so its white text holds in dark mode, where `accent` turns light.
- Ultramarine sections cover 20–40% of a page; between them, `bg` sections with images carry the rhythm.
- Images lead: product shots at 4:5, edge to edge on mobile, `radius` 0 at full bleed and 4 px inside the grid.
- Body in Albert Sans 16/24; navigation 72 px tall with items at `sm` weight 500.
- Cards use `shadow-1` only where they float over imagery.
- Section spacing is `gap-section` 80 px on desktop and 48 px on mobile.

## Composition

| Archetype | Layout |
| --- | --- |
| navigation | A `topbar` 72 px top bar, transparent over the first full-bleed section and solid `bg` after 72 px of scroll: wordmark at the left, 4 items, the primary action or cart at the right. Sidebar form, past 5 areas: a `sidebar` 288 px on `bg` with the wordmark on top, areas as 44 px rows at `base`, the current one at weight 700 over a 2 px `accent` underline, and the primary action or cart at its foot; the full-bleed sections fill the width to its right |
| table | A grid of images instead of rows: 3–4 columns of 4:5 images with name and price under each, filters as a chip row that sticks under the top bar |
| board | Collections as rails: each a condensed title at `2xl` with a count, over a horizontal row of 4:5 cards 280 px wide |
| detail | Images 60% of the width, stacked edge to edge; a sticky 40% column beside them with the name at `2xl`, the price, options and the call to action |
| comparison | Items side by side, each led by its image, with key specs as condensed numerals at `3xl` under it |
| dashboard | Tiles 3 per row with condensed figures at `display`; the lead tile on ultramarine with white text |
| form | A split screen: 50% ultramarine panel with a headline and image, 50% `bg` with a 440 px form column |
| landing | A full-bleed ultramarine opening at 88vh, the headline at `display` over 2 lines, the product image breaking out of the section into the next by 80 px |

## Craft

- **Headlines:** `font-stretch: 75%`, weight 800, tracking −0.03 em, line height 0.95, `text-wrap: balance`.
- **Rhythm:** ultramarine and `bg` sections alternate every 1–2 viewports; 2 ultramarine sections never touch.
- **Breaking the frame:** 1 image per page crosses a section edge by 80 px, with `shadow-1`.
- **Figures:** prices and specs in the condensed headline face at `3xl`, `tabular-nums`.
- **Claims strip:** between sections, a 40 px strip of 5–8 short claims at `sm` uppercase, tracking 0.08 em, separated by a 6 px dot.
- **Product hover:** the second image cross-fades in over 240 ms and the name underlines.
- **Buttons:** 56 px tall, `radius-md`, label weight 600 with an arrow that moves 4 px right on hover.
- **Reveal:** each section's content fades up 16 px over `duration-slow` once, none under reduced motion.

## Hero moments

| Archetype | Hero moment |
| --- | --- |
| table | A featured tile spanning 2 columns and 2 rows on ultramarine |
| board | The first rail's title at `display` with its count ("12 pieces") |
| detail | The first image at full viewport height with the name overlapping its bottom edge at `3xl` |
| comparison | Spec numerals at `display` under each image, the winning figure underlined 4 px in ultramarine |
| dashboard | The lead tile on ultramarine with its figure at `display` and a 1-line comparison |
| form | The ultramarine half: a 2-line headline and the product image |
| landing | The 88vh ultramarine opening with the image breaking into the next section |

## Tokens

```json
{
  "id": "gallery",
  "name": "Gallery",
  "axes": {
    "theme": "light-neutral",
    "density": "spacious",
    "typography": "serif-display",
    "depth": "one-shadow",
    "expressiveness": "bold"
  },
  "signature": "Condensed 800-weight headlines over full-bleed ultramarine sections",
  "font": {
    "sans": "\"Albert Sans\", system-ui, sans-serif",
    "display": "\"Bricolage Grotesque\", system-ui, sans-serif",
    "mono": "ui-monospace, SFMono-Regular, Menlo, monospace",
    "import": "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,700..800&family=Albert+Sans:wght@400..600&display=swap"
  },
  "text": {
    "xs": {"size": 12, "line": 16, "tracking": 0.01, "weight": 500},
    "sm": {"size": 14, "line": 20, "tracking": 0, "weight": 400},
    "base": {"size": 16, "line": 24, "tracking": 0, "weight": 400},
    "lg": {"size": 18, "line": 26, "tracking": -0.01, "weight": 600},
    "xl": {"size": 24, "line": 30, "tracking": -0.01, "weight": 700, "family": "display"},
    "2xl": {"size": 32, "line": 38, "tracking": -0.02, "weight": 700, "family": "display"},
    "3xl": {"size": 42, "line": 48, "tracking": -0.025, "weight": 800, "family": "display"},
    "display": {"size": 60, "line": 62, "tracking": -0.03, "weight": 800, "family": "display"}
  },
  "space": [0, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96],
  "density": {
    "control-h": 48,
    "control-px": 20,
    "row-h": 60,
    "gap-item": 16,
    "gap-group": 32,
    "gap-section": 80,
    "pad-card": 32,
    "pad-page": 48,
    "icon": 20,
    "sidebar": 288,
    "topbar": 72
  },
  "radius": {"sm": 0, "md": 2, "lg": 4, "full": 9999},
  "border-width": 1,
  "motion": {
    "fast": 150,
    "base": 220,
    "slow": 300,
    "ease-out": "cubic-bezier(0.22, 1, 0.36, 1)",
    "ease-in": "cubic-bezier(0.5, 0, 0.75, 0)",
    "ease-in-out": "cubic-bezier(0.65, 0, 0.35, 1)",
    "ease-spring": "linear(0, 0.058, 0.192, 0.357, 0.522, 0.67, 0.792, 0.885, 0.952, 0.997, 1.023, 1.036, 1.04, 1.038, 1.033, 1.026, 1.019, 1.014, 1.009, 1.005, 1)"
  },
  "modes": {
    "light": {
      "color": {
        "bg": "oklch(0.985 0.002 265)",
        "surface": "oklch(1 0 265)",
        "surface-2": "oklch(0.965 0.003 265)",
        "overlay": "oklch(1 0 0)",
        "text": "oklch(0.21 0.012 265)",
        "text-muted": "oklch(0.48 0.012 265)",
        "text-subtle": "oklch(0.6 0.01 265)",
        "border": "oklch(0.21 0.012 265 / 0.12)",
        "border-strong": "oklch(0.6 0.01 265)",
        "accent": "oklch(0.48 0.21 265)",
        "accent-hover": "oklch(0.44 0.21 265)",
        "accent-soft": "oklch(0.95 0.019 265)",
        "accent-text": "oklch(0.48 0.21 265)",
        "on-accent": "oklch(1 0 0)",
        "focus": "oklch(0.48 0.21 265)",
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
        "1": "0 1px 2px oklch(0.25 0.02 265 / 0.06), 0 2px 4px oklch(0.25 0.02 265 / 0.04)",
        "2": "0 2px 4px oklch(0.25 0.02 265 / 0.06), 0 8px 16px -2px oklch(0.25 0.02 265 / 0.1)",
        "3": "0 4px 8px oklch(0.25 0.02 265 / 0.06), 0 20px 40px -8px oklch(0.25 0.02 265 / 0.18)"
      }
    },
    "dark": {
      "color": {
        "bg": "oklch(0.17 0.006 265)",
        "surface": "oklch(0.2 0.006 265)",
        "surface-2": "oklch(0.23 0.006 265)",
        "overlay": "oklch(0.25 0.006 265)",
        "text": "oklch(0.95 0.008 265)",
        "text-muted": "oklch(0.73 0.012 265)",
        "text-subtle": "oklch(0.6 0.012 265)",
        "border": "oklch(1 0 0 / 0.1)",
        "border-strong": "oklch(0.58 0.012 265)",
        "accent": "oklch(0.74 0.128 265)",
        "accent-hover": "oklch(0.78 0.106 265)",
        "accent-soft": "oklch(0.28 0.05 265)",
        "accent-text": "oklch(0.74 0.128 265)",
        "on-accent": "oklch(0.2 0.03 265)",
        "focus": "oklch(0.74 0.128 265)",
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
