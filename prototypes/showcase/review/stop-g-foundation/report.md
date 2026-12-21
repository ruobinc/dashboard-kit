# Stop G — Experience foundation and eight looks

The owner chose the order with the least rework: the motion and selection foundation first, then the second layout
(Comparison Timeline, which will also bring What-if). This stop changes how the screen moves and answers the pointer,
on every form and look, and adds two looks (Risograph, Aurora Night). No new layout, no new form.

## 1. Two speeds and stagger (`chart/morph.ts`, `looks.ts`)

| Change | Speed | Ease | Images |
|---|---|---|---|
| View switch (Day → Calendar …) | The look's time, 600–900 ms | The look's ease; marks start left to right over the first 20% (`STAGGER` 0.2), all end on time | `morph-frames-<look>-1440.png` (all 8 looks, every switch at ¼, ½, ¾) |
| Data update: filter tab, series checkbox, window resize | 280 ms (`UI_MOTION`) | "crisp"; no stagger; axis labels cross-fade inside the move | `filter-mid.png` (120 ms in: old and new axis labels both half-visible), `filter-end.png` |
| Reduced motion | Instant | — | unchanged |

New ease "spring" (damping 0.7, ω 9: about 5% overshoot, the tail blended out so the end is exact). Risograph uses it;
the other looks keep theirs. Tests: marks start in x order and end together; data updates take the fast speed.

## 2. One selection for the whole screen (`select.ts`, `state.tsx`)

| Action | Selects | What dims |
|---|---|---|
| Click a chart mark | Its series (product) | Other series' marks to 22% in every view; other series rows in Product mix to 40% |
| Click a ranking row (button, `aria-pressed`) | That thing (store) | Marks of other things, in views grouped by the ranking field (store treemap, spread beeswarm); other rows to 40% |
| Hover a series row (checked) | Preview of that series, while hovering | As a series click; leaving clears it |
| Click the same again, an empty spot of the chart, or Esc | Clears | — |

A view that does not show the selection (a store selected, Day view) dims nothing, so the screen is never all gray.
Selection is a highlight, not a filter: KPIs and panels keep their numbers. Images: `sel-thing-spread.png` (one
store lit in all six lanes), `sel-thing-store.png` (the same store after switching to the treemap: the selection
survives the morph), `sel-series-store.png`, `sel-series-day.png`, `peek-day.png`.

## 3. Number roll (`parts/roll.ts`, `parts/useRoll.ts`, `KpiPanel.tsx`)

The headline and KPI figures roll from the old to the new value in 280 ms (ease-out quart), with the same
formatter as the final value, so units and decimals never jump. First paint and reduced motion show the value at
once. `filter-mid.png` shows a figure half way.

## 4. DESIGN.md

The standard Motion rules say later number changes show at once and nothing animates in standard mode. The showcase
screen had its own motion already (the morph); this stop adds one bullet to the **showcase** `DESIGN.md` Motion section
naming that motion as kit code outside the two modes (the same pattern as the Editorial Paper serif exception).
`starter/DESIGN.md` is unchanged. SHOWCASE.md's "The look, in one paragraph" describes stagger, glide, roll and
selection.

## 5. Two new looks (eight in all, three dark)

| Look | Tone | Surface | Type and figures | Motion |
|---|---|---|---|---|
| Risograph | light | Warm off-white `#fbf8f2` with two soft pink and blue corner glows; solid panels with an off-register pink offset shadow (5 px), 6 px corners; fluorescent pink accent | Geist; figures extra bold | 750 ms, spring |
| Aurora Night | dark | Night blue `#0a0f24` with green and violet light at the top; glass panels (72%, 16 px blur) with a faint glow, 20 px corners; mint accent | Geist; figures light | 850 ms, heavy |

Color numbers (`npm run check:showcase -- --report`):

| Measure | risograph | aurora-night |
|---|---|---|
| ink on panel (≥ 7) / on stage (≥ 4.5) | 15.51 / 14.63 | 15.70 / 16.86 |
| ink-muted on panel / stage (≥ 4.5) | 6.90 / 6.51 | 8.06 / 8.66 |
| on-accent on accent (≥ 4.5) | 5.03 | 13.67 |
| positive / negative on panel (≥ 4.5) | 6.03 / 5.43 | 9.73 / 9.80 |
| closest series pair, OKLab (≥ 0.1) | 0.103 | 0.107 |
| … under deuteranopia / protanopia (≥ 0.04) | 0.077 / 0.061 | 0.076 / 0.048 |

Descriptions `looks/risograph.md` (keywords: community, startup, culture, festival, education… / 地域, 教育…) and
`looks/aurora-night.md` (vision, future, strategy, travel… / 未来, 戦略, 観光…). The other looks' "avoid when" lines
name the new looks. Sample images `looks/risograph.png`, `looks/aurora-night.png`; both READMEs show eight.

Deals: `deal-community.png` ("地域コミュニティのイベント参加者を学生向けに見せる" → Risograph first),
`deal-vision.png` ("観光の未来ビジョンを戦略会議で見せる" → Aurora Night first, the dark slot), `deal-plain.png`
(no keyword → Editorial Paper, Tactile Pop, Obsidian Stage, as before).

## 6. Images (`images/`, 1440 × 900 unless named)

Every view in en and ja, hovers, filtered, 1280 × 720, 1920 (ja), `morph-frames-*` for all eight looks, the
selection set above, `look-<look>-1440.png` (Day view in each older look), the new looks on day, store, spread (ja),
payment, country hover (ja) and filtered (`look-risograph-*`, `look-aurora-night-*`), three deal sheets.

Known weak spots (Later): the thin half-way frame on switches to or from the dumbbell; during a 280 ms filter glide
the old and new axis labels overlap for a moment (`filter-mid.png`); selecting a series needs a pointer.

## 7. Checks

typecheck, lint, lint:design (0 errors), check:theme (68 tokens), test (105 pass), check:showcase (8 looks), build,
check:package all pass; `sync-template --check` passes.

## Revision 1 (Gemini review: 0 Critical, 1 High, 2 Medium, 3 Low — Pass after fixes)

| # | Finding | Fix |
|---|---|---|
| H1 | A series turned off (or a store filtered out) stayed selected or previewed, so every panel row dimmed (`filtered-1440.png`) | Turning a series off ends its preview and its selection, and a hidden series is never the selection (`ShowcaseApp.tsx`). Like the chart, the panels dim other rows only while the selected item is one of their rows (`SeriesPanel.tsx`, `RankingPanel.tsx`). Images: `filtered-1440.png`, `filtered-ja-1440.png`, `look-risograph-filtered-1440.png`, `look-aurora-night-filtered-1440.png` (retaken), `h1-a-uncheck-while-peek.png` (series unchecked while the pointer stays on its row: no row dims), `h1-c-filter-out.png` (top store selected, then Americas: nothing dims) |
| M1 | During a view switch with a selection the marks lit up to 100% and snapped back to 22% at the end | Each switch records every mark's dimming at its start and end and blends between them per frame (`MainChart.tsx`, `Switch.dim`). `m1-mid-switch.png`: Bakery selected, Day → Store at 350 ms, only Bakery bright |
| M2 | Dumbbell dots had a pointer cursor but no click | `cursor-pointer` only on marks that select (no tone) |
| L1 | Old comment said filter changes show at once | Rewritten: two speeds, reduced motion instant, selection dims while moving |
| L2 | `RankingPanel.tsx` had semicolons | Formatted like the other files |
| L3 | Risograph closest series pair 0.103 (threshold 0.10) | Later: passes today; widen with the next Risograph change (would retake its sample image) |

Browser check (Playwright, retail): the three H1 cases now dim 0 rows and 0 marks; with a series selected, a switch
keeps 242 of 270 marks dim half way; no console errors. Selection shots (`sel-*`, `peek-day.png`) retaken.

Checks after revision 1: typecheck, lint, lint:design (0 errors), check:theme (68), test (105 pass), check:showcase
(8 looks), build, check:package all pass; `sync-template --check` passes.

## Result

Gemini re-check of revision 1: **Pass** (first impression 5, motion 5, selection and linking 5, look quality and
difference 5, color and legibility 4, Japanese 5, consistency 5, robustness 5).
