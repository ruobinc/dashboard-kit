# Showcase prototype

One full-screen demo dashboard for **Tableau Data Apps**, built on the dashboard-kit starter (Vite, React, Tailwind
v4, Base UI). It tries the showcase style: a full-bleed hero chart, views that morph into each other,
floating panels, and one filter that every part follows. The look is fixed in code; what data goes where is one
declarative file, `src/showcase/recipe.ts`, so the same look works for other data sets. Decisions and reviews are in `review/`
(`review/decisions.md` is the source of truth).

```bash
npm install
npm run dev   # http://localhost:3000 — the screen on synthetic retail data
```

Dev-only URL overrides: `?palette=harbor|coast|dusk`, `?view=<a view id in the recipe>`, `?locale=ja`.
Builds ignore them.

## How the screen is put together

| Path | Purpose |
|---|---|
| `src/showcase/recipe.ts` | The recipe: palette name, parts per Stage slot, and which fields are the date, measure, series (colors), filter tabs and ranking; the KPIs; two to five views (bars, treemap or bubbles). With the locale files, the only file to edit for a new data set |
| `src/showcase/recipe.types.ts` | The recipe's shape, its limits and `recipeProblems()` (used by `check:showcase` and the tests) |
| `src/showcase/stage/` | The Stage skeleton: fixed slots and sizes in two width bands (1280–1599, 1600+), the plot safe area, `FloatingPanel` (the only glass) |
| `src/showcase/parts/` | Top bar (filter tabs), view switcher, KPI, series (legend and checkboxes), ranking |
| `src/showcase/chart/` | The hero chart in SVG: `layout.ts` (bars, treemap and bubbles with d3-hierarchy), `morph.ts` (keyed transitions), `Tooltip.tsx` (values on hover) |
| `src/showcase/data/` | Aggregate queries built from the recipe, the model (ratios as sum/sum, Other past the limits), synthetic data for `npm run dev`, the Tableau source for `npm run build` |
| `src/globals.css` | Type steps and the palettes (`[data-palette=…]`); the only place with color values |
| `src/i18n/messages/` | Display text, en and ja |

The chart shows shape and color first; exact numbers appear when a mark is hovered. View switches animate in
0.75 s and are instant with reduced motion.

## How it runs

A Data App is one page that Tableau serves on a `null` origin with a strict CSP. So the build is one classic script
(`assets/app.js`, IIFE) and one stylesheet, loaded by relative paths, with no inline scripts, no `fetch()` of its
own files and no external URLs. Vite picks the data source through the `@showcase-source` alias, so the Tableau
build carries no synthetic data. Inside Tableau the queries run as the viewing user: **there are no credentials or
secrets anywhere in the app**.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Dev server on port 3000 (synthetic data) |
| `npm run build` | Tableau build in `dist/` |
| `npm run build:sample` | The same screen on synthetic data, to preview `dist/` with `npm run preview` (not for publishing) |
| `npm run check:package` | Checks the Tableau build: classic scripts from files only, relative paths, no fetch of own files, no external URLs, no synthetic data or secrets, only the Geist font; prints file sizes |
| `npm run check:showcase` | The showcase rules: no inline styles, arbitrary Tailwind values or odd type sizes; positioning only in the Stage; palette tokens only; SVG geometry only in the chart; palette quality; a valid `recipe.ts` |
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint |
| `npm run lint:design` | DESIGN.md against the design.md spec |
| `npm run check:theme` | `globals.css` colors match DESIGN.md; no hard-coded colors in `src/` |
| `npm test` | Model (also with a second recipe), layout, morph, adapters and check:showcase tests |
| `npm run shots -- --out <folder>` | Review screenshots with Playwright (dev server running): every view, both width bands, en and ja, filtered, hover, morph frames |

## Third-party material

See [THIRD_PARTY.md](THIRD_PARTY.md).
