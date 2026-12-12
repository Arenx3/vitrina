# Real estate

Agencies, rentals, property management, mortgages and housing. People decide where they will live or what they will own; they need the space, the place and the price in that order.

## Imagery

- **Subject:** rooms in daylight from a corner at standing height (1.4–1.6 m) so two walls and a window show; the facade and the street for location.
- **Crop:** 3:2 for listings with straight verticals; 4:3 for floor plans.
- **Light:** daylight through the windows, 5000–6500 K, interior lights off.
- **Background:** the real room, decluttered; no virtual staging labelled as real.
- **Stand-in:** the floor-plan card. Rooms from the brief drawn as rectangles in 1 px `text-muted` lines at true proportions, each labelled with its name and m², the total area at `2xl` and the address under it.

## Materials

- Architectural: thin rules, square or small-radius corners, generous white space (the recipe's largest section gap between listing groups).
- Measurements in tabular figures with units (`86 m²`, `3 bd · 2 ba`, `4th floor`).
- No texture; photos carry the material.

## Motifs

- **Use:** area, rooms and floor as the first facts; a map pin numbered like its list item; price per m²; availability dates; energy rating as a letter on a 7-step scale.
- **Avoid:** house-with-chimney icons, keys, handshake photos, `SOLD` banners at 45°, sparkles on new listings.

## Copy

- **Length:** listing titles 4–8 words naming type, area and neighborhood; descriptions 2–3 sentences of 12–20 words.
- **Use:** facts first (`2-bedroom, 74 m², south-facing balcony`), distances in minutes on foot, contract terms as numbers (`12-month lease`, `1 month deposit`).
- **Avoid:** `dream home`, `stunning`, `must see`, `cozy` for small, `luxury` without a fact, all-caps headlines.

## Palette

- **Neutrals:** neutral to slightly warm, hue 60–90 at chroma 0.006 or less, so photos keep their own color.
- **Support tint:** the hovered or selected listing and its map pin on `color-mix(in oklch, var(--color-accent) 10%, var(--color-surface))`.
- **Meaning:** availability uses `success` (available), `warning` (reserved) and `text-muted` (let or sold); the accent marks only the user's own choices (saved, compared, scheduled).

## Slop

- Full-bleed drone shots of skylines on a rental search.
- Price as the biggest element on every card with no area.
- Map and list that do not share numbers.
- Gold and black for every agency.
- Gray boxes with a camera icon where photos should be.
