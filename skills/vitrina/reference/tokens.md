# Tokens

Every direction is one `tokens.json`. Previews read it through CSS custom properties; the quality gate and `apply` read the JSON directly. Use these names and units everywhere so recipes, scripts and exports stay interchangeable.

## Units

| Kind | Unit in JSON | Example |
| --- | --- | --- |
| sizes, spacing, radius, line height | px, as a number | `14` |
| tracking | em, as a number | `-0.01` |
| weight | number 100–900 | `600` |
| color | `oklch(L C H)` or `oklch(L C H / a)` string, L in 0–1 | `"oklch(0.55 0.19 262)"` |
| duration | ms, as a number | `200` |
| easing | `cubic-bezier()` string | `"cubic-bezier(0.22, 1, 0.36, 1)"` |

## Axis ids

| Axis | Ids |
| --- | --- |
| theme | `light-neutral` · `light-tinted` · `dark` |
| density | `compact` · `regular` · `spacious` |
| typography | `single-sans` · `sans-accent` · `serif-display` |
| depth | `borders` · `one-shadow` · `layered` |
| expressiveness | `restrained` · `signature` · `bold` |

`theme` names the mode the direction is designed around and shown in first. Every direction still defines both `light` and `dark` modes.

## Shape of `tokens.json`

```json
{
  "id": "example",
  "name": "Example",
  "axes": {
    "theme": "light-neutral",
    "density": "compact",
    "typography": "sans-accent",
    "depth": "borders",
    "expressiveness": "restrained"
  },
  "signature": "Every figure set in mono with tabular numerals, aligned right",
  "font": {
    "sans": "\"IBM Plex Sans\", system-ui, sans-serif",
    "display": null,
    "mono": "\"IBM Plex Mono\", ui-monospace, monospace",
    "import": "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap"
  },
  "text": {
    "xs":   { "size": 11, "line": 16, "tracking": 0.02,  "weight": 500 },
    "sm":   { "size": 12, "line": 16, "tracking": 0.01,  "weight": 400 },
    "base": { "size": 13, "line": 20, "tracking": 0,     "weight": 400 },
    "lg":   { "size": 15, "line": 20, "tracking": 0,     "weight": 600 },
    "xl":   { "size": 18, "line": 24, "tracking": -0.01, "weight": 600 },
    "2xl":  { "size": 22, "line": 28, "tracking": -0.01, "weight": 600 },
    "3xl":  { "size": 28, "line": 34, "tracking": -0.02, "weight": 600 }
  },
  "space": [0, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96],
  "density": {
    "control-h": 32, "control-px": 10, "row-h": 36,
    "gap-item": 8, "gap-group": 16, "gap-section": 32,
    "pad-card": 16, "pad-page": 24, "icon": 16,
    "sidebar": 224, "topbar": 48
  },
  "radius": { "sm": 2, "md": 4, "lg": 6, "full": 9999 },
  "border-width": 1,
  "motion": {
    "fast": 120, "base": 200, "slow": 280,
    "ease-out": "cubic-bezier(0.22, 1, 0.36, 1)",
    "ease-in": "cubic-bezier(0.5, 0, 0.75, 0)",
    "ease-in-out": "cubic-bezier(0.65, 0, 0.35, 1)"
  },
  "modes": {
    "light": { "color": { "bg": "oklch(0.985 0.002 250)", "...": "every role below" }, "shadow": { "1": "none", "2": "...", "3": "..." } },
    "dark":  { "color": { "bg": "oklch(0.17 0.006 250)",  "...": "every role below" }, "shadow": { "1": "none", "2": "...", "3": "..." } }
  }
}
```

- `text` may add a `display` step for directions that use one.
- A text step set in another family names it: `"family": "display"` or `"family": "mono"`. Without it, the step uses `font.sans`.
- `font.display` is `null` when the direction has no display face. `font.mono` is a system stack, loaded from nowhere, when mono appears only in code.
- `motion` may add `ease-spring`, a CSS `linear()` curve, in `bold` directions.
- `border-width` is 1 unless the recipe's signature is a heavy line.

The recipes in [directions.md](directions.md) are complete examples.

## Color roles

Each mode defines all of them. Contrast minimums are in [color.md](color.md).

| Role | Used for |
| --- | --- |
| `bg` | page background |
| `surface` | cards, panels, table body |
| `surface-2` | nested areas, table header, hover fill on neutral controls |
| `overlay` | menus, popovers, dialogs |
| `text` | primary text and icons |
| `text-muted` | secondary text: descriptions, metadata, column headers |
| `text-subtle` | disabled text, placeholders whose meaning is also in a visible label, decorative icons |
| `border` | dividers and surface edges |
| `border-strong` | boundaries of form controls |
| `accent` | primary buttons, selected controls, progress |
| `accent-hover` | hover fill of `accent` |
| `accent-soft` | background of selected rows, active nav items, soft badges |
| `accent-text` | links and accent-colored text on `bg` and `surface` |
| `on-accent` | text and icons on `accent` |
| `focus` | focus ring |
| `success`, `warning`, `danger`, `info` | status text and icons |
| `success-soft`, `warning-soft`, `danger-soft`, `info-soft` | status backgrounds |
| `on-danger` | text on a solid `danger` button |

## CSS custom properties

Each direction's `tokens.css`, written by `node scripts/tokens-css.mjs <tokens.json> --write`, declares every token on `:root` (light) and `[data-theme="dark"]` (dark), then the phone values of `control-h`, `row-h` and `pad-page` below 768 px when the density leaves them out of range ([layout.md](layout.md)). Previews link it first and then use only these variables:

| Token | Property |
| --- | --- |
| `font.sans` | `--font-sans` (also `--font-display`, `--font-mono`) |
| `text.<step>` | `--text-<step>`, `--leading-<step>`, `--tracking-<step>`, `--weight-<step>`, and `--family-<step>` when the step names a family |
| `border-width` | `--border-width` |
| `space` entry `n` | `--space-<n>`, named by its px value: `--space-12: 12px` |
| `density.<key>` | `--<key>`: `--control-h`, `--gap-group`, `--pad-card` |
| `radius.<key>` | `--radius-<key>` |
| `motion.<key>` | `--duration-<key>` for numbers, `--<key>` for curves: `--ease-out` |
| `modes.*.color.<role>` | `--color-<role>` |
| `modes.*.shadow.<level>` | `--shadow-<level>` |

Check: outside the `:root` and `[data-theme="dark"]` blocks, a preview's CSS contains no raw color and no raw duration. Spacing, type, radius, border, outline and shadow properties take their sizes from the variables; the only px literals there are 0 and ±1 or ±2 px (hairlines, focus ring width and offset). Layout sizes that are not tokens, such as `minmax(280px, 1fr)`, `max-width` and media query breakpoints, stay in px. `node scripts/slop-check.mjs` reports the rest as Hard-coded values.
