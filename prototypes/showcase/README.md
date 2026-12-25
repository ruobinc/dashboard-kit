# Showcase prototype

One full-screen demo dashboard for **Tableau Data Apps**, built on the dashboard-kit starter (Vite, React, Tailwind
v4, Base UI). It tries the showcase style: a full-bleed hero chart, views that morph into each other,
floating panels, and one filter that every part follows. The look is fixed in code; what data goes where is a short
declarative recipe, so the same look works for other data sets. **[SHOWCASE.md](SHOWCASE.md)** explains how to put
a new data set on the screen. Decisions and reviews are in `review/`
(`review/decisions.md` is the source of truth).

```bash
npm install
npm run dev                       # http://localhost:3000 — data/showcase.csv, or synthetic retail data
npm run example -- web-traffic    # switch to a worked example: retail, web-traffic, support-desk, hr-monthly
npm run import -- "sales.xlsx"    # an Excel workbook or any CSV → data/showcase.csv
npm run profile -- data/showcase.csv   # look at the data before writing its recipe
```

Dev-only URL overrides: `?look=editorial-paper|tactile-pop|obsidian-stage|precision-glass|swiss-poster|blueprint|risograph|aurora-night`, `?layout=stage|timeline|particles|faceoff|deck|mosaic|splitmap|drop|magnets|guess|zipper|cards|strings|balloons|droplets|knockout|balance|water|jackbox|hops|flow|trail|coil|dice|town|curtain|cloth`, `?view=<a view id in the recipe>`, `?locale=ja`.
Builds ignore them.

## How the screen is put together

| Path | Purpose |
|---|---|
| `src/showcase/recipe.ts` | The recipe: look and layout names (`stage`, `timeline`, `particles`, `faceoff`, `deck`, `mosaic`, `splitmap`, `drop`, `magnets`, `guess`, `zipper`, `cards`, `strings`, `balloons`, `droplets`, `knockout`, `balance`, `water`, `jackbox`, `hops`, `flow`, `trail`, `coil`, `dice`, `town`, `curtain` or `cloth`), which fields are the date (and its period, in days, weeks, months or quarters), measure, series (colors), filter tabs and ranking; the KPIs; two to six views (bars, calendar, treemap, beeswarm, bubbles, waffle, dumbbell or bridge) |
| `src/lib/data/fields.ts`, `src/i18n/messages/showcase.ts`, `data/showcase.csv` | With the recipe, the four files of a data set: field names, the screen's text in en and ja, and the dev data |
| `examples/` | Worked examples (retail, web traffic, support desk with daily data; HR with monthly data), each the four files; `npm run example -- <name>` copies one in |
| `docs/gallery/` | Reference screenshots of the worked examples, for the self-review |
| `src/showcase/recipe.types.ts` | The recipe's shape, its limits and `recipeProblems()` (used by `check:showcase` and the tests) |
| `src/showcase/stage/` | The Stage skeleton: fixed slots and sizes in two width bands (1280–1599, 1600+), drawn in for a smaller frame down to 1024 × 560 (Tableau's toolbar takes its share), the plot safe area, `FloatingPanel` (the only glass). `WideStage` is the skeleton without panels (particles, mosaic, split map, drop, magnets, guess, zipper, cards, strings, balloons, droplets, knock-out, balance, water, jack-in-the-box, stepping stones, flow, trails, coil, dice, turning town, bead curtain, tablecloth) and `SplitStage` the one of two halves (face-off) and `DeckStage` the one of full-screen scenes (deck); all three also fit a phone; `skeletons.ts` names the skeleton of each layout |
| `src/showcase/parts/` | Top bar (filter tabs), view switcher, KPI, series (legend and checkboxes), ranking; for the timeline layout the scrubber, the movers panel and the Compare panel (goal, leave one out, What-if) (`registry.tsx` places the parts of each layout) |
| `src/showcase/chart/` | The hero chart in SVG: `layout.ts` (bars, calendar, treemap, beeswarm, bubbles, waffle, dumbbell, bridge and the timeline's race; d3-hierarchy for the treemap and bubbles), `morph.ts` (keyed transitions), `Tooltip.tsx` (values on hover). The particles layout draws on a canvas instead: `ParticleChart.tsx`, `particleLayout.ts` (where the dots rest), `particleEngine.ts` (how they move); its scenes and dot counts are in `data/particles.ts`. The face-off is `FaceoffChart.tsx` and `faceoffLayout.ts`, its numbers `data/versus.ts`. The split map is `SplitMapChart.tsx` and `splitMapLayout.ts`; `data/splitMap.ts` finds the fields that nest. The drop layout is `DropChart.tsx` and `dropEngine.ts` (how the balls fall and rest; `balls.ts` and `useBalls.ts` are what it shares with the magnets: bodies that push one another, the canvas and the hand); `data/drop.ts` finds the ways to sort. The magnets are `MagnetChart.tsx` and `magnetEngine.ts`; `data/magnets.ts` finds the properties. `data/things.ts` gives both their things and colors. The guess is `GuessChart.tsx` and `stroke.ts` (the drawn line); `data/guess.ts` cuts the period in two and scores. The deck uses the same views and forms as the Stage; `data/deck.ts` picks each scene's statement and `throughBands` in `morph.ts` is its way between them. The zipper, cards, strings, balloons, droplets, knock-out, balance, water, flow, trails, coil, dice, town, curtain and cloth are each a `<Name>Chart.tsx` (what is drawn and said) and a `<name>Engine.ts` (how it moves), with their numbers in `data/<name>.ts`; `useCanvas.ts`, `usePress.ts` `canvasText.ts` and `spring.ts` are what they share. The jack-in-the-box and the stepping stones are one chart, `CausesChart.tsx`, with an engine and a paint file each (`causesEngine.ts`, `causesPaint.ts` and `data/causes.ts` for both). The turning town, the bead curtain and the tablecloth share `data/grid.ts` and the words in `gridWords.ts`. `../plays.ts` names their scenes, colors and button |
| `src/showcase/data/` | Aggregate queries built from the recipe, the model (ratios as sum/sum, Other past the limits), synthetic data for `npm run dev`, the Tableau source for `npm run build` |
| `src/globals.css` | Type steps and the looks (`[data-look=…]`: colors, panels, heading font, figure weight, backdrop); the only place with color values |
| `src/showcase/looks.ts`, `looks/` | The look names and their motion (length and easing); one description (`<name>.md`, at most 8 KB) and one sample image per layout (`<name>.png` for Stage, `<name>.timeline.png`, `<name>.particles.png`, `<name>.faceoff.png`, `<name>.deck.png`, `<name>.mosaic.png`, `<name>.splitmap.png`, `<name>.drop.png`, `<name>.magnets.png`, `<name>.guess.png`, and so on) per look. The images are kept for the self-review, and the repository README shows them. Whenever a look or a layout changes (colors, surface, type, motion, layout), retake them with `npm run look-images` (dev server on the synthetic retail data, no `data/showcase.csv`) in the same commit; a new look is not done without its image (`check:showcase` rule 7) |
| `pick/` | The pick page, dev server only: every layout that fits, with the project's data; `scripts/pick.mjs` prepares it, `src/showcase/layoutFacts.ts` says what each layout lacks |
| `src/i18n/messages/` | Display text, en and ja |

The chart shows shape and color first; exact numbers appear when a mark is hovered. View switches animate in
0.65–0.9 s, as the look sets, and are instant with reduced motion.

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
| `npm run check:showcase` | The showcase rules: no inline styles, arbitrary Tailwind values or odd type sizes; positioning only in the Stage; look tokens only; SVG geometry only in the chart; look quality and look files; a valid `recipe.ts`, which also runs on `data/showcase.csv` when present: every number of the chosen layouts is compared with the file; in a project made from the template, no file of the kit was changed |
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint |
| `npm run lint:design` | DESIGN.md against the design.md spec |
| `npm run check:theme` | `globals.css` colors match DESIGN.md; no hard-coded colors in `src/` |
| `npm test` | Model, layout, morph, adapters, check:showcase and every worked example |
| `npm run example -- <name>` | Switches to a worked example (overwrites the four data-set files) |
| `npm run profile -- <file.csv>` | Columns, kinds, distinct values and ranges of a CSV |
| `npm run pick` | Works out which layouts fit the data and prepares the pick page at `/pick/` (dev server running); `-- --apply` writes the choice into `recipe.ts`, `-- --layout <name> --look <name> --switch <names>` does it from words |
| `npm run shots -- --out <folder>` | Review screenshots with Playwright (dev server running): every view, both width bands, en and ja, filtered, hover, morph frames |

## Third-party material

See [THIRD_PARTY.md](THIRD_PARTY.md).
