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
- **Limits** (`LIMITS` in `recipe.types.ts`): 2–5 views, 2–3 KPIs, period 7–31 days; 6 colors (past 6: top 5
  plus Other); 4 filter tabs (past 4: top 3 plus an Other tab); treemap 60 and bubbles 8 buckets (past them: the
  largest plus Other, ranked across all series so checkboxes never reshuffle Other). Bars are never folded or
  cut, because their order carries meaning; past 31 they draw thin. Totals always agree.
- **Validation**: `recipeProblems()` is run by `check:showcase` rule 8 and by the tests: fields must exist in
  `fields.ts`, a date grouping needs bars, `label: "hour"` needs numeric order, no grouping by the series or the
  filter field, detail only on treemaps, KPI and view ids once each. Display names are typed: a view or KPI id that is not in
  the locale files fails `typecheck`.
- **Queries** are built from the recipe: a base query (date × filter × series), the previous period, and one query
  per grouping field shared by views and the ranking. Retail: 5 queries, the same as before.
- Parts got generic names: `series` (was product mix) and `ranking` (was store ranking). Which part fills which
  slot is fixed in `parts/registry.tsx`, not in the recipe. KPI rows, their formats and the good direction (also
  for the headline measure) come from the recipe; the period text takes `{days}` from the recipe.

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
| `morph-frames-1440.png` | Each switch Day → Hour → Weekday → Store → Payment → Day at 190, 375 and 560 ms, each frame labelled |
| `second-recipe-day-ja-1440.png`, `second-recipe-treemap-ja-1440.png`, `second-recipe-bubbles-hover-ja-1440.png` | A second recipe on the same rows (see below), with hover on a bubble |
| `filter-other-tab-ja-1440.png` | The retail recipe with countries as the filter (12 values): 日本 / 英国 / 米国 tabs plus その他, selected |

### Retail reproduction

The same 16 shots were taken on the stop 3 code (992ebdc) and on this stop, and compared pixel by pixel:
**15 of 16 images are identical** except for at most 8 anti-aliased pixels on the switcher's pressed pill; those
pixels also differ between two runs of the same code. The morph contact sheet differs between any two runs (frame
timing under `page.clock` is not exact), so it was compared by eye: the same moves and fades.

### Second recipe (proof of generality)

A throwaway recipe on the same synthetic rows, not committed as the screen: payment methods as the colors, a count
(transactions) as the measure, countries ranked with their region, **no filter tabs**, 14 days, two KPIs (one whose
good direction is down), three views (day bars, store treemap with region, product bubbles). It is the `other` recipe in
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
| `npm test` | 47 / 47 pass (was 38 at stop 3) |
| `npm run check:showcase` | pass (rules 1–3, 5–9; 3 palettes; recipe.ts valid) |
| `npm run build` | pass; `app.js` 327.5 kB (gzip 109.9 kB), was 325.0 kB |
| `npm run check:package` | pass; package 382.9 KB, no synthetic data |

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

## Revision 1 (Gemini review, 2026-12-20)

| # | Severity | Finding | Decision | What changed |
|---|---|---|---|---|
| F1 | Critical | Past 4 filter values, the rest were cut; tabs did not add up to All | Fix | Past 4: the 3 largest values get tabs plus an **Other** tab that selects every other value. Test: the tabs' totals add up to All, and every tab's numbers agree (`filter-other-tab-ja-1440`) |
| F2 | High | `9927.0` for counts in ja | Fix | A count is compact only when the locale abbreviates it (`1.9万`, `12K`); otherwise a whole number with grouping (`9,927`) (`second-recipe-*`) |
| F3 | High | No good direction for the headline measure | Fix | `data.measure.good` ("up" by default) colors the headline delta |
| F4 | High | Bars folded into Other broke their order; Other changed with checkboxes | Fix | Bars are never folded or cut (test with 45 store bars in order). Treemap and bubble folding ranks buckets across all series under the tab, so checkboxes never change Other (test) |
| F5 | Medium | A field could be asked for twice in one query | Fix | Query dimensions are de-duplicated (test); grouping a view by the filter field is a recipe problem |
| F6 | Medium | `slots` is boilerplate; one KPI leaves the panel half empty | Fix | Slots left the recipe (fixed in `parts/registry.tsx`); the recipe needs 2–3 KPIs |
| F7 | Medium | No visual evidence of other data with bubbles, hover and Other | Partly now, rest at stop B | Added `second-recipe-bubbles-hover-ja-1440` and `filter-other-tab-ja-1440`; stop B shoots and scores two real data sets |
| F8 | Low | Series comment did not match the code | Fix | "up to 6; past 6, the top 5 plus Other" |
| F9 | Low | Morph frames lost their labels | Fix | Each frame is labelled with its switch and time (`morph-frames-1440`) |

The retail shots after revision 1 are again identical to stop 3 (15 of 16 images, 0 pixels different; the morph
sheet now has labels, so its size changed).

Self-review after revision 1: items 1–6 stay 4; item 3 holds with two KPIs and grouped counts on the second recipe
(`second-recipe-day-ja-1440`); item 7 stays 5 now that every fold, the Other tab included, keeps totals equal
(tests); item 8 stays 5.
