# Showcase prototype — decisions

## Purpose and fixed ground rules

**Purpose.** A one-screen "showcase" dashboard for customer demos and workshops. Prototype only: not wired into
`setup-dashboard` or `build-dashboard`. The reference is a video someone else made (a full-screen store-data
dashboard). We recreate its experience; the look (colors, panel design, names) is our own.

**The four required experiences**

1. A full-screen main chart whose view changes from buttons at the bottom: day, hour and weekday (stacked bars by
   product), store (treemap of sales with product cells), payment method (bubbles with value labels).
2. Switching views moves the same data's marks to their new places and shapes smoothly (0.6–0.9 s); with
   `prefers-reduced-motion` the new view shows at once.
3. Floating panels over the main chart: KPIs with change vs the previous period, product mix with checkboxes,
   store ranking with share bars, and region tabs and the period at the top. Glass only on panel backgrounds.
4. Linking: product checkboxes and region tabs change the main chart, the KPIs and the ranking together.

**Scope**

- Light theme only.
- Languages: en and ja.
- Screen widths of 1280 px and up.
- Tableau Data Apps constraints as before.

**Colors.** Two to three hand-tuned palettes exist. Code chooses one by name only; no other color is used.

**Assembly.** An AI building with this kit only picks parts from a fixed set and puts them in fixed slots. It never
places, sizes or styles anything itself.

**Three past failures and their prevention**

| Failure | Prevention |
|---|---|
| The layout ended up unlike the reference. | Placement is decided only by code-locked skeleton parts (`Stage` and the `FloatingPanel` frame). Slot positions and sizes are fixed inside the skeleton; the AI only chooses which part fills each slot. |
| Colors were muddy or noisy. | Hand-tuned palettes chosen by name; no other color exists. `check:showcase` checks contrast and series distance. |
| Spacing and type were unbalanced. | Type and spacing steps are tokens built into the parts. Tailwind arbitrary values (`text-[13px]` …) and inline `style` are forbidden and stopped by `check:showcase`. |

---

## Log

### 2026-12-19 — Stop 1 (plan)

Review package: `review/stop-1-plan/`.

**Decided**

- Work on branch `showcase-prototype` in `prototypes/showcase/`, an unchanged copy of `starter/` at the start.
  Commits are authored and committed by Ruobin Chang, with no Claude attribution. Each stop's review package is
  committed and pushed to that branch.
- Skeleton:
  - `Stage` has five slots (`top`, `leftTop`, `leftBottom`, `right`, `bottom`) and two width bands
    (1280–1599 and 1600+). Edge 24, gap 16, panel width 296 / 336.
  - `FloatingPanel` is the only frame allowed to use glass.
  - `screen.config.ts` holds the palette name and the part for each slot.
- Tokens:
  - Type: `caption` 12/16, `body` 14/20, `title` 16/24, `heading` 20/28, `figure` 32/40.
  - Spacing: 4, 8, 12, 16, 24, 32.
  - Radius: panel 16, controls 8.
  - Motion: morph 750 ms, label fade 150 ms.
- Palettes live in `globals.css` under `[data-palette="<name>"]`. The existing rule (colors only in
  `globals.css`) and `check:theme` stay unchanged.
- Parts are built on Base UI headless primitives styled with tokens only.
- Main chart:
  - SVG, with shapes computed by `d3-hierarchy`.
  - Every mark is a rounded rect, keyed by product × slot; a circle is a rect with rx = r.
  - Unmatched keys grow from, or shrink into, a sibling of the same product.
- Data:
  - Seeded synthetic retail data: 45 stores, 12 countries, 3 regions, 6 products, 5 payment methods,
    60 days (current and previous 30), trading hours 8:00–21:00.
  - It runs through the starter's `DataSource` and `runQuery` in dev and `build:sample` only.
  - Four queries split by region and product.
- New check `check:showcase` (eight rules, with its own violation fixtures), plus unit tests for determinism,
  equal totals across views, treemap proportionality and complete key mapping.
- `review/RUBRIC.md`, eight items, is the self-review rubric at every stop.

**Declined**

- Recharts for the main chart.
- The shadcn styled components inside the showcase: they carry `text-sm` and arbitrary values.
- A separate `palettes.css` with `check:theme` loosened to allow it.
- Dark theme, and widths under 1280 px.

**Later**

- Hover tooltips on the main chart's marks (not in the required experiences).
- Confirming the Tableau field mapping (an `Hour` field) against a real data source.
- Wiring the showcase into `setup-dashboard` or `build-dashboard`.

The two open questions of this entry (marks under panels, period) were answered in the revision below.

### 2026-12-20 — Stop 1 revision (after Gemini review)

Review package: `review/stop-1-plan/` (report updated, `morph-pairing.png` added). Gemini findings F1–F8; the
owner approved the triage and the answers below.

**Decided**

- Marks under panels: resting marks stay inside the plot safe area. They may pass under the panels only in the
  middle of a transition. The background grid runs full-bleed.
- Period: fixed current 30 days compared with the previous 30.
- Payment bubbles: outer radius r = k·√sales; product circles inside share one global scale. Not `d3.pack()`,
  which sizes a parent from its children (F3).
- Geometry (F2): panels 264 wide with a 16 panel–plot gap in the 1280–1599 band (plot 672 at 1280); 336 and 24
  from 1600. Fixed panel heights: KPI 240, product mix 280, ranking 536. Extra window height goes to the plot.
- Data (F1): five queries, all summing `sales`, `transactions` and `units`. Four view queries limited to the
  current 30 days (store query carries country); one region × product query for the previous 30 days.
  Ratio KPIs are recomputed as sum / sum after every filter change.
- Animation and checks (F4): the tween writes SVG geometry with `setAttribute` on refs inside
  `requestAnimationFrame`; React state changes only at the start and end of a switch. `ShareBar` is an SVG rect.
  SVG geometry is allowed only in `src/showcase/chart/` and `ShareBar.tsx` (new rule 9); `style` stays banned.
- Labels (F5), measured: views Day / Hour / Weekday / Store / Payment (日別 / 時間帯 / 曜日 / 店舗 / 決済);
  regions All / Americas / Europe / Asia (すべて / 米州 / 欧州 / アジア); KPI Transactions / Avg. ticket /
  Units per sale (取引数 / 平均客単価 / 1取引の点数). Switcher 560 and tabs 440 stay.
- Pairing (F6): an unmatched mark shrinks into, or grows from, the nearest same-product survivor; exits fade in
  0–250 ms, entries at 500–750 ms.
- Bundle (F7): the entry renders the showcase only; at stop 3 the starter screens and `recharts` and
  `@tanstack/react-table` are removed from the copy, and the bundle size is reported (baseline `app.js` 801.3 kB).

**Later**

- A 7 / 14 / 30 day period selector.
- `check:showcase` spacing-step rule (old rule 4) and the fixed-size allowlist in rule 5 (F8). The prototype checks
  positioning only.
- Transactions from real Tableau data: summing per-product transaction counts double-counts baskets with several
  products. A real source would need a distinct count at the filter grain (a new query per filter change).
  Synthetic transactions hold one product each, so the prototype is exact.
- Hover tooltips on the main chart's marks (not in the required experiences).
- Confirming the Tableau field mapping (`Hour`, `Country`, `Payment method`) against a real data source.
- Wiring the showcase into `setup-dashboard` or `build-dashboard`.

Gemini re-checked the revision (2026-12-20): F1–F7 resolved, no new Critical or High. Stop 1 passed; the owner
approved moving to stop 2.

### 2026-12-20 — Stop 2 (palettes)

Review package: `review/stop-2-palettes/`.

**Decided**

- Three palettes in `globals.css`: Harbor (cool, calm), Orchard (warm, earthy), Studio (vivid). Each has the same
  22 tokens; positive is a blue and negative an orange in all three. The owner picked **Harbor** (2026-12-20); it
  is the palette in `screen.config.ts`. Orchard and Studio stay defined.
- Palette thresholds in `check:showcase`: ink on panel ≥ 7; other text ≥ 4.5; series on stage ≥ 1.6; closest
  series pair ≥ 0.10 OKLab, and ≥ 0.04 under simulated deuteranopia and protanopia. The panel is measured as
  drawn (`bg-panel/88` over the stage).
- The static screen is built now so palettes are judged on the real screen: Stage, parts, five views (instant
  switch), synthetic data, five queries and linking. `src/main.tsx` renders the showcase only.
- Region tabs are in alphabetical order of the data values; product colors follow total sales across all regions,
  so a product keeps its color under every filter.
- Treemap stores are re-weighted over three passes so the gaps do not shrink small stores (area / sales within
  2 %, 0.3 % measured).
- Pills (region tabs, period, switcher) are solid `bg-panel`, not glass: only `FloatingPanel` may blur.
- KPI panel height 240 confirmed with real en and ja copy (234 used).
- `check:package` fails if the synthetic-data marker is in the build.

**Later**

- Treemap store names for small cells (stop 3 must fix the store view's labels; see the report's item 4).

### 2026-12-20 — Stop 2 palettes rebuilt from Color Hunt

- The owner asked to rebuild the palettes from Color Hunt's popular palettes. Orchard and Studio are removed from
  the code; Coast and Dusk replace them, each made of two Color Hunt palettes (A: stage + 3 series, B: 3 series),
  with their source codes in `globals.css` and the report addendum. Harbor stays for comparison and is still the
  palette in `screen.config.ts` until the owner picks again.
- Only `grid`, `panel-border`, `ink-muted`, `panel` and `negative` are not Color Hunt colors (mixed, white, and the
  kit's orange darkened for contrast).
- The owner picked **Dusk** (2026-12-20); `screen.config.ts` now names it. The owner kept midnight (series 5)
  as is, so Dusk stays all Color Hunt colors. It looks close to slate (series 1) in small treemap cells; the
  legend and value labels carry it (series 5 is a small product).

### 2026-12-20 — Stop 3 (final screen)

Review package: `review/stop-3-screen/`.

**Decided**

- **Values on hover, not on the chart** (owner, 2026-12-20). Shape and color carry the message at first glance;
  exact numbers appear when a mark is hovered (bucket, product, value, share). Value labels and bar totals are
  removed; axes, the legend and bucket names stay. `RUBRIC.md` item 4 now scores this approach.
- Morph timing: 750 ms move; exits fade over 0–500 ms and entries over 250–750 ms (tightened in revision 1). The stop 1 plan said 250 ms
  fades; those left mid-switch frames nearly empty, so the fades were lengthened.
- Unpaired marks leave toward, and arrive from, the nearest same-product survivor; ties go to the lower slot.
- Treemap name strips are chosen once per layout from the first pass, and cells are sorted by raw sales, so
  re-weighting never reorders cells.
- Starter screens, Recharts and TanStack Table are removed from the prototype (F7).
- check:showcase rules 1–3, 5, 6 and 9 are in force, with fixture tests. Opacity modifiers on tokens
  (`bg-panel/88`, `fill-panel/60`) are not arbitrary values.

- Revision 1 (Gemini): product mix rows show real checkboxes; Dusk `--positive` is the kit's blue `#0072b2`
  (owner, 2026-12-20); exits fade 0–400 ms and entries 300–750 ms; panel and tooltip money always has one decimal;
  treemap name strips need an 80 px wide store.

Gemini re-checked revision 1 (2026-12-20): F1–F7 resolved, no new Critical or High; every item 4 or higher
(six at 5). **Stop 3 passed; the showcase prototype is complete.**

**Later**

- Keyboard access to chart details (focusable marks with the same tooltip).
- A hover outline that shows on the darkest series too.

### 2026-12-20 — Kit integration plan and stop A (recipe-driven showcase)

Review package: `review/stop-a-recipe/`.

**Decided**

- Purpose of the integration (owner): validate design sense and user experience, not production-level numbers.
  Data changes on every real use, so the kit gets a flexible way to reproduce the same sense, not a fixed box.
  A colleague pilot is not part of the plan (owner).
- Two layers: the **sense** (Stage, tokens, palettes, chart forms, morph, hover, checks) is fixed in code; the
  **content** is `src/showcase/recipe.ts` plus the locale files and `fields.ts`. `screen.config.ts` is folded into
  the recipe.
- A recipe names the date, the period (7–31 days), the measure (currency or count), the series (colors), optional
  filter tabs, the ranking field, up to three KPIs (sum or sum / sum, with a good direction) and two to five views.
  A view is one of three forms over "bucket × series → value": bars, treemap, bubbles.
- Past the limits (6 series, 4 tabs, 31 / 60 / 8 buckets) data folds into Other at run time; totals still agree.
- `check:showcase` rule 8 validates the recipe with `recipeProblems()`; view and KPI names are typed against the
  locale files.
- `npm run shots` (Playwright, not a dependency) takes the review images for any recipe.
- Parts renamed to generic names: `series`, `ranking`.
- Stops for the integration: A (recipe-driven engine, retail reproduced), B (SHOWCASE.md guide, two more data sets,
  wiring into setup-dashboard and build-dashboard).

- Revision 1 (Gemini): past 4 filter values, the top 3 get tabs plus an Other tab; counts compact only when the
  locale abbreviates them; `data.measure.good`; bars are never folded or cut; treemap and bubble folding ranks
  across all series; query dimensions de-duplicated; no view grouped by the filter field; slots left the recipe
  (fixed in `parts/registry.tsx`); 2–3 KPIs required; morph frames labelled.

Gemini re-checked revision 1 (2026-12-20): F1–F6, F8 and F9 resolved, F7's stop A part done (the rest is stop B),
no new Critical or High; every rubric item 4 or higher. **Stop A passed.** Stop B waits for the owner.

**Later**

- More chart forms (line, area); periods longer than 31 days (needs a week grain); free layouts; data without a
  date.
- Running the showcase on a user's own CSV in dev (the Tableau source already follows the recipe).

### 2026-12-20 — Stop B (guide, two more data sets, kit integration)

Review package: `review/stop-b-guide/`.

**Decided**

- A data set is four files: `data/showcase.csv`, `src/lib/data/fields.ts`, `src/showcase/recipe.ts`,
  `src/i18n/messages/showcase.ts` (the screen's text moved out of `en.ts` / `ja.ts`). The dev server reads
  `data/showcase.csv` when it exists, else the synthetic retail rows.
- `SHOWCASE.md` is the guide for choosing them; `npm run profile` lists a CSV's columns and values.
- Worked examples in `examples/` (retail, web-traffic, support-desk), switched with `npm run example`; the two new
  ones were written by fresh Sonnet agents from the guide (round 2) and are tested in `scripts/examples.test.mjs`.
- `check:showcase` rule 10 runs the recipe on `data/showcase.csv`: a detail with several values per bucket or a
  missing previous period fails; folds are notes.
- Recipe: `data.filterOrder` for ordered tab values. Compact count figures keep one decimal in panels.
- Model tests carry their own retail recipe, independent of the active data set.
- The plugin has two templates: `template/` (starter) and `template-showcase/` (this folder without `review/`,
  except `RUBRIC.md`), synced by `scripts/sync-template.mjs`. `setup-dashboard` asks Standard or Showcase;
  `build-dashboard` follows `references/showcase.md` when the project has `SHOWCASE.md`.
- `docs/dashboard-spec.md` is a showcase spec; `docs/gallery/` holds six reference shots of the three examples.

**Later**

- Running `build-dashboard` end to end with Sonnet in Claude Code (not possible in this container).
- Moving the showcase source out of `prototypes/`.
- Reading Excel directly; a week grain for periods over 31 days.
- A decimals option for KPIs (minutes show two decimals today) (Gemini F8).

Revision 1 (Gemini): `locale` and `currency` in `dashboard.config.ts` are part of a data set's settings; Coast
gallery images; series names about 11 / 6 characters, and `check:showcase` notes names longer than their slot
fits; treemap best with 10–24 buckets; the guide describes rule 10; the showcase path covers sample data;
check:showcase says when rule 10 was skipped.

Stop B passed (2026-12-20): Gemini re-check of revision 1 (85fd89a) found F1–F7 resolved, no new Critical or High,
and every RUBRIC item at 4 or above for web-traffic and support-desk. The showcase is now part of the kit on this
branch; a pull request to master waits for the owner.

## Stop C — Monthly data (2026-12-20)

Gemini walked a monthly HR CSV through the showcase path: the engine was daily only, unstated, and a 30-day
window over monthly dates doubled or halved totals while the checks passed. The owner chose to support monthly
data. Review package: `review/stop-c-monthly/`.

**Decided**

- `data.periodMonths` (3–12) as the alternative to `data.periodDays` (7–31); exactly one. Month periods are whole
  calendar months; `{ date: "month" }` draws one bar per month; texts use `{months}`.
- Rule 10 fails when dates do not fit the period (not daily for a day period; a missing or partial month; a
  weekday view on monthly data). Rule 8 fails when a period text names the wrong unit.
- The screen only sums flows. Averages need their parts; point-in-time counts (headcount) are never the measure or
  a `{ sum }` KPI, only a denominator ("per month" rates). `check:showcase` notes suspicious names.
- RUBRIC.md is written in recipe terms for any data set; without a filter, Linking scores the checkboxes alone.
- Length notes also cover the title, panel titles and the period pill.
- Fourth worked example `hr-monthly` (coast); its ranking is departments because a region has too few offices.

**Later**

- Weekly and quarterly dates.
- A point-in-time count shown as itself (end-of-period headcount).
- Averages without parts shown as weighted averages.
- The year on the month axis when a period crosses a year.
- A length check for bar labels.

Stop C passed Gemini's review. Revision 1: rule 10 also fails when the data starts inside the previous period
(a comparison of a whole period with a part); the not-daily message no longer suggests months for weekly data; a
point-in-time count as a ratio's numerator is noted.

## Stop D — Fixes from the EV charging trial (2026-12-20)

A trial on new data (EV charging, daily, Japanese values, JPY) followed the skills alone and found two kit bugs and
eight friction points. The owner chose to fix the two bugs and six of the points. Review package:
`review/stop-d-trial-fixes/`.

**Decided**

- Number texts come from `src/showcase/numbers.ts`, shared by the screen and `check:showcase`. Money totals have no
  decimals; from a million, totals are shortened to about three figures; money averages keep the currency's own
  decimals. This settles Stop B's Later item "a decimals option for KPIs" for money; `decimal` KPIs keep two.
- A column (ranking, series, tooltip, axis) uses one unit, from its largest value. Changes always show one decimal.
- A weekday view needs `periodDays` 7, 14, 21 or 28 (rule 8); 28 is the default period.
- With Japanese values, every value shown gets an English name, proper names romanized; Japanese filter tabs need
  `filterOrder`. `check:showcase` notes both, and a KPI name and value that do not fit their row.
- `npm run shots` covers hover and filter in ja too.
- Japanese font order: Hiragino first (Mac), then Meiryo before Yu Gothic UI (Windows shows Meiryo). No Japanese
  font is bundled (owner).

**Later**

- A unit for the measure (kWh, hours), beyond putting it in the title.
- Choosing the palette after the series count is known.

Stop D passed Gemini's review (0 Critical, 0 High). Revision 1 fixed both Medium and all five Low findings: quarter
axis ticks keep two decimals; columns drop the decimal from 100 units and the series figure column grows, with a
fit note; the headline is shortened from a billion; ">-0.1万" for tiny negatives; the English-name note also
catches untranslated names and values shown only under a tab; a note for a weekday view over missing dates.

Stop D passed (2026-12-20): Gemini re-check of revision 1 (7c76f25) found all seven findings resolved, no new
Critical or High, templates in sync, and Transitions at 5 from the morph frames; every RUBRIC item for the EV
images is 4 or above (5, 5, 4, 4, 5, 5, 4, 4). A pull request to master waits for the owner.

## Stop E — One entry command and four looks (2026-12-20)

The owner set the kit's new core by interview: one command, two stops (pick a look, finished screen); a template is
a layout × a look; three candidates dealt with images, always one dark; 8 layouts × 20+ looks within a year, grown
gradually. This stop builds the entry and the first four looks on the Stage. Review package:
`review/stop-e-entry-looks/`.

**Decided**

- Palettes become looks (`recipe.look`): colors plus surface tokens (panel alpha, blur, radius, shadow, heading
  font, figure weight, backdrop) in `globals.css`, motion in `looks.ts`, a description of at most 8 KB and a sample
  image in `looks/`. Editorial Paper, Tactile Pop, Obsidian Stage (dark), Precision Glass.
- `npm run deal` deals three looks: always one dark, ranked by keywords in the purpose; fixed sample images; the
  live preview is `?look=` on the dev server. The user always picks; the AI never does.
- New skill `dashboard-kit:showcase` is the one entry; `build-dashboard` sends showcase projects to it.
- Dark is allowed in the showcase (owner). Geist Serif for Latin headings in Editorial Paper only (owner);
  `DESIGN.md` and `check:package` name this exception.
- Sound is not used (owner and Gemini agree).
- The finished sample images stay (owner): `looks/<name>.png` is both what the user picks from and what the
  repository README shows. One image per look, taken by `npm run look-images` on the synthetic retail data, first
  view, 1440 × 900, en; retaken in the same commit whenever a look changes.

**Later**

- Grid (owner, 2026-12-20): remove the full-bleed background lines (every 48 px) in every look; keep only the
  value rules of bar views. Done in the next stop, with the look images retaken.
- The experience foundation (springs, unified select and highlight, number roll), then chart forms
  (slope/dumbbell, calendar heatmap, waffle, beeswarm), then more looks and layouts (plan in the strategy doc).

Stop E revision 1 (Gemini: 0 Critical, 1 High, 3 Medium, 3 Low; all fixed): per-look morph frames; whole-word deal
keywords; Precision Glass panel border; currency asked at stop 1 and the dev server kept up to the report; Tactile
Pop positive blue; calmer Obsidian series and a stronger grid color; `--grain` and image paths in the skill; check
guards. Owner: background grid lines removed; Tactile Pop panels on a crisp press lip; the hover details stay inside
the plot so no panel covers them (bug found in the artifact).

Stop E passed (2026-12-20): Gemini re-check of revision 1 (25009d3) found all seven findings and the three owner
items resolved, templates in sync, no new Critical or High, and every RUBRIC item 4 or 5 for all four looks
(Transitions 5 for each look from its own morph frames). Later: align the one-line `summary` of
`looks/tactile-pop.md` ("round lifted panels") with its body (the 4 px press lip) at the next look edit. A pull
request to master waits for the owner.

## Stop F — Four chart forms and six looks (2026-12-20)

The owner's "next" after Stop E: widen the chart forms first (the owner's choice in the strategy interview), and
grow the looks by two. Review package: `review/stop-f-chart-forms/`.

**Decided**

- Four new forms on the Stage, each a morph target like the old three: `calendar` (the days of a `periodDays`
  recipe on a Monday-first month page, each day filled to its size), `beeswarm` (one dot per thing and series in a
  lane per series, placed by value), `waffle` (a few categories as squares of one round amount) and `dumbbell`
  (up to 12 categories, previous and current totals joined by a good- or bad-news line).
- The calendar keeps the series colors and fills each day instead of a one-hue heatmap (DESIGN.md's calendar
  heatmap is the standard template's): the day bars fold into weeks when switching, which a heatmap cannot do.
- Slope was folded into the dumbbell: one row per category keeps names readable; a two-column slope collides past
  six names.
- The dumbbell shows totals, so its dots have no series color (ink filled, outlined previous). Marks whose series
  has no survivor in a switch move to or from the nearest mark of any series, so the plot does not empty.
- A beeswarm never folds into Other (an Other dot would be a false outlier); 12–200 things, else a note or an error.
- Recipes may have up to six views. The examples now use the new forms (retail: day, calendar, store treemap,
  store beeswarm, country dumbbell, payment waffle). The synthetic retail data grows at a different rate per country
  (two countries shrink) so the dumbbell has a story; totals and the headline change stay about +5.6%.
- Two looks: Swiss Poster (light; off-white, black type, signal red, square panels under a black rule, a red band at
  the top, bold figures, 600 ms "snap" easing) and Blueprint (dark; drafting blue, line-edged panels, chalk colors,
  800 ms calm). Six looks, two dark; every deal still shows exactly one dark look.

**Later**

- A cross-series switch (to or from a dumbbell) still thins out mid-move, because exits fade by about half the move;
  a slower fade for these moves could keep it fuller.
- Streamgraph; a true one-hue calendar heatmap as a look-independent option if a demo needs intensity over shape.

Stop F revision 1 (Gemini: 0 Critical, 1 High, 4 Medium, 4 Low; all fixed): dumbbell details placed clear of the
whole row (and any mark no side can clear gets them below or above); a dumbbell key; label widths count Japanese
characters; a flat link when there is no previous total; morph frames and filtered screens for every look; both dots
light up on hover; comment, name-length and waffle-guidance fixes. Later (Gemini): anchor the waffle's details to the
hovered square or the group's top edge.

Stop F passed (2026-12-21): Gemini re-check of revision 1 (8f8d944) found H1, M1–M4 and L1–L4 resolved, templates in
sync, no new Critical or High, and every RUBRIC item 4 or 5 for all six looks (Transitions 4: the thin mid-frame
of a switch to or from the dumbbell stays Later). A pull request to master waits for the owner.

## Stop G — Experience foundation and eight looks (2026-12-21)

The owner chose the order with the least rework: the motion and selection foundation before the next layout.

**Owner decisions**

- What-if (move an assumption, the numbers recompute) comes with the second layout, the Comparison Timeline, as part
  of its compare experience (card, 2026-12-21). Its formulas stay inside what the recipe declares.

**Decided (built in this stop)**

- Two speeds. A view switch moves in the look's own time (600–900 ms); a data update (filter tab, series checkbox,
  resize) glides in 280 ms with the "crisp" ease, and its axis labels cross-fade inside that move.
- Stagger: on a view switch the marks start one after another from left to right, spread over the first 20% of the
  motion (`STAGGER` in `looks.ts`); each mark still ends exactly on time. Reduced motion shows the end at once.
- A "spring" ease (damping 0.7, about 5% overshoot, exact end) for looks that want a lively settle; Risograph uses it.
- One selection for the whole screen (`select.ts`): clicking a mark selects its series; clicking a ranking row
  selects that thing; hovering a series row previews it. The rest dims (chart marks to 22%, panel rows to 40%);
  clicking it again, an empty spot of the chart or Esc clears it. A view that does not show the selection dims
  nothing. Selection is a highlight, not a filter: the numbers do not change.
- KPI figures roll to each new value in 280 ms (ease-out). This and the motion above are kit code, recorded as the
  showcase exception in the showcase `DESIGN.md` Motion section (like the Editorial Paper serif exception).
- Looks grow to eight: Risograph (light, off-register pink shadows, spring 750 ms) and Aurora Night (dark, night
  sky with green and violet light, heavy 850 ms). Three of eight are dark; every deal still has exactly one.

**Later**

- Thin half-way frame on switches to or from the dumbbell (from Stop F).
- Waffle hover anchor (from Stop F).
- Selecting a series from the keyboard (ranking rows are buttons with `aria-pressed`; chart marks and the series
  preview need a pointer).
- Risograph's closest series pair (OKLab 0.103) has little room above 0.10: widen it with its next change (Gemini L3).

**Revision 1 (Gemini: Pass after fixes)** — H1 (a hidden series or filtered-out store kept the panels dimmed), M1
(selection lost its dimming during a switch), M2 (pointer cursor on dumbbell dots), L1, L2 fixed; L3 Later.

**Passed** — Gemini re-check of revision 1 (73705ef), 2026-12-21: Pass, every rubric item 4 or 5 (color and
legibility 4; the rest 5). Stop G is complete; the next step waits for the owner.

## Stop H — "You are here" and amounts or shares (2026-12-21)

**Owner decisions**

- Adopt the analysis-experience study's plan (owner, 2026-12-21: 「足しましょう」): this stop adds "you are here" and the
  amount/share switch; the Comparison Timeline stop then brings What-if, the number rules (measure kind, partial
  periods), the previous-period shadow, compare-without-one, the 100-based index and the goal gap (goal only from a
  data column or a number the user gives). No PR to master for now (owner: 「マージ不要」).

**Decided (built in this stop)**

- "You are here": the ranking panel's search finds any thing by name (display name or raw value, width and case
  ignored), in rank order; Enter or a click selects it, Esc closes the search and keeps the selection. The selected
  thing gets a pin on the chart in views where it is a mark (views grouped by the ranking field): its name and
  "rank of count · top n%" over the whole ranking under the current filter ("top" rounds up, so the leader is never
  "top 0%"). It is the one chart label shown without a hover, because it answers the viewer's own question. A thing
  ranked below 8 takes the panel's last row with its own rank, after a dashed line.
- Amounts or shares: a two-way switch in the series panel's title row. Bars become 100% bars (each bar's mix); the
  dumbbell compares each category's share of each period's total (the mix shift; hover shows the share, the change in
  points and the previous share). Other forms keep amounts and the switch is disabled there, showing "Amount".
  Switching moves at the look's pace, like a view switch. Shares are kit code on the summed measure, never written in
  the recipe. The text of these controls is kit text (`showcaseKit` in the locale files), not per data set.

**Passed** — Gemini review of 5058636 (2026-12-21): Pass, every rubric item 4 or 5. M1, M2 and L1–L4 fixed right
after (report "Review" section).

**Later**

- When measure kinds arrive (Comparison Timeline stop), `canShare` also requires an additive (or stock) measure.
  (Stop I: no measure kinds are added, because the measure is always a summable flow; see Stop I.)

## Stop I — The Comparison Timeline layout (2026-12-21)

**Owner decisions**

- After Stop H passed, the owner said "OK" to go on. The thread split the Comparison Timeline work in two (the
  coordinator left the split to the thread): Stop I is the layout itself; Stop J adds What-if, compare-without-one,
  the 100-based index and the goal gap on it. No PR to master (owner: 「マージ不要」).

**Decided (built in this stop)**

- A template is a layout × a look. `recipe.layout` is `"stage"` (default) or `"timeline"`. The timeline has no view
  switcher: the ranking field races through the period (ranked bars, the series stacked in each, top 10), a time
  scrubber plays it day by day or month by month, the play pace spreads the period over about 4 s (150–450 ms a
  step). The scrubber's two marks are "compare from" (hollow) and "up to" (filled); the right panel lists the 4
  climbers and 4 fallers between them. The KPIs and the series panel show the period up to the scrubber, against
  the previous period up to the same point ("vs the same point last period").
- Previous-period shadow: a faint band behind each bar is the same thing's running total at the same step of the
  previous period; hover on it gives the total now, the change and "Same point last period: …".
- The race's axis is fixed to the largest total any thing reaches in either period, so bars grow as the period
  plays instead of the axis rescaling.
- Names ride with their bars while the order changes (labels follow the shadow mark's frame), so a reorder never
  shows two copies of a name.
- Number rules: no measure-kind field is added. The kit already only sums flows (SHOWCASE.md section 2,
  `summingNotes`), so a running total and "the same point last period" are honest by construction. SHOWCASE.md
  section 6 says the timeline must never show a stock. `canShare` therefore needs no measure check either.
- Movers take the good-news color by `measure.good`: climbing in tickets (good: down) is orange.
- The deal deals layouts too: layouts are ranked by keywords in the purpose and "show" text, and the timeline is
  left out when the data has fewer than 6 things to rank. Every look has a timeline sample image
  (`looks/<look>.timeline.png`, `npm run look-images`), required by check:showcase rule 7. recipeProblems fails a
  timeline with a period under 6 steps, and dataProblems one with under 6 things.
- The worked examples keep the stage layout (their gallery shots show views); `docs/gallery/support-desk-timeline*`
  show the timeline on the support-desk example, whose agents move the most (order changes in 27 of 28 days).

**Revision 1 (Gemini: Pass after fixes)** — H1 (the pin read the end-of-period rank while the bars showed the rank
at "up to"), M1 (shadow too faint on dark looks, no key: now ink at 15% with a key line), L1 (entering names fade
with their bar), L2 (play frames cover the whole period) fixed.

**Passed** — Gemini re-check of revision 1 (1edc946), 2026-12-21: Pass, every rubric item 5, no findings left.
Stop I is complete; Stop J (What-if, compare-without-one, the 100-based index, the goal gap) waits for the owner.

**Later**

- The synthetic retail data moves ranks by 1–2 places only; a livelier synthetic set would show the race better
  but means retaking every image.

## Stop J — Compare on the timeline: index, leave one out, goal, What-if (2026-12-21)

**Owner decisions**

- What-if goes with the Comparison Timeline (owner card, 2026-12-21), with compare-without-one, the 100-based index
  and the goal gap (goal only from a data column or a number the user gives). The owner gave the go for this stop
  after Stop I passed ("ok"). No PR to master.

**Decided (built in this stop)**

- The timeline's right column holds the movers (3 climbers, 3 fallers) above a Compare panel. The left column has no
  room at 1280 × 720, and the KPI panel is full with three KPIs.
- Index: the series panel's switch is Amount / Index in the timeline. Index = a thing's running total over its own
  total at the same point last period × 100; every shadow ends at 100. The bars keep their series colors (the mix
  of the index), ranks, movers and the pin follow the index, the axis fits each step, and a thing with nothing at
  that point last period has no index and leaves the race. Tooltips keep the amounts.
- Leave one out: in the race, clicking a bar (or its shadow) selects the thing (the series panel still lights a
  series); the Compare panel then offers "Leave out <name>". The thing leaves every sum, rank, mover and KPI until
  the chip brings it back.
- Goal: `data.goal` is `{ field }` (a summed goal column: exact under every tab, series and lens, and a thin mark on
  each bar at the thing's goal to date) or `{ total }` (a number the user gave for the whole current period: shown
  only with every tab and series on and nothing left out, spread evenly over the steps, labelled "Goal pace").
  Never invented; the skill sets it only when the user mentions a goal.
- What-if: `whatIf: { with: [...] }` turns on a slider (−50% to +50%, steps of 5) that lifts one series' measure in
  the current period; `with` lists the summed KPI fields that move with it. Undeclared fields stay, so a ratio over
  them shows the assumption honestly. The previous period never moves. Bars, ranks, movers, the series panel, KPIs
  and the goal gap all follow. The figure is also the reset.
- "Adjusted" badge in the KPI panel while a thing is left out or an assumption is on.
- The retail worked example declares `goal: { total: 1_550_000 }` and `whatIf: { with: ["transactions", "units"] }`.

**Passed** — Gemini review of ac1501a (2026-12-21): Pass, every rubric item 4 or 5. M1 (goal field in
`whatIf.with`), M2 (index pin count; lenses that change nothing on screen kept "Adjusted"), L1 (report figure)
fixed right after; L2 Later.

**Later**

- Index mode: show the index value (e.g. 116) in the hover details next to the amounts (Gemini L2).

## Trial — hotel bookings through the one-command entry (2026-12-21)

Sonnet ran the showcase skill on new data (a hotel chain's bookings), both layouts and one change request
(`review/trial-hotel-bookings/report.md`). The owner approved the sorting:

- **Fix** (Stop K): goal figure cut in en; race pin over the key and details over the pin; wrong reason when a thing
  is left out; headline figures (one three-figure rule in every language); deal arguments in English; a goal puts
  the timeline first and the user is told only the timeline shows it; rubric item 5 on the timeline; setup creates
  `data/`.
- **Skip**: the race axis's nice top step leaving room on the right; Sonnet translating proper names when the user
  asks (following the user is right).
- **Later**: side panels half empty with few series or movers (panel height or rubric wording); map "how each item
  moves" explicitly to a layout in the skill; the Index view shows only the top 10, so the biggest fall can be off
  screen.

## Stop K — Fixes from the hotel trial (2026-12-21)

- Headline: whole below 100 million (1億), three figures from there, in every language ("¥125M", "￥1.25億"). KPI
  totals from a million and the goal figure: three figures ("$1.55M", "¥180M", "￥1.80億").
- Race pin: right of the selected row when it fits, else above, never above the first row (the key stays clear);
  hover details never cover the pin.
- Goal hidden while a thing is left out: the line names the thing to bring back.
- `deal` with a goal in the recipe: timeline first, plus a note; the skill tells the user at stop 1 and on a switch
  to the Stage.

**Passed** — Gemini review of d27a6da (2026-12-21): Pass after fixes. H1 (hover details over a top row's pin),
L1 (goal reason with a filter and a thing left out), L2 (1280 × 720 select shot) fixed in revision 1.
Gemini re-check of 5c0a741 (2026-12-21): Pass, every rubric item 4 or 5, no findings. Stop K passed.

## Stop L — Conditional analysis (2026-12-21)

- `bridge` view form: what drove the change, up to 8 categories, may group by the series field, folds by size of
  change, ends in a net bar from zero; good/bad tones by `measure.good`.
- Unusual days: fixed rule in kit code (same-weekday peers in both periods, modified z ≥ 3.5, ≥ 4 peers, ≥ 25% from
  the median, at most one day per week or none), glow on day bars, ring on calendar days, note in the hover.
- Concentration: "Top 8 of N: X% of the total" under the ranking when N ≥ 10; ranking rows 52 px.

**Passed** — Claude review (not Gemini; the owner paused Gemini reviews on 2026-12-21) of c00a995 against
RUBRIC.md: every item 4 or 5, no Critical or High. M1 (series selection lights its bridge row) and L1 (unusual days
need 21+ days, so every weekday has 4 peers) fixed in revision 1.

Later:
- Bridge grouped by the series field: morph its rows from the series marks instead of a cross-fade (M2).
- Bridge step tones close to a series color in some looks: consider an outline or another cue (L2).

## Stop M — Particles, the third layout (2026-12-21)

- Owner (2026-12-21): liked the playable prototypes of Particle field, Face-off and Scene deck. Built in that order;
  Gemini reviews at the end of the stage, not per stop.
- `layout: "particles"`: the total as at most 1,600 dots of one round amount (800 on a phone); at most five scenes and
  eight groups per scene; no new recipe entry; no filter tabs (the filter is a scene).
- Only a press or a drag pushes dots; passing the pointer never does (Gemini, plan revision 2).
- The deal shows as many different layouts as fit the data.

Later:
- Pulse matrix, Rank ribbon (`review/plan-layouts/report.md` section 8). Mosaic and Split map wait for the owner's answer.

## Stop N — Face-off, the fourth layout (2026-12-21)

- `layout: "faceoff"`, one optional recipe entry `versus: { field }` (default: the ranking field; retail: `country`).
- Opens on the largest two neighbors that make a contest, not blindly on the two largest.
- Marks never morph between breakdowns: they close into the spine and reopen. Opponents glide.
- Light looks fill the left half with the accent; dark looks tint the stage with 24% accent, to stay dark.
- The skill's question offers "How two of them compare" instead of "Let Claude decide from the data" (four options at
  most; the user can always answer in their own words).

Later:
- A fresh Sonnet run on data sets it has not seen, for Particles, Face-off and Scene deck together.

## Stop O — Scene deck, the fifth layout (2026-12-21)

- `layout: "deck"`, no new recipe entry: the scenes are `views` in the recipe's order.
- The statement of a scene is kit text chosen by the view's form; recipes never write it.
- On the deck, views of different things meet in one band per series; the Stage keeps its switch.
- New type step `display` (48–208 px), for the deck's figure only.

Later:
- Use the way through bands on the Stage as well.
- Dumbbell and bridge on a phone held sideways: something better than a large Other row.

## Stop P — Sonnet builds the new layouts from scratch (2026-12-22)

- Two fresh Sonnet sessions, two unseen data sets, three layouts each: all six screens built, numbers right.
- The owner chose to add **Mosaic** and **Split map** (quadrant) as layouts six and seven.
- Particles: the ranking field gets the first field scene. Face-off: opens on a contest among the ten largest; the split
  by series goes when the compared things share none.

Later:
- The word that counts things in ja (件), from the recipe's text.
- A `check:showcase` note when one thing's change stands far out and no view shows it.
- The deck's bridge tooltip covers a row name. Two close navies in Editorial Paper.

## Stop Q — Mosaic, the sixth layout (2026-12-22)

- `layout: "mosaic"`, no new recipe entry. Between cuts the columns pass through the overall mix.
- A widened column is marked as such, because its width no longer is its amount.
- `hero` type is also limited by the width of the screen (11vw).

## Stop R — Split map, the seventh layout (2026-12-22)

- `layout: "splitmap"`, no new recipe entry: which fields nest is read from the data, not asked of the recipe.
- The owner-facing name is 「分裂マップ」: a region's circle splits into its countries. It is not a screen in four parts.
- Across is a square-root scale of the total, up is the change; the area of a circle is its total on one scale for all levels.
- The corners say "small" and "large" only when the largest is at least 1.5 times the smallest.
- A dimmed circle covers what lies under it, so overlapping colors never mix.

Later:
- Circles with nearly the same size and change lie on one another (Canada over Germany in the retail data); hovering the
  edge or a tap still reaches the lower one. Nudging them apart would move them off their true place.

## Stop S — Sonnet builds Mosaic and Split map from scratch (2026-12-22)

- Two fresh Sonnet sessions, two unseen data sets: all four screens built, numbers right; nine fixes to the kit.
- The deal hears the user's own words, not only the option texts.
- Split map: new things stand in a lane "New"; the growth scale is even near zero and closes up further out; it opens on the
  top groups. This changes Stop R, whose images show the first version.
- Mosaic: 14 columns, then Other.

Later:
- A rate's change ("late share 4.0%, −1.1%") is relative and reads like points, on every layout.
- A KPI without a good or bad direction (kg per parcel) needs a neutral tone.
- `shots.mjs` leaves older images in its output folder.

## The owner on the five layouts, and what comes next (2026-12-22)

- The owner likes Particles, Face-off, Scene deck and Split map: "fun to touch". **Not the Mosaic.**
- The Mosaic is no longer dealt (`dealt: false` in `scripts/deal-looks.mjs`) nor shown in the README. Its code, tests and
  images stay, so it can come back; a user who names it still gets it.
- No limit of eight layouts. A layout stays when Sonnet builds it correctly from data it has not seen.
- Next: many ideas, ranked by difficulty and effect, the promising ones to touch first (`review/plan-layouts-2/`).
  Building starts after the owner has seen them.

### The owner adopts all eight ideas (2026-12-22, 02:15)

"I want to adopt all of them! Exactly this! Remember the taste and keep thinking."

- Adopted, in build order: Drop, Magnets, Guess first, Balance, Trail, Strings, Dive, Flow. Gemini gives an opinion on the
  plan first; then they are built one at a time.
- The taste, used to judge every new idea from now on. What the owner said or chose:
  - The first impression is surprise by motion; what wins is that it is fun to touch.
  - It works both while presenting and in the hand, and is still readable as a work screen.
  - Shape and color first, few words on the chart, values on touch.
  - Variety comes from the arrangement and the interaction, not from the look.
- Four questions for a new idea. They are our reading of the choices, not the owner's words:
  1. What do I grab?
  2. How does it react?
  3. What does the reaction tell me about the data?
  4. Is it unlike the others at a glance?
- An idea with a weak answer to any of the four is not made playable.

### Round 3 of ideas (2026-12-22)

- Six more ideas are playable in `review/plan-layouts-3/`: Knock-out, Rubber band, Water, Hand of cards, Coil, Dice. The owner
  likes them (08:09: "the second set is good too"). They are candidates, built after the eight adopted ones.
- Dropped: Orbit. Not a layout: Lens. Not proposed: Spotlight wall. Later: Map.

### Gemini's review of e64723f, checked again against the kit (2026-12-22)

The text that came on 2026-12-22 is the review already sorted in `plan-layouts/report.md` section 8. Every "Fix" was looked
up in the kit:

- Done: only a press pushes the dots; stores leave true bands, not weekdays; the Face-off's bars close before new ones
  open; its breakdown is a switch at the top center and Play steps through the opponents; ties count in the middle; dollar
  ticks under the bars; the deck's change scene is the dumbbell with value ticks; scene titles are templates; monthly data.
- Missed, now fixed: the deck's title had no limit, so a long name ran under the filter tabs. It now ends in "…", and
  `check:showcase` notes names longer than about 42 / 23 characters.

Order of work (owner, 08:13): build Drop, Magnets and Guess first, then think of the next round of ideas. Building does not
wait for Gemini; its opinion is worked in when it comes.

### Built from the adopted ideas

- Drop: Stop T (`review/stop-t-drop/`). "Stands out" (share against the total's share) replaces the plain largest series, which
  is often the same for every thing. Bin totals show on touch, not on the chart: no value labels on charts.
- Magnets: Stop U (`review/stop-u-magnets/`). The pull goes by rank; properties come from the measure, the series and the ratio
  KPIs, so the recipe gets no new entry. Weekend share, a magnet in the prototype, is Later: it needs daily rows per thing.
- Guess: Stop V (`review/stop-v-guess/`). The total stays hidden until the answer; the score stands beside "the same pace as before", so it says
  whether the data or the guess was unusual. Weekends are shaded: they carry meaning, they are no grid.

### Sonnet trial 3 (2026-12-22, Stop W)

Sonnet built Drop, Magnets and Guess from two data sets it had not seen (`review/stop-w-sonnet-trial-3/`), so all three stay
dealt. Magnets now give places strongest first, so "closer means more" holds. The pull is half rank, half amount.

Later:

- A KPI has no neutral tone (minutes per ride +0.4% is shown as good).
- Drop's Growth bins hide the size of a change (−39% lies beside −4%).
- Guess shows no single things (stations, farms).
- A fifth series gets no magnet: four at most.
- The profile could warn about unusual or missing days.
- English amounts in Guess's answer are rounded coarsely.

### Gemini's two reviews and the order of work (2026-12-22, Stop X)

Sorted in `review/stop-x-gemini-and-deal/report.md`. The owner set the order (10:00): fix misleading numbers, let the data choose the
three candidates, bring all of it to master, then the third round of ideas.

- Numbers that can mislead come before anything new.
- The deal scores every layout on the data (`scripts/layout-fit.mjs`). A new layout needs a score there.
- Dive in becomes the Split map's zoom, and Rubber band a shared tool to circle things. Strings and Hand of cards are redesigned so
  that touching them tells something, and are shown with the third round. The first prototypes stay.
- Gemini's order for the rest: Knock-out, Balance, Water, Flow, Trails, Coil, Dice.

Later: Deck, grab two points to measure; Drop, a ball held over another bin shows both totals as if it belonged there; contrast of the change on
the Face-off's left half; the thin moment between two deck scenes. (The change of a rate, Later until now, is done.)

### Third round of prototypes, and Stop Y (2026-12-22)

- Seven playable ideas in `review/plan-layouts-4/`: Cut, Drops, Ribbons, Strings and Hand of cards rebuilt, Zipper, Balloons. They wait for the
  owner and Gemini. The before/after curtain is not a layout.
- Dive in is the Split map's zoom, and the Rubber band a tool of the Split map, the Drop and the Magnets layout (`review/stop-y-dive-and-band/`).

Later: the rubber band in the Particle field.

### The owner's and Gemini's answers to the third round (2026-12-22)

The owner: "I did not quite understand Cut and Ribbons. The others are good." So Zipper, Hand of cards, Strings, Balloons and Drops are
built, in this order (Drops become the layout `droplets`, so nobody mixes them up with `drop`). Cut and Ribbons are not built; their prototypes stay.

Why the two were not understood (a guess, nobody asked yet):

- Cut: the first picture is one striped bar that says nothing by itself; it needs a sentence before the gesture and arithmetic after it. Below the
  bar the same balls count stores while the bar measures sales, so one gesture answers in two units.
- Ribbons: before the pull the height is a rank, after it a compressed distance to one ribbon. The axis changes without a word, and the
  picture before the pull is already a full chart that has to be read.
- What to take from it: the first picture must be one thing everybody knows from daily life, the answer must stand in one unit, and an axis never changes
  its meaning. The five are checked for this without reading any text.

Gemini's review (images and report only), sorted:

| Point | Decision | How |
| --- | --- | --- |
| Zipper: no scale, half or whole width, the sum mistaken for the day | Fix | A ruler of a round amount beside it; "running total" in the headline; the details name the day's and the running figures |
| Hand of cards: "17.6% different" explains nothing | Fix | The headline is the most different row in points; the cards say that they show shares and carry the total |
| Strings: the filled area reads as an amount | Fix | No fill; the stretches where both move alike glow |
| Strings: what the match is; the weekly rhythm makes everything alike | Fix | With days, the weekday's usual level is taken out first, for the picture and the number alike; the number is named and explained |
| Strings: one measure is not enough | Fix | Series, tabs and things give the strings; the layout says so when nothing moves alike |
| Balloons: height and area both say the value | Fix | Only the height does; the balloon swells just a little |
| Balloons: bursting at +100% stops the test before first place | Fix | It never bursts; far beyond anything the data has seen it trembles |
| Drops: areas are hard to compare; too close to the Split map | Fix | A bar of the whole shows every drop's share as a length. What the Split map cannot do is any sum of any things |
| Zipper into the Face-off | Not now | A layout of its own; the deal never shows both (same family) |
| Drops into the Split map; Cut and Ribbons first | Not | The owner's answer goes first |

Ideas for the next round (Gemini, not built): fold the time axis at a chosen day (before against after), squeeze a distribution from both ends (how far a few
outliers pull the mean), tilt a board (steady things stay, unsteady ones slide).

### Stop Z: Zipper, Hand of cards, Strings, Balloons, Droplets (2026-12-22)

Built and tried by Sonnet on two data sets it had not seen (`review/stop-z-play-layouts/`). Decided on the way:

- The zipper opens to the end of the period by itself. A screen at rest shows what is, never a part-way state that says the opposite.
- `versus.pair` names the two things the user asked about.
- The strings take out the wave most lines share (a season), besides weekdays and growth.
- The headline of the strings says "moves 2 days earlier"; the match is the small print.

Later: one scale for all pairs of the zipper; names on the droplets' bar; a card that lands on the half it is dropped on; naming the things in the strings' "and 2 more".

### The owner on Stop Z, and Stop AA: the whole way from the entry (2026-12-22)

The owner touched the five: "All of them feel good. The meaning of the hand of cards comes across too", and merged them. Nothing was said about whether
the meaning of the strings comes across: it stays as it is, and the question stays open.

Stop AA (`review/stop-aa-entry-trial/`): Sonnet went from the entry to the finished screen on two files it had not seen. Decided on the way:

- Claude names what the user asks by its meaning (`deal --ask`), the script picks the layouts that answer it.
- On an axis with outliers, they stand apart in their order; two different values never share an edge.
- A layout that tries "what if" goes the way that is good news.
- The questions and the stops of the skill are not touched here; a new flow is designed on its own.

### Stop AB: Knock-out, Balance, Water (2026-12-22)

`review/stop-ab-knockout-balance-water/`. Decided on the way:

- A layout shows by itself what it does when the screen opens and while it plays, never because a tab was chosen.
- The ranked field, the one the user asked about, opens a play layout when all of it can be taken in (15 things at most).
- What is counted is marked on the picture, so that the headline can be checked by eye.
- The water has a color token of its own in every look (`--water`): it stands for no series.

Later: parts that are out stay out when the tab changes; the legend dims what is out; the change since the last period on a weight in the hand; the headline
of the balance while a weight is carried; names of the peaks when there are many; the water's scenes for a field with few values.

### The new flow of the skill, Stop AC: the pick page (2026-12-22)

The owner on the plan: choose by touching; not three candidates but every layout that fits the data and the wish. Gemini reviewed the plan (page and text). The owner
said yes to buttons on the finished screen that switch between layouts. Report: `review/stop-ac-pick-page/`.

Decided:

- Still two stops. One recipe serves every layout; the page shows them all with the user's own data.
- The wish decides the order, the data's score only cuts off. The order, the reasons and what a layout cannot do come from the kit, never from Claude's words.
- Three recommended and up to three of other kinds stand first, the rest that fit behind one press, those that do not at the bottom with the reason.
- The look is changed on the page, for the layout that is being touched. "Always one dark look" is gone: a light one comes first, unless the words ask for a dark room.
- The finished screen has buttons only for the two or three layouts the user kept, each checked against the file. They can be taken away.

Gemini's review of the plan, sorted:

| Point | Severity | Decision | How |
| --- | --- | --- | --- |
| Fit, order and limits must come from code, not from generated text | Critical | Fix | `layout-fit.mjs`, `deal-looks.mjs` (`candidates`), `layoutFacts.ts`; the page's words are fixed messages |
| Every number of every layout must be compared with the CSV before the user sees it | Critical | Fix | `reconcile.mjs`: `check:showcase` compares the chosen layouts, the tests all layouts on four data sets |
| The recipe must be validated; long labels and doubled headings | Critical | Exists, extended | `check:showcase` rules 8 and 10 and its notes on lengths; `switcher` is validated |
| All fitting layouts at once is too much to choose from | High | Fix | Six at most first, the rest behind one press |
| The wish first, the data as a gate; say so when they disagree | High | Fix | A layout that the wish asks for and the data cannot carry is named, with the reason |
| Deck and Stage, Face-off and Zipper are alike | High | Fix | One of a family among the first ones, unless the wish asks for both |
| Timeline and Stage on a narrow screen | High | Fix | They stand last on a phone, marked as needing a computer screen, and have no button there |
| Buttons on the finished screen: only with checked numbers, filters kept or warned about | High | Fix | A tab stays where the next layout has tabs; otherwise it comes off and a line says so |
| Confirm the columns in one line; the look is no step of its own | High | Fix | A line on the page and in the chat, no extra stop |
| Stills with cut titles; no hint what to do with them | Medium | Fix | The still is the chart alone; the card says what one can do |
| The top one runs large at once | Medium | Fix | It does |
| A look switcher with about three looks | Medium | Not | All eight fit in one row or two and a press shows them at once; the best match stands first |
| "Cannot show" in plain words by the button that decides | Medium | Fix | Next to it, for the layout being touched |
| Fold away what does not fit | Medium | Fix | Closed, with the reasons inside |
| Balloons against the Timeline's What-if: the wording | Medium | Passed on | To the thread that builds the layouts |

Sonnet then went the whole way on a file it had not seen. It got through and every number agreed. Decided from it:

- "What made it grow" is a question of its own (`--ask drove`): only a bridge by the series answers it, in the Stage and the deck, for the whole and each tab. The page says so
  on every other layout, but only when it was asked.
- When the wish has two halves and one layout answers one of them, the skill says so before the choice and names the layout for the other half.
- Later: the bridge for the thing picked in the ranking ("which cause is behind this one plant"). Two trials with different data asked for it.

Gemini's code review of the pull request (27 points): 21 fixed, 5 not, 1 later; the table is in `review/stop-ac-pick-page/report.md`. Decided from it:

- The comparison with the CSV also asks whether a thing is missing, and takes every divisor from the CSV.
- Not: guards against zeros in the balance and the water (points 3 and 4). Such data never gets there.
- Later: a visible focus for the keyboard on every canvas layout; "only the first finger counts" for the layouts that do not use `usePress` (drop, magnets, particles, split map, guess).

### Small fixes after the pick page's trial (2026-12-22)

- Split map: a name whose circle is covered in the middle moves up or down inside it, or beside it; before, it was left out.
- Magnets: beside the growth magnet, things that shrank carry a small ▼.
- Balloons: the result is "→ Past Juices, to no. 5"; "if" stands only in the line above it.
- `npm run shots` took the layout buttons for scenes and so shot scenes twice; it counts the scenes only.

### What made this one grow (2026-12-22, prototype)

The owner agreed to the order: first a movement that shows what one thing's change is made of, then flow, trails, spiral, dice. It is a new direction, so three playable ideas come before any build: stepping stones, tug of war, jack-in-the-box (`review/plan-why/`).

The owner picked the jack-in-the-box and the stepping stones; the tug of war is not built. Built as `jackbox` and `hops` (`review/stop-ad-jackbox-hops/`). Decided on the way:

- One data module and one chart for both, so their numbers cannot differ. "Other" is never named as the largest part.
- Later: `check:showcase` should notice empty rows from stray line ends in a CSV.

### Flow and trails in the kit (2026-12-23)

Built as `flow` and `trail` (`review/stop-ae-flow-trail/`), in the owner's order; spiral and dice are next. Decided on the way:

- A closed bar is arithmetic ("without it"), never a forecast; the real total always stands beside it. Playing may close a bar by itself, a screen at rest never does.
- The rule against Sankey charts holds for views. `flow` is a layout of its own, because its streams answer the hand.
- Trails compare a moment (7 days or 3 months) with the same moment one period earlier, and say so in days or months.
- Later: the dates of the period on every layout; a warning when the last month of a file is not over yet.

### Coil and dice in the kit (2026-12-23)

Built as `coil` and `dice` (`review/stop-af-coil-dice/`): the last two of the agreed order. Decided on the way:

- A headline says what is so ("Every 7 days"), not how it was measured; the share in line stands in the note, and is never rounded up to 100%.
- Two numbers "go together" from a rank correlation of 0.6; from 0.3 (more among few things) they do so "loosely". When it comes only from groups lying apart, the note says so.
- The dice open on the size when anything goes with it clearly. A tab changes only what is across.
- Every rolled-up bar of the coil is equally wide, so no turn looks like more than another.
- Later: a filter by the color key on all layouts; how the turns grew from one to the next.

### The owner touched flow, trails, coil and dice (2026-12-23)

- Dice: "very good, comparing several things in 3D is easy to read". It stays as it is.
- Coil: "I do not understand it". Set aside like the Mosaic: the code stays and is tested, no pick page shows it, no words bring it.
- Flow: "what does region → product → country mean?". A field that belongs to another one never stands at the other end of the river: it gets a river of two columns. Every column carries its
  name, the headline says the way and the widest stream.
- Trails: "too fast, and I can not see what to read from it". One run takes 12 seconds instead of 5. The thing that turned most is lit and the others step back; the headline says what became of it
  in words ("Growing faster", "Now shrinking"), the note from what to what, and a ring marks where it started.

### Flow settled, trails once more, jack-in-the-box and stepping stones set aside (2026-12-23)

- Flow: "it feels good now". It stays as it is.
- Trails: "good now too, but the way is a little hard to see; it would be great if the change were easy to read". The view goes near to the chosen way when it is short (at most 3.2 times, a press
  beside the circles shows all again), never while a finger holds a circle. The way lies on top, from thin and pale to thick and full, with a dated point every 7 days (or 3 months); the chosen
  circle lets it show through. The words stand off the line.
- Jack-in-the-box and stepping stones: "as ways of showing they are of little use for analysis, but the content is good". Both are set aside like the coil; `data/causes.ts` stays for what comes next.
  The ask "what drove it" is answered by the stage's bridge, for the whole and not for one item.
- Trails, later that day: "better now, but moving left and right switches to the next tab; it would be nice to move inside the same one". A drag beside the circles moves the view, the arrow keys
  go through time, and only the tabs change the scene.
- Flow, later that day: "it would be good to see the difference in volume from the balls that come out on the left, or their number". Balls wait in front of every source, each a round amount, so
  their number is its amount; a part of a ball is drawn smaller. The grains leave through a mouth of the same height, so more of them come out closer together.
- Flow, once more: "show by the number of balls how much runs from every region to coffee, and from coffee to every way to pay; the balls on the left are not needed then". Every stream holds
  exactly as many balls as its amount has, in as many files as they need; the last one is smaller when it is part of a ball, so no stream is empty. One speed everywhere, because another speed would
  change how many one seems to see. With many streams a ball stands for more (at most 800 in all, 450 on a phone).
- Trails, once more: "good; how about scrolling to set the zoom". The wheel zooms around the pointer (up to 8 times), two fingers do on a phone, sideways it moves. At the end of the zoom the
  scroll goes on to the page around, but not within the same gesture.
- Only the scene bar changes the scene, in every layout but the deck and the face-off, where turning over is the point: whoever just missed an object was thrown into another scene. The arrow keys
  follow the same rule. On a finger's screen the bar's buttons are 44 px high, on an upright phone the bar takes the whole width and long names two lines.
- Three prototypes that set the parts of many things side by side (`plan-compare/`): the owner chose all three (turning town, bead curtain, tablecloth).
- Flow and trails, after the balls per stream and the zoom: "oh, this feels good". Both stay as they are.

### Changes side by side: turning town, bead curtain, tablecloth (2026-12-23)

- All three stand on the same numbers (`data/grid.ts`: every thing of a scene by every value of the series, now and before). They differ in what they tell: the town whether a change is common or
  the work of one, the curtain who carries it and what is left without them, the cloth who did better or worse than the trend.
- The trend is the growth of the same part over **all** things, not of the whole screen: "sandwiches in Brazil" is held against sandwiches everywhere. The words on the screen name it ("the pace
  of all sandwiches").
- "Common" means three quarters of the things went the same way; "the work of one" means one made more than 40% of what went that way. Both are counts, and the count stands beside them.
- Asks: `drove` ("what made it grow") now leads to these three, which answer it for every thing at once; new ask `common`.
- Report: `stop-ah-change-side-by-side/`.
- After the Sonnet trial and two first-time viewers: once the cloth is off, the headline says that it is a difference and names the change itself, because the bars read as real growth. Pillars of
  what fell show through the floor as strongly as those of what grew. Up to 16 things stand in the town and under the cloth.
- Water: the average is that of the days that have rows. With closed days in the data it was too low, and the layout was left out.
- Later: on an upright phone the cloth's bars are hairlines with more than ten things; the counts of the bead curtain lie close to its beads there.

### Gemini's review of pull request 9 (2026-12-23)

- 32 findings, each tried first: 23 fixed, 8 declined, 1 later. The table is in `stop-ai-gemini-pr9/report.md`.
- "Common" and "the work of one" once more: one that made more than half of a change is named, even when all went the same way. A change that the others took half back is not common. One is
  named only when it is at least half as large again as the next.
- A drag that the system or a second finger takes away never counts: everything goes back to where it was.
- `reconcile.mjs` also works out the words and names of a headline from the rows, not only its numbers.
- Later: play shows what the first tab does before it goes on to the next one.

### Stage 1 of the roadmap: safe to show, v0.2.0 (2026-12-24)

- The owner chose the order: close the gaps, then hand-over and Excel, then new layouts, then colors and logo. Report: `stop-aj-v0.2.0/`.
- Play starts with the scene that stands there on every layout that shows something in each scene. This replaces "Later" of the review of pull request 9. Nothing inside a scene changed.
- The keyboard's place is shown the same way on every canvas layout, above the bottom bar, not on the canvas: one solution, and no layout's picture changes.
- What a layout needs and tells stands in `layouts/<name>.md`; a new layout needs one.
- In a user's project only the data set changes; `check:showcase` fails otherwise.
- Later: an end date in the recipe, so that the Tableau build leaves out an unfinished month too.
- The change requests in everyday words are not part of v0.2.0.
- The owner asked to put all the skills in order before the pull request (2026-12-24). Nine skills became three: `showcase`, `build-dashboard`, `setup-dashboard`. The six that came from other projects
  answered to the same requests as these, and the showcase used none of them (decision of 2026-12-20: keep only what the new flow uses). The parts that the standard flow does read are now
  reference files of `build-dashboard` (`references/bundled/`). `starter/` is unchanged.
- The spec template of the showcase (`docs/dashboard-spec.md`) is gone: no step has filled it in since the flow became two stops.
- What the six skills were picked for, and where their originals are, is kept in `docs/reference-skills.md` (the owner: they were picked with care, keep them as documentation).
- Gemini's review of pull request 10: 13 findings, all taken up (one of them in part). Sonnet then went through `build-dashboard` once on data it had not seen: finished, all checks pass; what it found
  unclear is fixed. Both tables are in `stop-aj-v0.2.0/report.md`.
- Open, because `starter/` stays as it is in this stage: the demo mode's count-up can show a number below zero in its first frame (one line in `starter/src/hooks/use-count-up.ts`).
- Later: `check:showcase` cannot tell when `kit-files.json` was deleted.

### Showcases on four real data sets, under Tableau's limits (2026-12-25)

- The owner asked for more showcases to be tested and published, then for all findings to be improved together. Report: `stop-ak-tableau-showcases/`.
- The Tableau build brings its fonts as a script. This replaces "keep fonts as files": a file needs CORS headers that Tableau does not send.
- The stage and the timeline draw in below 1280 × 720, down to 1024 × 560, instead of scrolling. At 1280 × 720 and above nothing moved.
- Days without rows at the edge of the data count as quiet days when the data has gaps as long inside it, at most three.
- Yen amounts are written with "¥" in Japanese too, in the font of the digits.
- Later: names in the turning town with many things; counts from a flag as a measure; a command that imitates Tableau's frame.
- `starter/` had the same font fault. The owner agreed to fix it there too (2026-12-25), the same way.

### Design polish: three layouts before and after (2026-12-25)

- The owner chose to polish the design before new layouts: larger main figure, room when a value is far out, less text. Three layouts first (balance, hand of cards, dice), the
  others after the owner has seen them. Report: `stop-al-design-polish/`.
- The note under a headline is one line; the rest opens on touch. Warnings that the headline could mislead stay in sight.
- An axis of the dice may be uneven when values are far out, and says so with its marks. The way the dice roll stays as it is.
- Open: more individual looks (headline position, first motion, colors that sink) is not decided.
- The owner saw the three and chose to go on with the other 20 (2026-12-25). Report: `stop-am-design-polish-all/`. 12 changed, 8 stay as they were.
- Bars and beads keep an even scale even when a value is far out: their lengths and averages are compared.
- New sample images in `looks/` (2026-12-25), and the plugin's copy of the kit in step again, which pull request 12 had left behind. Report: `stop-an-sample-images/`.
- Four pictures from the real Tableau confirm the fonts and the frame. In the turning town a name now steps aside from a pillar that hangs below the floor.

### Stage 2 of the roadmap: Excel, CSV, weeks and quarters, v0.3.0 (2026-12-25)

- The one-file hand-over is dropped: the owner does not hand the demo screen to customers. Do not offer it again. Report of the rest: `stop-ao-excel-weeks-quarters/`.
- The importer never guesses. What it left out or changed is told to the user; what only the user knows is asked, together with the one question of the skill, so there are still two stops.
- `data/showcase.csv` stays the only thing the screen reads. Excel is read once by a script and is not part of the build.
- Weeks are counted back from the last date in the file, whatever weekday that is. Quarters are the calendar's and are named by their months ("Apr to Jun"), never "Q1": a business year may start in any month.
- Weeks: 4 to 26, quarters: 4 to 8, compared with the same length before. Strings, coil and trail need their own number of steps for each.
- Data whose quarters do not start in January, April, July or October cannot be shown by quarter; the check says so.
- `starter/` gets only the font fix of pull request 15.
- Gemini reviews at the end of the stage, on the branch, before the one pull request.
- Later: a note for lists of rows when an item starts late or stops early; names of the pick page's columns in the user's words; the growth axis of the split map above its last tick; pictures of filters in `shots`.
