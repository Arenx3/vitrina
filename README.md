# Vitrina

**Design directions you can see, built from your real product.**

[Español](README.es.md)

Vitrina is an agent skill for frontend design. It reads your project, then opens a gallery in your browser with 3–4 distinct, production-grade directions for **your actual screens, filled with your own domain data**. Pick one, refine it, and Vitrina writes the design tokens and a `DESIGN.md` back into your repo.

> Status: work in progress (v1). Follow the [roadmap](https://github.com/Arenx3/vitrina/issues).

## Install

```bash
npx skills add Arenx3/vitrina
```

Works with Claude Code, Cursor, Codex and other agents supported by the [skills CLI](https://github.com/vercel-labs/skills). Needs Node.js 18+.

## Usage

| Command | What it does |
| --- | --- |
| `explore` | Generates 3–4 directions for your key screens and opens the gallery |
| `refine` | Takes the winner and produces subtle, medium and bold variations |
| `apply` | Writes tokens (Tailwind v4 `@theme`, CSS variables, shadcn theme) and `DESIGN.md` |

Ask your agent in plain language, e.g. *"use vitrina to explore a new look for the dashboard"*.

## How it is different

- **Recipes, not adjectives.** Every direction is defined by measurable values: type scale, tracking, OKLCH palettes, border alpha, radius, elevation model, density, motion curves.
- **Real distance between options.** Directions must differ on at least 3 of 5 axes (theme, density, typography, depth, expressiveness), so you never get four copies with a different accent color.
- **Your screens, your data.** Previews render the screens that matter in your product with content taken from your domain. No lorem ipsum, no generic landing page.
- **Quality gate before you see anything.** Each direction is screenshotted and checked for hierarchy, contrast (WCAG), spacing rhythm and generic "template" patterns. Weak ones are rebuilt first.
- **Complete states.** Hover, press, focus, loading skeletons, empty and error states, motion tokens.
- **Light process.** At most two questions. Everything else is inferred from your code.

## What it writes in your project

- `.vitrina/`: gallery runs and your choices (add it to `.gitignore`).
- Design tokens in the format your stack uses.
- `DESIGN.md`: the chosen system and its rationale, so future work stays consistent.

## License

[MIT](LICENSE)
