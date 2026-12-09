# Studio

For media and premium products used in low light: streaming, music, photography, night reading.

| Axis | Position |
| --- | --- |
| theme | `dark` |
| density | `spacious` |
| typography | `serif-display` |
| depth | `borders` |
| expressiveness | `restrained` |

- **Best fit:** `creative`, `consumer`, `editorial`. Streaming and music apps, photo libraries, reading apps, premium memberships.
- **Avoid for:** `public-service`, `data-dense`, `health`.
- **Families:** Instrument Serif for titles from `xl` up, DM Sans for everything else.
- **Accent:** muted rose, hue 355, on play and primary actions.

## Signature

Titles in Instrument Serif over warm near-black (`bg` L 0.15, hue 30), separated only by 1 px hairlines. Names of works (albums, films, books) are italic; section titles are roman. Imagery runs full width.

## Build notes

- No shadows and no cards around media: artwork sits on `bg` with `radius-md` 6 px and its caption 12 px below.
- Rose appears on the play button, the primary action and focus; under 5% of the screen.
- Lists of tracks or chapters: `row-h` 56 px, index and duration in `tabular-nums` `text-muted`.
- Player bar fixed at the bottom, 72 px, on `surface` with a top `border`.
- Dark mode is the default; light mode keeps the hairlines and serif titles on warm white.

## Composition

| Archetype | Layout |
| --- | --- |
| navigation | A `sidebar` 256 px sidebar with library sections and a 72 px player bar fixed at the bottom; on mobile, bottom tabs above the player |
| table | A track list: 56 px rows with index, title, credit and duration, split by hairlines, no header fill |
| board | Shelves: rows of 1:1 artwork 200 px wide with titles under them, each shelf titled in Instrument Serif `2xl` |
| detail | A work page: artwork 280 px at the left, the title at `display` in Instrument Serif italic, a meta line, the play button, then the track list |
| comparison | Editions side by side in 280 px columns, artwork on top, spec rows split by hairlines |
| dashboard | A listening review: large serif figures in hairline-separated rows and a strip of 52 weekly cells |
| form | Settings as 64 px hairline rows: label and description at the left, the control at the right |
| landing | A full-width still with the title in Instrument Serif `display` over a bottom scrim, the play button and running time |

## Craft

- **Hairlines:** 1 px `border` between everything; no cards and no shadows around media.
- **Artwork:** `radius-md` 6 px, caption 12 px below in `text-muted`.
- **Play button:** a 56 px rose circle with a 20 px glyph that scales to 1.04 on hover over `duration-fast`.
- **Now playing:** the row's index turns into 3 rose bars 3 px wide moving between 4 and 12 px tall every 800 ms; static under reduced motion.
- **Scrubber:** a 4 px track that grows to 6 px on hover and shows a 12 px thumb.
- **Durations:** `tabular-nums` in `text-muted`, written `3:42`.
- **Ambient wash:** the page header takes a vertical wash 320 px tall from the artwork's hue mixed 20% into `bg`, passed in as `--art`.

## Hero moments

| Archetype | Hero moment |
| --- | --- |
| table | The now-playing row: rose bars and the title in `accent-text` |
| board | The first shelf's lead artwork at 2× size with its title in Instrument Serif italic at `xl` |
| detail | The 280 px artwork, the title at `display` in italic and the rose play button |
| comparison | The artworks at 240 px side by side with the edition names in italic at `xl` |
| dashboard | Hours listened at `display` in Instrument Serif over the 52-cell strip |
| form | A 72 px preview of the player bar that reflects each setting as it changes |
| landing | The full-width still with the serif title at `display` and the 56 px play button |

## Tokens

```json
{
  "id": "studio",
  "name": "Studio",
  "axes": {
    "theme": "dark",
    "density": "spacious",
    "typography": "serif-display",
    "depth": "borders",
    "expressiveness": "restrained"
  },
  "signature": "Instrument Serif titles, italic for works, on warm near-black with hairlines",
  "font": {
    "sans": "\"DM Sans\", system-ui, sans-serif",
    "display": "\"Instrument Serif\", ui-serif, Georgia, serif",
    "mono": "ui-monospace, SFMono-Regular, Menlo, monospace",
    "import": "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=DM+Sans:opsz,wght@9..40,400..600&display=swap"
  },
  "text": {
    "xs": {"size": 12, "line": 16, "tracking": 0.01, "weight": 500},
    "sm": {"size": 14, "line": 20, "tracking": 0, "weight": 400},
    "base": {"size": 16, "line": 24, "tracking": 0, "weight": 400},
    "lg": {"size": 18, "line": 26, "tracking": -0.01, "weight": 600},
    "xl": {"size": 24, "line": 30, "tracking": -0.005, "weight": 400, "family": "display"},
    "2xl": {"size": 30, "line": 36, "tracking": -0.01, "weight": 400, "family": "display"},
    "3xl": {"size": 38, "line": 44, "tracking": -0.01, "weight": 400, "family": "display"},
    "display": {"size": 52, "line": 56, "tracking": -0.0125, "weight": 400, "family": "display"}
  },
  "space": [0, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96],
  "density": {
    "control-h": 44,
    "control-px": 16,
    "row-h": 56,
    "gap-item": 12,
    "gap-group": 32,
    "gap-section": 64,
    "pad-card": 24,
    "pad-page": 40,
    "icon": 18,
    "sidebar": 256,
    "topbar": 64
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
        "bg": "oklch(0.985 0.002 30)",
        "surface": "oklch(1 0 30)",
        "surface-2": "oklch(0.965 0.004 30)",
        "overlay": "oklch(1 0 0)",
        "text": "oklch(0.21 0.012 30)",
        "text-muted": "oklch(0.48 0.012 30)",
        "text-subtle": "oklch(0.6 0.01 30)",
        "border": "oklch(0.21 0.012 30 / 0.12)",
        "border-strong": "oklch(0.6 0.01 30)",
        "accent": "oklch(0.5 0.12 355)",
        "accent-hover": "oklch(0.46 0.12 355)",
        "accent-soft": "oklch(0.95 0.023 355)",
        "accent-text": "oklch(0.5 0.12 355)",
        "on-accent": "oklch(1 0 0)",
        "focus": "oklch(0.5 0.12 355)",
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
        "2": "0 2px 4px oklch(0.25 0.02 30 / 0.06), 0 8px 16px -2px oklch(0.25 0.02 30 / 0.1)",
        "3": "0 4px 8px oklch(0.25 0.02 30 / 0.06), 0 20px 40px -8px oklch(0.25 0.02 30 / 0.18)"
      }
    },
    "dark": {
      "color": {
        "bg": "oklch(0.15 0.01 30)",
        "surface": "oklch(0.18 0.01 30)",
        "surface-2": "oklch(0.21 0.01 30)",
        "overlay": "oklch(0.23 0.01 30)",
        "text": "oklch(0.95 0.008 30)",
        "text-muted": "oklch(0.73 0.012 30)",
        "text-subtle": "oklch(0.6 0.012 30)",
        "border": "oklch(1 0 0 / 0.1)",
        "border-strong": "oklch(0.58 0.012 30)",
        "accent": "oklch(0.74 0.12 355)",
        "accent-hover": "oklch(0.78 0.12 355)",
        "accent-soft": "oklch(0.28 0.05 355)",
        "accent-text": "oklch(0.74 0.12 355)",
        "on-accent": "oklch(0.2 0.03 355)",
        "focus": "oklch(0.74 0.12 355)",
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
