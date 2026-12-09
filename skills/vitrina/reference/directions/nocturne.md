# Nocturne

For long sessions in dense technical tools: monitoring, developer consoles, analytics workspaces.

| Axis | Position |
| --- | --- |
| theme | `dark` |
| density | `compact` |
| typography | `single-sans` |
| depth | `layered` |
| expressiveness | `restrained` |

- **Best fit:** `devtools`, `analytics`, `data-dense`, `b2b-saas`. Observability, CI dashboards, database and API consoles, internal analytics.
- **Avoid for:** `public-service`, `health`, `consumer`.
- **Families:** Geist only; code and IDs use the system mono stack.
- **Accent:** violet, hue 305, kept to the primary action, focus and selection.

## Signature

Depth comes from lightness alone: four surface steps (`bg` L 0.16, `surface` 0.19, `surface-2` 0.22, `overlay` 0.24), with a 1 px top highlight (`shadow-1`) on raised panels. Violet appears only on the primary action, the focus ring and selected items.

## Build notes

- Shell: icon rail and context panel on `bg`, main panels on `surface`, inspector and detail panes on `surface-2`.
- Code, hashes, IDs and durations in the mono stack at `sm`, `tabular-nums`.
- Status is a 6 px dot plus a label; log levels color only their level tag, never the whole line.
- Charts: series fills at 12–16% alpha over `surface`, lines 1.5 px, gridlines in `border`.
- Dark mode is the default; light mode exists for screenshots and daylight use and follows the same structure.

## Composition

| Archetype | Layout |
| --- | --- |
| navigation | An icon rail 56 px wide on `bg` (18 px icons, tooltips on hover and focus) beside a context panel of `sidebar` width, 216 px, listing the current area's views; no global top bar: each page has its own 44 px header with title, view switcher and a ⌘K field |
| table | A list, not a grid: rows at `row-h` 34 px, the title first and properties as compact chips aligned right; column labels appear only in the sticky group header, which carries its count |
| board | Columns 272 px on `surface` with 8 px between them; cards on `surface-2` with a title and up to three property icons; a column collapses to a 40 px vertical strip when empty |
| detail | Split view: the main document (1fr) and a 320 px inspector on `surface-2` with property rows (96 px label in `text-muted`, value) and the activity below them |
| comparison | Columns 240 px wide with sticky headers; hovering or focusing a criterion lights its whole row across every column |
| dashboard | A bento grid of 12 columns where panels touch, separated by 1 px `border` gaps, in spans of 8/4 and 6/3/3 |
| form | Forms open in a 640 px dialog on `overlay` with labels inside the fields and a "⌘ ↵" hint beside the submit button |
| landing | A centered headline at `3xl` with tracking −0.03 em over a product capture framed in the 4 surface steps, darkest outside |

## Craft

- **Panel steps:** rail and context panel on `bg` (L 0.16), main panels on `surface` (0.19), the inspector on `surface-2` (0.22), menus on `overlay` (0.24); neighbouring panels always differ by 1 step, never by a border alone.
- **Hairlines:** every border is `color-mix(in oklch, var(--color-text) 8%, transparent)` in dark and 10% in light; never a solid grey.
- **Type:** titles weight 600 with tracking −0.02 em, labels weight 500, nothing at 700.
- **Keycaps:** shortcuts as `xs` mono chips on `surface-2`, 1 px `border` with a 2 px bottom border, `radius-sm`.
- **Status dots:** 6 px dots with a 2 px halo of `color-mix(in oklch, <status> 25%, transparent)`, always beside a label.
- **Hover:** surfaces lighten by mixing 4% of `text` in, over `duration-fast`.
- **Selection:** `accent-soft` with an inset 1 px ring of `color-mix(in oklch, var(--color-accent) 40%, transparent)`.
- **Entrances:** panels and dialogs fade in while moving 4 px up, over `duration-base` with `ease-out`; nothing bounces.

## Hero moments

| Archetype | Hero moment |
| --- | --- |
| table | Each sticky group header holds a 6 px stacked bar of its rows by status, next to the count |
| board | Each column header shows its count and a 4 px bar of its cards by priority or score |
| detail | The activity timeline in the inspector: a 1 px rail, 6 px dots and relative times in mono |
| comparison | Every criterion row shows 4 px bars inline; the leader of each row gets a violet dot |
| dashboard | One area chart across 8 columns with a 12% violet fill and a pinned crosshair readout of the latest point |
| form | A command-style first field, 44 px tall: typed values become removable chips inside it |
| landing | The framed product capture with a legend of 4 keyboard shortcuts in keycaps under it |

## Tokens

```json
{
  "id": "nocturne",
  "name": "Nocturne",
  "axes": {
    "theme": "dark",
    "density": "compact",
    "typography": "single-sans",
    "depth": "layered",
    "expressiveness": "restrained"
  },
  "signature": "Depth from lightness alone: four surface steps and a 1px top highlight",
  "font": {
    "sans": "\"Geist\", system-ui, sans-serif",
    "display": null,
    "mono": "ui-monospace, SFMono-Regular, Menlo, monospace",
    "import": "https://fonts.googleapis.com/css2?family=Geist:wght@400..600&display=swap"
  },
  "text": {
    "xs": {"size": 11, "line": 16, "tracking": 0.01, "weight": 500},
    "sm": {"size": 12, "line": 16, "tracking": 0.01, "weight": 400},
    "base": {"size": 13, "line": 20, "tracking": 0, "weight": 400},
    "lg": {"size": 15, "line": 20, "tracking": 0, "weight": 600},
    "xl": {"size": 18, "line": 24, "tracking": -0.01, "weight": 600},
    "2xl": {"size": 22, "line": 28, "tracking": -0.01, "weight": 600},
    "3xl": {"size": 28, "line": 34, "tracking": -0.02, "weight": 600}
  },
  "space": [0, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96],
  "density": {
    "control-h": 30,
    "control-px": 10,
    "row-h": 34,
    "gap-item": 4,
    "gap-group": 16,
    "gap-section": 24,
    "pad-card": 12,
    "pad-page": 20,
    "icon": 16,
    "sidebar": 216,
    "topbar": 44
  },
  "radius": {"sm": 4, "md": 6, "lg": 10, "full": 9999},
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
        "bg": "oklch(0.985 0.002 285)",
        "surface": "oklch(1 0 285)",
        "surface-2": "oklch(0.965 0.004 285)",
        "overlay": "oklch(1 0 0)",
        "text": "oklch(0.21 0.012 285)",
        "text-muted": "oklch(0.48 0.012 285)",
        "text-subtle": "oklch(0.6 0.01 285)",
        "border": "oklch(0.21 0.012 285 / 0.12)",
        "border-strong": "oklch(0.6 0.01 285)",
        "accent": "oklch(0.48 0.15 305)",
        "accent-hover": "oklch(0.44 0.15 305)",
        "accent-soft": "oklch(0.95 0.025 305)",
        "accent-text": "oklch(0.48 0.15 305)",
        "on-accent": "oklch(1 0 0)",
        "focus": "oklch(0.48 0.15 305)",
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
        "1": "0 1px 2px oklch(0.25 0.02 285 / 0.06), 0 2px 4px oklch(0.25 0.02 285 / 0.04)",
        "2": "0 2px 4px oklch(0.25 0.02 285 / 0.06), 0 8px 16px -2px oklch(0.25 0.02 285 / 0.1)",
        "3": "0 4px 8px oklch(0.25 0.02 285 / 0.06), 0 20px 40px -8px oklch(0.25 0.02 285 / 0.18)"
      }
    },
    "dark": {
      "color": {
        "bg": "oklch(0.16 0.014 285)",
        "surface": "oklch(0.19 0.014 285)",
        "surface-2": "oklch(0.22 0.014 285)",
        "overlay": "oklch(0.24 0.014 285)",
        "text": "oklch(0.95 0.008 285)",
        "text-muted": "oklch(0.73 0.012 285)",
        "text-subtle": "oklch(0.6 0.012 285)",
        "border": "oklch(1 0 0 / 0.1)",
        "border-strong": "oklch(0.58 0.012 285)",
        "accent": "oklch(0.74 0.13 305)",
        "accent-hover": "oklch(0.78 0.13 305)",
        "accent-soft": "oklch(0.28 0.05 305)",
        "accent-text": "oklch(0.74 0.13 305)",
        "on-accent": "oklch(0.2 0.03 305)",
        "focus": "oklch(0.74 0.13 305)",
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
        "1": "inset 0 1px 0 oklch(1 0 0 / 0.05)",
        "2": "0 2px 4px oklch(0 0 0 / 0.3), 0 8px 16px -2px oklch(0 0 0 / 0.5)",
        "3": "0 4px 8px oklch(0 0 0 / 0.3), 0 20px 40px -8px oklch(0 0 0 / 0.6)"
      }
    }
  }
}
```
