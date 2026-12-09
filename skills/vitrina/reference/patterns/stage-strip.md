# Stage strip

- **Use:** a pipeline or funnel read left to right: how many records sit in each stage, how that compares with the first stage, and how many moved on from the stage before. It tops a board and summarizes a pipeline on a dashboard.
- **Archetypes:** `board`, `dashboard`.
- **Not for:** stages that do not run in order (use a [distribution bar](meters.md)), or more than 7 stages (group the closing ones).

## Anatomy

| Part | Size | Tokens |
| --- | --- | --- |
| Frame | one row of equal columns, each at least 112 px wide, wrapping into rows of 2–3 on narrow screens; 1 px `border` between columns | `surface`, `border`, `radius-lg` |
| Bar | 6 px tall, full column width as the track; the fill's width is the stage's share of the first stage (`--share`) | track `surface-2`, fill `accent`; the current or selected stage keeps `accent`, the rest take `accent` mixed with `surface` at 55% |
| Stage name | `sm`, one line, ellipsis when longer | `text-muted` |
| Count | `2xl` with `tabular-nums` | `text`, `--family-2xl` |
| Conversion | `xs` under the count: the share that moved on from the previous stage (`29% from Applied`); the first stage shows its period instead | `text-muted` |
| Padding | 12 px inline, 12 px top, 16 px bottom; 8 px from the bar to the name | `--space-12`, `--space-16`, `--space-8` |

## States

- **Loading:** keep the frame, the bars as empty tracks and the stage names; replace counts and conversions with `surface-2` bars 40% and 70% of the column wide.
- **Empty:** every count `0`, every track empty, and the conversion line reads `No records yet`; the board below carries the empty illustration.
- **Error:** keep the names, put an en dash in each count and let the region's error message carry the retry.
- **Selected:** when a stage filters the board below, it gets `accent-soft` behind the column, the count stays `text`, and the column carries `aria-current="true"`.

## Accessibility

- The strip is an ordered list, one `<li>` per stage, so the order is announced.
- The bar is decoration (`aria-hidden="true"`): the count and the conversion carry the numbers as text.
- When a stage filters the board, it is a button with `aria-pressed`, at least 24 px tall; the visible name is its label.

## HTML

```html
<section class="stages" aria-labelledby="stages-title">
  <h2 class="stages__title" id="stages-title">Pipeline · Senior backend engineer</h2>
  <ol class="stages__list">
    <li class="stages__stage" style="--share: 100%">
      <span class="stages__bar" aria-hidden="true"><span class="stages__fill"></span></span>
      <span class="stages__name">Applied</span>
      <span class="stages__count">412</span>
      <span class="stages__rate">Since Oct 6</span>
    </li>
    <li class="stages__stage" style="--share: 28.6%">
      <span class="stages__bar" aria-hidden="true"><span class="stages__fill"></span></span>
      <span class="stages__name">Screen</span>
      <span class="stages__count">118</span>
      <span class="stages__rate">29% from Applied</span>
    </li>
    <li class="stages__stage" style="--share: 11.2%" aria-current="true">
      <span class="stages__bar" aria-hidden="true"><span class="stages__fill"></span></span>
      <span class="stages__name">Interview</span>
      <span class="stages__count">46</span>
      <span class="stages__rate">39% from Screen</span>
    </li>
    <li class="stages__stage" style="--share: 3.4%">
      <span class="stages__bar" aria-hidden="true"><span class="stages__fill"></span></span>
      <span class="stages__name">Final</span>
      <span class="stages__count">14</span>
      <span class="stages__rate">30% from Interview</span>
    </li>
    <li class="stages__stage" style="--share: 1.5%">
      <span class="stages__bar" aria-hidden="true"><span class="stages__fill"></span></span>
      <span class="stages__name">Offer</span>
      <span class="stages__count">6</span>
      <span class="stages__rate">43% from Final</span>
    </li>
    <li class="stages__stage" style="--share: 1%">
      <span class="stages__bar" aria-hidden="true"><span class="stages__fill"></span></span>
      <span class="stages__name">Hired</span>
      <span class="stages__count">4</span>
      <span class="stages__rate">67% from Offer</span>
    </li>
  </ol>
</section>
```

## CSS

```css
.stages { display: grid; gap: var(--space-12); }
.stages__title { font-size: var(--text-sm); line-height: var(--leading-sm); font-weight: var(--weight-sm); color: var(--color-text-muted); }
.stages__list { display: grid; grid-template-columns: repeat(auto-fit, minmax(112px, 1fr)); margin: 0; padding: 0; list-style: none; overflow: clip; background: var(--color-surface); border: var(--border-width) solid var(--color-border); border-radius: var(--radius-lg); }
.stages__stage { display: flex; flex-direction: column; min-width: 0; padding: var(--space-12) var(--space-12) var(--space-16); box-shadow: -1px -1px 0 var(--color-border); }
.stages__stage[aria-current="true"] { background: var(--color-accent-soft); }
.stages__bar { display: block; height: var(--space-6); margin-bottom: var(--space-8); overflow: hidden; border-radius: var(--radius-full); background: var(--color-surface-2); }
.stages__fill { display: block; width: var(--share); min-width: var(--space-4); height: 100%; border-radius: inherit; background: color-mix(in oklch, var(--color-accent) 55%, var(--color-surface)); }
.stages__stage[aria-current="true"] .stages__fill { background: var(--color-accent); }
.stages__name { overflow: hidden; font-size: var(--text-sm); line-height: var(--leading-sm); color: var(--color-text-muted); white-space: nowrap; text-overflow: ellipsis; }
.stages__stage[aria-current="true"] .stages__name { color: var(--color-text); }
.stages__count { font-family: var(--family-2xl, var(--font-sans)); font-size: var(--text-2xl); line-height: var(--leading-2xl); letter-spacing: var(--tracking-2xl); font-weight: var(--weight-2xl); font-variant-numeric: tabular-nums; }
.stages__rate { font-size: var(--text-xs); line-height: var(--leading-xs); letter-spacing: var(--tracking-xs); color: var(--color-text-muted); }
.stages__stage[aria-current="true"] .stages__rate { color: var(--color-text); }
```
