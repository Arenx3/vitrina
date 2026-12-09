# Filter chips

- **Use:** narrow a list, a board or a dashboard by one facet in one click, with the count each choice leaves; and show the filters in force as tokens that each remove with one click.
- **Archetypes:** `table`, `board`, `dashboard`.
- **Not for:** facets with more than 8 values (use a select or a menu with search), or exclusive views of different content (use tabs).

## Anatomy

| Part | Size | Tokens |
| --- | --- | --- |
| Chip row | one line, wrapping; 8 px between chips; a `sm` label before the row when the facet is not obvious | `text-muted` label |
| Chip | 32 px tall, 12 px inline padding, `radius-md` (`radius-full` only when the recipe's `radius-sm` is 6 px or more); the name at `sm` and its count at `xs` `tabular-nums` | `surface`, 1 px `border-strong`, `text`, count `text-muted` |
| Pressed chip | a 12 px check before the name; background and border change | `accent-soft`, 1 px `accent`, `accent-text` for the name and the count |
| Applied token | 28 px tall, 4 px end padding, the facet and value at `sm` (`Source: Referral`) and a remove button | `surface-2`, `text` |
| Remove button | 24 × 24 px, 12 px cross icon | `text-muted`, `border` background on hover |
| Clear all | text button at `sm`, 24 px tall at least, after the last token | `accent-text` |

## States

- **Loading counts:** the chips stay usable; each count shows as a `surface-2` bar 16 px wide until it arrives.
- **Zero:** a value with a count of `0` keeps its chip with the count shown and `aria-disabled="true"`; it is not removed, so the row does not jump.
- **Error:** when the counts fail to load, the chips stay usable without them and one `xs` line after the row says so with a retry link; a filter that fails to apply keeps its chip unpressed and the list unchanged.
- **Empty:** when the applied filters leave nothing, the list shows the [empty illustration](empty-illustration.md) with `Clear filters` as its action.
- **Hover and focus:** the chip's background moves to `surface-2` on hover (pressed: `accent-soft` stays and the border thickens to 2 px through an inset shadow); focus shows the ring.

## Accessibility

- Toggle chips are `<button type="button" aria-pressed>` inside a `role="group"` with the facet as its label. Exclusive choices are radio buttons instead.
- The pressed state shows by the check icon and the fill together, never the fill alone.
- The remove button's label names what it removes: `Remove filter Source: Referral`.
- After removing a token, focus moves to the next token, or to the chip row when none is left.

## HTML

```html
<div class="filters">
  <div class="chips" role="group" aria-labelledby="chips-label">
    <span class="chips__label" id="chips-label">Stage</span>
    <button class="chip" type="button" aria-pressed="false">Screen <span class="chip__count">118</span></button>
    <button class="chip" type="button" aria-pressed="true"><svg class="chip__check" viewBox="0 0 12 12" aria-hidden="true"><path d="m2.5 6.5 2.5 2.5 4.5-5"/></svg>Interview <span class="chip__count">46</span></button>
    <button class="chip" type="button" aria-pressed="true"><svg class="chip__check" viewBox="0 0 12 12" aria-hidden="true"><path d="m2.5 6.5 2.5 2.5 4.5-5"/></svg>Final <span class="chip__count">14</span></button>
    <button class="chip" type="button" aria-pressed="false">Offer <span class="chip__count">6</span></button>
    <button class="chip" type="button" aria-pressed="false" aria-disabled="true">Withdrawn <span class="chip__count">0</span></button>
  </div>
  <ul class="applied" aria-label="Filters in force">
    <li class="applied__token">Source: Referral <button class="applied__remove" type="button" aria-label="Remove filter Source: Referral"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="m3 3 6 6M9 3 3 9"/></svg></button></li>
    <li class="applied__token">Location: Berlin or remote <button class="applied__remove" type="button" aria-label="Remove filter Location: Berlin or remote"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="m3 3 6 6M9 3 3 9"/></svg></button></li>
    <li><button class="applied__clear" type="button">Clear all</button></li>
  </ul>
</div>
```

## CSS

```css
.filters { display: grid; gap: var(--space-12); }
.chips { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-8); }
.chips__label { margin-inline-end: var(--space-4); font-size: var(--text-sm); line-height: var(--leading-sm); color: var(--color-text-muted); }
.chip { display: inline-flex; align-items: center; gap: var(--space-6); min-height: var(--space-32); padding: 0 var(--space-12); border: var(--border-width) solid var(--color-border-strong); border-radius: var(--radius-md); background: var(--color-surface); color: var(--color-text); font-size: var(--text-sm); line-height: var(--leading-sm); cursor: pointer; transition: background-color var(--duration-fast) var(--ease-out), border-color var(--duration-fast) var(--ease-out); }
.chip:hover { background: var(--color-surface-2); }
.chip__count { font-size: var(--text-xs); line-height: var(--leading-xs); font-variant-numeric: tabular-nums; color: var(--color-text-muted); }
.chip__check { width: var(--space-12); height: var(--space-12); fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
.chip[aria-pressed="true"] { border-color: var(--color-accent); background: var(--color-accent-soft); color: var(--color-accent-text); }
.chip[aria-pressed="true"]:hover { box-shadow: inset 0 0 0 1px var(--color-accent); }
.chip[aria-pressed="true"] .chip__count { color: var(--color-accent-text); }
.chip[aria-disabled="true"] { border-color: var(--color-border); color: var(--color-text-subtle); cursor: not-allowed; }
.chip[aria-disabled="true"] .chip__count { color: var(--color-text-subtle); }
.applied { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-8); margin: 0; padding: 0; list-style: none; }
.applied__token { display: inline-flex; align-items: center; gap: var(--space-4); min-height: 28px; padding: 0 var(--space-2) 0 var(--space-10); border-radius: var(--radius-md); background: var(--color-surface-2); font-size: var(--text-sm); line-height: var(--leading-sm); }
.applied__remove { display: inline-grid; place-items: center; width: var(--space-24); height: var(--space-24); padding: 0; border: 0; border-radius: var(--radius-sm); background: transparent; color: var(--color-text-muted); cursor: pointer; }
.applied__remove:hover { background: var(--color-border); color: var(--color-text); }
.applied__remove svg { width: var(--space-12); height: var(--space-12); fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; }
.applied__clear { min-height: var(--space-24); padding: 0 var(--space-4); border: 0; background: transparent; color: var(--color-accent-text); font-size: var(--text-sm); line-height: var(--leading-sm); text-decoration: underline; text-underline-offset: 0.2em; cursor: pointer; }
```
