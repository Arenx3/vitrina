# Eval results

One row per scored eval run, oldest first. `node evals/run.mjs score <label>` writes `<label>.json` here and rebuilds the table; do not edit the rows by hand. The protocol and what each column means are in [../README.md](../README.md).

Against is what the screens were compared with: `no skill`, or the commit (and recipe hash) of an earlier version of the skill. Win rate is the share of blind pairs where the screen made with this commit's Vitrina was preferred, ties counting half. Rubric is the share of the judge's criteria passed (eight since rubric v2), and Rubric against the same for the other side. Blocks per screen and states come from the skill's own scripts at this commit, run on both sides. Recipes is a hash of `reference/directions/`: rows with the same hash used the same recipes.

<!-- results:start -->
| Label | Commit | Recipes | Against | Judge | Pairs | Win rate | Rubric | Rubric against | Blocks/screen | Blocks/screen against | States | States against |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
<!-- results:end -->
