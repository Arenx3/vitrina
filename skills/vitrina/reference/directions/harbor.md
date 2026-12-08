# Harbor

For teams that work a shared queue all day: support inboxes, CRM, ticketing, chat-centered tools.

| Axis | Position |
| --- | --- |
| theme | `dark` |
| density | `regular` |
| typography | `single-sans` |
| depth | `one-shadow` |
| expressiveness | `signature` |

- **Best fit:** `b2b-saas`, `consumer`, `analytics`. Help desks, shared inboxes, CRM pipelines, team chat.
- **Avoid for:** `public-service`, `editorial`, `marketing`.
- **Families:** Hanken Grotesk only.
- **Accent:** azure, hue 245, on actions, unread markers and selection.

## Signature

People and records are recognizable by color: initials avatars and owner chips take one of six hues (30, 90, 150, 210, 270, 330) chosen by a stable hash of the name: L 0.72, C 0.10 with initials at L 0.20 in dark mode; L 0.88, C 0.05 with `text` initials in light mode. Every pair reaches 7:1.

## Build notes

- Three panes: navigation 232 px, list 360 px, detail fluid. On mobile, one pane at a time with a back button.
- Unread items: weight 600 plus a 6 px `accent` dot at the leading edge.
- Dark mode first: elevation by surface lightness, `shadow-2` only on menus and popovers.
- Conversation timelines: messages on `surface`, internal notes on `warning-soft` with a label, never color alone.
- Assignment and status chips at `sm`, `radius-sm`, soft fills.

## Tokens

```json
{
  "id": "harbor",
  "name": "Harbor",
  "axes": {
    "theme": "dark",
    "density": "regular",
    "typography": "single-sans",
    "depth": "one-shadow",
    "expressiveness": "signature"
  },
  "signature": "People and records recognizable by color: hashed avatar palette of six hues",
  "font": {
    "sans": "\"Hanken Grotesk\", system-ui, sans-serif",
    "display": null,
    "mono": "ui-monospace, SFMono-Regular, Menlo, monospace",
    "import": "https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400..600&display=swap"
  },
  "text": {
    "xs": {"size": 12, "line": 16, "tracking": 0.01, "weight": 500},
    "sm": {"size": 13, "line": 20, "tracking": 0, "weight": 400},
    "base": {"size": 14, "line": 20, "tracking": 0, "weight": 400},
    "lg": {"size": 16, "line": 24, "tracking": 0, "weight": 600},
    "xl": {"size": 20, "line": 26, "tracking": -0.01, "weight": 600},
    "2xl": {"size": 24, "line": 30, "tracking": -0.01, "weight": 600},
    "3xl": {"size": 30, "line": 36, "tracking": -0.02, "weight": 600},
    "display": {"size": 40, "line": 44, "tracking": -0.02, "weight": 700}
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
    "sidebar": 232,
    "topbar": 52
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
        "bg": "oklch(0.985 0.002 250)",
        "surface": "oklch(1 0 250)",
        "surface-2": "oklch(0.965 0.004 250)",
        "overlay": "oklch(1 0 0)",
        "text": "oklch(0.21 0.012 250)",
        "text-muted": "oklch(0.48 0.012 250)",
        "text-subtle": "oklch(0.6 0.01 250)",
        "border": "oklch(0.21 0.012 250 / 0.12)",
        "border-strong": "oklch(0.6 0.01 250)",
        "accent": "oklch(0.48 0.116 245)",
        "accent-hover": "oklch(0.44 0.106 245)",
        "accent-soft": "oklch(0.95 0.021 245)",
        "accent-text": "oklch(0.48 0.116 245)",
        "on-accent": "oklch(1 0 0)",
        "focus": "oklch(0.48 0.116 245)",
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
        "1": "0 1px 2px oklch(0.25 0.02 250 / 0.06), 0 2px 4px oklch(0.25 0.02 250 / 0.04)",
        "2": "0 2px 4px oklch(0.25 0.02 250 / 0.06), 0 8px 16px -2px oklch(0.25 0.02 250 / 0.1)",
        "3": "0 4px 8px oklch(0.25 0.02 250 / 0.06), 0 20px 40px -8px oklch(0.25 0.02 250 / 0.18)"
      }
    },
    "dark": {
      "color": {
        "bg": "oklch(0.18 0.018 250)",
        "surface": "oklch(0.21 0.018 250)",
        "surface-2": "oklch(0.24 0.018 250)",
        "overlay": "oklch(0.26 0.018 250)",
        "text": "oklch(0.95 0.008 250)",
        "text-muted": "oklch(0.73 0.012 250)",
        "text-subtle": "oklch(0.6 0.012 250)",
        "border": "oklch(1 0 0 / 0.1)",
        "border-strong": "oklch(0.58 0.012 250)",
        "accent": "oklch(0.74 0.13 245)",
        "accent-hover": "oklch(0.78 0.115 245)",
        "accent-soft": "oklch(0.28 0.05 245)",
        "accent-text": "oklch(0.74 0.13 245)",
        "on-accent": "oklch(0.2 0.03 245)",
        "focus": "oklch(0.74 0.13 245)",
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
