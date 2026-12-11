# Eval results

One row per scored eval run, oldest first. `node evals/run.mjs score <label>` writes `<label>.json` here and rebuilds the table; do not edit the rows by hand. The protocol and what each column means are in [../README.md](../README.md).

Against is what the screens were compared with: `no skill`, or the commit (and recipe hash) of an earlier version of the skill. Win rate is the share of blind pairs where the screen made with this commit's Vitrina was preferred, ties counting half; with a mirror pass, a pair counts only when both orders agree, and a split counts as a tie. Mirror agreement is the share of pairs where they agreed (`–` without a mirror pass). Rubric is the share of the judge's criteria passed (eight since rubric v2), and Rubric against the same for the other side. Blocks per screen and states come from the skill's own scripts at this commit, run on both sides. Recipes is a hash of `reference/directions/`: rows with the same hash used the same recipes.

<!-- results:start -->
| Label | Commit | Recipes | Against | Judge | Pairs | Win rate | Mirror agreement | Rubric | Rubric against | Blocks/screen | Blocks/screen against | States | States against |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-11-v1-v2 | 196a8db | 20754c6282 | 57201d4 (42d2e6a629) | claude-sonnet-5-5 (blind model judge) | 15 | 57% | 67% | 83% | 79% | 0 | 0 | 100% | 100% |
<!-- results:end -->
