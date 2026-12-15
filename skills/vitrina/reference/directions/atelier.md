# Atelier

For products whose story is told in words and pictures: reading, learning, portfolios, wellness content.

| Axis | Position |
| --- | --- |
| theme | `light-tinted` |
| density | `spacious` |
| typography | `serif-display` |
| depth | `layered` |
| expressiveness | `signature` |

- **Best fit:** `editorial`, `marketing`, `education`, `creative`, `health`. Course platforms, magazines, studio and portfolio sites, wellness and care content.
- **Avoid for:** `data-dense`, `devtools`.
- **Families:** Fraunces for titles from `xl` up, Instrument Sans for everything else.
- **Accent:** ochre, hue 60, used as a light accent with dark text on it; `accent-text` carries links.

## Signature

Page and section titles in Fraunces at a high optical size (`font-variation-settings: "opsz" 96` and above), weight 400–500, on warm paper: `bg` at hue 80 with chroma 0.02. The serif appears only where a reader starts; body, labels and controls stay in Instrument Sans.

## Build notes

- Running text: `max-width` 68ch, line height 1.6, paragraph spacing 16 px.
- Cards rest on the paper with `shadow-1` and `radius-lg` 12 px; a hovered or dragged card rises to `shadow-2`.
- Links are `accent-text`, underlined 1 px with 3 px offset. Primary buttons fill with the ochre `accent` and take dark `on-accent` text.
- Images use `radius-lg`, ratios 3:2 or 4:5, captions at `sm` in `text-muted` 8 px below.
- Top bar 64 px; navigation items in Instrument Sans `sm` weight 500, active item underlined 2 px in `accent-text`.

## Composition

| Archetype | Layout |
| --- | --- |
| navigation | No sidebar: a `topbar` 64 px top bar with the wordmark in Fraunces at the left, 4–6 items in the middle and the account at the right; past 64 px of scroll it shrinks to 52 px on `bg` with a 1 px `border` under it. Sidebar form, past 5 areas: a `sidebar` 264 px on `bg` with a 1 px `border` edge: the Fraunces wordmark 24 px from its top, areas as 40 px rows in Instrument Sans, the current one at weight 600 beside a 2 px `accent` rule, the account at its foot; the page title in Fraunces opens the content |
| table | A contents page, not a grid: 64 px entries with the title in Fraunces `lg`, a `sm` meta line in `text-muted` and a dotted leader running to the figure at the right; filters written as a sentence with underlined, editable words ("24 courses in Design, newest first") |
| board | Reading lists: columns 300 px wide, each card with a 3:2 cover, its title in Fraunces `lg` and a 2-line excerpt |
| detail | An article: a 720 px column with the title at `display`, a standfirst at `lg` in `text-muted`, and 200 px of marginalia at the right, each note level with the paragraph it belongs to |
| comparison | A spread: one column per item with its cover, criteria as short prose under uppercase `xs` labels, columns split by a 1 px vertical rule and 48 px gutters, no grid lines |
| dashboard | A weekly issue: a lead card over 8 of 12 columns with its figure in Fraunces `display` and a sentence that explains it, then secondary cards of 4 columns |
| form | A conversation: each section asks one question in Fraunces `xl`, the field 560 px wide under it, 48 px between questions, and a table of contents in the left margin as progress |
| landing | A cover: the headline in Fraunces `display` over at most 2 lines at the left, a 4:5 image at the right, a standfirst and one ochre button |

## Craft

- **Optical size:** Fraunces takes `font-variation-settings: "opsz" 144, "SOFT" 50` at `display`, `"opsz" 72` at `2xl` and `xl`, and its automatic size below that.
- **Numerals:** old-style proportional figures in running text (`font-variant-numeric: oldstyle-nums proportional-nums`), lining tabular figures in tables and prices.
- **Eyebrows:** labels above titles at `xs` uppercase, tracking 0.08 em, weight 600, in `accent-text`.
- **Paper grain:** a noise texture (SVG `feTurbulence`, `baseFrequency` 0.8) at 3% opacity over `bg`, defined once as `--paper-grain` in `:root`.
- **Drop cap:** the first paragraph of long text opens with a 3-line Fraunces initial (`initial-letter: 3`, with a float as fallback).
- **Pull quotes:** Fraunces italic at `xl` under a 48 px wide, 2 px `accent` rule.
- **Wrapping:** titles with `text-wrap: balance`, paragraphs with `text-wrap: pretty`, so no line ends on a single word.
- **Lift:** a hovered card rises 2 px and moves from `shadow-1` to `shadow-2` over `duration-base` with `ease-out`.
- **Links:** underline 1 px with a 3 px offset that thickens to 2 px on hover.

## Hero moments

| Archetype | Hero moment |
| --- | --- |
| table | The lead entry: the first row opens into a 2-column feature with a 3:2 image and a 2-line excerpt |
| board | Column heads as chapter openers: the number in Fraunces `2xl` and a 1-line description under it |
| detail | The opening: the title at `display` with `"opsz" 144`, the standfirst, and a byline of a 32 px avatar, date and reading time |
| comparison | A verdict paragraph at `lg` above the spread, 60ch wide, its deciding phrase in Fraunces italic |
| dashboard | The lead figure in Fraunces `display` with the sentence that explains it set at `lg` beside it |
| form | Each question's number as an ochre Fraunces numeral at `2xl` hanging in the margin |
| landing | The cover headline with one word in Fraunces italic and the 4:5 image overlapping the column edge by 48 px |

## Tokens

```json
{
  "id": "atelier",
  "name": "Atelier",
  "axes": {
    "theme": "light-tinted",
    "density": "spacious",
    "typography": "serif-display",
    "depth": "layered",
    "expressiveness": "signature"
  },
  "signature": "Fraunces titles at high optical size on warm paper, cards floating in layers",
  "font": {
    "sans": "\"Instrument Sans\", system-ui, sans-serif",
    "display": "\"Fraunces\", ui-serif, Georgia, serif",
    "mono": "ui-monospace, SFMono-Regular, Menlo, monospace",
    "import": "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400..500&family=Instrument+Sans:wght@400..600&display=swap"
  },
  "text": {
    "xs": {"size": 12, "line": 16, "tracking": 0.01, "weight": 500},
    "sm": {"size": 14, "line": 20, "tracking": 0, "weight": 400},
    "base": {"size": 16, "line": 24, "tracking": 0, "weight": 400},
    "lg": {"size": 18, "line": 26, "tracking": -0.01, "weight": 600},
    "xl": {"size": 24, "line": 30, "tracking": -0.005, "weight": 500, "family": "display"},
    "2xl": {"size": 30, "line": 36, "tracking": -0.01, "weight": 400, "family": "display"},
    "3xl": {"size": 40, "line": 46, "tracking": -0.01, "weight": 400, "family": "display"},
    "display": {"size": 56, "line": 60, "tracking": -0.0125, "weight": 400, "family": "display"}
  },
  "space": [0, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96],
  "density": {
    "control-h": 44,
    "control-px": 16,
    "row-h": 56,
    "gap-item": 12,
    "gap-group": 32,
    "gap-section": 64,
    "pad-card": 32,
    "pad-page": 40,
    "icon": 18,
    "sidebar": 264,
    "topbar": 64
  },
  "radius": {"sm": 4, "md": 8, "lg": 12, "full": 9999},
  "border-width": 1,
  "motion": {
    "fast": 140,
    "base": 200,
    "slow": 280,
    "ease-out": "cubic-bezier(0.22, 1, 0.36, 1)",
    "ease-in": "cubic-bezier(0.5, 0, 0.75, 0)",
    "ease-in-out": "cubic-bezier(0.65, 0, 0.35, 1)"
  },
  "modes": {
    "light": {
      "color": {
        "bg": "oklch(0.965 0.02 80)",
        "surface": "oklch(0.985 0.009 80)",
        "surface-2": "oklch(0.95 0.02 80)",
        "overlay": "oklch(1 0 0)",
        "text": "oklch(0.21 0.02 80)",
        "text-muted": "oklch(0.48 0.02 80)",
        "text-subtle": "oklch(0.6 0.015 80)",
        "border": "oklch(0.21 0.02 80 / 0.12)",
        "border-strong": "oklch(0.6 0.015 80)",
        "accent": "oklch(0.78 0.13 60)",
        "accent-hover": "oklch(0.74 0.13 60)",
        "accent-soft": "oklch(0.95 0.026 60)",
        "accent-text": "oklch(0.46 0.103 60)",
        "on-accent": "oklch(0.2 0.03 60)",
        "focus": "oklch(0.46 0.103 60)",
        "success": "oklch(0.46 0.122 150)",
        "warning": "oklch(0.49 0.096 85)",
        "danger": "oklch(0.5 0.199 27)",
        "info": "oklch(0.48 0.116 245)",
        "success-soft": "oklch(0.95 0.05 150)",
        "warning-soft": "oklch(0.95 0.048 85)",
        "danger-soft": "oklch(0.95 0.02 27)",
        "info-soft": "oklch(0.95 0.021 245)",
        "on-danger": "oklch(1 0 0)"
      },
      "shadow": {
        "1": "0 1px 2px oklch(0.25 0.02 80 / 0.06), 0 2px 4px oklch(0.25 0.02 80 / 0.04)",
        "2": "0 2px 4px oklch(0.25 0.02 80 / 0.06), 0 8px 16px -2px oklch(0.25 0.02 80 / 0.1)",
        "3": "0 4px 8px oklch(0.25 0.02 80 / 0.06), 0 20px 40px -8px oklch(0.25 0.02 80 / 0.18)"
      }
    },
    "dark": {
      "color": {
        "bg": "oklch(0.17 0.006 80)",
        "surface": "oklch(0.2 0.006 80)",
        "surface-2": "oklch(0.23 0.006 80)",
        "overlay": "oklch(0.25 0.006 80)",
        "text": "oklch(0.95 0.008 80)",
        "text-muted": "oklch(0.73 0.012 80)",
        "text-subtle": "oklch(0.6 0.012 80)",
        "border": "oklch(1 0 0 / 0.1)",
        "border-strong": "oklch(0.58 0.012 80)",
        "accent": "oklch(0.78 0.13 60)",
        "accent-hover": "oklch(0.82 0.119 60)",
        "accent-soft": "oklch(0.28 0.05 60)",
        "accent-text": "oklch(0.78 0.13 60)",
        "on-accent": "oklch(0.2 0.03 60)",
        "focus": "oklch(0.78 0.13 60)",
        "success": "oklch(0.74 0.15 150)",
        "warning": "oklch(0.78 0.15 85)",
        "danger": "oklch(0.72 0.15 27)",
        "info": "oklch(0.74 0.139 245)",
        "success-soft": "oklch(0.28 0.05 150)",
        "warning-soft": "oklch(0.28 0.05 85)",
        "danger-soft": "oklch(0.28 0.05 27)",
        "info-soft": "oklch(0.28 0.05 245)",
        "on-danger": "oklch(0.2 0.03 27)"
      },
      "shadow": {
        "1": "inset 0 1px 0 oklch(1 0 0 / 0.05)",
        "2": "0 2px 4px oklch(0 0 0 / 0.3), 0 8px 16px -2px oklch(0 0 0 / 0.5)",
        "3": "0 4px 8px oklch(0 0 0 / 0.3), 0 20px 40px -8px oklch(0 0 0 / 0.6)"
      }
    }
  }
}
```
