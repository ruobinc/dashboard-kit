# starter

Dashboard starter built with Next.js (App Router), Tailwind v4, shadcn/ui (Base UI), shadcn/ui charts and TanStack Table. The scaffold comes from `npx shadcn add dashboard-01`.

```bash
npm install
npm run dev   # http://localhost:3000 → /dashboard
```

## Data

Screens never query a source directly. Each section calls a screen query in `src/lib/data/dashboard.ts`, which returns a state: `ready`, `empty` or `error` (the Suspense fallback shows `loading`).

| File | Purpose |
|---|---|
| `src/lib/data/types.ts` | The common query and row shape, `DataState`, metric types |
| `src/lib/data/fields.ts` | Logical field → CSV column / Tableau field caption |
| `src/lib/data/metrics.ts` | KPIs: `kind` (`currency` / `count` / `ratio`) and `goodDirection` (`up` / `down`) |
| `src/lib/data/csv.ts` | CSV adapter (file read on every request) |
| `src/lib/data/tableau.ts` | Tableau adapter: Connected App JWT → REST sign-in → VizQL Data Service → sign-out |
| `src/lib/data/source.ts` | Picks the source from `DATA_SOURCE`; caches Tableau results with `use cache` + `cacheLife("hours")` |
| `data/sample.csv` | Sample data: 60 days × 6 regions |

Environment variables are listed in `.env.example` (names only). Copy it to `.env.local`, which Git ignores. All of them are server-side; never add `NEXT_PUBLIC_`. The Connected App needs the `tableau:viz_data_service:read` scope.

## Settings

Settings live in `src/dashboard.config.ts`: `locale` (`"en"` or `"ja"`) and `currency` (ISO 4217, independent of the language).

| Script | What it checks |
|---|---|
| `npm test` | Data layer tests (CSV adapter; Tableau adapter against mocked responses) |
| `npm run lint` | ESLint |
| `npm run lint:design` | DESIGN.md against the design.md spec (`@google/design.md`, pinned) |
| `npm run check:theme` | `globals.css` colors match DESIGN.md; no hard-coded colors in `src/` |
| `npm run build` | Production build (`/qa` returns 404 in production) |
