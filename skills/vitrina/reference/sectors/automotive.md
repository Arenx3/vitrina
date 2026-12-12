# Automotive

Dealers, used-car marketplaces, workshops, parts, fleets and rentals. Buyers compare machines by numbers they care about; workshops track a vehicle through a job. The vehicle and its specification lead.

## Imagery

- **Subject:** the vehicle in three-quarter front view at 30–40° from the side, and its interior from the driver's seat; parts on a bench for workshops.
- **Crop:** 16:9 or 3:2 with the vehicle filling 70–85% of the width and 8–12% of space ahead of its nose.
- **Light:** low and hard, 4000–5600 K, a clear highlight line along the body side.
- **Background:** asphalt, a concrete floor, a plain wall; a continuous studio floor only for parts.
- **Stand-in:** the spec plate. Make and model at `2xl`, year and trim at `sm` in `text-muted`, then 4 measured specs from the brief in a 2 × 2 grid of large tabular figures with units (`148 kW`, `6.8 s 0–100`, `48,200 km`, `2022`), and the price set apart.

## Materials

- Machined: 1 px borders, small radii (the recipe's smallest on spec cells), sharp separation between cells.
- Figures in tabular numerals with the unit at `xs` beside them, never under.
- One texture at most: a 1 px diagonal hatch at 4% opacity in an empty or loading panel, drawn as an inline SVG pattern stroked in `currentColor` on an element colored `border`.

## Motifs

- **Use:** spec grids, mileage and year as filters, a stage track for workshop jobs (`Received · Diagnosis · Parts · Repair · Ready`), license plates or VIN suffixes as record ids, service intervals in km.
- **Avoid:** speedometer gauges as decoration, checkered flags, flames, tire tracks, speed lines, a car silhouette as every icon.

## Copy

- **Length:** headings 2–5 words; listing titles `Make Model Trim Year`; specs as label and number only.
- **Use:** numbers with units, the vehicle's history as facts (`1 owner`, `Service book complete`), workshop states as verbs (`Waiting for parts`).
- **Avoid:** `beast`, `head-turner`, `like new` without the mileage, `unbeatable deal`, superlatives with no figure.

## Palette

- **Neutrals:** cool or neutral, hue 220–260 at chroma 0.008 or less; dark directions sit at L 0.14–0.20 for the page, never pure black.
- **Support tint:** the selected trim, filter or job stage on `color-mix(in oklch, var(--color-accent) 14%, var(--color-surface))`.
- **Meaning:** paint colors appear only as swatches of the real paint, 16–20 px circles with a 1 px `border`; the accent never imitates a paint color of a listed vehicle.

## Slop

- Every vehicle in a glossy black studio with lens flares.
- A hero video placeholder with no vehicle data on the first screen.
- Specs as icons with no units.
- Red and black because cars are fast.
- Listing cards with the price larger than the model name and no mileage.
