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
