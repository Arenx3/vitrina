# Travel and hospitality

Hotels, hostels, rentals, tours, airlines and travel planning. People buy a place and a time; the screen must show where, when and what it costs per night or per person without a search.

## Imagery

- **Subject:** the place as a guest meets it: the room from the door, the view from the window, the street outside, the breakfast table. One wide destination shot per page at most.
- **Crop:** 3:2 for rooms and places, 4:5 for details; horizons level and in the upper third.
- **Light:** golden hour or soft daylight, 4000–5500 K.
- **Background:** the real place; no generic beach for a city hotel.
- **Stand-in:** the ticket or stay card. Place and dates at `xl`, the nights or the route as a line with two ends (`Lisbon → Porto`, `12–15 Mar · 3 nights`), 3 facts from the brief (room type, guests, board), the total and the per-night price.

## Materials

- Tickets and passes: cards with a perforation line (a 1 px dashed `border` with 6 px notches) between the trip and its price.
- Dates and times in tabular figures; time zones named when they differ.
- One texture at most: a map or route line in `border-strong` at 1 px behind the hero, never behind text.

## Motifs

- **Use:** date ranges, nights, guests, check-in and check-out times, distances in minutes, cancellation terms as a date (`Free cancellation until 10 Mar`), ratings as a number with the count (`8.9 · 412 reviews`).
- **Avoid:** airplanes on every heading, suitcases, globe spinners, passport stamps, palm trees, `wanderlust` script.

## Copy

- **Length:** headings 2–6 words; room and tour names 2–5 words; descriptions 2 sentences of 12–20 words.
- **Use:** the place's real name, what is included as a list, times and prices with the currency, the policy in one sentence.
- **Avoid:** `paradise`, `hidden gem`, `unforgettable`, `escape`, `book now before it's gone`, fake scarcity.

## Palette

- **Neutrals:** warm, hue 60–90 at chroma 0.008–0.015 on `light-tinted` and `dark` directions.
- **Support tint:** selected dates and the chosen room on `color-mix(in oklch, var(--color-accent) 12%, var(--color-surface))`; the date range between ends on half that.
- **Meaning:** `success` for free cancellation and included items, `warning` for conditions, `danger` only for unavailable dates; prices never change color for a discount, they show the old price struck through in `text-muted`.

## Slop

- A full-screen beach video above the search.
- Countdown timers and `3 people are looking at this`.
- Prices without the dates they apply to.
- Teal and coral for every destination.
- Star ratings drawn with no count of reviews.
