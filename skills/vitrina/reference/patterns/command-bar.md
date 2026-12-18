# Command bar

- **Use:** one field that finds any record and runs any action from the keyboard: open a candidate, move them to a stage, schedule an interview. A trigger in the top bar opens it; on a landing page it stands as the product's own demo, open and showing real results.
- **Archetypes:** `landing`, `table`, `dashboard`.
- **Not for:** filtering the list on screen (use [filter chips](filter-chips.md) or the table's own search), or products with fewer than about 10 actions.

## Anatomy

| Part | Size | Tokens |
| --- | --- | --- |
| Trigger | `control-h` tall, 240–320 px wide, a 16 px search icon, the hint text and a keycap pinned right | `surface`, `border-strong`, `text-muted` |
| Palette | 560–640 px wide, max 420 px of results; as an overlay it sits 12vh from the top over a scrim | `overlay`, `border`, `radius-lg`, `shadow-3` |
| Field | 52 px tall, `lg` text and never under 16 px (Safari on an iPhone zooms into a smaller field), 16 px icon, 1 px `border` under it | `text` |
| Group heading | `xs` uppercase, tracking `0.06em`, 8 px above its first option | `text-subtle` |
| Option | `control-h` tall at least, 12 px inline padding: a 16 px icon, the action at `sm`, the record at `sm` and a keycap at the right | `text`, `text-muted` |
| Active option | the option under the arrow keys | `accent-soft` background, `text` |
| Keycap | 24 px tall, 6 px inline padding, `xs` in the mono family, 1 px border with a 1 px bottom shadow | `surface-2`, `border-strong`, `text-muted` |
| Footer | 36 px tall, `xs` key hints: move, open, close | `surface-2`, `text-muted` |

## States

- **Open, no query:** recent records first (up to 5), then suggested actions; never an empty panel.
- **Loading:** after 150 ms without results, the list shows three option rows as `surface-2` bars; `aria-busy="true"` on the listbox.
- **No results:** one line under the field, `No candidate or action matches "kubernets"`, and the nearest action (`Search all candidates for "kubernets"`).
- **Error:** the field stays usable; the list shows the cause and a retry option that the keyboard reaches first.
- **Open and close:** opens on `Ctrl K` or `⌘ K` and on the trigger; the panel fades and scales from 0.98 over `duration-fast` with `ease-out`; `Esc` closes it and returns focus to the trigger.

## Accessibility

- The trigger is a `<button>` with `aria-haspopup="dialog"` and `aria-keyshortcuts="Control+K Meta+K"`.
- The palette is a `role="dialog"` with a label. Its field is a `role="combobox"` with `aria-expanded`, `aria-controls` and `aria-activedescendant`; the results are a `role="listbox"` of `role="option"` items, grouped with `role="group"` and a label.
- Focus stays in the field while the arrow keys move `aria-activedescendant`; `Enter` runs the active option.
- Keycaps are `<kbd>` text, never icons alone: `Ctrl K`, `Enter`, `Esc`.

## HTML

```html
<div class="cmd-demo">
  <button class="cmd-trigger" type="button" aria-haspopup="dialog" aria-controls="cmd" aria-keyshortcuts="Control+K Meta+K">
    <svg class="cmd-trigger__icon" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/></svg>
    <span class="cmd-trigger__text">Find a candidate or action</span>
    <kbd class="cmd__key">Ctrl K</kbd>
  </button>
  <div class="cmd" id="cmd" role="dialog" aria-label="Command menu">
    <div class="cmd__field">
      <svg class="cmd__icon" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/></svg>
      <input class="cmd__input" type="text" value="mariana" role="combobox" aria-label="Find a candidate or action" aria-expanded="true" aria-controls="cmd-results" aria-activedescendant="cmd-option-1" aria-autocomplete="list" autocomplete="off">
    </div>
    <div class="cmd__results" id="cmd-results" role="listbox" aria-label="Results">
      <div role="group" aria-labelledby="cmd-group-candidates">
        <p class="cmd__group" id="cmd-group-candidates" role="presentation">Candidates</p>
        <div class="cmd__option" id="cmd-option-1" role="option" aria-selected="true">
          <svg class="cmd__glyph" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="5.5" r="2.5"/><path d="M3 13.5c.8-2.4 2.7-3.5 5-3.5s4.2 1.1 5 3.5"/></svg>
          <span class="cmd__label">Mariana Robles</span>
          <span class="cmd__detail">Offer · Senior backend engineer</span>
          <kbd class="cmd__key">Enter</kbd>
        </div>
        <div class="cmd__option" id="cmd-option-2" role="option" aria-selected="false">
          <svg class="cmd__glyph" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="5.5" r="2.5"/><path d="M3 13.5c.8-2.4 2.7-3.5 5-3.5s4.2 1.1 5 3.5"/></svg>
          <span class="cmd__label">Mariana Ortiz</span>
          <span class="cmd__detail">Screen · Product designer</span>
        </div>
      </div>
      <div role="group" aria-labelledby="cmd-group-actions">
        <p class="cmd__group" id="cmd-group-actions" role="presentation">Actions for Mariana Robles</p>
        <div class="cmd__option" id="cmd-option-3" role="option" aria-selected="false">
          <svg class="cmd__glyph" viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="3.5" width="11" height="10" rx="1.5"/><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3"/></svg>
          <span class="cmd__label">Schedule interview</span>
          <kbd class="cmd__key">I</kbd>
        </div>
        <div class="cmd__option" id="cmd-option-4" role="option" aria-selected="false">
          <svg class="cmd__glyph" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>
          <span class="cmd__label">Move to stage</span>
          <kbd class="cmd__key">M</kbd>
        </div>
      </div>
    </div>
    <p class="cmd__footer"><span><kbd class="cmd__key">Up</kbd> <kbd class="cmd__key">Down</kbd> move</span><span><kbd class="cmd__key">Enter</kbd> open</span><span><kbd class="cmd__key">Esc</kbd> close</span></p>
  </div>
</div>
```

## CSS

```css
.cmd-demo { display: grid; justify-items: start; gap: var(--space-16); }
.cmd-trigger { display: flex; align-items: center; gap: var(--space-8); width: min(320px, 100%); min-height: var(--control-h); padding: 0 var(--space-4) 0 var(--control-px); border: var(--border-width) solid var(--color-border-strong); border-radius: var(--radius-md); background: var(--color-surface); color: var(--color-text-muted); font-size: var(--text-sm); line-height: var(--leading-sm); text-align: start; cursor: pointer; transition: border-color var(--duration-fast) var(--ease-out); }
.cmd-trigger:hover { border-color: var(--color-text-muted); }
.cmd-trigger__text { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.cmd-trigger__icon, .cmd__icon, .cmd__glyph { flex: none; width: var(--space-16); height: var(--space-16); fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.cmd { width: min(640px, 100%); overflow: hidden; border: var(--border-width) solid var(--color-border); border-radius: var(--radius-lg); background: var(--color-overlay); box-shadow: var(--shadow-3); }
.cmd--overlay { position: fixed; top: 12vh; left: 50%; z-index: 50; width: min(640px, calc(100vw - var(--space-32))); transform: translateX(-50%); }
.cmd__field { display: flex; align-items: center; gap: var(--space-12); min-height: 52px; padding: 0 var(--space-16); border-bottom: var(--border-width) solid var(--color-border); color: var(--color-text-muted); }
.cmd__input { flex: 1; min-width: 0; min-height: var(--space-40); border: 0; background: transparent; color: var(--color-text); font-size: max(1rem, var(--text-lg)); line-height: var(--leading-lg); }
.cmd__input:focus-visible { outline: none; }
.cmd__field:focus-within { box-shadow: inset 0 -2px 0 var(--color-focus); }
.cmd__results { max-height: 420px; overflow-y: auto; padding: var(--space-8); }
.cmd__group { padding: var(--space-8) var(--space-12) var(--space-4); font-size: var(--text-xs); line-height: var(--leading-xs); letter-spacing: 0.06em; text-transform: uppercase; color: var(--color-text-subtle); }
.cmd__option { display: flex; align-items: center; gap: var(--space-12); min-height: var(--control-h); padding: var(--space-4) var(--space-12); border-radius: var(--radius-md); color: var(--color-text-muted); font-size: var(--text-sm); line-height: var(--leading-sm); cursor: pointer; }
.cmd__option[aria-selected="true"] { background: var(--color-accent-soft); color: var(--color-text); }
.cmd__label { color: var(--color-text); }
.cmd__detail { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.cmd__option[aria-selected="true"] .cmd__detail { color: var(--color-text); }
.cmd__option .cmd__key { margin-inline-start: auto; }
.cmd__key { display: inline-flex; align-items: center; min-height: var(--space-24); padding: 0 var(--space-6); border: var(--border-width) solid var(--color-border-strong); border-radius: var(--radius-sm); background: var(--color-surface-2); box-shadow: 0 1px 0 var(--color-border-strong); color: var(--color-text-muted); font-family: var(--font-mono); font-size: var(--text-xs); line-height: var(--leading-xs); white-space: nowrap; }
.cmd__footer { display: flex; flex-wrap: wrap; gap: var(--space-4) var(--space-16); align-items: center; min-height: 36px; padding: var(--space-6) var(--space-16); border-top: var(--border-width) solid var(--color-border); background: var(--color-surface-2); color: var(--color-text-muted); font-size: var(--text-xs); line-height: var(--leading-xs); }
.cmd__footer .cmd__key { min-height: var(--space-20); }
@media (max-width: 767px) {
  .cmd__detail { display: none; }
}
```
