# Marquee

For products that sell an experience: events, ticketing, hospitality, entertainment.

| Axis | Position |
| --- | --- |
| theme | `dark` |
| density | `regular` |
| typography | `serif-display` |
| depth | `layered` |
| expressiveness | `bold` |

- **Best fit:** `consumer`, `marketing`, `ecommerce`. Ticketing, venues, restaurants and hotels, festivals, cinemas.
- **Avoid for:** `public-service`, `data-dense`, `devtools`, `health`.
- **Families:** Young Serif for titles from `xl` up, Onest for everything else.
- **Accent:** gold, hue 88, a light accent with dark text on primary actions and chosen seats; ticket stubs take its tint, `accent-soft`.

## Signature

Ticket-style cards (a 12 px circular notch cut from both sides at the stub, `radius-lg` 16 px) carry the date on a stub in `accent-soft` behind a 1 px dashed gold perforation; gold fills the primary action, with dark text, under Young Serif headlines on plum-black (`bg` hue 290). Posters and photos at 2:3.

## Build notes

- Layered: cards on `surface` with the top highlight; hovered and selected cards rise to `overlay` lightness.
- Dates read as a block: day number at `2xl` in Young Serif, month and weekday at `xs` uppercase.
- Prices and seat counts in `tabular-nums`; sold-out items keep their layout with `text-subtle` and a label.
- Gold covers 5–15% of the screen: buy buttons, chosen seats, capacity bars, perforations and the recommended tier's frame; no text sits on a gold surface wider than a button. Elsewhere emphasis comes from the serif and the tinted stubs.
- Motion: staggered card entrances on first load (30 ms per card, at most 8), `ease-spring` on the buy button.

## Composition

| Archetype | Layout |
| --- | --- |
| navigation | A `topbar` 56 px top bar on `surface` with the city and date picker in the middle and tickets at the right; no sidebar. Sidebar form, past 5 areas: a `sidebar` 248 px on `surface` with the city and date picker on top, areas as 40 px rows, the current one on `accent-soft` with a 1 px dashed gold rule under it, and tickets at its foot |
| table | A programme: days as groups led by a date block, events as 72 px rows with time, title in Young Serif `lg`, venue, price and a gold "Tickets" button |
| board | A poster wall: 2:3 posters in 4 columns on aligned rows, the title and date under each |
| detail | The poster as a full-bleed backdrop behind a scrim, the title at `display`, and a 360 px ticket card sticky at the right |
| comparison | Ticket tiers as ticket cards 280 px wide side by side, the recommended tier framed by a 2 px gold border |
| dashboard | For organizers: the next show on top, then each show as a 64 px ticket-stub row with a capacity bar and sales in mono |
| form | Seat selection: the seat map at the left, the 360 px ticket summary card at the right with the gold buy button |
| landing | The headline event as a full-bleed poster: title at `display`, the date block and a gold call to action |

## Craft

- **Ticket cut:** 12 px circular notches on both sides at the stub (`mask` with radial gradients) and a 1 px dashed perforation in `accent` between the stub, on `accent-soft`, and the body, on `surface`.
- **Date block:** day number at `2xl` in Young Serif, month and weekday at `xs` uppercase with tracking 0.08 em.
- **Scrims:** a gradient from transparent to `bg` over the bottom 40% of every poster that carries text.
- **Poster hover:** the card rises 4 px and its image scales to 1.03 over `duration-base`.
- **Entrances:** cards stagger in 30 ms apart, at most 8, on first load only.
- **Buy press:** the gold button scales to 0.97 with `ease-spring`.
- **Sold out:** poster at `saturate(0.2)`, text in `text-subtle`, a "Sold out" label in place of the price; the layout keeps its size.
- **Countdowns:** "Starts in 2d 4h" in `tabular-nums` on events less than 7 days away.

## Hero moments

| Archetype | Hero moment |
| --- | --- |
| table | Tonight's first event as a wide row with its 2:3 poster at 160 px |
| board | The headliner's poster spanning 2 columns and 2 rows |
| detail | The ticket card: notches, the price at `2xl`, seats left and the gold buy button |
| comparison | The recommended tier raised 8 px above the others in its 2 px gold frame |
| dashboard | The next show: its poster, a 12 px gold capacity bar and sold over total in mono |
| form | The seat map with chosen seats in gold and the total at `2xl` updating in the ticket card |
| landing | The full-bleed poster with the title at `display` and the date block |

## Tokens

```json
{
  "id": "marquee",
  "name": "Marquee",
  "axes": {
    "theme": "dark",
    "density": "regular",
    "typography": "serif-display",
    "depth": "layered",
    "expressiveness": "bold"
  },
  "signature": "Ticket cards with gold-tinted stubs and gold buy buttons under Young Serif headlines on plum-black",
  "font": {
    "sans": "\"Onest\", system-ui, sans-serif",
    "display": "\"Young Serif\", ui-serif, Georgia, serif",
    "mono": "ui-monospace, SFMono-Regular, Menlo, monospace",
    "import": "https://fonts.googleapis.com/css2?family=Young+Serif&family=Onest:wght@400..600&display=swap"
  },
  "text": {
    "xs": {"size": 12, "line": 16, "tracking": 0.01, "weight": 500},
    "sm": {"size": 13, "line": 20, "tracking": 0, "weight": 400},
    "base": {"size": 14, "line": 20, "tracking": 0, "weight": 400},
    "lg": {"size": 16, "line": 24, "tracking": 0, "weight": 600},
    "xl": {"size": 20, "line": 26, "tracking": -0.005, "weight": 400, "family": "display"},
    "2xl": {"size": 26, "line": 32, "tracking": -0.01, "weight": 400, "family": "display"},
    "3xl": {"size": 34, "line": 40, "tracking": -0.01, "weight": 400, "family": "display"},
    "display": {"size": 44, "line": 48, "tracking": -0.0125, "weight": 400, "family": "display"}
  },
  "space": [0, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96],
  "density": {
    "control-h": 40,
    "control-px": 16,
    "row-h": 48,
    "gap-item": 8,
    "gap-group": 24,
    "gap-section": 48,
    "pad-card": 20,
    "pad-page": 32,
    "icon": 18,
    "sidebar": 248,
    "topbar": 56
  },
  "radius": {"sm": 6, "md": 10, "lg": 16, "full": 9999},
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
        "bg": "oklch(0.985 0.003 290)",
        "surface": "oklch(1 0 290)",
        "surface-2": "oklch(0.965 0.004 290)",
        "overlay": "oklch(1 0 0)",
        "text": "oklch(0.21 0.012 290)",
        "text-muted": "oklch(0.48 0.012 290)",
        "text-subtle": "oklch(0.6 0.01 290)",
        "border": "oklch(0.21 0.012 290 / 0.12)",
        "border-strong": "oklch(0.6 0.01 290)",
        "accent": "oklch(0.84 0.16 88)",
        "accent-hover": "oklch(0.8 0.159 88)",
        "accent-soft": "oklch(0.95 0.05 88)",
        "accent-text": "oklch(0.46 0.089 88)",
        "on-accent": "oklch(0.2 0.03 88)",
        "focus": "oklch(0.46 0.089 88)",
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
        "1": "0 1px 2px oklch(0.25 0.02 290 / 0.06), 0 2px 4px oklch(0.25 0.02 290 / 0.04)",
        "2": "0 2px 4px oklch(0.25 0.02 290 / 0.06), 0 8px 16px -2px oklch(0.25 0.02 290 / 0.1)",
        "3": "0 4px 8px oklch(0.25 0.02 290 / 0.06), 0 20px 40px -8px oklch(0.25 0.02 290 / 0.18)"
      }
    },
    "dark": {
      "color": {
        "bg": "oklch(0.16 0.016 290)",
        "surface": "oklch(0.19 0.016 290)",
        "surface-2": "oklch(0.22 0.016 290)",
        "overlay": "oklch(0.24 0.016 290)",
        "text": "oklch(0.95 0.008 290)",
        "text-muted": "oklch(0.73 0.012 290)",
        "text-subtle": "oklch(0.6 0.012 290)",
        "border": "oklch(1 0 0 / 0.1)",
        "border-strong": "oklch(0.58 0.012 290)",
        "accent": "oklch(0.82 0.16 88)",
        "accent-hover": "oklch(0.86 0.16 88)",
        "accent-soft": "oklch(0.28 0.05 88)",
        "accent-text": "oklch(0.82 0.16 88)",
        "on-accent": "oklch(0.2 0.03 88)",
        "focus": "oklch(0.82 0.16 88)",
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
        "1": "inset 0 1px 0 oklch(1 0 0 / 0.05)",
        "2": "0 2px 4px oklch(0 0 0 / 0.3), 0 8px 16px -2px oklch(0 0 0 / 0.5)",
        "3": "0 4px 8px oklch(0 0 0 / 0.3), 0 20px 40px -8px oklch(0 0 0 / 0.6)"
      }
    }
  }
}
```
