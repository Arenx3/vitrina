# Empty illustration

- **Use:** the empty state of a list, a board column, a search or a first run: a small drawing of what will fill the space, one heading that names what is missing, one sentence on how it fills, and the one action that fills it.
- **Archetypes:** every archetype; it is the `empty` variant of each screen.
- **Not for:** errors (an error says what failed and offers a retry, with the danger icon and no drawing), or a whole page in a first run with several steps (use a checklist).

## Anatomy

| Part | Size | Tokens |
| --- | --- | --- |
| Layout | the drawing and the text side by side, 24 px apart, aligned to the start; stacked under 600 px with the drawing on top; 32–48 px padding | `surface`, `border`, `radius-lg` |
| Drawing | 160 × 120 px inline SVG, every shape filled and stroked through classes; strokes 1.5 units; corners from `--radius-md` through the CSS `rx` property | `surface` sheets, `surface-2` panels, `border-strong` outlines and lines, `accent` for the one shape that marks the action |
| Accent share | one shape in `accent` and its mark in `on-accent`, under 15% of the drawing's area | `accent`, `on-accent` |
| Heading | `lg` weight `lg`, names the missing thing: `No candidates in Offer yet` | `text` |
| Sentence | `sm`, at most 48 characters a line and 2 lines, says how the space fills | `text-muted` |
| Action | one button, `control-h` tall; a second action only as a text link | `accent`, `on-accent` |

## Drawing by archetype

Draw the record the screen holds, never a generic box, cloud or mascot:

- **table and board:** two stacked record sheets with an avatar and two lines each, and an `accent` badge with a plus.
- **detail:** one sheet with a header bar and three label and value rows, one row outlined with a dashed `border-strong` as the missing part.
- **dashboard:** a sheet with three bars of a chart in `surface-2` and the last bar outlined, plus the `accent` badge.
- **search with no results:** a sheet with lines and a 24-unit lens in `border-strong` over it; no `accent` shape, since nothing can be added.

## States

- **First run:** the action creates the first record (`Add candidate`).
- **Filtered to nothing:** the heading names the filters (`No candidates match Interview and Referral`) and the action clears them.
- **Done:** when empty is good news (`All reviews submitted`), the drawing drops the plus and the badge shows a check; the action goes to the next task.

## Accessibility

- The SVG is decoration: `aria-hidden="true"` and no `<title>`; the heading and the sentence carry the meaning.
- The heading level follows the page outline (an `h2` in a screen, an `h3` inside a section).
- The drawing's shapes switch with the mode because their colors come from the classes; check it in dark, where `surface` sheets sit on `surface-2`.

## HTML

```html
<section class="empty" aria-labelledby="empty-title">
  <svg class="empty__art" viewBox="0 0 160 120" aria-hidden="true">
    <rect class="empty__panel" x="40" y="12" width="96" height="70"/>
    <rect class="empty__sheet" x="20" y="30" width="104" height="78"/>
    <circle class="empty__avatar" cx="42" cy="54" r="9"/>
    <rect class="empty__line" x="58" y="46" width="48" height="6"/>
    <rect class="empty__line is-short" x="58" y="58" width="30" height="6"/>
    <rect class="empty__line" x="32" y="78" width="78" height="6"/>
    <rect class="empty__line is-short" x="32" y="90" width="52" height="6"/>
    <circle class="empty__badge" cx="128" cy="30" r="15"/>
    <path class="empty__mark" d="M128 23v14M121 30h14"/>
  </svg>
  <div class="empty__body">
    <h2 class="empty__title" id="empty-title">No candidates in Offer yet</h2>
    <p class="empty__text">Move a finalist here from Final, or send an offer from their profile.</p>
    <div class="empty__actions">
      <button class="empty__action" type="button">Review finalists</button>
      <a class="empty__link" href="#offer-templates">Offer templates</a>
    </div>
  </div>
</section>
```

## CSS

```css
.empty { display: grid; grid-template-columns: 160px minmax(0, 1fr); align-items: center; gap: var(--space-24); padding: var(--space-40); border: var(--border-width) solid var(--color-border); border-radius: var(--radius-lg); background: var(--color-surface); }
.empty__art { display: block; width: 160px; height: 120px; }
.empty__art rect { rx: var(--radius-md); }
.empty__art .empty__line { rx: var(--radius-sm); }
.empty__panel { fill: var(--color-surface-2); stroke: var(--color-border); stroke-width: 1.5; }
.empty__sheet { fill: var(--color-surface); stroke: var(--color-border-strong); stroke-width: 1.5; }
.empty__avatar { fill: var(--color-surface-2); stroke: var(--color-border-strong); stroke-width: 1.5; }
.empty__line { fill: var(--color-surface-2); }
.empty__line.is-short { fill: var(--color-border); }
.empty__badge { fill: var(--color-accent); }
.empty__mark { fill: none; stroke: var(--color-on-accent); stroke-width: 2.5; stroke-linecap: round; }
.empty__body { display: grid; justify-items: start; gap: var(--space-8); }
.empty__title { font-size: var(--text-lg); line-height: var(--leading-lg); letter-spacing: var(--tracking-lg); font-weight: var(--weight-lg); }
.empty__text { max-width: 48ch; font-size: var(--text-sm); line-height: var(--leading-sm); color: var(--color-text-muted); }
.empty__actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-8) var(--space-16); margin-top: var(--space-8); }
.empty__action { min-height: var(--control-h); padding: 0 var(--control-px); border: 0; border-radius: var(--radius-md); background: var(--color-accent); color: var(--color-on-accent); font-size: var(--text-sm); line-height: var(--leading-sm); font-weight: var(--weight-lg); cursor: pointer; transition: background-color var(--duration-fast) var(--ease-out); }
.empty__action:hover { background: var(--color-accent-hover); }
.empty__link { display: inline-flex; align-items: center; min-height: var(--space-24); color: var(--color-accent-text); font-size: var(--text-sm); line-height: var(--leading-sm); }
@media (max-width: 599px) {
  .empty { grid-template-columns: minmax(0, 1fr); padding: var(--space-32) var(--space-24); }
}
```
