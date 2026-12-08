# Motion

Motion explains a change: where something came from, what responded to the user, what is still working. Token names come from [tokens.md](tokens.md).

## Durations

| Change | Duration | Token |
| --- | --- | --- |
| color, background, border, opacity on hover and press | 100–150 ms | `duration-fast` |
| checkbox, switch, tooltip, small scale on press | 120–180 ms | `duration-fast` |
| dropdown, popover, accordion, tab indicator | 180–240 ms | `duration-base` |
| dialog, drawer, toast, page section entering | 240–320 ms | `duration-slow` |

- Nothing that answers a user action takes longer than 400 ms.
- Exits take 70–80% of the matching entrance.
- Larger travel takes longer: a full-height drawer may use up to 360 ms; a 4 px nudge stays under 150 ms.

## Easing

| Token | Curve | Used for |
| --- | --- | --- |
| `ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | anything entering or responding: menus opening, hover, press |
| `ease-in` | `cubic-bezier(0.5, 0, 0.75, 0)` | anything leaving the screen |
| `ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | things moving from one place on screen to another: reorder, tab indicator, panels resizing |

`linear` only for progress bars, spinners and continuous loops. The browser default `ease` is never used: pick one of the three.

## What may animate

- `transform` and `opacity` for movement, scale and appearance.
- `color`, `background-color`, `border-color`, `box-shadow`, `outline-color` for state changes.
- Never `width`, `height`, `top`, `left`, `margin` or `padding`. For an accordion, animate `grid-template-rows` from `0fr` to `1fr`, or `height` with `interpolate-size: allow-keywords` where supported, falling back to no animation.
- `transition: all` is never used; list the properties.

## Distances and scale

| Element | Enters from |
| --- | --- |
| dropdown, popover, tooltip | 4–8 px toward its trigger, opacity 0 → 1, scale 0.96–0.98 → 1 |
| toast | 8–16 px from its screen edge |
| dialog | scale 0.96–0.98 → 1 and opacity, no travel |
| drawer | its full width from its edge |
| list items appearing | 4–8 px upward, staggered 20–40 ms per item, at most 8 items staggered (later items appear with the 8th) |

Press feedback on buttons: scale 0.97–0.98 for `duration-fast`, only in `signature` and `bold` directions. Nothing scales from 0 or rotates as decoration.

## Loading

- Wait 150–300 ms before showing any loading indicator, so fast responses never flash one.
- Once shown, keep it at least 400 ms.
- Skeletons pulse opacity between 1 and 0.6 over 1.2–1.6 s, or carry a shimmer moving at constant speed over 1.2–1.6 s. One of the two per direction.
- A button that triggers work keeps its width and shows a spinner in place of, or next to, its label.

## Expressiveness

| Position | Motion budget |
| --- | --- |
| `restrained` | state changes and overlays only; no entrance animation for page content |
| `signature` | the above plus one choreographed moment tied to the signature element (a chart drawing in, a staggered list on first load) |
| `bold` | the above plus travel up to 16–24 px, staggered entrances on first load, and `linear()` spring curves with at most one overshoot of 2–6% |

## Reduced motion

Under `@media (prefers-reduced-motion: reduce)`:

- Remove travel, scale and stagger. Keep opacity fades, at `duration-fast` or less.
- Skeletons stop pulsing and stay static at the midpoint opacity.
- No autoplaying video, parallax or looping decoration.

Every preview includes this block.
