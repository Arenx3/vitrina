# Evals

A repeatable check that Vitrina makes better screens than the same agent without it, or than an earlier version of itself, and a record of how changes to the skill move that result.

Each eval run gives an agent the same redesign request on five sample projects, twice: once with the skill and once without, or once with the skill as it is and once with the skill at an earlier commit. The screens from both conditions are captured, shuffled into anonymous pairs, and scored by a person who does not know which side is which. The harness also records what the skill's own scripts measure on both conditions.

## Sample projects

| Project | Product | Stack | Tokens as found | Locale | Screens |
| --- | --- | --- | --- | --- | --- |
| `saas-dashboard` | Recurra, subscription billing | Next.js 15, Tailwind v4, shadcn/ui | `@theme` and shadcn variables | en-US | overview, customers, invoice |
| `ats` | Reclutia, applicant tracking | SvelteKit, Tailwind v3 | `tailwind.config.js` colors | es-MX | pipeline, vacantes (openings), candidato (profile) |
| `ecommerce` | Tostadero Brasa, coffee shop | Nuxt 3 | CSS custom properties | es-ES | catalogo, ficha (product), cesta (cart) |
| `landing` | Fisiocita, physiotherapy booking | Astro 5 | none, colors written inline | pt-BR | inicio (home), precos (pricing), cadastro (sign-up) |
| `mobile-web` | Plotshare, allotment plots for a council | React, Vite, PWA | `tokens.json` | en-GB | plots, plot, bookings (mobile first) |

Every project is small but real: its own data in seeds, fixtures or i18n files, and screens that use it. `eval.json` in each folder holds the request the agent receives, the screens to judge and what `discover.mjs` must report for it (the tests check this).

## Running an eval

You need Node 18+, the agent you want to evaluate, and a Chromium-based browser for the screenshots (found automatically, or set `VITRINA_BROWSER`).

1. **Prepare.** `node evals/run.mjs prepare` copies every project twice, into `<workspace>/<project>/with` and `/without` (or `/head` and `/base` with `--baseline`), and writes `evals/runs/<label>/tasks.md` with the exact prompt for each copy. The label defaults to the date and the commit; pass `--label` to choose one, and `--projects saas-dashboard,ats` for a subset. The workspace defaults to `vitrina-evals/<label>` in the system's temporary folder; pass `--workspace` to keep the copies somewhere else. It must be outside this repository, so neither agent finds the skill, or notes about it, in a parent folder.
2. **Run the agent.** Follow `tasks.md`: one new session per copy, started in that copy's folder, same agent and model for both conditions.
   - *With*: the skill installed, the request plus "Use vitrina." Stop when the gallery opens. Direction A of the explore run is the one judged, so the agent's own ordering counts.
   - *Without*: no design skill installed, the request plus where to write each screen (`eval-out/<screen>.html`).
   - When the agent asks a question, answer with the default it proposes.
3. **Collect.** `node evals/run.mjs collect <label>` finds each screen in both conditions, runs the static anti-slop checks on it, counts its loading, empty and error files, and captures it at desktop and mobile sizes with the rendered checks. Results go to `metrics.json`; screenshots to `captures/`.
4. **Blind.** `node evals/run.mjs blind <label>` shuffles the screen pairs and their sides into `blind/`, with a viewer (`index.html`), the judging guide (`JUDGE.md`) and an empty `scores.json`. The key that unblinds them is written beside the folder, never in it. Pass `--seed` to reproduce a shuffle.
5. **Judge.** Give the `blind/` folder, and nothing else, to someone who did not run the agent. They follow [judge.md](judge.md) and return `scores.json`.
6. **Mirror (model judges: always).** `node evals/run.mjs blind <label> --mirror` copies the same pairs, under the same ids, into `blind-mirror/` with left and right swapped and a fresh `scores.json`. Judge it in a new session that has not seen `blind/`. A model judge tends to favour one side whatever it shows; the second pass cancels that. Optional for a person.
7. **Score.** Put the returned sheets back and run `node evals/run.mjs score <label>`. It refuses a sheet with gaps, unblinds it, and writes `evals/results/<label>.json` plus a row in [results/README.md](results/README.md). With `blind-mirror/scores.json` present, a pair counts for a condition only when both passes pick it; a split verdict counts as a tie, and the rubric is the mean of both passes. The result also records how often the judge picked each side (`position`).

`evals/runs/` and the workspace are not committed; only `evals/results/` is. Keep the workspace until `collect` has run: it reads the agents' output from there.

## What is measured

| Measure | Where it comes from | Read it as |
| --- | --- | --- |
| Win rate | judge's preference per pair | share of pairs where the skill's screen was preferred, ties counting half. 50% means no difference |
| Mirror agreement | both passes, when there is a mirror pass | share of pairs where the two orders picked the same screen. Low agreement means the judge followed the side, not the design |
| Rubric | judge's eight pass/fail criteria: the five of the screen's basics, plus `distinctive`, `craft` and `composition` from the gate's rubric | share of criteria passed, over every pair (and both passes), for each condition |
| Blocks per screen | `slop-check.mjs` on each screen's HTML | anti-slop findings that block in the skill's own gate; lower is better |
| Rendered blocks per screen | the capture probe | centered blocks, tiny targets, overflow on mobile, low contrast as rendered |
| States | files next to each screen | share of loading, empty and error variants delivered |

The automated measures favor the skill by design, since it is built to pass them; they show whether it still does after a change. The judge's scores are the result that matters.

## Measuring a change to the skill

Put the two versions side by side in one run: `node evals/run.mjs prepare --baseline <git ref>` copies each project into `/head` and `/base`, and writes the skill twice beside them, `_skills/head/vitrina` from this checkout and `_skills/base/vitrina` from the ref. Every session gets "Use vitrina." and its own copy of the skill, nothing else; the judge sees pairs of the two versions, and the win rate is the share of pairs `head` won. The result records both commits and both recipe hashes.

Each result also records the commit and a hash of `reference/directions/`, so two separate runs, one before a change and one after, with the same agent, model and judge, can be compared row by row. One run of five projects gives 15 pairs: treat a move of less than about 15 points of win rate as noise, and look at the per-project numbers in the JSON before reading anything into it.

## Adding a project

Add a folder under `evals/projects/` with the project's files and an `eval.json`:

```json
{
  "id": "folder-name",
  "name": "Product name",
  "kind": "What it is, as the judge sees it",
  "product": ["tags from reference/directions.md"],
  "locale": "en-US",
  "screens": [{ "id": "kebab-id", "name": "Screen name", "file": "path/to/the/screen" }],
  "expect": { "framework": "as discover.mjs reports it", "tokens": "as discover.mjs reports it" },
  "prompt": "The redesign request, as a user would write it."
}
```

Use the product's own data and language, two or three screens with different jobs, and no `test` folder or `*.test.*` file names (the test runner would pick them up). Run `npm test` to check the project.
