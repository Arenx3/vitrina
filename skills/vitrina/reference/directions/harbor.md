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

- Three panes: navigation 232 px, list 360 px, detail fluid. On board and comparison screens the list pane folds away and the content takes its width. On mobile, one pane at a time with a back button.
- Unread items: weight 600 plus a 6 px `accent` dot at the leading edge.
- Dark mode first: elevation by surface lightness, `shadow-2` only on menus and popovers.
- Conversation timelines: messages on `surface`, internal notes on `warning-soft` with a label, never color alone.
- Assignment and status chips at `sm`, `radius-sm`, soft fills.

## Composition

| Archetype | Layout |
| --- | --- |
| navigation | Three panes: navigation at `sidebar` 232 px, a list 360 px and the detail filling the rest; on board and comparison screens the list pane folds away and the content takes its width; on mobile one pane at a time with a back button |
| table | The list pane: 72 px rows with avatar, name at weight 600 when unread, one preview line and the time at the right; filters as segmented tabs above it |
| board | The list pane folds away: columns 280 px, 12 px apart, fill the width beside the 232 px navigation, so 1440 px shows 4 of them; avatar-led cards: the colored initials avatar 32 px, name, one status line, and the owner's avatar stacked at the bottom right |
| detail | A conversation-style record: header with avatar 48 px and owner chips, then a timeline of events and messages (1fr), with a 300 px properties rail at the right |
| comparison | The list pane folds away: people side by side as tall cards 280 px wide, 12 px apart, beside the 232 px navigation, so 1440 px holds 4; each card headed by its colored avatar 64 px; criteria aligned across cards with hairlines |
| dashboard | A team view: one 56 px row per person with avatar, workload bar and response time, under a strip of 3 queue figures |
| form | Inline editing in the detail rail: each property edits in place, with the saved state confirmed by a check that fades after 1.2 s |
| landing | A product capture of the three panes with real-looking avatars in the six hues, under a headline at `3xl` |

## Craft

- **Hashed hues:** avatars and owner chips take one of 6 hues by a stable hash of the name, at the lightness and chroma of the signature, so people stay recognizable across screens.
- **Unread:** weight 600 plus a 6 px `accent` dot at the leading edge, and the time in `accent-text`.
- **Avatar stacks:** overlapping by 8 px with a 2 px ring in the surface color around each avatar.
- **Soft chips:** status and assignment chips 24 px tall at `sm`, `radius-sm`, `*-soft` fill with the status text color.
- **Panes:** separated by 1 px `border`, the list pane on `surface`, the detail on `bg`; the selected list row on `accent-soft`.
- **Presence:** an 8 px dot at the avatar's bottom right, `success` for online, with a 2 px surface ring.
- **Typing:** three 4 px dots fading in sequence over 1.2 s in timelines that show activity; static under reduced motion.

## Hero moments

| Archetype | Hero moment |
| --- | --- |
| table | The queue header: open, waiting and overdue counts as three tabs with counts at `lg`, the overdue one in `danger` |
| board | Each card's 32 px colored avatar and owner stack, so a glance at the board shows who carries what |
| detail | The timeline: each event with its actor's avatar 24 px on a 1 px rail, internal notes on `warning-soft` |
| comparison | The avatar row: 64 px avatars in their hues with each person's key figure under the name |
| dashboard | Workload bars per person, 8 px tall, in each person's avatar hue, on a shared scale |
| form | The rail's saved check on each edited property, fading out over 1.2 s |
| landing | The three-pane capture with one conversation open and avatars in all 6 hues |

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
