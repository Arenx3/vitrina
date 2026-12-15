# Signal

For consumer products that must be recognized at a glance: shops, marketplaces, fitness and personal finance apps.

| Axis | Position |
| --- | --- |
| theme | `light-neutral` |
| density | `regular` |
| typography | `single-sans` |
| depth | `borders` |
| expressiveness | `bold` |

- **Best fit:** `consumer`, `ecommerce`, `marketing`. Storefronts, delivery and booking apps, personal finance, fitness.
- **Avoid for:** `data-dense`, `public-service`, `health`.
- **Families:** Plus Jakarta Sans only.
- **Accent:** acid lime, hue 118, a light accent with near-black text on controls and lime figures on a near-black block; olive `accent-text` for links and state controls.

## Signature

Acid lime fills the primary call to action and the active tab, with near-black `on-accent` text, and lights the figures of one near-black hero block per screen; together they cover 15–25% of the screen. Everything else is flat: 1 px borders, no shadows, so the lime carries the emphasis.

## Build notes

- Buttons are pills (`radius-full`), 40 px tall; secondary buttons are outlined with `border-strong`.
- Declare the hero block in `:root` of `styles.css`: `--signal-block` oklch(0.22 0.02 118) and `--signal-on-block` oklch(0.96 0.01 118); in `[data-theme="dark"]` the block lifts to oklch(0.27 0.045 118) so it stands off `bg`. Its figures are lime `accent`, its labels `--signal-on-block`.
- Lime is never text on a light surface, and no text sits on a lime surface wider than a pill. Links, checkbox fills, progress bars and the focus ring use `accent-text`.
- Prices at `xl` weight 700 with `tabular-nums`; original prices at `sm` `text-muted` with a strikethrough.
- Product images: `radius-lg` 20 px, 1:1 or 4:5, on `surface-2`.
- Mobile: a bottom tab bar of up to 5 items with the active item in a lime pill.

## Composition

| Archetype | Layout |
| --- | --- |
| navigation | A `topbar` 56 px top bar with pill tabs in the middle, the active one a lime pill; on mobile a bottom tab bar of up to 5 items. Sidebar form, past 5 areas: a `sidebar` 248 px on `bg` with a 1 px `border` edge and areas as 36 px pills stacked 4 px apart, the active one a lime pill; on mobile a bottom tab bar of 4 areas and "More" |
| table | Rows 64 px high grouped by date, a 48 px image with `radius-lg` at the left and the amount at weight 700 at the right |
| board | Category rails: a pill filter row on top, then horizontal rows of cards 220 px wide |
| detail | A 1:1 image on `surface-2` at the left, the buy column at the right with the price at `2xl` and a full-width lime pill |
| comparison | Cards side by side with key numbers at `xl` weight 700; the best one tagged in near-black with lime text |
| dashboard | The hero block on top with the main figure in lime, then category cards with progress bars in a 3-column grid |
| form | Checkout: steps as pills, 48 px fields with `radius-lg`, a sticky summary with the total and the pay pill |
| landing | The headline at `display` weight 800, a lime block holding the product image with no text on it, and a pill call to action |

## Craft

- **Hero block:** 1 per screen, `radius-lg` 20 px on `--signal-block`, the figure in lime at weight 800 and the labels in `--signal-on-block`.
- **Big numbers:** weight 800, tracking −0.03 em, `tabular-nums`.
- **Pills:** `radius-full`, 40 px tall; the active tab's pill slides to the new tab over 200 ms with `ease-out`.
- **Flat:** 1 px `border` everywhere and no shadows; hover turns the border to `border-strong`.
- **Tags:** `xs` weight 700 uppercase, near-black fill with lime text.
- **Price drops:** the old price at `sm` with a strikethrough and the saving in `success` at weight 700.
- **Press:** buttons scale to 0.98 over 120 ms.

## Hero moments

| Archetype | Hero moment |
| --- | --- |
| table | The period total in the hero block above the list, the figure at `display` in lime with its change |
| board | Each rail led by a `--signal-block` tile 220 px wide with the category's count at `2xl` in lime |
| detail | The price at `2xl` weight 800 over a 56 px lime pill |
| comparison | The best card with its tag and its key number at `2xl` |
| dashboard | The hero block: the figure at `display` in lime and a 2 px lime sparkline |
| form | The sticky summary: total at `2xl` and the lime pay pill |
| landing | The lime block with the product image overlapping its top edge by 48 px |

## Tokens

```json
{
  "id": "signal",
  "name": "Signal",
  "axes": {
    "theme": "light-neutral",
    "density": "regular",
    "typography": "single-sans",
    "depth": "borders",
    "expressiveness": "bold"
  },
  "signature": "Acid lime pills and lime figures on a near-black block, on a flat, border-only page",
  "font": {
    "sans": "\"Plus Jakarta Sans\", system-ui, sans-serif",
    "display": null,
    "mono": "ui-monospace, SFMono-Regular, Menlo, monospace",
    "import": "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400..700&display=swap"
  },
  "text": {
    "xs": {"size": 12, "line": 16, "tracking": 0.01, "weight": 500},
    "sm": {"size": 13, "line": 20, "tracking": 0, "weight": 400},
    "base": {"size": 14, "line": 20, "tracking": 0, "weight": 400},
    "lg": {"size": 16, "line": 24, "tracking": 0, "weight": 600},
    "xl": {"size": 20, "line": 26, "tracking": -0.01, "weight": 600},
    "2xl": {"size": 24, "line": 30, "tracking": -0.01, "weight": 600},
    "3xl": {"size": 30, "line": 36, "tracking": -0.02, "weight": 700},
    "display": {"size": 40, "line": 44, "tracking": -0.02, "weight": 700}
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
    "pad-page": 32,
    "icon": 18,
    "sidebar": 248,
    "topbar": 56
  },
  "radius": {"sm": 6, "md": 12, "lg": 20, "full": 9999},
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
        "bg": "oklch(0.985 0.002 260)",
        "surface": "oklch(1 0 260)",
        "surface-2": "oklch(0.965 0.003 260)",
        "overlay": "oklch(1 0 0)",
        "text": "oklch(0.21 0.012 260)",
        "text-muted": "oklch(0.48 0.012 260)",
        "text-subtle": "oklch(0.6 0.01 260)",
        "border": "oklch(0.21 0.012 260 / 0.12)",
        "border-strong": "oklch(0.6 0.01 260)",
        "accent": "oklch(0.88 0.18 118)",
        "accent-hover": "oklch(0.84 0.18 118)",
        "accent-soft": "oklch(0.95 0.05 118)",
        "accent-text": "oklch(0.46 0.102 118)",
        "on-accent": "oklch(0.2 0.03 118)",
        "focus": "oklch(0.46 0.102 118)",
        "success": "oklch(0.46 0.109 155)",
        "warning": "oklch(0.49 0.101 70)",
        "danger": "oklch(0.5 0.199 27)",
        "info": "oklch(0.48 0.116 245)",
        "success-soft": "oklch(0.95 0.05 155)",
        "warning-soft": "oklch(0.95 0.032 70)",
        "danger-soft": "oklch(0.95 0.02 27)",
        "info-soft": "oklch(0.95 0.021 245)",
        "on-danger": "oklch(1 0 0)"
      },
      "shadow": {
        "1": "none",
        "2": "0 2px 4px oklch(0.25 0.02 260 / 0.06), 0 8px 16px -2px oklch(0.25 0.02 260 / 0.1)",
        "3": "0 4px 8px oklch(0.25 0.02 260 / 0.06), 0 20px 40px -8px oklch(0.25 0.02 260 / 0.18)"
      }
    },
    "dark": {
      "color": {
        "bg": "oklch(0.17 0.006 260)",
        "surface": "oklch(0.2 0.006 260)",
        "surface-2": "oklch(0.23 0.006 260)",
        "overlay": "oklch(0.25 0.006 260)",
        "text": "oklch(0.95 0.008 260)",
        "text-muted": "oklch(0.73 0.012 260)",
        "text-subtle": "oklch(0.6 0.012 260)",
        "border": "oklch(1 0 0 / 0.1)",
        "border-strong": "oklch(0.58 0.012 260)",
        "accent": "oklch(0.86 0.18 118)",
        "accent-hover": "oklch(0.9 0.18 118)",
        "accent-soft": "oklch(0.28 0.05 118)",
        "accent-text": "oklch(0.86 0.18 118)",
        "on-accent": "oklch(0.2 0.03 118)",
        "focus": "oklch(0.86 0.18 118)",
        "success": "oklch(0.74 0.15 155)",
        "warning": "oklch(0.78 0.15 70)",
        "danger": "oklch(0.72 0.15 27)",
        "info": "oklch(0.74 0.139 245)",
        "success-soft": "oklch(0.28 0.05 155)",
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
