# Finance

Billing, banking, accounting, payments, lending, insurance and investing. People open these screens to check that a number is right; the design earns trust by making every figure easy to verify.

## Imagery

- **Subject:** the product's own documents: an invoice, a statement, a payout schedule. People appear only in a customer list's avatars.
- **Crop:** a document shown at 3:4, tilted 0°, cut by the panel edge at 15–25% of its height so it reads as one page of many.
- **Light:** flat. Documents sit on `surface` with the direction's one shadow or border, no drop shadow larger than `md`.
- **Background:** `bg`; a document panel on `surface-2`.
- **Stand-in:** the figure is the image. The hero is the period's main amount at `display` size in tabular figures, the currency code at `sm` in `text-muted` beside it, and a 12-point series under it drawn from the brief's records.

## Materials

- Paper and rules: 1 px `border` hairlines every row, a 2 px `text` rule above totals.
- Figures in the recipe's mono or `font-variant-numeric: tabular-nums`, right-aligned, decimals aligned on the separator.
- No texture on any surface that holds a figure.

## Motifs

- **Use:** a running total line; a period selector with explicit dates (`1–30 Nov 2026`); status chips with the document number (`INV-2026-0412 · Overdue 9 days`); a reconciliation tick next to matched rows.
- **Avoid:** coins, piggy banks, rockets, upward arrows on everything, shields, padlocks outside security settings, globe networks.

## Copy

- **Length:** headings 2–5 words; table labels 1–2 words; helper text 1 sentence of 8–16 words.
- **Use:** the exact name of the document and the state (`Invoice paid`, `Payout scheduled for 3 Dec`); amounts with currency and sign; due dates as dates.
- **Avoid:** `seamless`, `effortless`, `supercharge`, `unlock`, `financial freedom`, exclamation marks, rounded amounts where the record has cents.

## Palette

- **Neutrals:** cool, tinted toward hue 230–260 at chroma 0.010 or less, on `light-tinted` and `dark` directions; `light-neutral` keeps its grays.
- **Support tint:** selected rows and the current period on `color-mix(in oklch, var(--color-accent) 8%, var(--color-surface))`.
- **Meaning:** `success` and `danger` color only the figure and its sign, never the row background. A negative amount carries a minus sign as well as `danger`, so it reads in grayscale. The accent covers 5% or less of the first screen.

## Slop

- A hero chart with no axis values or dates.
- Amounts rounded to `$12.4k` in a table where users reconcile cents.
- Green and red as the only difference between paid and overdue.
- A 3D card mockup or a credit card graphic on a billing back office.
- Percent changes with no period (`+12%` versus what).
