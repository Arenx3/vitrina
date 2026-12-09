# Score ring

- **Use:** one score on a fixed scale of 100 that a person compares against a threshold: a candidate's match, a profile's completeness, a role's health. It comes in three sizes: 20 px inline in a row, 64 px in a card or a facts column, 120 px as the hero of a detail or a dashboard.
- **Archetypes:** `detail`, `comparison`, `dashboard`, `landing`.
- **Not for:** values without a fixed maximum, two or more series (use [meters](meters.md) on a shared scale), or more than one 120 px ring per screen.

## Anatomy

| Part | Size | Tokens |
| --- | --- | --- |
| Ring | 20, 64 or 120 px square; a circle of `r` 15.9155 in a 36-unit viewBox, so its length is 100 and `stroke-dasharray` takes the score directly | — |
| Track | stroke 3 units (1.7 px at 20 px, 5.3 px at 64 px, 10 px at 120 px), full circle | `surface-2` |
| Fill | same stroke, rounded caps, starts at 12 o'clock and runs clockwise | `accent`; `warning` under the product's threshold, `danger` under its floor |
| Figure | centered in the ring: `xl` at 64 px, `display` (or `3xl`) at 120 px, `tabular-nums`; none at 20 px, where the figure sits beside the ring at `sm` | `text`, `--family-3xl` |
| Scale | `xs` under the figure at 120 px: `of 100` | `text-muted` |
| Caption | beside the ring, 16 px away: the name at `sm` weight `lg` and one `xs` line with the threshold or the reason | `text`, `text-muted` |

## States

- **Loading:** the track alone with no fill and the figure as a `surface-2` bar 40% of the ring wide; `aria-busy="true"` on the figure.
- **Empty:** no score yet: the track, an en dash for the figure and the caption says what produces it (`Needs 2 scorecards`).
- **Error:** the track and an en dash; the region's error message carries the retry.
- **Change:** when the score updates, the fill eases from the old value over `duration-slow` with `ease-out`; reduced motion jumps to it.

## Accessibility

- The SVG is decoration (`aria-hidden="true"`); the figure and the scale are text, so the score reads as `Match 86 of 100` in order.
- Below the threshold the caption says it in words (`Below the 70 bar`); the warning color is never the only sign.
- At 20 px the score must sit beside the ring as text: a ring that small carries no figure.

## HTML

```html
<div class="rings">
  <figure class="ring ring--lg">
    <span class="ring__dial">
      <svg class="ring__svg" viewBox="0 0 36 36" aria-hidden="true"><circle class="ring__track" cx="18" cy="18" r="15.9155"/><circle class="ring__fill" cx="18" cy="18" r="15.9155" stroke-dasharray="86 100"/></svg>
      <span class="ring__figure">86<span class="ring__scale">of 100</span></span>
    </span>
    <figcaption class="ring__caption"><span class="ring__name">Match for Senior backend engineer</span><span class="ring__note">Above the 70 bar on 5 of 6 criteria</span></figcaption>
  </figure>
  <figure class="ring ring--md">
    <span class="ring__dial">
      <svg class="ring__svg" viewBox="0 0 36 36" aria-hidden="true"><circle class="ring__track" cx="18" cy="18" r="15.9155"/><circle class="ring__fill is-warning" cx="18" cy="18" r="15.9155" stroke-dasharray="64 100"/></svg>
      <span class="ring__figure">64</span>
    </span>
    <figcaption class="ring__caption"><span class="ring__name">Profile completeness</span><span class="ring__note">Below the 70 bar: no work sample yet</span></figcaption>
  </figure>
  <p class="ring ring--sm">
    <svg class="ring__svg" viewBox="0 0 36 36" aria-hidden="true"><circle class="ring__track" cx="18" cy="18" r="15.9155"/><circle class="ring__fill" cx="18" cy="18" r="15.9155" stroke-dasharray="78 100"/></svg>
    <span class="ring__inline">Role health 78</span>
  </p>
</div>
```

## CSS

```css
.rings { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-24) var(--space-40); }
.ring { display: flex; align-items: center; gap: var(--space-16); }
.ring__dial { position: relative; display: inline-grid; flex: none; place-items: center; }
.ring__svg { display: block; transform: rotate(-90deg); }
.ring__svg circle { fill: none; stroke-width: 3; }
.ring__track { stroke: var(--color-surface-2); }
.ring__fill { stroke: var(--color-accent); stroke-linecap: round; transition: stroke-dasharray var(--duration-slow) var(--ease-out); }
.ring__fill.is-warning { stroke: var(--color-warning); }
.ring__fill.is-danger { stroke: var(--color-danger); }
.ring--lg .ring__svg { width: 120px; height: 120px; }
.ring--md .ring__svg { width: 64px; height: 64px; }
.ring--sm .ring__svg { width: 20px; height: 20px; }
.ring--sm { gap: var(--space-8); }
.ring__figure { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; font-family: var(--family-3xl, var(--font-sans)); font-size: var(--text-xl); line-height: var(--leading-xl); font-weight: var(--weight-xl); font-variant-numeric: tabular-nums; }
.ring--lg .ring__figure { font-size: var(--text-display, var(--text-3xl)); line-height: var(--leading-display, var(--leading-3xl)); letter-spacing: var(--tracking-display, var(--tracking-3xl)); font-weight: var(--weight-display, var(--weight-3xl)); }
.ring__scale { display: block; font-family: var(--font-sans); font-size: var(--text-xs); line-height: var(--leading-xs); letter-spacing: var(--tracking-xs); font-weight: var(--weight-xs); color: var(--color-text-muted); }
.ring__caption { display: flex; flex-direction: column; gap: var(--space-2); max-width: 28ch; }
.ring__name { font-size: var(--text-sm); line-height: var(--leading-sm); font-weight: var(--weight-lg); }
.ring__note { font-size: var(--text-xs); line-height: var(--leading-xs); color: var(--color-text-muted); }
.ring__inline { font-size: var(--text-sm); line-height: var(--leading-sm); font-variant-numeric: tabular-nums; }
```
