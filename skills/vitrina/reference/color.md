# Color

All colors are OKLCH: `oklch(L C H)` with lightness L from 0 to 1, chroma C from 0 to about 0.3, hue H in degrees. Equal steps of L look like equal steps of lightness, so contrast and hierarchy can be set by number instead of by eye. Role names come from [tokens.md](tokens.md).

## Hard rules

1. Every color is inside the sRGB gamut. Previews must look the same on ordinary screens. Use the table at the end for the maximum chroma per hue and lightness.
2. Text colors are opaque. Alpha is allowed for borders, overlays, shadows and hover fills, never for text, because its contrast would change with every background.
3. Dark mode is rebuilt from its own lightness map, never inverted from light.
4. Color is never the only signal. Status, selection and errors also carry an icon, a label or a shape change.
5. Brand colors from the brief keep their hue exactly. Lightness and chroma may change per role to meet contrast; the logo is never recolored.

## Lightness map

Neutral roles take one hue for the whole palette (the accent hue, or a chosen tint hue) and a low chroma.

| Role | Light: L | Dark: L |
| --- | --- | --- |
| `bg` | 0.96–1.00 | 0.13–0.20 |
| `surface` | 0.97–1.00, and within 0.03 of `bg` | `bg` + 0.02–0.05 |
| `surface-2` | 0.95–0.97 | `surface` + 0.02–0.04, at most 0.29 |
| `overlay` | 1.00 | `surface` + 0.04–0.06, at most 0.31 |
| `text` | 0.16–0.24 | 0.93–0.97 |
| `text-muted` | 0.42–0.52 | 0.70–0.78 |
| `text-subtle` | 0.56–0.62 | 0.58–0.64 |
| `border` | text color at 8–14% alpha, or L 0.88–0.92 | white at 8–12% alpha, or `bg` + 0.08–0.12 |
| `border-strong` | 0.55–0.62 | 0.56–0.64 |

These ranges were computed so that every role meets its minimum below on every surface in the same column. Moving a value outside its range means checking it again.

Chroma of neutral roles:

| Theme position | `bg` and surfaces | text roles |
| --- | --- | --- |
| `light-neutral` | 0–0.008 | 0–0.015 |
| `light-tinted` | 0.010–0.030, within gamut at that L | 0.010–0.025, same hue |
| `dark` | 0.004–0.020 | 0–0.015 |

Pure white text on pure black (`#fff` on `#000`) is used only when the recipe asks for it.

## Accent

| Property | Light mode | Dark mode |
| --- | --- | --- |
| `accent` L | 0.42–0.52 with a white `on-accent` | 0.70–0.80 with a dark `on-accent` |
| `on-accent` | L 0.99–1.00 | L 0.15–0.22, same hue, C ≤ 0.03 |
| `accent-hover` | `accent` L − 0.04 | `accent` L + 0.04 |
| `accent-soft` | L 0.93–0.96, chroma at most the gamut limit (about 0.02–0.05) | L 0.25–0.30, C 0.03–0.06 |
| `accent-text` | equal to `accent`; if it fails 4.5:1 on any surface it sits on (`accent-soft` is the usual one), lower L by 0.04–0.06 | equal to `accent`; if it fails 4.5:1 on `overlay` or `accent-soft`, raise L by 0.04–0.06 |
| `focus` | `accent`, or `accent-text` for light accents | `accent` |

**Light accents.** Amber, yellow, lime and cyan hues (60–220) cannot stay saturated at the lightness white text needs: at L 0.50 their gamut limit is 0.08–0.13 (see the table at the end). To use them at higher chroma:

- `accent` at L 0.78–0.90 in light mode and up to 0.88 in dark mode, with a dark `on-accent` (L ≤ 0.22) in both.
- A separate `accent-text` at L 0.42–0.50 in light mode. It also serves as `focus`, and as the fill of controls that show state by color alone (checkbox, radio, switch, progress), because the light `accent` does not reach 3:1 against light surfaces.

Accent chroma and share of the screen follow the expressiveness axis:

| Expressiveness | Accent chroma | Accent area on a screen | Accent hues |
| --- | --- | --- | --- |
| `restrained` | 0.08–0.15 | ≤ 5% | 1 |
| `signature` | 0.12–0.20 | 5–15% | 1 |
| `bold` | 0.16–0.26, within gamut | 15–40% | 1, plus 1 secondary hue with a stated role |

## Status colors

| Role | Hue | Light: L | Dark: L |
| --- | --- | --- | --- |
| `danger` | 20–30 | 0.45–0.53 | 0.70–0.78 |
| `warning` | 60–85 | 0.45–0.52 (reads as amber-brown, on purpose: bright amber fails as text) | 0.74–0.82 |
| `success` | 140–160 | 0.42–0.50 | 0.70–0.78 |
| `info` | 230–255 | 0.45–0.50 | 0.70–0.78 |
| `*-soft` | same hue | L 0.94–0.96, chroma at the gamut limit or below | L 0.25–0.30, C 0.03–0.06 |
| `on-danger` | | 0.99–1.00 | 0.15–0.22 |

If the accent hue is within 30° of `success` or `danger`, move the status hue to the far end of its range or change the accent; a green primary button next to a green success badge reads as the same thing.

## Contrast minimums

WCAG 2.2 ratios. The contrast script checks every pair, in both modes.

| Foreground | On | Minimum |
| --- | --- | --- |
| `text` | `bg`, `surface`, `surface-2`, `overlay`, `accent-soft` | 7:1 |
| `text-muted` | `bg`, `surface`, `surface-2`, `overlay` | 4.5:1 |
| `text-subtle` | `bg`, `surface`, `surface-2`, `overlay` | 3:1 |
| `accent-text` | `bg`, `surface`, `overlay`, `accent-soft` | 4.5:1 |
| `on-accent` | `accent`, `accent-hover` | 4.5:1 |
| `on-danger` | `danger` | 4.5:1 |
| `success`, `warning`, `danger`, `info` | `surface` and their own `*-soft` | 4.5:1 |
| `accent` | `bg`, `surface` | 3:1, except light accents, whose state controls use `accent-text` instead |
| `border-strong` | `surface`, `surface-2` | 3:1 |
| `focus` | `bg`, `surface`, `overlay` | 3:1 |

`border` has no minimum: it separates surfaces that are already distinguishable, and form controls use `border-strong`.

## Gradients

Only as a recipe's signature element, interpolated in OKLCH (`linear-gradient(in oklch, …)`), never behind body text and never on text.

- **Two stops:** within 40° of hue and at least 0.08 apart in L.
- **A gradient system,** where the gradient is the recipe's signature (Prism): up to 3 stops spanning at most 90° of hue with at most 50° between neighbours, kept to the chrome (headers, one hero panel, progress), with no stop in 250–330 unless the whole span stays within 40° ([anti-slop.md](anti-slop.md)).
- **Titles and tabs on a gradient** only when every stop is a tint or a deep surface (Text on color, below), as Prism's band is.

## Text on color

Text sits on a surface with C 0.06 or less (a neutral, or a tint such as `accent-soft`) or with L 0.40 or less (a deep surface). It never sits on a saturated mid-tone, L 0.50–0.90 with C above 0.10, whatever its contrast ratio: dark text on it looks muddy and white text on a wide field of it glares. The gate blocks it ([gate.md](gate.md), Text on loud color).

- **Full chroma** goes where there is no text: rules and segments 4 px thick or less, progress and meter fills, borders, hard shadows, chart marks, illustrations and image backdrops.
- **Controls and small marks** keep it: a button, a selected pill or tab, a tag, a sticker, anything under 4,000 px². Their label is `on-accent` or a status text color, and the pairs above hold it.
- **A wide surface in the brand hue,** such as a band, a card, a tile or a block behind a word, takes `accent-soft` with `text`, or a deep shade of the hue at L 0.36–0.40 with white text, declared as a recipe variable beside the tokens.

## Data visualization

| Palette | Rule |
| --- | --- |
| Categorical | up to 6 series; L within ±0.05 of each other, C 0.10–0.18, hues at least 40° apart; series 7+ grouped as "Other" in `text-subtle` |
| Sequential | one hue, L from 0.95 to 0.35 (light) or 0.30 to 0.85 (dark), at most 7 steps |
| Diverging | two hues at least 120° apart, neutral midpoint at the `surface-2` lightness |

Gridlines use `border`; axis labels use `text-muted` at the `xs` or `sm` step.

## Maximum chroma inside sRGB

Highest chroma that stays in gamut, by hue (rows) and lightness (columns). Stay at least 0.005 below it.

| Hue | L 0.25 | L 0.45 | L 0.55 | L 0.70 | L 0.80 | L 0.90 | L 0.95 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 25 red | 0.101 | 0.182 | 0.223 | 0.191 | 0.114 | 0.052 | 0.025 |
| 45 orange | 0.071 | 0.129 | 0.157 | 0.200 | 0.122 | 0.056 | 0.027 |
| 65 amber | 0.056 | 0.101 | 0.123 | 0.157 | 0.150 | 0.070 | 0.034 |
| 85 yellow | 0.051 | 0.092 | 0.113 | 0.143 | 0.164 | 0.108 | 0.053 |
| 120 lime | 0.059 | 0.107 | 0.131 | 0.166 | 0.190 | 0.214 | 0.171 |
| 150 green | 0.069 | 0.124 | 0.151 | 0.193 | 0.220 | 0.182 | 0.083 |
| 180 teal | 0.045 | 0.082 | 0.100 | 0.127 | 0.145 | 0.155 | 0.072 |
| 220 cyan-blue | 0.046 | 0.082 | 0.100 | 0.127 | 0.146 | 0.071 | 0.035 |
| 245 azure | 0.063 | 0.113 | 0.138 | 0.169 | 0.108 | 0.052 | 0.026 |
| 262 blue | 0.116 | 0.208 | 0.249 | 0.157 | 0.101 | 0.048 | 0.024 |
| 280 indigo | 0.151 | 0.272 | 0.255 | 0.160 | 0.103 | 0.049 | 0.024 |
| 300 violet | 0.133 | 0.240 | 0.294 | 0.186 | 0.119 | 0.057 | 0.028 |
| 330 magenta | 0.114 | 0.205 | 0.251 | 0.314 | 0.187 | 0.085 | 0.041 |
