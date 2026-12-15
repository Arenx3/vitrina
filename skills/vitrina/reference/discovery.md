# Discovery

Discovery turns the project into `.vitrina/brief.json`, the file every later step reads instead of the code. A script collects the facts; the agent makes the decisions the script cannot.

## 1. Collect facts

```bash
node scripts/discover.mjs <project-root>
```

Paths to scripts are relative to the folder that holds `SKILL.md`. The script prints JSON: the sector, stack, Tailwind version, shadcn and component libraries, icon set, dark mode strategy and the mode the app opens in (`stack.defaultMode`: `dark`, `light`, `system`, or `null` when the code does not say), tokens, fonts, ranked routes, models, content sources, locale, brand signals, accessibility signals. It skips dependencies, build output, `.env` files, keys and credentials. Test code (`tests/`, `__tests__/`, `e2e/`, `*.test.*`, `*.spec.*`) does not count toward stack, tokens, fonts, routes, models or locale, but fixtures inside it still appear as content sources.

Read its output before opening any file, and do not re-derive what it reports.

- **Monorepo**: if `workspaces` lists several apps, use the one the user named; otherwise the one with the most routes. Run the script again on that app's folder. An app folder with no README of its own reports the repository's README (`project.readme.file` starts with `../`), so the summary and the sector still come from it.
- **App beside a backend**: a repository root with no `package.json` lists each top folder that holds one as a workspace with `app: true` (`frontend/`, `web/`, `app/`, `client/` first). Run the script on that folder. From there, `models` also holds the repository's models outside it, such as Django models in `backend/`, each with `outside: true` and a `file` that starts with `../`.
- **Locale**: `locale.primary` weighs every signal: an explicit default locale (6), the i18n `lng` (5), the language of the screens' copy (3), the first language a `supportedLngs` or `LANGUAGES` list names and a regional tag in code such as `"es-MX"` (2 each), the `<html lang>` of the template (1) and the fallback language (0.5). The language that weighs most wins, with the region of its strongest regional tag.
- **`stats.truncated` is true**: the project has more than 20,000 files. Run the script on the app's own folder.

## 2. Decide the product tags and the sector

Pick 1–3 tags from the vocabulary in [directions.md](directions.md), using the README summary, the models and the routes. Most products need 2. Order them by weight: the first tag decides ties when picking directions.

Then the sector, the world the product serves ([sectors.md](sectors.md)). Copy the script's `sector` into the brief as `{ "id", "evidence" }`, and state it in `assumptions` (`Sector food-drink, from "café" and "tostador" in the description`) so the user sees it with the plan. When the runner-up is within 2 points, decide from the description and the main model. When the script reports none, pick one only if the README or the models name the world plainly, with the words that do as evidence; otherwise leave `sector` out.

## 3. Choose 2–3 key screens

Start from `routes`, which is ranked by kind and size. Auth, legal, error and settings pages are never key screens.

1. **The screen where users spend the most time.** Usually the top-ranked `dashboard` or `list` of the main model (the model with the most fields and relations).
2. **A screen of a different kind**: the main model's `detail` page, or the core `form` or flow if creating things is the product's job (checkout, booking, application).
3. **Optional third**, only if it adds a layout the first two lack: a board, a calendar, a chart-heavy report, a marketing home.

For sites without an app (landing pages, docs, stores), the home page is always first.

Then list the product's top-level areas in `areas`, by the names its navigation shows in the primary locale (`Vacantes`, not `/jobs`): from the app's own navigation component when it has one, otherwise from the script's `areas`. Past 5, a top-bar recipe lays out its sidebar form instead ([layout.md](layout.md)).

For each screen, read its source and record:

- **regions**: the layout areas from top to bottom and left to right, each with what it holds ("table: title, team, location, applicants, days open, status");
- **data**: which content entities fill it;
- **states**: the copy the code already has for empty, error and loading states;
- **archetype** (optional): `table`, `board`, `detail`, `comparison`, `dashboard`, `form` or `landing`. Set it only when the regions' words would mislead; otherwise `explore.mjs` infers it. Pick it by the screen's job, not its tone: a catalog, a collection or a search result is `table` (the job is the grid), a pricing page is `comparison`, and `landing` is only for a page whose job is to present the product, with no records to browse.

## 4. Gather real content

Sources, in order of preference: fixtures and seeds, i18n files, mock data, Storybook stories, then the strings written in the key screens' own templates. `content.sources` in the script output lists them.

- **How much.** Enough to fill each screen at its real density: the page size set in the code, or else 12 table rows for `compact`, 8 for `regular`, 6 for `spacious`; 6–9 cards; 12 or more points per chart series.
- **Too few records.** Add records that follow the seed's fields and value style: same name origins, currency and units, date range, ID format. Say so in `assumptions`.
- **No fixtures at all.** Write records from the model definitions and the product's language, and say so in `assumptions`.
- **UI copy.** Take it from the i18n file of the primary locale, so previews speak the product's language.

Never use:

- values from `.env` files or anything that looks like a key, token or password;
- database dumps, logs, analytics exports or anything else that may hold real people's data;
- placeholder text or entities: lorem ipsum, "John Doe", "Acme", `example.com` (the check rejects them).

## 5. Record constraints

| Field | From |
| --- | --- |
| `locale` | `locale.primary`; BCP 47 with region when the content shows one (`es-MX`, `pt-BR`) |
| `dir` | `rtl` for Arabic, Hebrew, Persian and Urdu locales, otherwise `ltr` |
| `modes` | `["light", "dark"]` when `stack.darkMode` is not `none`, otherwise `["light"]` |
| `brand.colors` | `brand.colors` and `brand.themeColor`, keeping only the ones that read as the brand (usually `primary`); exact values |
| `brand.fonts` | fonts from `fonts` that the README, the logo or the user names as brand |
| `brand.logo` | the first file in `brand.logos` that is an SVG |
| `accessibility` | `WCAG 2.2 AA` always; add what `accessibility.signals` and the domain require (`health` and `public-service`: 48 px targets, no time limits) |

When the user says what they dislike in the current design, record it at the top level of the brief as `rejected`, without asking for it: their words in `why`, and, when the dislike is about them, the current accent in `accent` (the exact value from `tokens`) and the current fonts in `fonts`. `explore.mjs` then keeps every accent 40° from the rejected one, does not hand its hue back through the brand recolor or its font through the project font, and quotes `why` in every build task. Leave the brand colors as found; `rejected` overrides them. For example: `"rejected": { "why": "El grafito con naranja se ve viejo", "accent": "oklch(0.75 0.16 70)" }`.

## 6. Ask at most two questions

Ask only what the code cannot answer, in one message, each with the default you will use without an answer. In order of priority:

1. **Which screens matter most**: only when no route is clearly ahead (the top 4 routes are within 1 point) and the README does not say.
2. **What must not change**: only for `marketing`, `ecommerce` or `consumer` products with no brand color or logo found, or with two conflicting brand colors.
3. **Which world the product serves**: only when the sector's runner-up is within 2 points, the two sectors pick different directions, and the description and models do not settle it.
4. **What the product is**: only when no README or description exists and the models are generic.

Record each question and its answer in `questions`. If nothing needs asking, ask nothing.

## 7. Write and check the brief

Write `.vitrina/brief.json`, then run:

```bash
node scripts/discover.mjs --check .vitrina/brief.json
```

Fix every error it prints. If `vitrina.ignored` was false, suggest adding `.vitrina/` to `.gitignore` in one line.

## Brief format

Example, trimmed: a real brief holds enough records to fill each screen.

```json
{
  "version": 1,
  "project": {
    "name": "Reclutia",
    "description": "Applicant tracking for small hiring teams: post jobs, move candidates through stages and schedule interviews."
  },
  "product": ["b2b-saas", "data-dense"],
  "sector": { "id": "hr-recruiting", "evidence": ["description: applicant", "description: hiring", "route: candidates"] },
  "areas": ["Pipeline", "Jobs", "Candidates", "Interviews", "Reports"],
  "stack": {
    "framework": "next",
    "frameworkVersion": "15.1.0",
    "styling": ["tailwind-v4"],
    "componentLibraries": ["shadcn", "radix"],
    "icons": ["lucide"],
    "darkMode": "class",
    "tokens": { "format": "tailwind-v4-theme", "files": ["app/globals.css"], "names": ["--background", "--foreground", "--primary", "--radius"] },
    "fonts": [{ "family": "Inter", "source": "next/font/google", "file": "app/layout.tsx" }]
  },
  "screens": [
    {
      "id": "pipeline",
      "name": "Candidate pipeline",
      "route": "/jobs/[id]/pipeline",
      "file": "app/(app)/jobs/[id]/pipeline/page.tsx",
      "why": "Recruiters spend most of the day here, moving candidates between stages.",
      "regions": ["sidebar navigation", "job header: title, location, candidates per stage", "board: 5 stage columns of candidate cards", "filter bar: search, source, rating"],
      "data": ["jobs", "candidates"],
      "states": { "empty": "Todavía no hay candidatos para esta vacante", "error": "No pudimos cargar los candidatos. Intenta de nuevo." }
    },
    {
      "id": "jobs",
      "name": "Open jobs",
      "route": "/jobs",
      "file": "app/(app)/jobs/page.tsx",
      "why": "First screen after login; hiring managers compare jobs by applicants and days open.",
      "regions": ["sidebar navigation", "page header: title and New job button", "table: title, team, location, applicants, days open, status"],
      "data": ["jobs"]
    },
    {
      "id": "candidate",
      "name": "Candidate profile",
      "route": "/candidates/[id]",
      "file": "app/(app)/candidates/[id]/page.tsx",
      "why": "Where hiring decisions are made: experience, interview scores and notes side by side.",
      "regions": ["header: name, current stage, move and reject actions", "left column: experience and résumé", "right column: interview scores and team notes"],
      "data": ["candidates", "notes"]
    }
  ],
  "content": {
    "sources": ["prisma/seed.ts", "messages/es.json"],
    "entities": {
      "jobs": [
        { "id": "vac-118", "title": "Desarrolladora backend Sr.", "team": "Plataforma", "location": "Ciudad de México · Híbrido", "applicants": 46, "daysOpen": 12, "status": "Abierta" },
        { "id": "vac-121", "title": "Diseñador de producto", "team": "Experiencia", "location": "Guadalajara · Remoto", "applicants": 31, "daysOpen": 5, "status": "Abierta" },
        { "id": "vac-097", "title": "Analista de datos", "team": "Finanzas", "location": "Monterrey · Presencial", "applicants": 78, "daysOpen": 34, "status": "En pausa" }
      ],
      "candidates": [
        { "id": "cand-5512", "name": "Mariana Robles", "stage": "Entrevista técnica", "source": "Referido", "rating": 4, "appliedAt": "2026-11-18" },
        { "id": "cand-5540", "name": "Diego Salazar", "stage": "Revisión de CV", "source": "LinkedIn", "rating": 3, "appliedAt": "2026-11-21" },
        { "id": "cand-5547", "name": "Fernanda Ortiz", "stage": "Oferta", "source": "Bolsa de trabajo", "rating": 5, "appliedAt": "2026-11-09" }
      ],
      "notes": [
        { "author": "Lucía Méndez", "candidate": "cand-5512", "text": "Resolvió el ejercicio de colas con buen manejo de errores; pedir referencia de su líder actual.", "createdAt": "2026-11-28" }
      ]
    },
    "strings": {
      "nav.jobs": "Vacantes",
      "nav.candidates": "Candidatos",
      "pipeline.stages": "Nuevo, Revisión de CV, Entrevista técnica, Entrevista final, Oferta",
      "jobs.new": "Nueva vacante"
    }
  },
  "constraints": {
    "locale": "es-MX",
    "dir": "ltr",
    "modes": ["light", "dark"],
    "brand": {
      "colors": [{ "name": "primary", "value": "oklch(0.55 0.2 262)", "source": "app/globals.css --primary" }],
      "fonts": [],
      "logo": "public/logo.svg"
    },
    "accessibility": ["WCAG 2.2 AA"]
  },
  "assumptions": [
    "Sector hr-recruiting, from \"applicant\" and \"hiring\" in the description and the /candidates route.",
    "The pipeline has 5 stages, taken from the Stage enum in prisma/schema.prisma.",
    "Days open is computed from each job's createdAt in the seed."
  ],
  "questions": []
}
```

| Field | Rule (enforced by `--check`) |
| --- | --- |
| `version` | `1` |
| `project` | `name` and a one-sentence `description` of what the product does |
| `product` | 1–3 tags from [directions.md](directions.md) |
| `sector` | optional; an `id` from [sectors.md](sectors.md) and the `evidence` that points to it |
| `stack.framework` | an id the script reports: `next`, `nuxt`, `sveltekit`, `astro`, `remix`, `react-router`, `gatsby`, `angular`, `solid-start`, `svelte`, `vue`, `solid`, `preact`, `react`, `html` or `other` |
| `stack.tokens.format` | the script's `tokens.format`, `none` when there are no tokens |
| `screens` | 2–3 entries, each with a kebab-case `id`, `name`, `route` or `file`, `why` and at least one region |
| `content` | `sources` named; `entities` holds at least one record; no placeholder or junk values |
| `constraints` | BCP 47 `locale`, `dir`, `modes`; readable brand color values |
| `assumptions`, `questions` | lists; at most 2 questions |
