# Layout and spacing

Token names come from [tokens.md](tokens.md).

## Spacing scale

`0, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96` px.

- Every margin, padding and gap is a value from the scale.
- 2, 6 and 10 are for the inside of components (badge padding, icon-to-label gaps, compact control padding). Gaps between components and sections are multiples of 4.
- Heights and widths of fixed elements (controls, rows, sidebars) come from the density table, not from the scale.

## Density

| Token | `compact` | `regular` | `spacious` |
| --- | --- | --- | --- |
| `control-h`: buttons, inputs, selects | 28–32 | 36–40 | 44–48 |
| `control-px`: horizontal padding in controls | 8–10 | 12–16 | 16–20 |
| `row-h`: table and list rows | 32–36 | 40–48 | 52–60 |
| `gap-item`: between related items | 4–8 | 8–12 | 12–16 |
| `gap-group`: between groups | 16–20 | 24 | 32–40 |
| `gap-section`: between sections | 24–32 | 40–48 | 64–80 |
| `pad-card`: inside cards and panels | 12–16 | 16–24 | 24–32 |
| `pad-page`: page gutter on desktop | 16–24 | 24–32 | 32–48 |
| `icon`: icon size next to `base` text | 14–16 | 16–18 | 18–20 |
| sidebar width | 200–232 | 232–256 | 256–288 |
| top bar height | 44–48 | 52–56 | 64–72 |

Checks:

- **Proximity.** `gap-group` ≥ 2 × `gap-item`, and `gap-section` ≥ 1.5 × `gap-group`. Space between groups is always larger than space inside them, so grouping is visible without lines.
- **One density per direction.** All the rows above come from the same column. Mixing a compact table with spacious cards on one screen is a bug, unless the recipe names it as its signature.
- **Icon and text.** Icons are vertically centered on the first line of their label, with a gap of 6–8 px. Icon stroke 1.5 px at 16–20 px, 1.25 px at 14 px, same icon set on the whole screen.

## Viewports and breakpoints

- Previews are captured at 1440 × 900 (desktop) and 390 × 844 (mobile); the desktop page is also measured for horizontal overflow at 768, 1024 and 1280 px, where a sidebar leaves the content the least room.
- Breakpoints: 640, 768, 1024, 1280 px, mobile first.
- Below 768 px, `pad-page` becomes 16 px and controls that are tapped often (primary buttons, list rows, tabs) reach at least 44 px in height, whatever the density. `tokens.css` and the block apply writes carry it as `@media (max-width: 767px) { :root { … } }` with only the tokens out of range: `control-h` and `row-h` under 44 px rise to 44 px, a `pad-page` over 16 px drops to 16 px. A control sized from `control-h` follows; one with a fixed height does not. Compact secondary actions in a row (an icon button, a small button) may stay smaller, at the 24 px floor below. The gate measures fields and solid primary buttons on the mobile capture (Small tap size).
- Every pointer target is at least 24 × 24 px with no overlap (WCAG 2.5.8).
- The content column beside a sidebar takes `min-width: 0` (`min-w-0`). A flex or grid item otherwise grows to its widest child, a board or a wide table, and the whole page scrolls sideways even though that child scrolls on its own.
- Viewport breakpoints lay out the page frame: the sidebar, the gutters, the navigation. A component inside the content column switches layout by its own width, with container queries (`container-type: inline-size`, `@container` in Tailwind): from 768 px the sidebar takes 200–288 px, so a row laid out at the 640 px breakpoint meets less room beside it than it had at 640 px without it.

## Containers

| Content | Width |
| --- | --- |
| running text | `max-width: 60ch`–`72ch` |
| forms | 480–640 px for a single column of fields |
| settings and detail pages | 720–960 px |
| tables and dashboards | fluid inside the shell, max 1440–1600 px |
| dialogs | 400–480 px (confirm), 560–640 px (form), 800–960 px (complex) |

## Navigation

- A top bar holds up to 5 top-level areas, beside the wordmark, a search field and up to 3 icon buttons. Past 5, the navigation becomes a sidebar at the density's `sidebar` width with one row per area; an overflow menu holds only secondary items, never an area. Each top-bar recipe gives its sidebar form at the end of its Composition `navigation` row, and the build task names it when the brief's `areas` count passes 5.
- The gate warns on a desktop top bar with more than 5 area links (Crowded top bar, [gate.md](gate.md)).

## Grid and alignment

- Desktop: 12 columns, gutter equal to `gap-group`. Mobile: 4 columns, 16 px gutter.
- Dashboard cards use `grid-template-columns: repeat(auto-fill, minmax(280px, 1fr))` or explicit spans of the 12 columns; card heights in a row are equal.
- Every content block on a screen starts on one of at most 3 vertical alignment lines: the page title's left edge, a column edge, or a sidebar edge. Count them on the desktop capture.
- Text inside controls, table cells and list rows shares one left edge per column; a cell with an icon does not push its text off that edge unless every cell in the column has the icon.
- Form labels sit above their field, with 6–8 px between label and field and `gap-group` between fields.
- Numeric columns align right; actions in rows align right; primary page actions sit at the top right of the content, level with the page title.

## Responsive structure

The mobile layout changes structure instead of shrinking:

| Desktop | Mobile |
| --- | --- |
| sidebar navigation | bottom tab bar for up to 5 destinations, otherwise a drawer behind a menu button |
| table with ≤ 5 columns | one card per row: the primary column as title, 2–3 key fields below |
| table with > 5 columns, or a comparison | horizontal scroll with the first column sticky |
| side-by-side panels | stacked, primary panel first |
| row actions on hover | always visible, or in a menu on each row |

Nothing on mobile depends on hover.

Fields a person types in (text inputs, native selects, textareas) set their text at 16 px or more on phones, whatever the body size: Safari on an iPhone zooms the page into a smaller field when it gets focus, and leaves it zoomed. Keep the direction's size from 768 px up.

## Scrolling

- Table headers stick when the table can exceed the viewport height. The top bar sticks on mobile.
- Scroll containers inside the page are the exception: at most one per screen besides the page itself.
- Long lists show their total count and keep the user's position when they come back.
