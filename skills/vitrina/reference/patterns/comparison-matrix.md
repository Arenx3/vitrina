# Comparison matrix

- **Use:** 2–5 records side by side over the criteria a decision rests on: finalists over interview scores, plans over limits, vendors over terms. Each row marks its best value so the eye reads the winner per criterion, then the totals row.
- **Archetypes:** `comparison`.
- **Not for:** more than 5 records (filter first, or use a table sorted by the deciding column), or criteria that cannot be ranked (show them as plain rows without the best mark).

## Anatomy

| Part | Size | Tokens |
| --- | --- | --- |
| Scroll frame | full width, horizontal scroll under 640 px, focusable | `surface`, `border`, `radius-lg` |
| Table | `min-width` 560 px; the first column 200–240 px, record columns equal | — |
| Header row | sticky to the frame's top; the record's name at `sm` weight `lg` and one `xs` meta line | `surface-2`, `text`, `text-muted` |
| Criterion cell | sticky to the frame's left, `sm`, 1 px `border` on its right edge | `surface`, `text-muted` |
| Value cell | `row-h` tall, 12 px inline padding; the figure at `sm` `tabular-nums` above a 4 px bar on a shared scale (`--value`) | `text`; bar `border-strong` |
| Best value | the cell's background, its bar in `accent` and a visually hidden `(best)` after the figure | `accent-soft`, `text` |
| Totals row | 2 px top rule, figures at `lg` weight `lg` | `text` |

## States

- **Loading:** the header row and criterion column stay; value cells show a bar 50% wide at 12 px tall in `surface-2`; `aria-busy="true"` on the frame.
- **Empty:** fewer than 2 records cannot be compared: replace the table with the [empty illustration](empty-illustration.md) and an action to add a record.
- **Error:** keep the criteria, put an en dash in every value cell and the error line with a retry button above the table.
- **Tie:** every tied cell gets the best mark; the hidden text reads `(tied best)`.

## Accessibility

- A real `<table>` with a `<caption>`, `scope="col"` on record headers and `scope="row"` on criteria.
- The best value is marked by the fill, the accent bar and the hidden word, never the color alone.
- The scroll frame is `role="region"` with `tabindex="0"` and the caption as its label, so keyboard users can scroll it. It is `position: relative`, so the visually hidden `(best)` labels stay inside it instead of widening the page on phones.
- Scores read with their scale in the caption or the criterion (`out of 5`), not only in the bar.

## HTML

```html
<div class="matrix" role="region" tabindex="0" aria-labelledby="matrix-caption">
  <table class="matrix__table">
    <caption class="matrix__caption" id="matrix-caption">Finalists for Senior backend engineer, interview scores out of 5</caption>
    <thead>
      <tr>
        <th scope="col" class="matrix__corner">Criterion</th>
        <th scope="col"><span class="matrix__name">Mariana Robles</span><span class="matrix__meta">Referral · 6 years</span></th>
        <th scope="col"><span class="matrix__name">Tomás Ferreira</span><span class="matrix__meta">LinkedIn · 5 years</span></th>
        <th scope="col"><span class="matrix__name">Priya Raman</span><span class="matrix__meta">Job board · 8 years</span></th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <th scope="row">System design</th>
        <td class="is-best"><span class="matrix__figure">4.8<span class="visually-hidden"> (best)</span></span><span class="matrix__bar" style="--value: 96%"></span></td>
        <td><span class="matrix__figure">4.1</span><span class="matrix__bar" style="--value: 82%"></span></td>
        <td><span class="matrix__figure">4.4</span><span class="matrix__bar" style="--value: 88%"></span></td>
      </tr>
      <tr>
        <th scope="row">Code review</th>
        <td><span class="matrix__figure">4.3</span><span class="matrix__bar" style="--value: 86%"></span></td>
        <td><span class="matrix__figure">3.9</span><span class="matrix__bar" style="--value: 78%"></span></td>
        <td class="is-best"><span class="matrix__figure">4.7<span class="visually-hidden"> (best)</span></span><span class="matrix__bar" style="--value: 94%"></span></td>
      </tr>
      <tr>
        <th scope="row">Team fit</th>
        <td class="is-best"><span class="matrix__figure">4.6<span class="visually-hidden"> (best)</span></span><span class="matrix__bar" style="--value: 92%"></span></td>
        <td><span class="matrix__figure">4.5</span><span class="matrix__bar" style="--value: 90%"></span></td>
        <td><span class="matrix__figure">3.6</span><span class="matrix__bar" style="--value: 72%"></span></td>
      </tr>
      <tr>
        <th scope="row">Salary ask, EUR</th>
        <td><span class="matrix__figure">92,000</span><span class="matrix__bar" style="--value: 92%"></span></td>
        <td class="is-best"><span class="matrix__figure">86,000<span class="visually-hidden"> (best)</span></span><span class="matrix__bar" style="--value: 86%"></span></td>
        <td><span class="matrix__figure">98,000</span><span class="matrix__bar" style="--value: 98%"></span></td>
      </tr>
    </tbody>
    <tfoot>
      <tr>
        <th scope="row">Average score</th>
        <td class="is-best"><span class="matrix__figure">4.57<span class="visually-hidden"> (best)</span></span></td>
        <td><span class="matrix__figure">4.17</span></td>
        <td><span class="matrix__figure">4.23</span></td>
      </tr>
    </tfoot>
  </table>
</div>
```

## CSS

```css
.matrix { position: relative; max-width: 100%; overflow: auto; background: var(--color-surface); border: var(--border-width) solid var(--color-border); border-radius: var(--radius-lg); }
.matrix__table { width: 100%; min-width: 560px; border-collapse: separate; border-spacing: 0; font-size: var(--text-sm); line-height: var(--leading-sm); }
.matrix__caption { padding: var(--space-12) var(--space-12) var(--space-8); color: var(--color-text-muted); text-align: start; }
.matrix th, .matrix td { padding: var(--space-8) var(--space-12); border-bottom: var(--border-width) solid var(--color-border); text-align: start; vertical-align: top; }
.matrix thead th { position: sticky; top: 0; z-index: 1; background: var(--color-surface-2); }
.matrix tbody th, .matrix tfoot th { position: sticky; left: 0; width: 220px; background: var(--color-surface); color: var(--color-text-muted); font-weight: var(--weight-sm); box-shadow: inset -1px 0 0 var(--color-border); }
.matrix .matrix__corner { left: 0; z-index: 2; color: var(--color-text-muted); font-weight: var(--weight-sm); box-shadow: inset -1px 0 0 var(--color-border); }
.matrix__name { display: block; font-weight: var(--weight-lg); }
.matrix__meta { display: block; font-size: var(--text-xs); line-height: var(--leading-xs); font-weight: var(--weight-xs); color: var(--color-text-muted); }
.matrix td { min-width: 120px; height: var(--row-h); }
.matrix__figure { display: block; font-variant-numeric: tabular-nums; }
.matrix__bar { display: block; width: 100%; height: var(--space-4); margin-top: var(--space-4); border-radius: var(--radius-full); background: linear-gradient(to right, var(--color-border-strong) var(--value), var(--color-surface-2) var(--value)); }
.matrix td.is-best { background: var(--color-accent-soft); }
.matrix td.is-best .matrix__bar { background: linear-gradient(to right, var(--color-accent) var(--value), var(--color-surface) var(--value)); }
.matrix tfoot th, .matrix tfoot td { border-top: 2px solid var(--color-text); border-bottom: 0; font-size: var(--text-lg); line-height: var(--leading-lg); font-weight: var(--weight-lg); }
.matrix tfoot th { font-size: var(--text-sm); line-height: var(--leading-sm); }
```
