# Manual

For text people read to get something done: documentation, knowledge bases, policies, public information.

| Axis | Position |
| --- | --- |
| theme | `light-neutral` |
| density | `spacious` |
| typography | `sans-accent` |
| depth | `borders` |
| expressiveness | `signature` |

- **Best fit:** `editorial`, `public-service`, `devtools`, `education`, `health`. Developer docs, help centers, handbooks, regulations, public health information.
- **Avoid for:** `consumer`, `ecommerce`.
- **Families:** Source Sans 3 for text, DM Mono for section numbers and code.
- **Accent:** indigo, hue 282, on links and the current page in navigation.

## Signature

Sections are numbered in DM Mono (`01`, `02`) in `text-muted` beside each section title, and every page title sits on a 2 px `text` rule spanning the reading column. Links are indigo and underlined.

## Build notes

- Three columns at 1280 px and up: navigation tree 264 px, reading column 70ch, on-page contents 200 px. Below 1024 px, only the reading column.
- Code blocks: DM Mono 14/22 on `surface-2`, `radius-sm`, with a copy button that stays visible.
- Callouts: icon plus a `*-soft` background and a bold label ("Note", "Warning"); no colored side stripe.
- The current page in navigation: `accent-text`, weight 600, with `aria-current="page"`.
- Tables of reference data use `row-h` 52 px and stick their header.

## Tokens

```json
{
  "id": "manual",
  "name": "Manual",
  "axes": {
    "theme": "light-neutral",
    "density": "spacious",
    "typography": "sans-accent",
    "depth": "borders",
    "expressiveness": "signature"
  },
  "signature": "Mono section numbers and a 2px rule under every page title",
  "font": {
    "sans": "\"Source Sans 3\", system-ui, sans-serif",
    "display": null,
    "mono": "\"DM Mono\", ui-monospace, SFMono-Regular, Menlo, monospace",
    "import": "https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400..600&family=DM+Mono:wght@400;500&display=swap"
  },
  "text": {
    "xs": {"size": 12, "line": 16, "tracking": 0.01, "weight": 500},
    "sm": {"size": 14, "line": 20, "tracking": 0, "weight": 400},
    "base": {"size": 16, "line": 24, "tracking": 0, "weight": 400},
    "lg": {"size": 18, "line": 26, "tracking": -0.01, "weight": 600},
    "xl": {"size": 22, "line": 28, "tracking": -0.01, "weight": 600},
    "2xl": {"size": 28, "line": 34, "tracking": -0.02, "weight": 600},
    "3xl": {"size": 36, "line": 42, "tracking": -0.02, "weight": 600},
    "display": {"size": 48, "line": 52, "tracking": -0.025, "weight": 700}
  },
  "space": [0, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96],
  "density": {
    "control-h": 44,
    "control-px": 16,
    "row-h": 52,
    "gap-item": 12,
    "gap-group": 32,
    "gap-section": 64,
    "pad-card": 24,
    "pad-page": 40,
    "icon": 18,
    "sidebar": 264,
    "topbar": 64
  },
  "radius": {"sm": 2, "md": 4, "lg": 6, "full": 9999},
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
        "bg": "oklch(0.985 0.002 285)",
        "surface": "oklch(1 0 285)",
        "surface-2": "oklch(0.965 0.003 285)",
        "overlay": "oklch(1 0 0)",
        "text": "oklch(0.21 0.012 285)",
        "text-muted": "oklch(0.48 0.012 285)",
        "text-subtle": "oklch(0.6 0.01 285)",
        "border": "oklch(0.21 0.012 285 / 0.12)",
        "border-strong": "oklch(0.6 0.01 285)",
        "accent": "oklch(0.48 0.15 282)",
        "accent-hover": "oklch(0.44 0.15 282)",
        "accent-soft": "oklch(0.95 0.019 282)",
        "accent-text": "oklch(0.48 0.15 282)",
        "on-accent": "oklch(1 0 0)",
        "focus": "oklch(0.48 0.15 282)",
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
        "1": "none",
        "2": "0 2px 4px oklch(0.25 0.02 285 / 0.06), 0 8px 16px -2px oklch(0.25 0.02 285 / 0.1)",
        "3": "0 4px 8px oklch(0.25 0.02 285 / 0.06), 0 20px 40px -8px oklch(0.25 0.02 285 / 0.18)"
      }
    },
    "dark": {
      "color": {
        "bg": "oklch(0.17 0.006 285)",
        "surface": "oklch(0.2 0.006 285)",
        "surface-2": "oklch(0.23 0.006 285)",
        "overlay": "oklch(0.25 0.006 285)",
        "text": "oklch(0.95 0.008 285)",
        "text-muted": "oklch(0.73 0.012 285)",
        "text-subtle": "oklch(0.6 0.012 285)",
        "border": "oklch(1 0 0 / 0.1)",
        "border-strong": "oklch(0.58 0.012 285)",
        "accent": "oklch(0.74 0.13 282)",
        "accent-hover": "oklch(0.78 0.11 282)",
        "accent-soft": "oklch(0.28 0.05 282)",
        "accent-text": "oklch(0.74 0.13 282)",
        "on-accent": "oklch(0.2 0.03 282)",
        "focus": "oklch(0.74 0.13 282)",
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
