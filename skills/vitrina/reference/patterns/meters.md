# Meters and distribution bars

- **Use:** a meter shows one value on a known scale inline with text: interviews done out of the loop, a score out of 5, budget used. A distribution bar shows how one total splits into 2–5 categories: applicants by source, roles by status.
- **Archetypes:** `table`, `detail`, `comparison`, `board`.
- **Not for:** values with no maximum (use the figure alone), more than 5 categories (keep the top 4 and group the rest as "Other"), or changes over time (use a sparkline from the [KPI strip](kpi-strip.md)).

## Anatomy

| Part | Size | Tokens |
| --- | --- | --- |
| Meter track | 4 px tall, 64–160 px wide inline, or the column width in a table; ends at `radius-full` | `surface-2`, with a 1 px inset `border` so it shows on `surface-2` rows |
| Meter fill | width set by `--value` as a percentage | `accent`; `warning` or `danger` only when the value crosses a threshold the product defines |
| Meter figure | `sm` with `tabular-nums`, 8 px after the track, written as the scale reads (`4/5`, `3.8`) | `text` |
| Distribution caption | `sm` label on the left, the total at `sm` on the right | `text-muted`, `text` |
| Distribution bar | 8 px tall, full width, 2 px gaps between segments, segment width set by `--share` | first category `accent`, then `accent` mixed with `surface` at 70% and 45%, the last `border-strong` |
| Legend | one row under the bar, wrapping; a 8 px square key, the name and the count | `text-muted` names, `text` counts |

## States

- **Loading:** the track alone, with no fill and no figure; the distribution bar as one `surface-2` bar with the legend rows replaced by 8 px tall bars 56 px wide.
- **Empty:** a meter with a value of zero keeps the track and shows `0/5`; a distribution with a total of zero shows the track and one `sm` line, `No applicants yet`, in place of the legend.
- **Error:** hide the fill, keep the track and put an en dash in place of the figure; the region's error message explains it once.
- **Threshold:** when a meter crosses its threshold, the fill turns `warning` or `danger` and the figure gains the word (`Over budget`), never the color alone.

## Accessibility

- A meter is `role="meter"` with `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, a label and an `aria-valuetext` that reads as a person would say it: `4 of 5 interviews done`.
- A distribution bar is `role="img"` with a label listing every category and count; the legend repeats the figures as text for sighted readers.
- Segments differ by position and by tone, and the 2 px gaps keep them apart when the tones are close; the legend order matches the bar order.

## HTML

```html
<div class="meters">
  <div class="meter" role="meter" aria-label="Interview loop" aria-valuemin="0" aria-valuemax="5" aria-valuenow="4" aria-valuetext="4 of 5 interviews done">
    <span class="meter__name">Interview loop</span>
    <span class="meter__track"><span class="meter__fill" style="--value: 80%"></span></span>
    <span class="meter__figure">4/5</span>
  </div>
  <div class="meter" role="meter" aria-label="Recruiting budget used" aria-valuemin="0" aria-valuemax="100" aria-valuenow="93" aria-valuetext="93% used, near the limit">
    <span class="meter__name">Budget used</span>
    <span class="meter__track"><span class="meter__fill is-warning" style="--value: 93%"></span></span>
    <span class="meter__figure">93% · Near limit</span>
  </div>
  <figure class="dist">
    <figcaption class="dist__caption">Applicants by source <span class="dist__total">1,284</span></figcaption>
    <div class="dist__bar" role="img" aria-label="Applicants by source: job boards 538, referral 412, LinkedIn 251, careers page 83">
      <span class="dist__seg" style="--share: 41.9%"></span>
      <span class="dist__seg" style="--share: 32.1%"></span>
      <span class="dist__seg" style="--share: 19.5%"></span>
      <span class="dist__seg" style="--share: 6.5%"></span>
    </div>
    <ul class="dist__legend">
      <li><span class="dist__key" aria-hidden="true"></span>Job boards <span class="dist__count">538</span></li>
      <li><span class="dist__key" aria-hidden="true"></span>Referral <span class="dist__count">412</span></li>
      <li><span class="dist__key" aria-hidden="true"></span>LinkedIn <span class="dist__count">251</span></li>
      <li><span class="dist__key" aria-hidden="true"></span>Careers page <span class="dist__count">83</span></li>
    </ul>
  </figure>
</div>
```

## CSS

```css
.meters { display: grid; gap: var(--space-16); }
.meter { display: grid; grid-template-columns: minmax(96px, 160px) minmax(64px, 1fr) auto; align-items: center; gap: var(--space-8); font-size: var(--text-sm); line-height: var(--leading-sm); }
.meter__name { color: var(--color-text-muted); }
.meter__track { display: block; height: var(--space-4); overflow: hidden; border-radius: var(--radius-full); background: var(--color-surface-2); box-shadow: inset 0 0 0 1px var(--color-border); }
.meter__fill { display: block; width: var(--value); height: 100%; border-radius: inherit; background: var(--color-accent); transition: width var(--duration-slow) var(--ease-out); }
.meter__fill.is-warning { background: var(--color-warning); }
.meter__fill.is-danger { background: var(--color-danger); }
.meter__figure { font-variant-numeric: tabular-nums; color: var(--color-text); }
.dist { display: grid; gap: var(--space-8); }
.dist__caption { display: flex; justify-content: space-between; gap: var(--space-8); font-size: var(--text-sm); line-height: var(--leading-sm); color: var(--color-text-muted); }
.dist__total { font-variant-numeric: tabular-nums; color: var(--color-text); }
.dist__bar { display: flex; gap: 2px; height: var(--space-8); }
.dist__seg { flex: 0 1 var(--share); min-width: var(--space-4); border-radius: var(--radius-sm); background: var(--color-accent); }
.dist__seg:nth-child(2), .dist__legend li:nth-child(2) .dist__key { background: color-mix(in oklch, var(--color-accent) 70%, var(--color-surface)); }
.dist__seg:nth-child(3), .dist__legend li:nth-child(3) .dist__key { background: color-mix(in oklch, var(--color-accent) 45%, var(--color-surface)); }
.dist__seg:nth-child(4), .dist__legend li:nth-child(4) .dist__key { background: var(--color-border-strong); }
.dist__legend { display: flex; flex-wrap: wrap; gap: var(--space-4) var(--space-16); padding: 0; list-style: none; font-size: var(--text-sm); line-height: var(--leading-sm); color: var(--color-text-muted); }
.dist__legend li { display: inline-flex; align-items: center; gap: var(--space-6); }
.dist__key { width: var(--space-8); height: var(--space-8); border-radius: var(--radius-sm); background: var(--color-accent); }
.dist__count { font-variant-numeric: tabular-nums; color: var(--color-text); }
```
