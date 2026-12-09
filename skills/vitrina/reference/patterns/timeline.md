# Timeline

- **Use:** what happened to one record, newest first: stage changes, interviews, notes, emails, offers. It sits in a detail screen's main column or in its side column.
- **Archetypes:** `detail`.
- **Not for:** events of many records at once (use a table with a date column), or schedules in the future (use a list grouped by day).

## Anatomy

| Part | Size | Tokens |
| --- | --- | --- |
| Rail | 1 px line from each dot to the next, centered on the dots, absent after the last event | `border-strong` |
| Dot | 10 px circle with a 2 px ring; the newest or current event is filled | `surface` fill and `border-strong` ring; current: `accent` fill and ring |
| Gutter | 24 px from the list edge to the text | `--space-24` |
| Event | `base`, the verb in weight `lg` and the actor in the regular weight: `Offer sent by Lena Fischer` | `text` |
| Time | `xs`, under the event, a `<time>` with an absolute date and hour | `text-muted` |
| Note | `sm`, at most 2 lines, 4 px under the time; a quote or a figure from the event | `text-muted` |
| Spacing | 20 px between events, as padding so the rail stays continuous | `--space-20` |
| Day break | optional `xs` uppercase label when the day changes, 12 px above the first event of that day | `text-subtle` |

## States

- **Loading:** three events with the dots in `surface-2`, the event line as a bar 60% wide and the time as a bar 30% wide; `aria-busy="true"` on the list.
- **Empty:** one event, the record's creation (`Applied through Referral`), never an empty rail.
- **Error:** the newest events that did load, then one line with the cause and a retry button in place of the next event.
- **Long history:** show the newest 8 events and a `Show 24 earlier events` button at the end of the rail.

## Accessibility

- The timeline is an `<ol>` under a heading; each event is an `<li>` with its `<time datetime>`.
- The dots and the rail are decoration (`aria-hidden="true"` and a pseudo-element); the current event says so in text when it matters (`Current stage`).
- Relative dates (`2 days ago`) go in the `title` only; the visible date is absolute so it reads the same tomorrow.

## HTML

```html
<section class="timeline" aria-labelledby="timeline-title">
  <h2 class="timeline__title" id="timeline-title">Activity · Mariana Robles</h2>
  <ol class="timeline__list">
    <li class="timeline__item is-current">
      <span class="timeline__dot" aria-hidden="true"></span>
      <p class="timeline__event"><strong>Offer sent</strong> by Lena Fischer</p>
      <time class="timeline__time" datetime="2026-12-04T16:20">Dec 4, 4:20 pm</time>
      <p class="timeline__note">Base 92,000 EUR, start date Jan 12. Answer due Dec 11.</p>
    </li>
    <li class="timeline__item">
      <span class="timeline__dot" aria-hidden="true"></span>
      <p class="timeline__event"><strong>Moved to Offer</strong> by Lena Fischer</p>
      <time class="timeline__time" datetime="2026-12-03T10:05">Dec 3, 10:05 am</time>
    </li>
    <li class="timeline__item">
      <span class="timeline__dot" aria-hidden="true"></span>
      <p class="timeline__event"><strong>Final interview</strong> with Tomás Ferreira and Aisha Bello</p>
      <time class="timeline__time" datetime="2026-12-01T15:00">Dec 1, 3:00 pm</time>
      <p class="timeline__note">Scorecard 4.6 of 5: strong system design, asked about on-call load.</p>
    </li>
    <li class="timeline__item">
      <span class="timeline__dot" aria-hidden="true"></span>
      <p class="timeline__event"><strong>Applied</strong> through a referral from Diego Salazar</p>
      <time class="timeline__time" datetime="2026-11-12T09:41">Nov 12, 9:41 am</time>
    </li>
  </ol>
</section>
```

## CSS

```css
.timeline { display: grid; gap: var(--space-12); }
.timeline__title { font-size: var(--text-sm); line-height: var(--leading-sm); font-weight: var(--weight-sm); color: var(--color-text-muted); }
.timeline__list { margin: 0; padding: 0; list-style: none; }
.timeline__item { position: relative; display: flex; flex-direction: column; padding-inline-start: var(--space-24); padding-bottom: var(--space-20); }
.timeline__item:last-child { padding-bottom: 0; }
.timeline__item:not(:last-child)::before { content: ""; position: absolute; inset-inline-start: calc(var(--space-10) / 2); top: calc(var(--leading-base) / 2); bottom: calc(var(--leading-base) / -2); width: 1px; transform: translateX(-50%); background: var(--color-border-strong); }
.timeline__dot { position: absolute; inset-inline-start: 0; top: calc((var(--leading-base) - var(--space-10)) / 2); width: var(--space-10); height: var(--space-10); border: 2px solid var(--color-border-strong); border-radius: var(--radius-full); background: var(--color-surface); }
.timeline__item.is-current .timeline__dot { border-color: var(--color-accent); background: var(--color-accent); }
.timeline__event { font-size: var(--text-base); line-height: var(--leading-base); }
.timeline__event strong { font-weight: var(--weight-lg); }
.timeline__time { font-size: var(--text-xs); line-height: var(--leading-xs); letter-spacing: var(--tracking-xs); color: var(--color-text-muted); font-variant-numeric: tabular-nums; }
.timeline__note { max-width: 60ch; margin-top: var(--space-4); font-size: var(--text-sm); line-height: var(--leading-sm); color: var(--color-text-muted); }
```
