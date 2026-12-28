# Anti-slop

Patterns that make an interface look generated: chosen because they were the easy answer, not because the product needed them. Each entry has a signal that can be detected in the preview's HTML and CSS, and what to do instead. A direction with any **block** finding is rebuilt before the user sees it; **warn** findings need a reason written in `run.json` or a fix.

A recipe may keep one **warn** pattern on purpose when it is the direction's signature element and the recipe says so; it is recorded in `run.json` like any accepted warning. Block patterns have no exemption.

The gate in [gate.md](gate.md) detects these signals: `scripts/slop-check.mjs` reads the ones in HTML, CSS and tokens, and `scripts/capture.mjs` measures the ones that need layout (Everything centered, Everything bold, Flat hierarchy, Weak type contrast, Uniform spacing, Single surface, Template fingerprint, Tiny targets, Uneven control row, Text on loud color, and the mobile signals below).

## Color and surface

| Pattern | Signal | Level | Instead |
| --- | --- | --- | --- |
| Violet-blue gradient | a gradient whose stops include hues in 250–330 and span more than 40° of hue | block | solid surfaces; gradients follow [color.md](color.md) |
| Gradient text | `background-clip: text` with a gradient | block | solid color; emphasis through size or weight |
| Text on loud color | text on a saturated mid-tone surface, L 0.50–0.90 with C over 0.10, wider than a control: a band, a card, a tile, a block behind a word | block | the hue's tint (`accent-soft`) with `text`, or a deep shade at L 0.36–0.40 with white text; full chroma on rules, segments, progress and controls ([color.md](color.md), Text on color) |
| Glow | a colored `box-shadow` or `drop-shadow` (chroma > 0.05) with blur ≥ 16 px | block | neutral two-layer shadows from [depth.md](depth.md) |
| Decorative blobs | blurred shapes (`filter: blur` ≥ 40 px or large radial gradients) placed behind content | block | nothing, or the recipe's signature |
| Glass by default | `backdrop-filter: blur()` on cards or in-page panels | warn | opaque surfaces; blur only for overlays and sticky headers |
| Accent sprawl | more than one non-status hue with chroma ≥ 0.08 in a `restrained` or `signature` direction | warn | one accent hue; status colors keep their roles |
| Harsh dark mode | `bg` L < 0.05 together with `text` L > 0.99 | warn | lightness map in [color.md](color.md) |

## Type

| Pattern | Signal | Level | Instead |
| --- | --- | --- | --- |
| Default font only | the only family is one of Inter, Roboto, Arial, Helvetica, Open Sans, Poppins, Montserrat or `system-ui`, and the project does not already use it | warn | a pairing from [typography.md](typography.md) |
| Flat hierarchy | the largest and smallest text sizes on a screen differ by a factor under 1.5 | warn | a scale with real steps |
| Everything bold | more than 30% of visible text, by characters, at weight ≥ 600; on a loading, empty or error variant only its `[data-primary]` region counts | warn | weight for headings and key values only |
| Weak type contrast | the largest text on the default screen under 2× the body size | block | a hero figure or display title at 2× the body or more ([build.md](build.md)) |

## Layout and shape

| Pattern | Signal | Level | Instead |
| --- | --- | --- | --- |
| Everything centered | more than 40% of text blocks `text-align: center` (labels inside buttons, chips, tabs and options do not count), or any centered paragraph longer than 2 lines | block | start-aligned text; center only empty states and single-line hero titles |
| Round everything | `radius-md` ≥ 12 px outside the round family, or more than 3 radius values on a screen | warn | a radius family from [depth.md](depth.md) |
| Uniform spacing | more than 75% of gaps between siblings use the same value; containers alike (the rows of one list) give at most 3 gaps together | warn | the proximity rule in [layout.md](layout.md) |
| Stripe cards | a colored `border-left` (or inline-start) of 2 px or more on three or more cards or callouts | warn | status through icon and soft background; a leading bar only marks the selected item |
| Feature trio | a run of 3 or 4 sibling cards with identical icon + heading + paragraph structure on a screen that is not a marketing page; the items of an `<ol>` (a sequence of steps) and runs of 5 or more (a list of records) do not count | warn | the structure the real screen has |
| Card soup | a card inside a card, measured on the rendered boxes: a card has its own background over its parent's, a border or a shadow, a radius, and is at most 60% of the viewport wide (wider is a surface, such as a page panel). Without a browser it is guessed from class names (`card`, `job-card`, `card--compact`; never parts such as `card-top`) and said to be approximate | warn | cards only for items that are separate objects; sections separate with space |
| Uneven control row | boxed controls side by side (a button, field, select or toggle with its own border or fill; ghost buttons, checkboxes, tabs and textareas left out), overlapping vertically and at most 24 px apart, whose heights differ by more than 2 px | warn | one control height for the row: `control-h` beside fields, the small size only where every control in the row takes it |
| Crowded top bar | on the desktop capture of a default screen, a top bar whose navigation holds more than 5 area links in one run; section tabs inside `main` are not the top bar | warn | past 5 areas, the recipe's sidebar form ([layout.md](layout.md), Navigation) |
| Single surface | one surface treatment or none on the default screen: every region on the same box | warn | at least two treatments, such as a sunken band, a raised panel or a ruled table, chosen by the recipe's depth |
| Template fingerprint | a default sans as the only family, one radius on every box and control, and grey-bordered boxes on one background as the only surface; all three block, two warn | block | the recipe's pairing, its radius family and its surface ladder ([depth.md](depth.md)) |

## Content

| Pattern | Signal | Level | Instead |
| --- | --- | --- | --- |
| Placeholder text | "lorem", "ipsum", "dolor sit", "placeholder", "sample text" | block | content from the brief |
| Placeholder entities | "John Doe", "Jane Doe", "Acme", "Foo", "Bar", "Example Corp", "example.com", "123 Main St", "Your Company" | block | names and records from the project's fixtures, seeds or domain |
| Emoji as icons | Extended_Pictographic characters in headings, buttons, labels, nav or list markers | block | one icon set at the size and stroke from [layout.md](layout.md) |
| Hype copy | "unlock", "supercharge", "seamless", "effortless", "revolutionize", "elevate", "empower", "next-level", "game-changer", "all-in-one" | warn | words from the product's own strings that say what the screen does |
| Invented metrics | trend chips ("+12.5%") on every metric card, round vanity numbers ("10x", "99.9%") that are not in the domain data | warn | numbers from the data; a trend only when a comparison period exists |
| Generic greeting | "Welcome back" followed by a placeholder or a made-up name | warn | the page's job as its title |

## Accessibility shortcuts

| Pattern | Signal | Level | Instead |
| --- | --- | --- | --- |
| Silent icon button | a `button` or `a` without text content, `aria-label` or `aria-labelledby` | block | a label; a tooltip for sighted users too |
| Removed focus | `outline: none` or `outline: 0` without a `:focus-visible` rule on the same element | block | the focus ring in [states.md](states.md) |
| Hover-only action | an element hidden at rest and shown only on `:hover`, with no `:focus-within` or touch path | block | always visible, or reachable through a menu |
| Tiny targets | an interactive element whose hit area is smaller than 24 × 24 px; a checkbox counts its label, a stretched link the box its `::after` covers, and a link inside running text is exempt | block | sizes from [layout.md](layout.md) |

## Mobile at 390 px

A static mobile view shows only what fits. These signals are measured on the 390 × 844 capture.

| Pattern | Signal | Level | Instead |
| --- | --- | --- | --- |
| Clipped text | text cut by a box with `overflow: hidden` or `clip`, or by the viewport, with no ellipsis or line clamp showing the cut | block | let it wrap; shorten a single line with `text-overflow: ellipsis` |
| Hidden columns | a table that scrolls sideways with its first column, so columns are cut or out of view and the rows lose their names | block | one card per row up to 5 columns; past that, or for a comparison, horizontal scroll with the first column sticky ([layout.md](layout.md)) |
| Cut-off chrome | a navigation item cut by the edge of a sideways scroller with no fade; with items wholly out of view and nothing showing the row scrolls, a warn | block | a bottom tab bar for up to 5 destinations, a menu, or a `mask-image` fade on the scroller's edge |
| Small tap size | a field, or a solid labelled button (the primary action), under 44 px tall | warn | size it from `control-h`, which `tokens.css` raises to 44 px below 768 px ([layout.md](layout.md)) |
| Primary action out of reach | the first control painted in `accent` starts more than 2 screens (1688 px) down and none is fixed or sticky | warn | the action in the first screen, or a sticky bar |
| Repeated heading | the page's `h1` text twice in the first screen, outside navigation and controls | warn | say it once; give the second spot the next fact |
