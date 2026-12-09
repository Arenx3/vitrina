# Halo

For teams that live in one tool all day and drive it from the keyboard: issue trackers, product analytics, developer platforms, AI workbenches.

| Axis | Position |
| --- | --- |
| theme | `dark` |
| density | `regular` |
| typography | `sans-accent` |
| depth | `layered` |
| expressiveness | `signature` |

- **Best fit:** `b2b-saas`, `devtools`, `analytics`. Issue and project trackers, product analytics, API and developer platforms, AI and agent workbenches.
- **Avoid for:** `public-service`, `health`, `editorial`.
- **Families:** Schibsted Grotesk for the interface, Fragment Mono for IDs, shortcuts and figures.
- **Accent:** ice cyan, hue 205, a light accent with dark text on it; it marks focus, selection and one highlight per screen.

## Signature

Light lives on the edges. Every raised panel carries a 1 px top highlight (`shadow-1`, white at 7%) and a 1 px ring of `text` at 7%, on blue-black `bg` (L 0.15, hue 250). Focus draws a cyan halo: a 1 px `focus` ring plus a 4 px spread of `focus` at 24%, never a blur.

## Build notes

- Shell: the sidebar sits flush on `bg`; the page lives in one framed `surface` panel inset 8 px from the window on 3 sides, `radius-lg` 10 px.
- Weights 400, 500 and 600 only: titles 600 with negative tracking, labels 500, body 400.
- IDs, shortcuts, durations and amounts in Fragment Mono at `sm` with `tabular-nums`.
- Cyan covers under 5% of the screen: focus, the selected row's mark and one highlight per screen.
- Menus, sheets and the ⌘K palette sit on `overlay` with `shadow-3` and the edge light; the page behind dims by 24% with no blur.

## Composition

| Archetype | Layout |
| --- | --- |
| navigation | A `sidebar` 240 px flush on `bg` with a ⌘K field on top, pinned views and teams as collapsible groups; the page is one framed `surface` panel inset 8 px from the window on 3 sides, its 52 px header inside it |
| table | A grid in the framed panel: a 36 px row of filter tokens ("Status is Open"), rows at `row-h` 44 px, the first column pinned with a 1 px edge, checkboxes on hover and focus, and a 44 px bulk-action bar that floats up when rows are selected |
| board | Columns 296 px inside the panel; cards as `surface-2` tiles with the edge light, the ID in mono `xs`, the title at `sm` weight 500 and a row of 16 px property glyphs; a dragged card lifts to `shadow-3` at scale 1.02 |
| detail | Peek: the record opens as a 640 px sheet from the right over the dimmed list, and ⌘↵ opens it full page as a 720 px document |
| comparison | Cards 320 px wide side by side on a shared subgrid, so each criterion sits on the same line across cards; the leading card's ring turns cyan at 40% |
| dashboard | Panels on a 12-column grid with 16 px gaps, each titled at `sm` weight 500 with a mono timeframe; the first row is one chart across all 12 columns |
| form | Inline creation: a composer at the top of the list, 1 line that grows to 160 px on focus, properties added as chips with `/` commands, ↵ to create and ⌘↵ to create and open |
| landing | The headline at `display` weight 600 with tracking −0.035 em over a 1200 px product frame lit along its top edge by a 1 px cyan line that fades out at both ends |

## Craft

- **Edge light:** panels take `box-shadow: var(--shadow-1), 0 0 0 1px color-mix(in oklch, var(--color-text) 7%, transparent)`; hover raises the ring to 14% over `duration-fast`.
- **Focus halo:** `0 0 0 1px var(--color-focus), 0 0 0 4px color-mix(in oklch, var(--color-focus) 24%, transparent)`, no blur, following the element's radius.
- **Top line:** 1 line per screen, 1 px tall, `linear-gradient(90deg, transparent, var(--color-accent), transparent)` at 60% opacity along the top of the hero panel.
- **Dimming:** behind sheets and dialogs a `bg` layer at 24% opacity fades in over `duration-base`; nothing blurs.
- **Keycaps:** Fragment Mono `xs`, 18 px tall, on `surface-2` with a 1 px ring; every menu item shows its key at the right.
- **Type:** titles weight 600 with tracking −0.02 em at `2xl` and −0.035 em at `display`; labels weight 500.
- **Progress rings:** 14 px with a 1.5 px stroke in `text-subtle`, the done share drawn in `text`, and in `success` at 100%.
- **Motion:** sheets slide 16 px with `ease-out` over `duration-base`; lists never animate on load.

## Hero moments

| Archetype | Hero moment |
| --- | --- |
| table | A strip in the panel header: a 20 px progress ring per status with its count in mono, and a 14-day sparkline of created against closed |
| board | Column headers with a 20 px progress ring and the count over the limit in mono, turning `warning` past it |
| detail | The peek sheet: the title at `2xl`, a row of property chips with their keycaps and the edge light along its leading edge |
| comparison | A "Leads on 4 of 6" line in mono at the top of the leading card, whose ring turns cyan at 40% |
| dashboard | The 12-column chart: a 1.5 px line over a 14% cyan area, a hairline crosshair and the latest value pinned at its top right in mono at `2xl` |
| form | The composer growing on focus, its ring brightening to cyan at 30% |
| landing | The 1200 px product frame under its cyan line, with real rows of the product's table visible |

## Tokens

```json
{
  "id": "halo",
  "name": "Halo",
  "axes": {
    "theme": "dark",
    "density": "regular",
    "typography": "sans-accent",
    "depth": "layered",
    "expressiveness": "signature"
  },
  "signature": "luminous hairline edges on blue-black panels, cyan focus halos drawn without blur",
  "font": {
    "sans": "\"Schibsted Grotesk\", system-ui, sans-serif",
    "display": null,
    "mono": "\"Fragment Mono\", ui-monospace, SFMono-Regular, Menlo, monospace",
    "import": "https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400..700&family=Fragment+Mono&display=swap"
  },
  "text": {
    "xs": {"size": 12, "line": 16, "tracking": 0.01, "weight": 500},
    "sm": {"size": 13, "line": 20, "tracking": 0, "weight": 400},
    "base": {"size": 14, "line": 20, "tracking": 0, "weight": 400},
    "lg": {"size": 16, "line": 24, "tracking": -0.01, "weight": 600},
    "xl": {"size": 20, "line": 26, "tracking": -0.015, "weight": 600},
    "2xl": {"size": 24, "line": 30, "tracking": -0.02, "weight": 600},
    "3xl": {"size": 30, "line": 36, "tracking": -0.025, "weight": 600},
    "display": {"size": 40, "line": 44, "tracking": -0.035, "weight": 600}
  },
  "space": [0, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96],
  "density": {
    "control-h": 36,
    "control-px": 12,
    "row-h": 44,
    "gap-item": 8,
    "gap-group": 24,
    "gap-section": 40,
    "pad-card": 16,
    "pad-page": 24,
    "icon": 16,
    "sidebar": 240,
    "topbar": 52
  },
  "radius": {"sm": 4, "md": 6, "lg": 10, "full": 9999},
  "border-width": 1,
  "motion": {
    "fast": 120,
    "base": 180,
    "slow": 260,
    "ease-out": "cubic-bezier(0.22, 1, 0.36, 1)",
    "ease-in": "cubic-bezier(0.5, 0, 0.75, 0)",
    "ease-in-out": "cubic-bezier(0.65, 0, 0.35, 1)"
  },
  "modes": {
    "light": {
      "color": {
        "bg": "oklch(0.985 0.002 250)",
        "surface": "oklch(1 0 250)",
        "surface-2": "oklch(0.965 0.004 250)",
        "overlay": "oklch(1 0 0)",
        "text": "oklch(0.21 0.012 250)",
        "text-muted": "oklch(0.48 0.012 250)",
        "text-subtle": "oklch(0.6 0.01 250)",
        "border": "oklch(0.21 0.012 250 / 0.12)",
        "border-strong": "oklch(0.6 0.01 250)",
        "accent": "oklch(0.82 0.13 205)",
        "accent-hover": "oklch(0.78 0.128 205)",
        "accent-soft": "oklch(0.95 0.03 205)",
        "accent-text": "oklch(0.47 0.075 205)",
        "on-accent": "oklch(0.2 0.029 205)",
        "focus": "oklch(0.47 0.075 205)",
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
        "bg": "oklch(0.15 0.012 250)",
        "surface": "oklch(0.18 0.012 250)",
        "surface-2": "oklch(0.21 0.012 250)",
        "overlay": "oklch(0.235 0.012 250)",
        "text": "oklch(0.95 0.008 250)",
        "text-muted": "oklch(0.73 0.012 250)",
        "text-subtle": "oklch(0.6 0.012 250)",
        "border": "oklch(1 0 0 / 0.08)",
        "border-strong": "oklch(0.58 0.012 250)",
        "accent": "oklch(0.82 0.13 205)",
        "accent-hover": "oklch(0.86 0.115 205)",
        "accent-soft": "oklch(0.27 0.041 205)",
        "accent-text": "oklch(0.82 0.13 205)",
        "on-accent": "oklch(0.2 0.029 205)",
        "focus": "oklch(0.82 0.13 205)",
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
        "1": "inset 0 1px 0 oklch(1 0 0 / 0.07)",
        "2": "0 2px 4px oklch(0 0 0 / 0.3), 0 8px 16px -2px oklch(0 0 0 / 0.5)",
        "3": "0 4px 8px oklch(0 0 0 / 0.3), 0 20px 40px -8px oklch(0 0 0 / 0.6)"
      }
    }
  }
}
```
