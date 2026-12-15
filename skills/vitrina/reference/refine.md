# Refine

A refine round turns one picked direction into three variations of it, built on the same screens, so the user can compare small, medium and large changes side by side. `scripts/refine.mjs` changes the tokens; the builders change the CSS and the previews to match.

## Contents

- [Where the round starts](#where-the-round-starts)
- [The three variations](#the-three-variations)
- [Answering the notes](#answering-the-notes)
- [Starting the run](#starting-the-run)
- [Lineage](#lineage)
- [Converging](#converging)

## Where the round starts

Run `node scripts/refine.mjs` from the project root. Without options it reads the latest run's `choice.json` and prints:

- the picked direction, its axis positions and its signature element
- the user's notes, quoted
- the round number (see [Converging](#converging))
- every legal move: the subtle adjustments and, per axis, the positions one step away

| Situation | Option |
| --- | --- |
| the user named a direction in chat ("refine C") instead of picking in the gallery | `--direction <id>` |
| refine a run other than the latest | `--from <run>` |
| the latest pick has `action: "choose"` | that is `apply`; refine only if the user asks again, with `--from <run>` |
| nobody has picked yet | the script stops; reopen the gallery and wait (`runs.md`) |

## The three variations

Each variation is a copy of the picked direction's folder with its `tokens.json` changed. Every variation must keep its axis positions exact (the gate's Axis mismatch check) and follow its rule (the gate's Variation rule check), measured against the picked direction.

| Variation | Rule | Option |
| --- | --- | --- |
| subtle | every axis keeps its position; only values move, each by at most one step | `--subtle op,op` |
| medium | exactly one axis moves exactly one position | `--medium axis=position` |
| bold | two or more axes move, to any position; or the signature element is replaced | `--bold axis=position,axis=position`, or `--signature "…"` with at most one move |

Subtle adjustments, one or more, applied in order:

| Op | Changes | Limit |
| --- | --- | --- |
| `type:+1`, `type:-1` | every text step one place along the ladder 11 · 12 · 13 · 14 · 15 · 16 · 18 · 20 · 22 · 24 · 26 · 28 · 30 · 32 · 36 · 40 · 44 · 48 · 52 · 56 · 60 · 64 · 72 px; line heights keep their ratio, rounded to even px | 1 step |
| `chroma:±0.01` … `chroma:±0.03` | chroma of accent, accent-hover, accent-text and focus in both modes; clamped to the expressiveness range (restrained 0.08–0.15, signature 0.12–0.20, bold 0.16–0.26) | 0.03 |
| `hue:±1` … `hue:±15` | accent hue in both modes; status colors move away if they come within 30° | 15° |
| `radius:±1`, `radius:±2` | radius sm, md and lg; full stays | 2 px |
| `space:+1`, `space:-1` | gap-item, gap-group, gap-section, pad-card and pad-page one place along the spacing scale | 1 step |

Control height, row height, icon size, sidebar and top bar widths belong to the density axis: a subtle variation never changes them.

The axis moves rewrite the tokens with the values of the target position, as the references give them:

| Axis | What a move rewrites |
| --- | --- |
| theme | the light palette's chroma and background lightness (`color.md`); `dark` only changes which mode is shown first |
| density | the density block and the type scale preset (`layout.md`, `typography.md`) |
| typography | families, imports and which text steps use the display face (`typography.md`) |
| depth | shadow levels in both modes (`depth.md`) |
| expressiveness | accent chroma, the spring easing (`color.md`, `motion.md`); if the accent hue cannot reach the new chroma inside sRGB, the nearest hue that can, at least 30° from the status colors |

Every color change is followed by a contrast fix: failing text roles step 0.02 in lightness until each pair passes.

## Answering the notes

Pick each variation so it answers the notes, then vary how far it goes. Notes are suggestions for direction, not for magnitude; the three variations give the user the magnitude to choose from.

| The notes say | subtle | medium | bold |
| --- | --- | --- | --- |
| calmer, less color | `chroma:-0.03` | expressiveness down one | expressiveness down, depth to borders |
| more room, too cramped | `space:+1` | density up one | density up, typography to serif-display |
| fit more on screen | `space:-1`, `type:-1` | density down one | density down, depth to borders |
| bigger, easier to read | `type:+1` | density up one | density up, typography to serif-display |
| softer, friendlier | `radius:+2` | depth borders → one-shadow | depth up, expressiveness up |
| warmer, cooler | `hue:±15` toward 60° or 250° | theme to light-tinted | theme to light-tinted, expressiveness up |
| more personality, push it | `chroma:+0.03` | expressiveness up one | two axes up, or a new signature |
| darker | `chroma:-0.02` | theme one position toward dark | theme to dark, depth to layered |

When the notes ask for something no move covers ("different icons", "rounder avatars"), keep it out of the tokens: it reaches the builders as the notes, which every task quotes.

When the notes ask for side navigation ("sidebar instead of the top bar", "barra lateral"), the script reads it, or pass `--navigation sidebar`: every variation's task names the recipe's sidebar form ([layout.md](layout.md), Navigation). It is a composition change, kept apart from the three token variations, so choose those as for any other note. A recipe that already lays out a sidebar has nothing to change.

When the notes are empty, ask nothing: use `space:+1` or `chroma:-0.02` for subtle, the first one-step move the script prints for medium, and for bold two axes moved to positions no other direction of the parent run had, so the user sees something new.

## Starting the run

Add `--start` to the command that printed the variations you want. The script:

1. creates `.vitrina/runs/NNN-refine/`
2. copies the picked direction's folder into `<recipe>-subtle/`, `<recipe>-medium/` and `<recipe>-bold/`, previews, `styles.css` and fonts included
3. writes each variation's new `tokens.json` and regenerates its `tokens.css`
4. writes `run.json` with `parent`, `from`, `notes`, `navigation` when it changes, and each direction's `variation` and `adaptations`
5. prints one build task per variation

Build as in `explore`: one subagent per task, in parallel, following the Variations section of `build.md`. Then gate (`gate.md`) and show with `node scripts/serve.mjs --open`: the gallery labels each direction with its variation. In the reply, give one line per variation: letter, variation, what changed on screen.

If a variation fails the gate twice, start the round again with a different adjustment or move for that variation; keep the other two.

## Lineage

Every refine run records where it came from, so any direction can be traced back to its explore run:

| Field in `run.json` | Holds |
| --- | --- |
| `parent` | the run whose pick was refined |
| `from` | the id of the picked direction inside `parent` |
| `notes` | the user's notes from that pick, verbatim |
| `navigation` | `sidebar` when the variations lay out the recipe's sidebar form; absent otherwise |
| `directions[].variation` | `subtle`, `medium` or `bold` |
| `directions[].adaptations` | every token change, with before and after values |

The gate compares each variation with `runs/<parent>/<from>/tokens.json`. The gallery shows the parent next to each refine run.

## Converging

A round counts every refine run on the path from the explore run: refining an explore pick is round 1. Most choices settle in 2–3 rounds.

- After round 3, suggest `apply` with the latest pick instead of another round.
- If the user picks the subtle variation twice in a row, the direction has converged: suggest `apply`.
- If the user rejects all three variations of a round, ask what is wrong in one question; if the answer moves the direction off its signature, run `explore` again with `--only` to keep the axes the user liked.
