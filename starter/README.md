# starter

Dashboard starter for **Tableau Data Apps**: Vite, React, Tailwind v4, shadcn/ui (Base UI), shadcn/ui charts (Recharts) and TanStack Table. The UI started from `npx shadcn add dashboard-01`.

```bash
npm install
npm run dev   # http://localhost:3000 — the app on sample data
              # http://localhost:3000/qa.html — QA preview (375 / 1440 / 3440px)
              # http://localhost:3000/samples.html — chart samples
```

## Working with Claude Code

The workflow skills come from the **dashboard-kit** Claude Code plugin (`/plugin install dashboard-kit --marketplace ruobinc/dashboard-kit`).

| File | Purpose |
|---|---|
| `CLAUDE.md` | Rules that always apply: DESIGN.md first, no color values in code, English files, the checks to run |
| `docs/dashboard-spec.md` | The spec template. The `dashboard-kit:build-dashboard` skill fills it in and you approve it before anything is built |
| `.claude/launch.json` | Starts `npm run dev` for Claude Code's built-in preview. It holds no secrets and must never hold any |
| `.claude/settings.json` | Sets Claude Code's effort to high (`"effortLevel": "high"`), the level the workflow is written for. Choose Sonnet 5.5 in `/model` yourself |

Screenshots taken during the checks go in `qa-screenshots/`, which Git ignores.

## How it runs

A Data App is one page that Tableau serves from the package's `content/` folder, on a `null` origin with a strict CSP. So the build is:

- one classic script (`assets/app.js`, IIFE) and one stylesheet, loaded by relative paths, with no `type="module"` and no `crossorigin`;
- no inline scripts: `boot-error.js` (from `public/`) shows a short message in the display language if the app fails to load, and logs the details to the console;
- no `fetch()` of its own files, no external URLs, no iframes;
- one page with no URL routing: the sidebar switches screens in memory (`src/views/`).

`npm run build` makes this build in `dist/`. `npm run check:package` verifies it. To publish, ask Claude Code: the `dashboard-kit:build-dashboard` skill hands over to `tableau-data-app-authoring` (tableau-plugin). The manual steps are in `docs/publish-trial.md` of the dashboard-kit repository.

## Screens

`src/views/index.tsx` lists the screens in sidebar order. **Overview** is the sample (KPIs with sparklines, line chart, table). It shows the patterns DESIGN.md asks for: conclusion headlines, annotations (high, low, events from `src/lib/data/events.ts`), selecting a table row to filter the screen to that region, and a hovered date shown in every time-series chart. **Reports**, **Customers** and **Settings** are placeholders that show the empty state; replace them with your own screens or delete them. To add a screen: make a component in `src/views/`, add its label under `nav` in the locale messages, and add an entry to `views`.

## Data

Screens never query a source directly. `src/lib/data/dashboard.ts` loads every section of the overview and returns a state per section: `loading`, `ready`, `empty`, `error`, or `unavailable` (the data source itself failed: one message at the top of the page).

| File | Purpose |
|---|---|
| `src/lib/data/types.ts` | The common query and row shape, `DataState`, metric types |
| `src/lib/data/fields.ts` | `tableauDataSourceName`, and logical field → CSV column / Tableau field caption |
| `src/lib/data/metrics.ts` | KPIs: `kind` (`currency` / `count` / `ratio`) and `goodDirection` (`up` / `down`) |
| `src/lib/data/tableau.ts` | Tableau adapter: finds the data source by name, runs VizQL Data Service queries with `queryAsync()` |
| `src/lib/data/csv.ts` | CSV adapter, in memory |
| `src/lib/data/source-tableau.ts` | The source for `npm run build` |
| `src/lib/data/source-sample.ts` | The source for `npm run dev` / `build:sample`: `data/sample.csv`, bundled |
| `src/lib/tableau-host.ts` | `initializeAsync()`, once |
| `data/sample.csv` | Sample data: 60 days × 6 regions |

Vite picks one source per build through the `@data-source` alias, so the Tableau build carries no sample data. Inside Tableau the queries run as the viewing user: **there are no credentials or secrets anywhere in the app**, and no environment variables.

In development, add `?state=loading|empty|error|kpi-error|source-error` to the URL to see each state, `?theme=light|dark` for the theme, `?locale=ja` for the language and `?mode=demo|standard` for the motion mode. Builds ignore these.

## Chart samples

`samples.html` (dev server only) has one sample per chart type, in `src/samples/`: column, bar, stacked bar (4 colors + Other, legend as a filter), difference bar, ranking list, bullet, small multiples, weekday × hour heatmap, calendar heatmap, a line with a target, and the demo-mode effects (count-up, line drawing, staggered reveal). Copy the one you need into a screen; there is deliberately no general-purpose chart component. The weekday × hour heatmap uses illustrative data, because the sample CSV is daily.

## Settings

Settings live in `src/dashboard.config.ts`: `locale` (`"en"` or `"ja"`), `currency` (ISO 4217, independent of the language) and `mode` (`"standard"` or `"demo"`, see DESIGN.md: Motion). Inside Tableau the theme follows the viewer's Tableau setting; outside it follows the OS (with a toggle in the header).

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Dev server on port 3000 (sample data, QA page, chart samples) |
| `npm run build` | Tableau build in `dist/` |
| `npm run build:sample` | The same app on sample data, to preview `dist/` with `npm run preview` (not for publishing) |
| `npm run check:package` | Checks the Tableau build: no QA or samples files, classic scripts from files only (no inline scripts), relative paths, no fetch of own files, no external URLs, no sample data, worst-case test data or secrets, only the Geist font (with its license); prints file sizes |
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint |
| `npm run lint:design` | DESIGN.md against the design.md spec (`@google/design.md`, pinned) |
| `npm run check:theme` | `globals.css` colors match DESIGN.md; no hard-coded colors in `src/` |
| `npm test` | Data layer tests (CSV adapter, Tableau adapter against a fake data source, loader states) |

## Third-party material

See [THIRD_PARTY.md](THIRD_PARTY.md): the adapted DESIGN.md, the Geist font and the check-package patterns, with their licenses in `licenses/` and `public/licenses/`.
