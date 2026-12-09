# Clay

For tools people keep open all day for their own work: notes, calendars, personal finance, learning, wellbeing and small shared spaces.

| Axis | Position |
| --- | --- |
| theme | `light-tinted` |
| density | `regular` |
| typography | `single-sans` |
| depth | `layered` |
| expressiveness | `signature` |

- **Best fit:** `consumer`, `education`, `health`, `creative`. Notes and planners, calendars, habit and wellbeing trackers, personal finance, course companions.
- **Avoid for:** `devtools`, `data-dense`.
- **Families:** Figtree only.
- **Accent:** periwinkle, hue 280, on the primary action, focus and selection.

## Signature

Surfaces look molded: cards at `radius-lg` 20 px with a soft two-layer shadow tinted with the paper's hue (chroma 0.03, never a colored glow), on lavender paper (`bg` hue 285, chroma 0.014). Each space of the app has its own pastel tint (L 0.92, C 0.03) that washes its sidebar and page header.

## Build notes

- Nothing square: controls `radius-md` 12 px, cards `radius-lg` 20 px, chips and toggles `radius-full`.
- Tints from 6 hues (20, 80, 140, 200, 260, 320), declared in `:root` as `--tint-1` to `--tint-6`; icons on a tint at L 0.45 with up to 0.12 chroma of the same hue, clamped to sRGB.
- Cards rest on `bg` with `shadow-1`; dragged ones rise to `shadow-2`, opened ones to `shadow-3`.
- Titles weight 600–700 with tracking −0.01 to −0.025 em; nothing under 12 px.
- Dark mode keeps every radius and moves the tints to L 0.32, C 0.05.

## Composition

| Archetype | Layout |
| --- | --- |
| navigation | A floating `sidebar` 248 px: a tinted card 12 px from the window edges with `radius-lg`, spaces as 32 px pastel tiles in a row on top, pages below; switching space re-tints it over `duration-slow` |
| table | Rows at `row-h` 48 px grouped into rounded cards of up to 8 rows, each card headed by a 24 px pastel icon tile, the group's name and a progress pill |
| board | Columns as trays: each 280 px wide on `surface-2` with `radius-lg` and a soft inset shadow, cards as raised `surface` pillows 8 px apart |
| detail | The record as one rounded card 760 px wide, centered, with a 120 px pastel cover strip on top and properties as soft chips under the title |
| comparison | Pillow cards 300 px side by side, each topped by a 12 px band in its own pastel; the chosen card pressed in with an inset shadow |
| dashboard | A home of widgets on a 4-column grid of 160 px cells, in sizes 1 × 1, 2 × 1 and 2 × 2, each with a pastel icon tile and one figure |
| form | A stack of cards, one per step: the current one in front, earlier answers visible behind it at scale 0.96 and 12 px higher |
| landing | The headline at `display` weight 700 centered over a fan of 3 product cards overlapping by 24 px, turned −4°, 0° and 4° |

## Craft

- **Pillow edge:** cards add `inset 0 1px 0 color-mix(in oklch, var(--color-overlay) 70%, transparent)` to `shadow-1`, so their top edge catches light.
- **Pressed:** buttons and chosen cards sink: the shadow becomes `inset 0 2px 4px color-mix(in oklch, var(--color-text) 10%, transparent)` and they move 1 px down over `duration-fast`.
- **Tints:** 1 tint per space, used on the sidebar, page headers and icon tiles only, never behind running text.
- **Toggles:** 44 × 26 px pills with a 22 px knob that stretches to 28 px wide while it moves, over `duration-base`.
- **Focus:** a 3 px ring of `focus` at 40% with a 2 px offset that follows the radius.
- **Growing cards:** expanding cards animate their height over `duration-base` with `ease-out` (`interpolate-size: allow-keywords`).
- **Icon tiles:** 24, 32 or 56 px squares with `radius-md`, the tint behind and the icon drawn at a 1.75 px stroke.

## Hero moments

| Archetype | Hero moment |
| --- | --- |
| table | Each group card's header: its 24 px pastel tile and a progress pill showing done of total |
| board | Trays tinted with each stage's pastel at 50%, their counts in pills |
| detail | The 120 px pastel cover with the record's 56 px icon tile overlapping its bottom edge by 28 px |
| comparison | The chosen card pressed in, with a check pill in `accent` |
| dashboard | The 2 × 2 widget with its main figure at `display` and a soft area chart in its pastel |
| form | The stack of earlier answers, each 12 px higher and at scale 0.96, behind the current card |
| landing | The fan of 3 product cards under the headline at `display` |

## Tokens

```json
{
  "id": "clay",
  "name": "Clay",
  "axes": {
    "theme": "light-tinted",
    "density": "regular",
    "typography": "single-sans",
    "depth": "layered",
    "expressiveness": "signature"
  },
  "signature": "molded cards with soft tinted shadows on lavender paper, a pastel tint per space",
  "font": {
    "sans": "\"Figtree\", system-ui, sans-serif",
    "display": null,
    "mono": "ui-monospace, SFMono-Regular, Menlo, monospace",
    "import": "https://fonts.googleapis.com/css2?family=Figtree:wght@400..700&display=swap"
  },
  "text": {
    "xs": {"size": 12, "line": 16, "tracking": 0.01, "weight": 500},
    "sm": {"size": 13, "line": 20, "tracking": 0, "weight": 400},
    "base": {"size": 14, "line": 20, "tracking": 0, "weight": 400},
    "lg": {"size": 16, "line": 24, "tracking": -0.005, "weight": 600},
    "xl": {"size": 20, "line": 26, "tracking": -0.01, "weight": 600},
    "2xl": {"size": 24, "line": 30, "tracking": -0.015, "weight": 700},
    "3xl": {"size": 30, "line": 36, "tracking": -0.02, "weight": 700},
    "display": {"size": 40, "line": 44, "tracking": -0.025, "weight": 700}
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
    "sidebar": 248,
    "topbar": 56
  },
  "radius": {"sm": 8, "md": 12, "lg": 20, "full": 9999},
  "border-width": 1,
  "motion": {
    "fast": 160,
    "base": 240,
    "slow": 340,
    "ease-out": "cubic-bezier(0.22, 1, 0.36, 1)",
    "ease-in": "cubic-bezier(0.5, 0, 0.75, 0)",
    "ease-in-out": "cubic-bezier(0.65, 0, 0.35, 1)"
  },
  "modes": {
    "light": {
      "color": {
        "bg": "oklch(0.955 0.014 285)",
        "surface": "oklch(0.99 0 285)",
        "surface-2": "oklch(0.94 0.016 285)",
        "overlay": "oklch(1 0 0)",
        "text": "oklch(0.24 0.03 285)",
        "text-muted": "oklch(0.48 0.022 285)",
        "text-subtle": "oklch(0.6 0.02 285)",
        "border": "oklch(0.21 0.03 285 / 0.1)",
        "border-strong": "oklch(0.6 0.02 285)",
        "accent": "oklch(0.52 0.16 280)",
        "accent-hover": "oklch(0.48 0.16 280)",
        "accent-soft": "oklch(0.94 0.024 280)",
        "accent-text": "oklch(0.52 0.16 280)",
        "on-accent": "oklch(1 0 0)",
        "focus": "oklch(0.52 0.16 280)",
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
        "1": "0 1px 2px oklch(0.3 0.03 285 / 0.08), 0 8px 24px -8px oklch(0.3 0.03 285 / 0.16)",
        "2": "0 2px 6px oklch(0.3 0.03 285 / 0.08), 0 16px 32px -12px oklch(0.3 0.03 285 / 0.22)",
        "3": "0 4px 12px oklch(0.3 0.03 285 / 0.1), 0 32px 64px -16px oklch(0.3 0.03 285 / 0.28)"
      }
    },
    "dark": {
      "color": {
        "bg": "oklch(0.19 0.014 285)",
        "surface": "oklch(0.22 0.014 285)",
        "surface-2": "oklch(0.25 0.014 285)",
        "overlay": "oklch(0.275 0.014 285)",
        "text": "oklch(0.95 0.008 285)",
        "text-muted": "oklch(0.73 0.012 285)",
        "text-subtle": "oklch(0.6 0.012 285)",
        "border": "oklch(1 0 0 / 0.1)",
        "border-strong": "oklch(0.58 0.012 285)",
        "accent": "oklch(0.74 0.13 280)",
        "accent-hover": "oklch(0.78 0.108 280)",
        "accent-soft": "oklch(0.3 0.05 280)",
        "accent-text": "oklch(0.76 0.12 280)",
        "on-accent": "oklch(0.2 0.03 280)",
        "focus": "oklch(0.76 0.12 280)",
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
        "1": "inset 0 1px 0 oklch(1 0 0 / 0.08)",
        "2": "0 2px 4px oklch(0 0 0 / 0.3), 0 8px 16px -2px oklch(0 0 0 / 0.5)",
        "3": "0 4px 8px oklch(0 0 0 / 0.3), 0 20px 40px -8px oklch(0 0 0 / 0.6)"
      }
    }
  }
}
```
