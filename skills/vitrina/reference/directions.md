# Directions

Twelve recipes. Each one is a complete `tokens.json` (see [tokens.md](tokens.md)) plus how to build with it:

| Section | Holds |
| --- | --- |
| Signature | the one element that identifies the direction on every screen |
| Build notes | rules for the whole interface: shell, components, where the accent goes |
| Composition | the layout of each screen archetype: `navigation`, `table`, `board`, `detail`, `comparison`, `dashboard`, `form`, `landing` |
| Craft | 6–10 details built to the number on every screen that has the element |
| Hero moments | the one element each archetype leads with, built from the product's own records |

`explore.mjs` gives each key screen an archetype (from `brief.screens[].archetype`, or from the words of its name and regions) and puts the matching Composition and Hero moment rows into each build task. Load this file to pick directions; load only the recipes you pick.

## Library

| Recipe | theme | density | typography | depth | expressiveness | Signature |
| --- | --- | --- | --- | --- | --- | --- |
| [Ledger](directions/ledger.md) | light-neutral | compact | sans-accent | one-shadow | restrained | mono tabular figures |
| [Atelier](directions/atelier.md) | light-tinted | spacious | serif-display | layered | signature | Fraunces titles on warm paper |
| [Nocturne](directions/nocturne.md) | dark | compact | single-sans | layered | restrained | depth from lightness alone |
| [Signal](directions/signal.md) | light-neutral | regular | single-sans | borders | bold | acid lime blocks |
| [Console](directions/console.md) | dark | compact | sans-accent | borders | bold | mono headers, amber for live state |
| [Clinic](directions/clinic.md) | light-tinted | spacious | single-sans | one-shadow | restrained | short steps, 48 px controls |
| [Gallery](directions/gallery.md) | light-neutral | spacious | serif-display | one-shadow | bold | condensed headlines, ultramarine sections |
| [Studio](directions/studio.md) | dark | spacious | serif-display | borders | restrained | serif titles on warm near-black |
| [Harbor](directions/harbor.md) | dark | regular | single-sans | one-shadow | signature | hashed avatar colors |
| [Pop](directions/pop.md) | light-tinted | regular | sans-accent | one-shadow | bold | hard offset shadows |
| [Marquee](directions/marquee.md) | dark | regular | serif-display | layered | bold | gold ticket cards |
| [Manual](directions/manual.md) | light-neutral | spacious | sans-accent | borders | signature | mono section numbers, title rule |

Every pair of recipes differs on at least 3 of the 5 axes, so any 3 or 4 of them satisfy the distance rule as they are. The rule applies again as soon as a recipe is adapted.

## Product tags

The brief describes the product with 1–3 of these tags. Each recipe lists the tags it fits and the tags it must not be used for.

| Tag | Covers |
| --- | --- |
| `data-dense` | back offices, finance, inventory, admin tables |
| `b2b-saas` | CRM, ATS, project, support and team tools |
| `devtools` | developer tools, infrastructure, monitoring, logs |
| `analytics` | dashboards, BI, research |
| `ecommerce` | stores, marketplaces, checkout |
| `marketing` | landing pages, product and launch sites |
| `editorial` | magazines, blogs, reading, documentation |
| `health` | care, clinics, wellness |
| `public-service` | government, utilities, nonprofits, official forms |
| `education` | courses, learning apps, schools |
| `consumer` | social, lifestyle, personal apps |
| `creative` | design, media, music and photo tools |

| Recipe | Best fit | Avoid for |
| --- | --- | --- |
| Ledger | data-dense, b2b-saas, analytics, public-service | marketing, consumer, editorial |
| Atelier | editorial, marketing, education, creative, health | data-dense, devtools |
| Nocturne | devtools, analytics, data-dense, b2b-saas | public-service, health, consumer |
| Signal | consumer, ecommerce, marketing | data-dense, public-service, health |
| Console | devtools, data-dense | consumer, editorial, health, public-service, marketing |
| Clinic | health, public-service, education | devtools, creative |
| Gallery | marketing, ecommerce, creative | data-dense, b2b-saas, devtools |
| Studio | creative, consumer, editorial | public-service, data-dense, health |
| Harbor | b2b-saas, consumer, analytics | public-service, editorial, marketing |
| Pop | consumer, education, ecommerce, marketing | data-dense, health, public-service, devtools |
| Marquee | consumer, marketing, ecommerce | public-service, data-dense, devtools, health |
| Manual | editorial, public-service, devtools, education, health | consumer, ecommerce |

## Picking 3–4 directions

`node scripts/explore.mjs` applies these steps to `.vitrina/brief.json` and prints the plan; `--start` also writes the run. It guesses the density of the key screens from the words in their regions (a table with 8 or more columns, logs, boards, forms…): pass `--density` when the guess is wrong, `--only` to use recipes the user asked for, and `--count` to force 3 or 4.

1. **Exclude** every recipe whose "Avoid for" contains one of the brief's tags.
2. **Score** the rest: +2 for each brief tag in "Best fit", +1 if the recipe's density matches the key screens:

   | The key screens are mostly | Density |
   | --- | --- |
   | tables with 8+ columns or 25+ visible rows, logs, spreadsheets | `compact` |
   | dashboards, lists, inboxes, settings | `regular` |
   | forms, reading, onboarding, landing and product pages | `spacious` |

3. **Choose** the highest scores: 4 recipes when at least 4 score 2 or more, otherwise 3. On a tie, prefer the set that has both a light-first and a dark-first recipe, unless the brief rules out a mode.
4. **Separate accents.** Accent hues in one run are at least 40° apart. If two chosen recipes are closer, rotate the lower-scoring one's accent to the nearest hue that clears 40° and stays 30° from `success` and `danger`, keep its L and C ranges from [color.md](color.md), and check contrast again.

## Adapting a recipe

A recipe changes only in these ways. Anything else means picking a different recipe.

| Change | When | Then check |
| --- | --- | --- |
| accent hue → brand hue | the brief has a brand color: the first direction whose expressiveness holds its chroma at the brand hue takes it (usually A), the others keep their own hues | keep each role's L and C, clamp to gamut, check contrast; a brand hue in 60–220 that cannot hold its chroma at L 0.48 uses the light-accent form from [color.md](color.md), and a light accent outside 60–220 becomes the usual dark one |
| primary family → project font | the project ships a font and no picked recipe uses it: direction A takes it ([typography.md](typography.md)) | the typography position, then the distance rule |
| density by one position | the key screens demand it (a `spacious` recipe for a product made of large tables) | every density token from [layout.md](layout.md), then the distance rule |
| accent hue rotation | step 4 above | contrast |

Record each direction's recipe id and every adaptation in `run.json`, so `refine` and `apply` start from the same values.
