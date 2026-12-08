# Eval results

One row per scored eval run, oldest first. `node evals/run.mjs score <label>` writes `<label>.json` here and rebuilds the table; do not edit the rows by hand. The protocol and what each column means are in [../README.md](../README.md).

Win rate is the share of blind pairs where the screen made with Vitrina was preferred, ties counting half. Rubric is the share of the five criteria passed. Blocks per screen and states come from the skill's own scripts, run on both conditions. Recipes is a hash of `reference/directions/`: rows with the same hash used the same recipes.

<!-- results:start -->
| Label | Commit | Recipes | Judge | Pairs | Win rate | Rubric with | Rubric without | Blocks/screen with | Blocks/screen without | States with | States without |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
<!-- results:end -->
