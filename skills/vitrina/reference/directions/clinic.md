# Clinic

For people who use a product rarely, under stress or with assistive technology: health, public services, insurance and benefit forms.

| Axis | Position |
| --- | --- |
| theme | `light-tinted` |
| density | `spacious` |
| typography | `single-sans` |
| depth | `one-shadow` |
| expressiveness | `restrained` |

- **Best fit:** `health`, `public-service`, `education`. Patient portals, appointment booking, benefits and tax forms, enrolment.
- **Avoid for:** `devtools`, `creative`.
- **Families:** Public Sans only.
- **Accent:** deep teal, hue 182, low chroma; links are always underlined.

## Signature

Every flow is a sequence of short steps with a visible indicator ("Step 2 of 4" at `sm` plus a 4 px progress bar), one primary action per step, and 48 px controls. Nothing on a step scrolls more than one desktop viewport.

## Build notes

- Form column 560 px wide; labels at `sm` weight 600 above fields, hints in `text-muted` between label and field.
- After a failed submit, an error summary at the top lists each problem as a link to its field.
- Links are underlined at rest and on hover; visited links keep the same color.
- Cards use `shadow-1` and `radius-lg` 16 px; primary buttons span the full width on mobile.
- Dates and amounts follow the locale and show the expected format in the placeholder.

## Tokens

```json
{
  "id": "clinic",
  "name": "Clinic",
  "axes": {
    "theme": "light-tinted",
    "density": "spacious",
    "typography": "single-sans",
    "depth": "one-shadow",
    "expressiveness": "restrained"
  },
  "signature": "Short steps with a visible step indicator and 48px controls",
  "font": {
    "sans": "\"Public Sans\", system-ui, sans-serif",
    "display": null,
    "mono": "ui-monospace, SFMono-Regular, Menlo, monospace",
    "import": "https://fonts.googleapis.com/css2?family=Public+Sans:wght@400..700&display=swap"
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
    "control-h": 48,
    "control-px": 20,
    "row-h": 56,
    "gap-item": 12,
    "gap-group": 32,
    "gap-section": 64,
    "pad-card": 24,
    "pad-page": 32,
    "icon": 20,
    "sidebar": 272,
    "topbar": 64
  },
  "radius": {"sm": 6, "md": 10, "lg": 16, "full": 9999},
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
        "bg": "oklch(0.965 0.015 200)",
        "surface": "oklch(0.985 0.007 200)",
        "surface-2": "oklch(0.95 0.015 200)",
        "overlay": "oklch(1 0 0)",
        "text": "oklch(0.21 0.02 200)",
        "text-muted": "oklch(0.48 0.02 200)",
        "text-subtle": "oklch(0.6 0.015 200)",
        "border": "oklch(0.21 0.02 200 / 0.12)",
        "border-strong": "oklch(0.6 0.015 200)",
        "accent": "oklch(0.48 0.081 182)",
        "accent-hover": "oklch(0.44 0.074 182)",
        "accent-soft": "oklch(0.95 0.05 182)",
        "accent-text": "oklch(0.48 0.081 182)",
        "on-accent": "oklch(1 0 0)",
        "focus": "oklch(0.48 0.081 182)",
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
        "1": "0 1px 2px oklch(0.25 0.02 200 / 0.06), 0 2px 4px oklch(0.25 0.02 200 / 0.04)",
        "2": "0 2px 4px oklch(0.25 0.02 200 / 0.06), 0 8px 16px -2px oklch(0.25 0.02 200 / 0.1)",
        "3": "0 4px 8px oklch(0.25 0.02 200 / 0.06), 0 20px 40px -8px oklch(0.25 0.02 200 / 0.18)"
      }
    },
    "dark": {
      "color": {
        "bg": "oklch(0.17 0.006 200)",
        "surface": "oklch(0.2 0.006 200)",
        "surface-2": "oklch(0.23 0.006 200)",
        "overlay": "oklch(0.25 0.006 200)",
        "text": "oklch(0.95 0.008 200)",
        "text-muted": "oklch(0.73 0.012 200)",
        "text-subtle": "oklch(0.6 0.012 200)",
        "border": "oklch(1 0 0 / 0.1)",
        "border-strong": "oklch(0.58 0.012 200)",
        "accent": "oklch(0.74 0.1 182)",
        "accent-hover": "oklch(0.78 0.1 182)",
        "accent-soft": "oklch(0.28 0.045 182)",
        "accent-text": "oklch(0.74 0.1 182)",
        "on-accent": "oklch(0.2 0.03 182)",
        "focus": "oklch(0.74 0.1 182)",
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
