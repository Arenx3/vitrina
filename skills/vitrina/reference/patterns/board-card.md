# Board card

- **Use:** one record in a board column: who or what it is, the one figure that decides its next move, and two facts. The whole card opens the record; a menu button holds the rest.
- **Archetypes:** `board`.
- **Not for:** records that need more than 4 lines to decide on (use a table with a drawer), or columns with more than 30 records (add a count and a `Show all` link at the column's end).

## Anatomy

| Part | Size | Tokens |
| --- | --- | --- |
| Column | 248–296 px wide, a header 40 px tall with the stage name and its count, cards 8 px apart; columns 16 px apart in a scroll container | `surface-2` column, `text-muted` count |
| Card | `pad-card` padding, three rows; the recipe's depth: `shadow-1`, or a 1 px `border` in flat and borders recipes | `surface`, `radius-md` |
| Avatar | 32 px circle with two initials at `xs`, weight `sm` | `accent-soft`, `accent-text` |
| Name | `base`, weight `lg`, one line with ellipsis; it is the card's link and its `::after` covers the card | `text` |
| Meta | `xs`, one line: source and the key fact | `text-muted` |
| Menu | 32 × 32 px button with a 16 px icon, top right, above the link layer | `text-muted`, `surface-2` on hover |
| Figure row | a [meter](meters.md) 4 px tall with the figure at `sm` | `accent` |
| Facts | `xs` tokens 24 px tall, 8 px apart: a due date and a progress count; the due date turns `warning` on `warning-soft` within 2 days | `surface-2`, `text-muted` |

## States

- **Loading:** two cards per column with the avatar, the name and the meta as `surface-2` shapes of the same size; the column count shows an en dash.
- **Empty column:** the header stays and a 96 px tall dashed `border-strong` area holds one `sm` line: `Drag a candidate here or move one from Screen`.
- **Error:** the columns that loaded stay; a failed column shows its header and one line with a retry button.
- **Dragging:** the lifted card takes `shadow-3` and keeps its size; the slot it left shows a dashed `border-strong` outline; the target column gets `accent-soft`.
- **Hover and focus:** the card takes `shadow-2` (or `border-strong` in borders recipes) on hover; the focus ring of the name link draws around the whole card through `.tile:has(.tile__name:focus-visible)`, so the menu button keeps its own ring.

## Accessibility

- Each column is a `<section>` with a heading; its cards are a `<ul>`, so each column announces its count.
- The name link is the card's only link: the `::after` layer makes the card clickable without nesting interactive elements.
- Drag and drop has a keyboard path: the menu holds `Move to…` with the stage list, and moving announces the new stage in a polite live region.
- The facts carry text, never an icon alone: `Due Dec 10`, `2 of 3 reviews`.

## HTML

```html
<div class="board" tabindex="0" role="region" aria-label="Candidates by stage">
  <section class="lane" aria-labelledby="lane-interview">
    <h3 class="lane__head"><span id="lane-interview">Interview</span><span class="lane__count">7</span></h3>
    <ul class="lane__list">
      <li class="tile">
        <div class="tile__top">
          <span class="tile__avatar" aria-hidden="true">MR</span>
          <div class="tile__who">
            <a class="tile__name" href="#candidate-mariana-robles">Mariana Robles</a>
            <p class="tile__meta">Referral · 6 years of Go</p>
          </div>
          <button class="tile__menu" type="button" aria-label="Actions for Mariana Robles"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="3" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="13" cy="8" r="1.5"/></svg></button>
        </div>
        <div class="tile__score" role="meter" aria-label="Scorecard" aria-valuemin="0" aria-valuemax="5" aria-valuenow="4.6" aria-valuetext="4.6 of 5">
          <span class="tile__track"><span class="tile__fill" style="--value: 92%"></span></span>
          <span class="tile__figure">4.6</span>
        </div>
        <ul class="tile__facts">
          <li class="tile__fact is-due">Due Dec 9</li>
          <li class="tile__fact">3 of 3 reviews</li>
        </ul>
      </li>
      <li class="tile">
        <div class="tile__top">
          <span class="tile__avatar" aria-hidden="true">PR</span>
          <div class="tile__who">
            <a class="tile__name" href="#candidate-priya-raman">Priya Raman</a>
            <p class="tile__meta">Job board · 8 years of Rust</p>
          </div>
          <button class="tile__menu" type="button" aria-label="Actions for Priya Raman"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="3" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="13" cy="8" r="1.5"/></svg></button>
        </div>
        <div class="tile__score" role="meter" aria-label="Scorecard" aria-valuemin="0" aria-valuemax="5" aria-valuenow="3.9" aria-valuetext="3.9 of 5">
          <span class="tile__track"><span class="tile__fill" style="--value: 78%"></span></span>
          <span class="tile__figure">3.9</span>
        </div>
        <ul class="tile__facts">
          <li class="tile__fact">Due Dec 12</li>
          <li class="tile__fact">2 of 3 reviews</li>
        </ul>
      </li>
    </ul>
  </section>
  <section class="lane" aria-labelledby="lane-final">
    <h3 class="lane__head"><span id="lane-final">Final</span><span class="lane__count">2</span></h3>
    <ul class="lane__list">
      <li class="tile">
        <div class="tile__top">
          <span class="tile__avatar" aria-hidden="true">TF</span>
          <div class="tile__who">
            <a class="tile__name" href="#candidate-tomas-ferreira">Tomás Ferreira</a>
            <p class="tile__meta">LinkedIn · 5 years of Go</p>
          </div>
          <button class="tile__menu" type="button" aria-label="Actions for Tomás Ferreira"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="3" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="13" cy="8" r="1.5"/></svg></button>
        </div>
        <div class="tile__score" role="meter" aria-label="Scorecard" aria-valuemin="0" aria-valuemax="5" aria-valuenow="4.2" aria-valuetext="4.2 of 5">
          <span class="tile__track"><span class="tile__fill" style="--value: 84%"></span></span>
          <span class="tile__figure">4.2</span>
        </div>
        <ul class="tile__facts">
          <li class="tile__fact">Due Dec 15</li>
          <li class="tile__fact">1 of 2 reviews</li>
        </ul>
      </li>
    </ul>
  </section>
</div>
```

## CSS

```css
.board { position: relative; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(248px, 296px); gap: var(--space-16); overflow-x: auto; padding-bottom: var(--space-8); }
.lane { display: flex; flex-direction: column; gap: var(--space-8); padding: var(--space-8); border-radius: var(--radius-lg); background: var(--color-surface-2); }
.lane__head { display: flex; align-items: center; justify-content: space-between; min-height: var(--space-40); padding: 0 var(--space-8); font-size: var(--text-sm); line-height: var(--leading-sm); font-weight: var(--weight-lg); }
.lane__count { font-weight: var(--weight-sm); font-variant-numeric: tabular-nums; color: var(--color-text-muted); }
.lane__list { display: flex; flex-direction: column; gap: var(--space-8); margin: 0; padding: 0; list-style: none; }
.tile { position: relative; display: flex; flex-direction: column; gap: var(--space-12); padding: var(--pad-card); border: var(--border-width) solid var(--color-border); border-radius: var(--radius-md); background: var(--color-surface); box-shadow: var(--shadow-1); transition: box-shadow var(--duration-fast) var(--ease-out), border-color var(--duration-fast) var(--ease-out); }
.tile:hover { border-color: var(--color-border-strong); box-shadow: var(--shadow-2); }
.tile:has(.tile__name:focus-visible) { outline: 2px solid var(--color-focus); outline-offset: 2px; }
.tile__top { display: flex; align-items: flex-start; gap: var(--space-8); }
.tile__avatar { display: inline-grid; flex: none; place-items: center; width: var(--space-32); height: var(--space-32); border-radius: var(--radius-full); background: var(--color-accent-soft); color: var(--color-accent-text); font-size: var(--text-xs); line-height: var(--leading-xs); font-weight: var(--weight-sm); }
.tile__who { flex: 1; min-width: 0; }
.tile__name { display: block; min-height: var(--space-24); overflow: hidden; color: var(--color-text); font-weight: var(--weight-lg); text-decoration: none; white-space: nowrap; text-overflow: ellipsis; }
.tile__name::after { content: ""; position: absolute; inset: 0; border-radius: inherit; }
.tile__name:focus-visible { outline: none; }
.tile__meta { overflow: hidden; font-size: var(--text-xs); line-height: var(--leading-xs); color: var(--color-text-muted); white-space: nowrap; text-overflow: ellipsis; }
.tile__menu { position: relative; z-index: 1; display: inline-grid; flex: none; place-items: center; width: var(--space-32); height: var(--space-32); padding: 0; border: 0; border-radius: var(--radius-sm); background: transparent; color: var(--color-text-muted); cursor: pointer; }
.tile__menu:hover { background: var(--color-surface-2); color: var(--color-text); }
.tile__menu svg { width: var(--space-16); height: var(--space-16); fill: currentColor; }
.tile__score { display: flex; align-items: center; gap: var(--space-8); }
.tile__track { flex: 1; height: var(--space-4); overflow: hidden; border-radius: var(--radius-full); background: var(--color-surface-2); }
.tile__fill { display: block; width: var(--value); height: 100%; border-radius: inherit; background: var(--color-accent); }
.tile__figure { font-size: var(--text-sm); line-height: var(--leading-sm); font-variant-numeric: tabular-nums; }
.tile__facts { display: flex; flex-wrap: wrap; gap: var(--space-8); margin: 0; padding: 0; list-style: none; }
.tile__fact { display: inline-flex; align-items: center; min-height: var(--space-24); padding: 0 var(--space-8); border-radius: var(--radius-sm); background: var(--color-surface-2); color: var(--color-text-muted); font-size: var(--text-xs); line-height: var(--leading-xs); }
.tile__fact.is-due { background: var(--color-warning-soft); color: var(--color-warning); }
```
