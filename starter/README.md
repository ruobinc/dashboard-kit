# starter

Dashboard starter for **Tableau Data Apps**: Vite, React, Tailwind v4, shadcn/ui (Base UI), shadcn/ui charts (Recharts) and TanStack Table. The UI started from `npx shadcn add dashboard-01`.

```bash
npm install
npm run dev   # http://localhost:3000 — the app on sample data
              # http://localhost:3000/qa.html — QA preview (375 / 1440 / 3440px)
```

## How it runs

A Data App is one page that Tableau serves from the package's `content/` folder, on a `null` origin with a strict CSP. So the build is:

- one classic script (`assets/app.js`, IIFE) and one stylesheet, loaded by relative paths, with no `type="module"` and no `crossorigin`;
- no `fetch()` of its own files, no external URLs, no iframes;
- one page with no URL routing: the sidebar switches screens in memory (`src/views/`).

`npm run build` makes this build in `dist/`. `npm run check:package` verifies it. To publish, see [docs/publish-trial.md](../docs/publish-trial.md).

## Screens

`src/views/index.tsx` lists the screens in sidebar order. **Overview** is the sample (KPIs, line chart, table). **Reports**, **Customers** and **Settings** are placeholders that show the empty state; replace them with your own screens or delete them. To add a screen: make a component in `src/views/`, add its label under `nav` in the locale messages, and add an entry to `views`.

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

In development, add `?state=loading|empty|error|kpi-error|source-error` to the URL to see each state, `?theme=light|dark` for the theme and `?locale=ja` for the language. Builds ignore these.

## Settings

Settings live in `src/dashboard.config.ts`: `locale` (`"en"` or `"ja"`) and `currency` (ISO 4217, independent of the language). Inside Tableau the theme follows the viewer's Tableau setting; outside it follows the OS (with a toggle in the header).

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Dev server on port 3000 (sample data, QA page) |
| `npm run build` | Tableau build in `dist/` |
| `npm run build:sample` | The same app on sample data, to preview `dist/` with `npm run preview` (not for publishing) |
| `npm run check:package` | Checks the Tableau build: no QA files, classic scripts only, relative paths, no fetch of own files, no external URLs, no sample data or secrets, only the Geist font (with its license); prints file sizes |
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint |
| `npm run lint:design` | DESIGN.md against the design.md spec (`@google/design.md`, pinned) |
| `npm run check:theme` | `globals.css` colors match DESIGN.md; no hard-coded colors in `src/` |
| `npm test` | Data layer tests (CSV adapter, Tableau adapter against a fake data source, loader states) |
