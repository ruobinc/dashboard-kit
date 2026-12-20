# Stop F — Four chart forms and six looks

The owner chose to widen the chart forms first (strategy interview), and to grow the looks gradually. This stop
adds four forms to the Stage (calendar, beeswarm, waffle, dumbbell), a "which data → which form" table with checks,
and two looks (Swiss Poster, Blueprint). Pie, donut, radar, gauge, 3D and Sankey stay banned; marimekko is out and
streamgraph is Later (plan in the strategy doc).

## 1. The new forms

Every form lays out keyed rounded rects (`chart/layout.ts`), so switching views morphs the same marks.

| Form | Data it fits | What the viewer sees | How it morphs | Images |
|---|---|---|---|---|
| `calendar` | `{ date: "day" }`, `periodDays` | A Monday-first month page; each day is a quiet tile filled from its floor with the series stacked, the largest day full; day numbers, "Nov 17" / "Dec 1" at month starts; weekday names on top | Same keys as the day bars: bars fold into weeks | `view-2-*`, `look-*-calendar-1440.png` |
| `beeswarm` | A field with 12–200 things (stores, agents, pages) | One dot per thing in a lane per series, placed by value on a shared axis: spread, clusters, the outlier. Lanes of unchecked series are left out | Same keys as a treemap of the same field: cells fold into dots | `view-4-*`, `hover-view-4-*` |
| `waffle` | A field with 3–8 categories | Columns of squares, each square one round amount (1, 2, 2.5 or 5 × 10ⁿ; the key "■ = $5.0K" top left), at most about 150 for the largest; 10 or 5 to a row, whichever fills the stage; squares split by largest remainder so a column's count is its rounded total | The first square of each series × category keeps the plain key; the others grow out of it | `view-6-*`, `hover-view-6-*` |
| `dumbbell` | A field with up to 12 categories | One row each: outlined dot = previous period total, filled dot = current total, the line in `positive` or `negative` by `measure.good` (flat if it rounds to 0.0%). Axis starts near the smallest total. Hover: total, ▲▼ change, previous total | Totals have no series: dots fly from / to the nearest mark of any series | `view-5-*`, `hover-view-5-*` |

Engine changes: a dumbbell view adds one query (its grouping, previous period); buckets carry `previous`; folding
into Other folds the previous values too; a thing seen only in the previous period stays at 0 now. The tooltip has
a dumbbell variant (`tooltipPrevious`); the waffle key is `waffleUnit`; both are in every example's text.
Hovering a waffle square lights every square of that series × category.

The calendar is not DESIGN.md's one-hue calendar heatmap (that table is the standard template's, with `chart-1`
and cards): it keeps the series colors and encodes size by fill height, so the day bars fold into it. Slope is
folded into the dumbbell (names stay readable in rows).

## 2. Which data → which form

`SHOWCASE.md` section 4 now has one table with "what the viewer should see" per row, and asks for different forms
across the views. `recipeProblems` (rule 8) checks: calendar needs `{ date: "day" }`; a date grouping is bars or
calendar; a beeswarm takes no `order`; `detail` only on treemap and beeswarm; 2–6 views. `dataProblems` (rule 10):
a beeswarm over 200 things fails, under 12 is a note. The skill's step 3 points to the forms.

Examples (all pass `scripts/examples.test.mjs`):

| Example | Views |
|---|---|
| retail (Editorial Paper) | day bars, calendar, store treemap, store beeswarm, country dumbbell, payment waffle |
| support-desk (Precision Glass, `good: "down"`) | day bars, calendar, agent beeswarm, team dumbbell, channel waffle |
| web-traffic | day, weekday, page treemap, section bubbles, country dumbbell |
| hr-monthly (Tactile Pop) | month bars, department dumbbell, office treemap |

The synthetic retail data now grows at a different rate per country (Brazil and India fast, UK and South Korea
shrink), so the dumbbell has something to say; the headline change stays +5.6%.

Gallery (`docs/gallery/`, retaken): retail day, calendar, beeswarm hover, waffle; support-desk beeswarm hover, team
dumbbell (ja), channel waffle in Swiss Poster; web-traffic country dumbbell hover, day at 1280 (ja), page treemap in
Blueprint; hr-monthly month and department dumbbell hover (ja) in Tactile Pop.

## 3. Two new looks (six in all, two dark)

| Look | Tone | Surface | Type and figures | Motion |
|---|---|---|---|---|
| Swiss Poster | light | Off-white `#f6f5f1` with an 8 px red band across the top; solid white square panels with a 4 px black rule on top (inset shadow); red accent (selected tab and view) | Geist; figures bold | 600 ms, new "snap" easing (ease-out expo) |
| Blueprint | dark | Drafting blue `#0b2545` with a faint blue glow behind the chart; panels at 72% with 6 px blur, a thin pale edge, 4 px corners; no grid pattern (owner's no-grid rule) | Geist; figures light | 800 ms, ease-in-out |

Color numbers (`npm run check:showcase -- --report`):

| Measure | swiss-poster | blueprint |
|---|---|---|
| ink on panel (≥ 7) / on stage (≥ 4.5) | 18.88 / 17.31 | 13.04 / 13.94 |
| ink-muted on panel / stage (≥ 4.5) | 7.46 / 6.83 | 7.66 / 8.19 |
| on-accent on accent (≥ 4.5) | 5.02 | 14.45 |
| positive / negative on panel (≥ 4.5) | 6.09 / 5.49 | 8.66 / 8.17 |
| closest series pair, OKLab (≥ 0.1) | 0.186 | 0.158 |
| … under deuteranopia / protanopia (≥ 0.04) | 0.167 / 0.097 | 0.068 / 0.098 |

Descriptions `looks/swiss-poster.md`, `looks/blueprint.md` (keywords: launch, brand, media… / manufacturing,
plant, logistics, energy…). The other looks' "avoid when" lines now name Blueprint too; Tactile Pop's summary
mentions the press lip (Stop E Later item). All six sample images were retaken (the synthetic data changed), and
both READMEs show six.

Deals: `deal-factory.png` ("工場の生産状況を役員会で見せる" → Blueprint first, the dark slot), `deal-launch.png`
("新製品ローンチの発表で売上を見せる" → Swiss Poster first). With no keyword hits the dark slot stays Obsidian Stage.

## 4. Images

`images/`: every view in en and ja at 1440 (`view-1` … `view-6` = day, calendar, store, spread, country, payment),
hovers, filtered, 1280 × 720, 1920 (ja), `morph-frames-1440.png` (Editorial Paper, every switch at ¼, ½, ¾),
`morph-frames-blueprint-1440.png`, the four new forms in Swiss Poster, Blueprint and Obsidian Stage
(`look-<look>-<view>-1440.png`), both new sample images, two deal sheets.

Known weak spot: a switch to or from the dumbbell (Spread → Country, Country → Payment) thins out at the half-way
frame, because the many dots fade while they fly to few rows. Recorded as Later.

## 5. Checks

typecheck, lint, lint:design (0 errors), check:theme (68 tokens), test (95 pass), check:showcase (6 looks), build,
check:package all pass; `sync-template --check` passes.

## Revision 1 (Gemini review: 0 Critical, 1 High, 4 Medium, 4 Low — all fixed)

| # | Finding | Fix |
|---|---|---|
| H1 | The dumbbell's hover details covered the previous dot and the line | The details are placed clear of the whole row (both dots and the line, `MainChart.tsx` anchor). `placeTooltip` now moves the details below (or above) a mark that no side can clear, for every form. Images: `hover-view-5-*`, `hover-country-<look>-ja-1440.png`, `docs/gallery/*dumbbell*`, `tactile-pop-hr-monthly-department-ja.png` |
| M1 | No key for the two dots | A key above the rows, "○ Previous   ● Current" / "○ 前の期間　● 今の期間" (`dumbbellKey` in every data set's text; SHOWCASE.md section 7) |
| M2 | Label fitting ignored Japanese width and 14 px | `textWidth` / `fitText` in `layout.ts`: full-width characters 1 em, others 0.53 em, at the label's own size (treemap, beeswarm, dumbbell, waffle) |
| M3 | No previous total: colored link but no change in the details | The link is flat when the previous total is 0, as the details show no rate |
| M4 | No morph frames for Swiss Poster's new snap easing | `morph-frames-<look>-1440.png` for all six looks (Swiss Poster at 150 / 300 / 450 of 600 ms) |
| L1 | Weak dumbbell hover | Both dots of the row light up together, with a 3 px ink edge |
| L2 | "Two to five views" comment | "Two to six" |
| L3 | `NAME_FITS.views` [10, 5] vs SHOWCASE.md 9 | [9, 5] |
| L4 | Waffle with very uneven categories | SHOWCASE.md: past about 50× between largest and smallest, use bubbles or bars |

Images added for the n/a rubric items: `filtered-<look>-1440.png` and `morph-frames-<look>-1440.png` for every look,
`hover-country-<look>-ja-1440.png` for every look. The gallery was retaken.

Checks after revision 1: typecheck, lint, lint:design (0 errors), check:theme (68), test (98 pass), check:showcase (6
looks), build, check:package all pass; `sync-template --check` passes.
