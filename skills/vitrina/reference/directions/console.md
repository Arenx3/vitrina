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
- **Accent:** amber, hue 80, a light accent with dark text on controls; it marks what is live, as rules and dots over its tint.

## Signature

Section and column headers in JetBrains Mono uppercase (`xs`, tracking 0.06 em). Amber marks what is live: the running job, the open incident and the current environment sit on `accent-soft` behind a 4 px amber rule, their state in `accent-text`. A full-width 32 px `accent-soft` strip with a 2 px amber bottom rule tops the screen while an incident is open.

## Build notes

- Borders only, `radius` 0/2/4 px; panels separate with `border` and `gap-group`.
- Timestamps, IDs, durations and counts in mono with `tabular-nums`; logs at `sm` mono with line height 1.5.
- Amber and its tint cover 15–25% of the screen when something is live and drop under 5% when nothing is; no text sits on a solid amber surface wider than a control.
- Keyboard first: every row action has a shortcut shown in a mono `xs` keycap on hover and focus.
- Warning moves to hue 60 so it stays apart from the amber accent; it always carries an icon.

## Composition

| Archetype | Layout |
| --- | --- |
| navigation | No sidebar: a `topbar` 44 px command bar with the environment switcher at the left, a 480 px ⌘K field in the middle and status at the right, then a row of area tabs in mono uppercase. Sidebar form, past 5 areas: a `sidebar` 200 px on `surface` with the environment switcher on top and areas as 32 px rows in mono uppercase `xs`, the current one on `accent-soft` behind the 4 px amber rule; the 44 px command bar with the ⌘K field and status spans the content beside it |
| table | Log-style rows at `row-h` 32 px, the timestamp column first in mono, monospaced columns aligned by character; a filter bar written as a query (`status:open owner:me`) above |
| board | Swimlanes instead of columns: one horizontal lane per stage, 112 px tall, cards 220 px wide scrolling inside the lane, the lane title and count in a 160 px mono gutter |
| detail | A header with the record's live state as an `accent-soft` block with a 4 px amber left rule at the left, then a 2-column body: event stream (1fr) and a 360 px panel of key and value pairs in mono |
| comparison | A diff view: records in columns, differing values on `warning-soft`, equal values in `text-muted` |
| dashboard | A wall of equal panels in a 4-column grid, each with a mono title, a big figure and a 48 px chart; panels with an alert get a 4 px amber top rule |
| form | A terminal-like form: each field one row with a mono key at the left (`owner`), the value at the right, and a preview of the resulting record below |
| landing | A full-width live terminal capture with the headline in mono at `3xl` above it and a "status: operational" block on `accent-soft` with a pulsing amber dot |

## Craft

- **Brackets:** section headers in mono uppercase at `xs` with tracking 0.06 em, written as `[ PIPELINE ]` with the brackets in `text-subtle`.
- **Square shapes:** `radius` 0 on panels, 2 px on controls and chips; separation by 1 px `border` only.
- **Live amber:** what is live sits on `accent-soft` behind a 4 px amber rule with its state in `accent-text` mono, 15–25% of the screen while something runs; anything idle drops to `text-muted`, so amber always means "now".
- **Pulse:** live dots grow from 6 px to 10 px and fade, every 1.6 s, and stop under reduced motion.
- **Keycaps:** every row action shows its shortcut as an 18 px `xs` mono keycap on hover and focus.
- **Mono data:** IDs, durations and timestamps in mono with `tabular-nums`; durations as `2m 14s`.
- **Scanlines:** none. Texture comes from mono rhythm and 1 px rules, never from effects.

## Hero moments

| Archetype | Hero moment |
| --- | --- |
| table | A 48 px histogram of events over time across the page, bars in `text-subtle` and the live window in amber |
| board | Each lane's gutter shows its count at `2xl` mono and the time its oldest card has waited |
| detail | The live-state block: `accent-soft`, 64 px tall, a 4 px amber left rule, the state at `xl` mono in `accent-text` and the elapsed time counting up |
| comparison | A summary line on top: "4 differences" in mono with jump links to each differing row |
| dashboard | The alert panel: a 32 px `accent-soft` strip under a 2 px amber rule with the incident, its duration in mono and the on-call owner |
| form | The live preview of the record as `sm` mono key and value lines on `surface-2`, updating as fields change |
| landing | The terminal capture with a blinking 1 ch cursor, still under reduced motion |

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
  "signature": "Mono uppercase headers and amber-ruled tints for whatever is live",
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
