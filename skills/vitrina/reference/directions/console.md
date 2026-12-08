# Console

For operations under pressure: incident response, deploy pipelines, logs, infrastructure.

| Axis | Position |
| --- | --- |
| theme | `dark` |
| density | `compact` |
| typography | `sans-accent` |
| depth | `borders` |
| expressiveness | `bold` |

- **Best fit:** `devtools`, `data-dense`. Incident management, CI/CD, log explorers, cloud and network consoles.
- **Avoid for:** `consumer`, `editorial`, `health`, `public-service`, `marketing`.
- **Families:** Inter for text, JetBrains Mono for labels, data and code.
- **Accent:** amber, hue 80, a light accent with dark text on it; it marks what is live.

## Signature

Section and column headers in JetBrains Mono uppercase (`xs`, tracking 0.06 em). Amber blocks with dark text mark what is live: the running job, the open incident, the current environment. A full-width 32 px amber strip tops the screen while an incident is open.

## Build notes

- Borders only, `radius` 0/2/4 px; panels separate with `border` and `gap-group`.
- Timestamps, IDs, durations and counts in mono with `tabular-nums`; logs at `sm` mono with line height 1.5.
- Amber covers 15–25% of the screen when something is live and drops under 5% when nothing is.
- Keyboard first: every row action has a shortcut shown in a mono `xs` keycap on hover and focus.
- Warning moves to hue 60 so it stays apart from the amber accent; it always carries an icon.

## Tokens

```json
{
  "id": "console",
  "name": "Console",
  "axes": {
    "theme": "dark",
    "density": "compact",
    "typography": "sans-accent",
    "depth": "borders",
    "expressiveness": "bold"
  },
  "signature": "Mono uppercase headers and amber blocks for whatever is live",
  "font": {
    "sans": "\"Inter\", system-ui, sans-serif",
    "display": null,
    "mono": "\"JetBrains Mono\", ui-monospace, SFMono-Regular, Menlo, monospace",
    "import": "https://fonts.googleapis.com/css2?family=Inter:wght@400..600&family=JetBrains+Mono:wght@400..500&display=swap"
  },
  "text": {
    "xs": {"size": 11, "line": 16, "tracking": 0.06, "weight": 500, "family": "mono"},
    "sm": {"size": 12, "line": 16, "tracking": 0.01, "weight": 400},
    "base": {"size": 13, "line": 20, "tracking": 0, "weight": 400},
    "lg": {"size": 15, "line": 20, "tracking": 0, "weight": 600},
    "xl": {"size": 18, "line": 24, "tracking": -0.01, "weight": 600},
    "2xl": {"size": 22, "line": 28, "tracking": -0.01, "weight": 600},
    "3xl": {"size": 28, "line": 34, "tracking": -0.02, "weight": 600}
  },
  "space": [0, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96],
  "density": {
    "control-h": 28,
    "control-px": 8,
    "row-h": 32,
    "gap-item": 4,
    "gap-group": 16,
    "gap-section": 24,
    "pad-card": 12,
    "pad-page": 16,
    "icon": 14,
    "sidebar": 200,
    "topbar": 44
  },
  "radius": {"sm": 0, "md": 2, "lg": 4, "full": 9999},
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
        "bg": "oklch(0.985 0.004 70)",
        "surface": "oklch(1 0 70)",
        "surface-2": "oklch(0.965 0.004 70)",
        "overlay": "oklch(1 0 0)",
        "text": "oklch(0.21 0.012 70)",
        "text-muted": "oklch(0.48 0.012 70)",
        "text-subtle": "oklch(0.6 0.01 70)",
        "border": "oklch(0.21 0.012 70 / 0.12)",
        "border-strong": "oklch(0.6 0.01 70)",
        "accent": "oklch(0.84 0.15 80)",
        "accent-hover": "oklch(0.8 0.16 80)",
        "accent-soft": "oklch(0.95 0.041 80)",
        "accent-text": "oklch(0.46 0.09 80)",
        "on-accent": "oklch(0.2 0.03 80)",
        "focus": "oklch(0.46 0.09 80)",
        "success": "oklch(0.46 0.122 150)",
        "warning": "oklch(0.49 0.11 60)",
        "danger": "oklch(0.5 0.199 27)",
        "info": "oklch(0.48 0.116 245)",
        "success-soft": "oklch(0.95 0.05 150)",
        "warning-soft": "oklch(0.95 0.026 60)",
        "danger-soft": "oklch(0.95 0.02 27)",
        "info-soft": "oklch(0.95 0.021 245)",
        "on-danger": "oklch(1 0 0)"
      },
      "shadow": {
        "1": "none",
        "2": "0 2px 4px oklch(0.25 0.02 70 / 0.06), 0 8px 16px -2px oklch(0.25 0.02 70 / 0.1)",
        "3": "0 4px 8px oklch(0.25 0.02 70 / 0.06), 0 20px 40px -8px oklch(0.25 0.02 70 / 0.18)"
      }
    },
    "dark": {
      "color": {
        "bg": "oklch(0.14 0.008 70)",
        "surface": "oklch(0.17 0.008 70)",
        "surface-2": "oklch(0.2 0.008 70)",
        "overlay": "oklch(0.22 0.008 70)",
        "text": "oklch(0.95 0.008 70)",
        "text-muted": "oklch(0.73 0.012 70)",
        "text-subtle": "oklch(0.6 0.012 70)",
        "border": "oklch(1 0 0 / 0.1)",
        "border-strong": "oklch(0.58 0.012 70)",
        "accent": "oklch(0.82 0.16 80)",
        "accent-hover": "oklch(0.86 0.129 80)",
        "accent-soft": "oklch(0.28 0.05 80)",
        "accent-text": "oklch(0.82 0.16 80)",
        "on-accent": "oklch(0.2 0.03 80)",
        "focus": "oklch(0.82 0.16 80)",
        "success": "oklch(0.74 0.15 150)",
        "warning": "oklch(0.78 0.15 60)",
        "danger": "oklch(0.72 0.15 27)",
        "info": "oklch(0.74 0.139 245)",
        "success-soft": "oklch(0.28 0.05 150)",
        "warning-soft": "oklch(0.28 0.05 60)",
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
