# Runs and the gallery

A run is one round of directions: an `explore` or a `refine`. The gallery shows a run's previews side by side and saves the user's pick as the run's `choice.json`. This file fixes the folder layout and both JSON files, so the gallery, the quality gate and `apply` read the same things.

## Folder

```
.vitrina/runs/002-refine/
  run.json                  written by the agent when the run starts
  choice.json               written by the gallery when the user picks
  pop-subtle/               one folder per direction, named by its id
    tokens.json
    tokens.css              generated from tokens.json
    styles.css              the direction's components, shared by its previews
    pipeline.html           default variant of the screen "pipeline"
    pipeline.loading.html
    pipeline.empty.html
    pipeline.error.html
    candidate.html
    ...
```

- **Run id**: a three-digit sequence and the command, `001-explore`, `002-refine`. The next run takes the highest number plus one. A run that has a `choice.json` is never rewritten; changes go into a new run.
- **Direction id**: kebab-case, unique within the run. In `explore` it is the recipe id (`ledger`); in `refine` it adds the variation (`ledger-subtle`).
- **Preview files**: `<screen>.html` for the default variant and `<screen>.<state>.html` for `loading`, `empty` and `error`, with the screen ids of the brief. Any other file name is not a screen preview.
- **Assets**: a preview may load stylesheets, images or fonts stored in its direction folder by relative path. Nothing outside the run folder is served.
- **Theme**: the gallery switches modes by setting `data-theme="dark"` on the preview's `<html>` element and removing it for light, so the dark block must be `[data-theme="dark"]` as [tokens.md](tokens.md) specifies. A direction whose `theme` axis is `dark` opens in dark mode.

## `run.json`

```json
{
  "version": 1,
  "command": "refine",
  "parent": "001-explore",
  "from": "pop",
  "notes": "Menos rosa, más aire entre las tarjetas",
  "screens": [
    { "id": "pipeline", "name": "Pipeline de candidatos" },
    { "id": "candidate", "name": "Perfil del candidato" }
  ],
  "directions": [
    {
      "id": "pop-subtle",
      "recipe": "pop",
      "variation": "subtle",
      "adaptations": ["accent hue 350 → 15 to match the brand red", "radius md 8 → 6"],
      "warnings": [{ "check": "Glass by default", "reason": "the candidate panel floats over the pipeline board, and the blur keeps the board legible behind it" }],
      "rubric": { "focal point": 5, "hierarchy": 4, "spacing rhythm": 4, "alignment": 5, "states": 4, "distinctive": 4, "craft": 5, "composition": 4 }
    },
    { "id": "pop-medium", "recipe": "pop", "variation": "medium", "adaptations": ["density regular → compact"] },
    { "id": "pop-bold", "recipe": "pop", "variation": "bold", "adaptations": ["depth one-shadow → layered", "signature: hard offset shadows → 3px ink borders"] }
  ]
}
```

| Field | Rule |
| --- | --- |
| `version` | `1` |
| `command` | `explore` or `refine` |
| `parent` | `null` for `explore`; the run that was refined for `refine` |
| `from` | `refine` only: the id of the picked direction inside `parent` |
| `notes` | `refine` only: the user's notes from that pick, verbatim; may be empty |
| `screens` | the brief's key screens, `id` and `name`, in the order to show them; names in the project's language |
| `directions` | display order: the first is A, the second B. Users say "I like B", so never reorder a run the user has seen |
| `directions[].recipe` | the recipe the direction started from |
| `directions[].variation` | `refine` only: `subtle`, `medium` or `bold` |
| `directions[].adaptations` | every change from the recipe or the parent, one per entry, written as `token before → after` plus the reason |
| `directions[].warnings` | anti-slop **warn** findings that stay, each with the check name the gate prints and the reason it fits this product; at most two, see [gate.md](gate.md) |
| `directions[].rubric` | the rubric scores from [gate.md](gate.md), 1–5 for each of the eight criteria, written after scoring the contact sheets; the gate blocks any score under 4 |

Name, axes and signature come from each direction's `tokens.json`; do not repeat them here.

## `choice.json`

Written by the gallery. Read it; do not write it.

```json
{
  "version": 1,
  "run": "001-explore",
  "direction": "ledger",
  "letter": "B",
  "name": "Ledger",
  "action": "refine",
  "notes": "Calmer accent, keep the mono figures",
  "context": { "screen": "pipeline", "state": "default", "theme": "dark", "viewport": "desktop" },
  "at": "2026-12-07T10:30:00.000Z"
}
```

- `action` is `choose` (this is the one: go to `apply`) or `refine` (build variations of it).
- `notes` is the user's own text, possibly empty. Apply it to every variation, or while applying.
- `context` records what the user was looking at when they picked. A pick made in dark mode or on mobile is a hint about what they care about, not an instruction.
- The user can pick again; the file is replaced. Read it when the user says they are done, not earlier.

## Gallery

`explore` runs are created by `node scripts/explore.mjs --start` ([build.md](build.md)), which numbers the run and writes `run.json` with the adaptations it applied. Add the warnings and token changes the builders report.

Start the gallery from the project root after the gate passes:

```
node scripts/serve.mjs --open --lang <code>
```

- `--lang` is the language you speak to the user in (`es`, `en`): the gallery's labels, buttons and notices follow it; previews keep the product's own language. Without it the gallery follows the brief's locale, then the browser. It speaks English and Spanish, and falls back to English.
- It serves `http://127.0.0.1:4400/` (the next free port if 4400 is taken), shows the latest run and prints its URL. Give the user that URL too, in case no browser opened.
- If a gallery is already running for the project, the command prints its URL and exits; the open gallery switches to a new run as soon as its folder appears. Write the new run and tell the user it is there.
- Previews reload by themselves when their files change, so a rebuilt direction needs no restart.
- The server stops after 60 idle minutes with no gallery tab open, or with `node scripts/serve.mjs --stop`. While an agent's `--wait` is listening for a pick it stays up, so the link the agent gave still works when the user comes back; idle time counts again once the wait ends.

The user compares the directions in a grid, one at a time, or two at once with a split slider, switching screen, state (default, loading, empty, error), light or dark, and desktop (1440 × 900) or mobile (390 × 844). **Choose** and **Refine** save `choice.json`, with optional notes.

### Waiting for the pick

The pick should reach the agent by itself: the user picks in the gallery and the work goes on, with no message to the agent in between.

1. Right after showing the run, start `node scripts/serve.mjs --wait` as a background command (add `--timeout <minutes>`, default 60), then end the turn. Tell the user to pick in the gallery; there is no need to come back and say so.
2. While it waits, it writes `.vitrina/waiting.json` with the run and its process id. The gallery reads it: the pick dialog says the agent is waiting, and after a pick the banner says the agent has it and is carrying on, instead of asking the user to tell it.
3. When the user picks, it prints the pick and exits 0:

   ```
   Picked: A · Ledger, to refine (run 001-explore).
   Notes: more space between the verdict and the correction
   Seen on: candidato, default state, dark, desktop.
   Next: run node scripts/refine.mjs and follow reference/refine.md; the notes say what the three variations answer.

   { …choice.json… }
   ```

   Carry on with the next step at once. The pick is the user's answer; do not ask them to confirm it. Apply still shows its diff before writing anything.
4. Exit 2 means no pick before the timeout: start it again, or ask which letter they prefer.

Each run shown needs its own `--wait`: start one again after showing a refine round.

Agents that cannot run a command in the background tell the user to pick in the gallery and reply, then read `.vitrina/runs/<run>/choice.json`. Without a `choice.json`, ask which letter they prefer and carry on from their answer.
