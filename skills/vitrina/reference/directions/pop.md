# Pop

For playful consumer products: learning apps, communities, creator tools, food and events.

| Axis | Position |
| --- | --- |
| theme | `light-tinted` |
| density | `regular` |
| typography | `sans-accent` |
| depth | `one-shadow` |
| expressiveness | `bold` |

- **Best fit:** `consumer`, `education`, `ecommerce`, `marketing`. Language and kids learning, community apps, creator tools, food ordering.
- **Avoid for:** `data-dense`, `health`, `public-service`, `devtools`.
- **Families:** Syne for headings from `xl` up, Outfit for everything else.
- **Accent:** magenta, hue 332, in solid fills with white text on controls and stickers; wide magenta surfaces take its deep shade.

## Signature

Cards and buttons carry 2 px borders in `text` and hard offset shadows (3 px 3 px 0 at rest, no blur). On press, a button moves 2 px down and right and its shadow shrinks by the same amount, over `duration-fast`.

## Build notes

- Magenta covers 15–30% of the screen: primary buttons, progress, stickers and streak counters in `accent`; the highlighted card and the highlighted word in the deep shade `--pop-deep`, oklch(0.4 0.17 332) in both modes, declared in `:root` of `styles.css`, with white text.
- Cream paper `bg` (hue 90, chroma 0.025); cards on `surface` with `radius-lg` 16 px.
- Illustrations allowed when flat, 2 px stroke in `text`, at most one per screen.
- Headings in Syne 700–800; never Syne below `xl`.
- Motion uses `ease-spring` for presses and toggles, `ease-out` for everything else.

## Composition

| Archetype | Layout |
| --- | --- |
| navigation | A bottom tab bar on mobile; on desktop a `topbar` 56 px top bar with items as pills with 2 px borders, the current one filled magenta. Sidebar form, past 5 areas: a `sidebar` 240 px on `surface` with a 2 px `text` edge, areas as 40 px pills with 2 px borders stacked 8 px apart, the current one filled magenta; on mobile the bottom tab bar keeps 4 areas and "More" |
| table | Stacked cards 72 px tall with 2 px borders, a 40 px colored icon tile at the left and the key action at the right |
| board | Columns headed by pill labels with counts, cards stacked with hard shadows and 12 px between them |
| detail | A profile header card with a 96 px avatar, the name in Syne `2xl` and stat chips, then the content as cards |
| comparison | Plans side by side as tall cards; the recommended one filled `--pop-deep` with white text and turned −2° with a round magenta sticker |
| dashboard | Progress first: a streak or goal card with a 12 px progress bar, today's tasks as cards, achievements as a badge grid |
| form | One question per card, answers as choice tiles 96 px tall with 2 px borders that fill magenta when picked |
| landing | The headline in Syne `display` with 1 word on a `--pop-deep` block, 1 flat illustration and a large pressable button |

## Craft

- **Hard shadow:** `3px 3px 0` in `text` at rest; pressed, the element moves 2 px right and down and the shadow drops to `1px 1px 0`.
- **Outlines:** 2 px `text` borders on cards, buttons and inputs.
- **Tilt:** at most 1 element per screen turned −2° or 2°.
- **Stickers:** 56 px round badges in Syne `xs` uppercase, turned 8°.
- **Spring:** presses and toggles take 240 ms with `ease-spring`.
- **Highlighted word:** a `--pop-deep` block behind 1 word of a title, turned −2°, white text.
- **Progress:** 12 px bars with a 2 px border, `radius-full`, magenta fill.
- **Celebration:** a finished goal pops its badge from scale 1 to 1.15 and back over 600 ms; none under reduced motion.

## Hero moments

| Archetype | Hero moment |
| --- | --- |
| table | The first card as a "today" card 144 px tall, filled `--pop-deep` with white text |
| board | The done column's count in a 56 px sticker that pops when a card lands |
| detail | The header card with 3 stat chips at `xl` in Syne |
| comparison | The deep magenta plan turned −2° with its 56 px sticker |
| dashboard | The streak count at `display` in Syne over the 12 px progress bar |
| form | Choice tiles filling magenta with `ease-spring` as they are picked |
| landing | The headline's deep magenta word and a 56 px pressable button |

## Tokens

```json
{
  "id": "pop",
  "name": "Pop",
  "axes": {
    "theme": "light-tinted",
    "density": "regular",
    "typography": "sans-accent",
    "depth": "one-shadow",
    "expressiveness": "bold"
  },
  "signature": "2px borders and hard offset shadows; buttons press into their shadow",
  "font": {
    "sans": "\"Outfit\", system-ui, sans-serif",
    "display": "\"Syne\", system-ui, sans-serif",
    "mono": "ui-monospace, SFMono-Regular, Menlo, monospace",
    "import": "https://fonts.googleapis.com/css2?family=Syne:wght@700..800&family=Outfit:wght@400..600&display=swap"
  },
  "text": {
    "xs": {"size": 12, "line": 16, "tracking": 0.01, "weight": 500},
    "sm": {"size": 13, "line": 20, "tracking": 0, "weight": 400},
    "base": {"size": 14, "line": 20, "tracking": 0, "weight": 400},
    "lg": {"size": 16, "line": 24, "tracking": 0, "weight": 600},
    "xl": {"size": 20, "line": 26, "tracking": -0.01, "weight": 700, "family": "display"},
    "2xl": {"size": 24, "line": 30, "tracking": -0.01, "weight": 700, "family": "display"},
    "3xl": {"size": 30, "line": 36, "tracking": -0.02, "weight": 800, "family": "display"},
    "display": {"size": 40, "line": 44, "tracking": -0.02, "weight": 800, "family": "display"}
  },
  "space": [0, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96],
  "density": {
    "control-h": 40,
    "control-px": 16,
    "row-h": 48,
    "gap-item": 12,
    "gap-group": 24,
    "gap-section": 48,
    "pad-card": 20,
    "pad-page": 24,
    "icon": 18,
    "sidebar": 240,
    "topbar": 56
  },
  "radius": {"sm": 6, "md": 12, "lg": 16, "full": 9999},
  "border-width": 2,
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
        "bg": "oklch(0.965 0.025 90)",
        "surface": "oklch(0.985 0.013 90)",
        "surface-2": "oklch(0.95 0.025 90)",
        "overlay": "oklch(1 0 0)",
        "text": "oklch(0.21 0.02 90)",
        "text-muted": "oklch(0.48 0.02 90)",
        "text-subtle": "oklch(0.6 0.015 90)",
        "border": "oklch(0.21 0.02 90 / 0.12)",
        "border-strong": "oklch(0.6 0.015 90)",
        "accent": "oklch(0.5 0.2 332)",
        "accent-hover": "oklch(0.46 0.2 332)",
        "accent-soft": "oklch(0.95 0.034 332)",
        "accent-text": "oklch(0.5 0.2 332)",
        "on-accent": "oklch(1 0 0)",
        "focus": "oklch(0.5 0.2 332)",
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
        "1": "3px 3px 0 0 oklch(0.21 0.02 90)",
        "2": "5px 5px 0 0 oklch(0.21 0.02 90)",
        "3": "8px 8px 0 0 oklch(0.21 0.02 90)"
      }
    },
    "dark": {
      "color": {
        "bg": "oklch(0.17 0.006 90)",
        "surface": "oklch(0.2 0.006 90)",
        "surface-2": "oklch(0.23 0.006 90)",
        "overlay": "oklch(0.25 0.006 90)",
        "text": "oklch(0.95 0.008 90)",
        "text-muted": "oklch(0.73 0.012 90)",
        "text-subtle": "oklch(0.6 0.012 90)",
        "border": "oklch(1 0 0 / 0.1)",
        "border-strong": "oklch(0.58 0.012 90)",
        "accent": "oklch(0.74 0.17 332)",
        "accent-hover": "oklch(0.78 0.17 332)",
        "accent-soft": "oklch(0.28 0.05 332)",
        "accent-text": "oklch(0.74 0.17 332)",
        "on-accent": "oklch(0.2 0.03 332)",
        "focus": "oklch(0.74 0.17 332)",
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
        "1": "3px 3px 0 0 oklch(0.95 0.008 90)",
        "2": "5px 5px 0 0 oklch(0.95 0.008 90)",
        "3": "8px 8px 0 0 oklch(0.95 0.008 90)"
      }
    }
  }
}
```
