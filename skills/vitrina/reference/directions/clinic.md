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

## Composition

| Archetype | Layout |
| --- | --- |
| navigation | A `topbar` 64 px top bar with the service name at the left and "Help" as a word at the right, a one-level breadcrumb under it, no sidebar; on mobile a "Menu" button labelled in words. Sidebar form, past 5 areas: a `sidebar` 272 px on `surface` with the service name on top and areas as 48 px rows labelled in words, the current one on `accent-soft` behind a 4 px `accent` left rule; the breadcrumb and "Help" stay in a 56 px bar above the content |
| table | Rows 52 px high on desktop with one action link per row ("View appointment"); below 640 px each row becomes a summary card with the same link |
| board | No columns: statuses stack as sections with headings and counts ("Needs your action (2)", "In progress", "Done"), the section that needs the person first |
| detail | One 720 px column: a status panel on top, then summary lists of label (240 px), value and a "Change" link per row |
| comparison | Options as cards in a 2-column grid, each with a plain summary, 3 key facts as a list and a "Choose this" button |
| dashboard | "What you need to do" first, 1–3 task cards with deadlines, then the status of recent requests; a chart only when a number answers a question |
| form | One question per page in a 560 px column: back link at the top left, "Step 2 of 4", the question as the page title, one Continue button |
| landing | A start page: the title at `2xl`, 3 bullets of what to have ready, and a 48 px "Start now" button with the time it takes beside it |

## Craft

- **Controls:** 48 px tall, inputs with 2 px `border-strong` borders, 8 px or more between targets.
- **Focus:** a 3 px `focus` outline with a 2 px offset, and the input border turns to `text`.
- **Errors:** an error summary at the top links to each field; the field takes a 2 px `danger` border and its message at `sm` weight 600 above it, with an icon.
- **Reading:** body at `base`, nothing under 14 px anywhere, lines at most 66ch, line height 1.6.
- **Status tags:** `sm` weight 600 on `*-soft` fills with `radius-sm`, always a word, never a dot alone.
- **Progress:** "Step 2 of 4" at `sm` over a 4 px bar in `accent`, on every step.
- **Confirmation:** a `success-soft` panel with a 32 px check and the reference number at `xl` weight 700 in `tabular-nums`.
- **Motion:** only state feedback, 150 ms or less, none under reduced motion.

## Hero moments

| Archetype | Hero moment |
| --- | --- |
| table | The "Needs your action" count at `2xl` weight 700 with the nearest due date beside it |
| board | Each section heading carries its count and the oldest item's age in words ("oldest: 3 days") |
| detail | The status panel: the current status at `xl` weight 700, what happens next in 1 sentence, and its date |
| comparison | One card tagged "Best match for you" with a 1-sentence reason taken from the person's answers |
| dashboard | The next-step card: 1 task, its deadline and a 48 px button that starts it |
| form | The step header: "Step 2 of 4", the 4 px bar and the question as a title at `2xl` |
| landing | The 48 px start button with "Takes about 10 minutes" beside it |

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
