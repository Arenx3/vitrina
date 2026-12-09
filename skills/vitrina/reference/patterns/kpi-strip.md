# KPI strip

- **Use:** the 3–6 figures a person checks first on a dashboard, or the totals band above a long table. Each cell holds one figure, its delta against a named period and a sparkline of the periods behind it.
- **Archetypes:** `dashboard`, `table`, `landing`.
- **Not for:** figures without a comparison period (drop the delta and the sparkline instead of inventing them), or more than 6 cells (split into two strips or move the rest into the table).

## Anatomy

| Part | Size | Tokens |
| --- | --- | --- |
| Frame | one row of cells, each at least 176 px wide, wrapping on narrow screens; 1 px hairlines between cells, drawn by each cell's `-1px -1px` shadow and clipped by the frame | `surface`, `border`, `radius-lg`, `shadow-1` |
| Label | `xs` above the figure, one line | `text-muted` |
| Figure | `3xl` with `tabular-nums`, unit after it at `sm` | `text`, `--family-3xl` |
| Delta | `sm`, a 12 px SVG arrow, the change and its period: `+3 vs Q3` | `success` when better, `danger` when worse, `text-muted` when flat |
| Sparkline | 32 px tall, full cell width, 12 points, 1.5 px stroke, no fill, no axes | `accent-text` |
| Cell padding | `pad-card` on every side; 4 px between label, figure and delta, 8 px above the sparkline | `--pad-card`, `--space-4`, `--space-8` |

## States

- **Loading:** keep the frame and the labels; replace each figure with a 12 px tall bar 60% of the cell wide and each sparkline with a 32 px tall bar, both in `surface-2`. Set `aria-busy="true"` on the frame.
- **Empty:** a figure with no records yet shows `0` and no delta or sparkline; a cell that cannot be computed shows an en dash and one `xs` line that says why (`Needs 2 closed roles`).
- **Error:** keep the labels, put an en dash in each figure and one line under the strip with the cause and a retry button.
- **Hover:** none on the cell. If a cell opens a report, the whole cell is a link with the `surface-2` background on hover and the focus ring on the cell.

## Accessibility

- The strip is a `<dl>`: the label is the `<dt>`, the figure, the delta and the sparkline are `<dd>` elements of the same group.
- Better or worse is never color alone: the arrow and the sign give the direction and a visually hidden word gives the verdict (`, better`).
- The sparkline is `role="img"` with a label that states the range in words: `Applicants per week, last 12 weeks: from 84 to 131`.
- Figures use `tabular-nums` so they do not shift when they update.

## HTML

```html
<section class="kpis" aria-labelledby="kpis-title">
  <h2 class="kpis__title" id="kpis-title">Hiring this quarter</h2>
  <dl class="kpis__list">
    <div class="kpis__item">
      <dt class="kpis__label">Open roles</dt>
      <dd class="kpis__figure">18</dd>
      <dd class="kpis__delta is-good"><svg class="kpis__arrow" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 2 11 9H1Z"/></svg>+3 vs Q3<span class="visually-hidden">, better</span></dd>
      <dd class="kpis__spark"><svg viewBox="0 0 110 32" preserveAspectRatio="none" role="img" aria-label="Open roles, last 12 weeks: from 11 to 18"><polyline points="0,30 10,26 20,26 30,22 40,18 50,22 60,14 70,14 80,10 90,6 100,6 110,2"/></svg></dd>
    </div>
    <div class="kpis__item">
      <dt class="kpis__label">Applicants</dt>
      <dd class="kpis__figure">1,284</dd>
      <dd class="kpis__delta is-good"><svg class="kpis__arrow" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 2 11 9H1Z"/></svg>+212 vs Q3<span class="visually-hidden">, better</span></dd>
      <dd class="kpis__spark"><svg viewBox="0 0 110 32" preserveAspectRatio="none" role="img" aria-label="Applicants per week, last 12 weeks: from 84 to 131"><polyline points="0,30 10,25.2 20,27.6 30,22.3 40,17.5 50,19.9 60,13.3 70,9.7 80,15.1 90,8 100,5 110,2"/></svg></dd>
    </div>
    <div class="kpis__item">
      <dt class="kpis__label">Time to hire</dt>
      <dd class="kpis__figure">31<span class="kpis__unit">days</span></dd>
      <dd class="kpis__delta is-good is-down"><svg class="kpis__arrow" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 2 11 9H1Z"/></svg>−4 days vs Q3<span class="visually-hidden">, better</span></dd>
      <dd class="kpis__spark"><svg viewBox="0 0 110 32" preserveAspectRatio="none" role="img" aria-label="Median days to hire, last 12 weeks: from 38 to 31"><polyline points="0,2 10,6 20,6 30,10 40,14 50,14 60,18 70,22 80,22 90,26 100,30 110,30"/></svg></dd>
    </div>
    <div class="kpis__item">
      <dt class="kpis__label">Offer acceptance</dt>
      <dd class="kpis__figure">82<span class="kpis__unit">%</span></dd>
      <dd class="kpis__delta is-bad is-down"><svg class="kpis__arrow" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 2 11 9H1Z"/></svg>−6 pts vs Q3<span class="visually-hidden">, worse</span></dd>
      <dd class="kpis__spark"><svg viewBox="0 0 110 32" preserveAspectRatio="none" role="img" aria-label="Offer acceptance, last 12 weeks: from 90% to 82%"><polyline points="0,5.1 10,11.3 20,2 30,8.2 40,14.4 50,11.3 60,20.7 70,17.6 80,23.8 90,26.9 100,30 110,30"/></svg></dd>
    </div>
  </dl>
</section>
```

## CSS

```css
.kpis { display: grid; gap: var(--space-12); }
.kpis__title { font-size: var(--text-sm); line-height: var(--leading-sm); font-weight: var(--weight-sm); color: var(--color-text-muted); }
.kpis__list { display: grid; grid-template-columns: repeat(auto-fit, minmax(176px, 1fr)); overflow: clip; background: var(--color-surface); border: var(--border-width) solid var(--color-border); border-radius: var(--radius-lg); box-shadow: var(--shadow-1); }
.kpis__item { display: flex; flex-direction: column; gap: var(--space-4); min-width: 0; padding: var(--pad-card); box-shadow: -1px -1px 0 var(--color-border); }
.kpis__label { font-size: var(--text-xs); line-height: var(--leading-xs); letter-spacing: var(--tracking-xs); color: var(--color-text-muted); }
.kpis__figure { font-family: var(--family-3xl, var(--font-sans)); font-size: var(--text-3xl); line-height: var(--leading-3xl); letter-spacing: var(--tracking-3xl); font-weight: var(--weight-3xl); font-variant-numeric: tabular-nums; }
.kpis__unit { margin-inline-start: var(--space-4); font-family: var(--font-sans); font-size: var(--text-sm); line-height: var(--leading-sm); letter-spacing: var(--tracking-sm); font-weight: var(--weight-sm); color: var(--color-text-muted); }
.kpis__delta { display: inline-flex; align-items: center; gap: var(--space-4); font-size: var(--text-sm); line-height: var(--leading-sm); font-variant-numeric: tabular-nums; color: var(--color-text-muted); }
.kpis__delta.is-good { color: var(--color-success); }
.kpis__delta.is-bad { color: var(--color-danger); }
.kpis__arrow { flex: none; width: var(--space-12); height: var(--space-12); fill: currentColor; }
.kpis__delta.is-down .kpis__arrow { transform: rotate(180deg); }
.kpis__spark { margin-top: var(--space-8); }
.kpis__spark svg { display: block; width: 100%; height: var(--space-32); overflow: visible; }
.kpis__spark polyline { fill: none; stroke: var(--color-accent-text); stroke-width: 1.5; stroke-linejoin: round; stroke-linecap: round; vector-effect: non-scaling-stroke; }
```
