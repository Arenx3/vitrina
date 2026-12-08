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

- Shell: sidebar 216 px on `bg`, main panels on `surface`, inspector and detail panes on `surface-2`.
- Code, hashes, IDs and durations in the mono stack at `sm`, `tabular-nums`.
- Status is a 6 px dot plus a label; log levels color only their level tag, never the whole line.
- Charts: series fills at 12–16% alpha over `surface`, lines 1.5 px, gridlines in `border`.
- Dark mode is the default; light mode exists for screenshots and daylight use and follows the same structure.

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
