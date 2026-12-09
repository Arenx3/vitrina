# States

A preview without states is a screenshot, not a design. Every interactive element implements the component states below, and every key screen ships four variants: default, loading, empty and error. Token names come from [tokens.md](tokens.md); timings come from [motion.md](motion.md).

## Component states

Values for light mode. In dark mode, lightness shifts go the other way (+ instead of −).

| State | Selector | Neutral control (secondary button, menu item, row) | Primary button | Text input |
| --- | --- | --- | --- | --- |
| rest | | transparent or `surface` fill | `accent` fill, `on-accent` label | `surface` fill, `border-strong` |
| hover | `:hover` inside `@media (hover: hover) and (pointer: fine)` | `surface-2` fill | `accent-hover` | border L − 0.08 |
| active | `:active` | `surface-2` with L − 0.03 more | `accent` L − 0.08 | — |
| focus | `:focus-visible` | focus ring | focus ring | `focus` border + focus ring at offset −1 px |
| selected | `[aria-selected="true"]`, `[aria-current]`, `:checked` | `accent-soft` fill, `accent-text` or `text` label | — | — |
| disabled | `:disabled`, `[aria-disabled="true"]` | opacity 0.4–0.5, no hover, `cursor: not-allowed` | same | same, value stays legible |
| invalid | `[aria-invalid="true"]` | — | — | `danger` border, message below |
| read-only | `[readonly]` | — | — | `surface-2` fill, `border`, text stays `text` |
| busy | `[aria-busy="true"]` | spinner 14–16 px, width unchanged | same | — |

Rules:

- **Focus ring**: `outline: 2px solid var(--color-focus); outline-offset: 2px`. Inside scroll containers and table cells, use `outline-offset: -2px` so the ring is not clipped. Never remove the outline without this replacement; never style `:focus` alone, because mouse users would see rings on click.
- **Selected** is shown by fill or by an indicator of 2–3 px on the leading edge, plus `aria-selected`, `aria-current` or `aria-pressed`. Never by color of the label alone.
- **Hover** never reveals the only way to do something; on touch screens that path would not exist.
- **Cursor**: `pointer` on links, buttons and clickable rows; `text` on inputs; `not-allowed` on disabled controls; `default` everywhere else.
- **Links** in running text are underlined (1 px, `text-underline-offset: 2–3px`). Links in navigation and tables may drop the underline at rest and show it on hover.
- **Transitions**: color and fill changes at `duration-fast` with `ease-out`. Focus rings appear instantly.

## Form fields

- A visible label above every field. Placeholders show format examples (`DD/MM/YYYY`, `name@company.com`), never the label.
- Required or optional: mark whichever is rarer on the form, in words ("optional"), not with color.
- Error message: 4–6 px below the field, `sm` step, `danger` color, with a 14–16 px icon. Connected with `aria-describedby`.
- Validate on blur or on submit, never on every keystroke while the user is still typing a field for the first time.
- After a failed submit, move focus to the first invalid field and keep everything the user typed.

## Screen variants

Each key screen has four variants with the same shell (navigation, page title, toolbars) and only the data region changing.

### Loading

- Skeleton blocks occupy exactly where content will appear; each block is within ±4 px of the height of what replaces it, so nothing shifts when data arrives.
- Only data loads. Page titles, column headers, labels and navigation render as real text.
- Text bars: height 0.6–0.75 × the font size, `radius-sm`, widths varying between 40% and 90% (the last line of a paragraph 40–60%). Never a stack of identical full-width bars.
- Fill: `surface-2` on `surface`, `border` color on `surface-2`.
- `aria-busy="true"` on the region and a visually hidden "Loading …" label in the project's language.

### Empty

Pick the case that matches the data:

| Case | Title says | Action |
| --- | --- | --- |
| first use: nothing created yet | what will live here | the primary create action |
| no results: filters or search hide everything | that nothing matches, naming the query or filter | clear filters, or edit the query |
| done: everything handled (inbox zero) | that the list is clear | none, or a link to what comes next |

- Layout: icon 24–40 px in `text-subtle` or an illustration at most 120 px tall, title at `lg`, one or two lines of `text-muted` body with `max-width: 40ch`–`48ch`, then the action. Centered inside the data region, the only centered block on the screen; or, with an illustration in a region wider than 600 px, the drawing beside the text and both aligned to the start, as the [empty illustration](patterns/empty-illustration.md) pattern lays it out.
- Toolbars and search fields stay visible so the user can change what produced the empty state.
- Copy comes from the project's strings when they exist.

### Error

- Scope the error to the region that failed; the rest of the screen keeps working.
- Title names what failed ("Invoices could not be loaded"), the body says what the user can do, and a retry action is always present when retrying can help.
- No "Oops", no exclamation marks, no blame. A technical code may follow in `text-muted` for support.
- Errors stay until resolved or dismissed; they never auto-dismiss.
- Same layout as the empty state, with the `danger` color on the icon only.

### Feedback after actions

- Success: inline confirmation next to what changed, or a toast. Toasts last 4–6 s, pause on hover and focus, use `role="status"`, and sit bottom-right on desktop and bottom-center on mobile, 360–420 px wide.
- Destructive actions that can be reversed show an undo toast for 6–8 s instead of a confirmation dialog. Irreversible ones use a dialog that names the object ("Delete invoice INV-2041?") and focuses the cancel button.

## Keyboard

- Tab order follows the visual order. No positive `tabindex`.
- Every action reachable with the mouse is reachable with the keyboard.
- `Esc` closes the topmost overlay and returns focus to the element that opened it.
- Dialogs trap focus while open and focus their first field, or the safe action in confirmations.
- Menus, listboxes and tabs move with the arrow keys; `Enter` and `Space` activate.
- App shells start with a "skip to content" link that becomes visible on focus.
