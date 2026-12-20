# Stop A — Recipe-driven showcase

The look stays fixed in code; what data goes where is now one declarative file, `src/showcase/recipe.ts`. The goal
of this stop: the same engine shows any data set that a recipe describes, and the retail recipe reproduces the
stop 3 screen exactly. Plan: owner approved on 2026-12-20 (data changes on every real use, so a flexible way to
reproduce the same design sense beats a fixed box).

## The two layers

| Layer | Where | Changes per data set? |
|---|---|---|
| Sense | `stage/` (slots and sizes), `globals.css` (type steps, palettes), `chart/` (bars, treemap, bubbles, morph, hover), the parts' markup, `check:showcase` | No |
| Content | `recipe.ts` and the locale files (`src/i18n/messages/`), plus the field names in `src/lib/data/fields.ts` | Yes |

## The recipe

```ts
export const recipe: Recipe = {
  palette: "dusk",
  slots: { top: "topBar", leftTop: "kpi", leftBottom: "series", right: "ranking", bottom: "viewSwitcher" },
  data: {
    date: "date",
    periodDays: 30,
    measure: { field: "sales", format: "currency" },
    series: "product",
    filter: "region",
    ranking: { field: "store", detail: "country" },
  },
  kpis: [
    { id: "transactions", formula: { sum: "transactions" }, format: "count" },
    { id: "averageTicket", formula: { divide: ["sales", "transactions"] }, format: "currency" },
    { id: "unitsPerSale", formula: { divide: ["units", "transactions"] }, format: "decimal" },
  ],
  views: [
    { id: "day", form: "bars", by: { date: "day" } },
    { id: "hour", form: "bars", by: { field: "hour", order: "number", label: "hour" } },
    { id: "weekday", form: "bars", by: { date: "weekday" } },
    { id: "store", form: "treemap", by: { field: "store" }, detail: "country" },
    { id: "payment", form: "bubbles", by: { field: "payment" } },
  ],
}
```

- **Every view is "bucket × series → value"**, so marks keep their keys (series × slot) and the morph works for any
  data. Three forms: `bars` (ordered buckets: days, weekdays, hours, steps), `treemap` (many things by size),
  `bubbles` (a few categories).
- **Limits** (`LIMITS` in `recipe.types.ts`): 2–5 views, up to 3 KPIs, period 7–31 days, 6 colors (the 6th is
  Other), 4 filter tabs (the largest values), buckets per view 31 / 60 / 8 (bars / treemap / bubbles). Data past a
  limit is folded into **Other** at run time, so totals still agree.
- **Validation**: `recipeProblems()` is run by `check:showcase` rule 8 and by the tests: fields must exist in
  `fields.ts`, a date grouping needs bars, `label: "hour"` needs numeric order, no grouping by the series field,
  detail only on treemaps, KPI and view ids once each. Display names are typed: a view or KPI id that is not in
  the locale files fails `typecheck`.
- **Queries** are built from the recipe: a base query (date × filter × series), the previous period, and one query
  per grouping field shared by views and the ranking. Retail: 5 queries, the same as before.
- Parts got generic names: `series` (was product mix) and `ranking` (was store ranking). KPI rows, their formats
  and "good direction" come from the recipe; the period text takes `{days}` from the recipe.

## Images

Taken with the new `npm run shots -- --out review/stop-a-recipe` (dev server running; committed so a later session
or Sonnet can take the same set). View numbers follow the recipe: 1 Day, 2 Hour, 3 Weekday, 4 Store, 5 Payment.

| Image | Shows |
|---|---|
| `view-1-1440.png` … `view-5-1440.png` | The five retail views at 1440 × 900, en |
| `hover-view-1-1440.png` … `hover-view-5-1440.png` | The hover detail on the largest mark of each view |
| `view-1-en-1280x720.png`, `view-1-ja-1280x720.png` | The narrow band at the minimum size |
| `view-1-ja-1920.png`, `view-2-ja-1920.png` | The wide band, ja |
| `filtered-1440.png` | Americas tab, Snacks unchecked: chart, KPIs, series panel and ranking follow |
| `morph-frames-1440.png` | Each switch Day → Hour → Weekday → Store → Payment → Day at 190, 375 and 560 ms |
| `second-recipe-day-ja-1440.png`, `second-recipe-treemap-ja-1440.png` | A second recipe on the same rows (see below) |

### Retail reproduction

The same 16 shots were taken on the stop 3 code (992ebdc) and on this stop, and compared pixel by pixel:
**15 of 16 images are identical** except for at most 8 anti-aliased pixels on the switcher's pressed pill; those
pixels also differ between two runs of the same code. The morph contact sheet differs between any two runs (frame
timing under `page.clock` is not exact), so it was compared by eye: the same moves and fades.

### Second recipe (proof of generality)

A throwaway recipe on the same synthetic rows, not committed as the screen: payment methods as the colors, a count
(transactions) as the measure, countries ranked with their region, **no filter tabs**, 14 days, one KPI whose good
direction is down, three views (day bars, store treemap with region, product bubbles). It is the `other` recipe in
`model.test.ts`. The locale texts were not changed for it, so titles such as 売上 and the view names still say
retail: only the data layout is under test here. No console errors; the top bar shows no tabs; counts use 万 in ja.

## Tests and checks

New tests in `data/model.test.ts`: the retail recipe is valid; KPI total = every view's sum = series panel = ranking
shares for five filter states; the other recipe agrees in the same way; series past 6 and bubble buckets past 8
fold into Other with totals intact; a bad recipe produces each expected problem.

| Check | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run lint` | pass |
| `npm run lint:design` | pass (0 errors, 0 warnings) |
| `npm run check:theme` | pass (68 tokens) |
| `npm test` | 43 / 43 pass (was 38) |
| `npm run check:showcase` | pass (rules 1–3, 5–9; 3 palettes; recipe.ts valid) |
| `npm run build` | pass; `app.js` 327.1 kB (gzip 109.7 kB), was 325.0 kB |
| `npm run check:package` | pass; package 382.4 KB, no synthetic data |

## Self-review

The retail screen is pixel-identical to stop 3, so its scores carry over; the evidence below is from this stop's
images.

| # | Item | Score | Evidence |
|---|---|---|---|
| 1 | Layout fidelity | 4 | Slots and sizes unchanged at 1280, 1440 and 1920 (`view-1-en-1280x720`, `view-1-1440`, `view-1-ja-1920`). The second recipe keeps every panel in place with no tabs (`second-recipe-day-ja-1440`). |
| 2 | Color | 4 | Dusk tokens only (rule 6). Series 1 and 5 stay close in small treemap cells (`view-4-1440`); legend and hover tell them apart. |
| 3 | Spacing and type | 4 | Type steps only (rule 3); ja fits (`view-1-ja-1280x720`, `view-2-ja-1920`). With one KPI the KPI panel is half empty (`second-recipe-day-ja-1440`): a recipe choice, to be covered in SHOWCASE.md at stop B. |
| 4 | Information priority | 4 | No numbers on the chart; hover shows bucket, series, value and share (`hover-view-*`). |
| 5 | Transitions | 4 | Unchanged morph (`morph-frames-1440`). |
| 6 | Linking | 4 | Tab and checkbox filter every part together (`filtered-1440`). |
| 7 | Honesty | 5 | Totals agree for the retail recipe, the second recipe and the folded-into-Other case (model tests). |
| 8 | Data App and language | 5 | All eight checks pass; en and ja fit; no synthetic data in the Tableau build. |

Every item is 4 or higher.

## Not in this stop (stop B)

- `SHOWCASE.md`: how to read a new data set and write its recipe (data shape → view form, folding into Other, the
  design principles), with gallery images.
- Two more synthetic data sets of a different nature, each with its own recipe, built from SHOWCASE.md alone.
- Wiring into `setup-dashboard` (a showcase choice) and `build-dashboard` (a short path: read the data → recipe →
  stop → build → shots and rubric).
