# Stop 1 — Plan (revised after review)

A one-screen "showcase" dashboard for customer demos and workshops. Prototype only: not wired into
`setup-dashboard` or `build-dashboard`. The experience follows a reference video (a full-screen store-data
dashboard); colors, panel design and names are our own.

Branch `showcase-prototype`. `prototypes/showcase/` is an unchanged copy of `starter/` (Git-tracked files) at this
stop; nothing is built yet.

The plan is shaped by three past failures and puts preventing them first:

| Past failure | Prevention |
|---|---|
| The layout drifts away from the reference | Placement lives only in code-locked skeleton parts (`Stage`, `FloatingPanel`). Slot positions and sizes are fixed there; a later AI only picks which part goes in each slot. |
| Colors turn muddy or noisy | Two to three hand-tuned palettes; code picks one by name. No other color exists. |
| Unbalanced spacing and type | Type and spacing steps are tokens built into the parts. Tailwind arbitrary values and inline `style` are forbidden, and `check:showcase` stops them. |

## What changed in this revision

The first version was reviewed by Gemini (findings F1–F8). The owner approved the triage and answered both open
questions.

| Finding | Change | Section |
|---|---|---|
| F1 [High] Queries lacked the period split, country and ratio rules | All view queries are limited to the current 30 days; a fifth query gives the previous 30 days by region × product for the KPI deltas. The store query carries country. Sales, transactions and units are fetched as sums; ratio KPIs are recomputed as sum / sum after every filter change. | 5 |
| F2 [High] Plot too narrow at 1280, half-empty panels at 1440–1920 | 1280–1599 band: panels 264 wide, panel–plot gap 16, so the plot is 672 wide at 1280 (was 592). All three panels have fixed heights (KPI 240, product mix 280, ranking 536); below them the stage shows only its grid. | 1 |
| F3 [High] `d3.pack()` distorts payment circle areas | Outer radius is set from sales (r = k·√sales). Product circles inside use one global scale, so every area on the chart is comparable. Unit test added. | 4 |
| F4 [High] `check:showcase` would block animation and share bars | The main chart's animation writes SVG geometry attributes through refs inside `requestAnimationFrame`; `ShareBar` is an SVG `<rect>`. Both are explicit, file-scoped exceptions. `style` stays banned everywhere. | 4, 6 |
| F5 [Medium] Fixed-width pills could wrap in en / ja | Labels are locked now and measured: the longest fits with room to spare, so the widths stay. | 3 |
| F6 [Medium] Slot-index pairing makes "confetti" in store ↔ payment | Unmatched marks shrink into, or grow from, the same-product survivor that ends nearest; they fade in the first or last 250 ms. See `morph-pairing.png`. | 4 |
| F7 [Medium] Unused Recharts and TanStack Table in the bundle | The showcase entry imports only the showcase. The starter's screens and those two dependencies are removed from the copy at stop 3, and the bundle size is reported. | 7 |
| F8 [Medium] Spacing / size allowlists over-built for a prototype | Later (recorded in `decisions.md`). Rule 4 is dropped for now; rule 5 checks positioning only. | 6 |

Owner decisions (were open questions):

1. **Marks under panels.** Resting marks stay inside the plot safe area. Marks may pass under the panels only in
   the middle of a transition. The background grid runs full-bleed.
2. **Period.** Fixed: the current 30 days compared with the previous 30. A 7 / 14 / 30 day selector is Later.
3. **Payment bubbles.** Outer circles r ∝ √sales (F3).

## Images

| File | Shows |
|---|---|
| `layout-1280.png` | Stage slots at 1280×720 (the smallest supported size) |
| `layout-1440.png` | Stage slots at 1440×900 |
| `layout-1920.png` | Stage slots at 1920×1080 (wider panels from 1600 px; image scaled to 1440 wide) |
| `morph-concept.png` | How one set of keyed marks moves between stacked bars, treemap and bubbles; bubbles drawn with the new area-true layout |
| `morph-pairing.png` | Slot-index pairing vs nearest-survivor pairing for unmatched marks, and the 750 ms timing |

Wireframes are neutral gray on purpose: palettes come at stop 2. The bubbles in `morph-concept.png` were computed
with `d3-hierarchy` 3.1.3 by the algorithm in section 4 (outer area / sales and inner area / sales are each equal
across all circles to 1e-15).

## 1. Skeleton (the only place that decides placement)

| Part | Role |
|---|---|
| `Stage` | Full-viewport canvas with five slots: `top`, `leftTop`, `leftBottom`, `right`, `bottom`. Positions, sizes and gaps are fixed inside it, in two width bands only (1280–1599 and 1600+). It passes the plot safe area (a rectangle) to the main chart. |
| `FloatingPanel` | The panel frame: radius, padding, border, glass. The only part allowed to use `backdrop-blur`, and only on its own background. |
| `src/showcase/screen.config.ts` | The only file a later AI edits: the palette name and which registered part fills each slot. No coordinates or sizes can be written there. |

Fixed geometry (px). Stage edge 24, gap between panels 16.

| | 1280–1599 | 1600+ |
|---|---|---|
| Panel width | 264 | 336 |
| Gap between panel and plot | 16 | 24 |
| Top bar | height 56: title on the stage (no panel), region tabs 440 × 40 centered, period 220 × 40 on the right | same |
| `leftTop` (KPI) | 264 × 240 | 336 × 240 |
| `leftBottom` (product mix) | 264 × 280 | 336 × 280 |
| `right` (store ranking) | 264 × 536 | 336 × 536 |
| `bottom` (view switcher) | 560 × 48, centered | same |
| Plot safe area | 672 × 536 at 1280×720; 832 × 716 at 1440×900 | 1152 × 896 at 1920×1080 |

- Panel heights are fixed and do not stretch with the window. At 720 high the two left panels exactly fill the
  column (240 + 16 + 280 = 536), and the ranking ends level with them. Taller windows leave stage below the
  panels (180 px at 900, 344 px at 1080) that shows only the grid.
- The plot safe area is the full height between the top bar and the switcher, so taller windows give the chart
  more room, not the panels.
- Heights of at least 720 px are assumed.

Content fit (from the token sizes in section 2; inner size = panel minus 16 padding on each side):

| Panel | Content | Needed / inner height |
|---|---|---|
| KPI 240 | Title 24, gap 8, sales figure 40, gap 4, delta 16; gap 16; three metric rows of 20 with 8 between | 184 / 208 |
| Product mix 280 | Title 24, gap 12, six checkbox rows of 32 | 228 / 248 |
| Ranking 536 | Title 24, gap 12, eight rows of 56 (name and country, share bar) | 484 / 504 |

The widest KPI metric row in en ("Units per sale", "2.31", "▲ 12.4%" with 8 px gaps) measures 203 px against
232 px inner width at 264 (measured in Geist 14 px, weight 500). It is checked again with real copy on the built
screen at stop 2.

## 2. Tokens

| Kind | Steps |
|---|---|
| Type | `caption` 12/16, `body` 14/20, `title` 16/24, `heading` 20/28, `figure` 32/40 (tabular numerals). Defined in Tailwind `@theme` as `text-caption` and so on. |
| Spacing | 4, 8, 12, 16, 24, 32 only. Panel padding 16, panel gap 16, stage edge 24. |
| Radius | Panel 16, controls 8, full. |
| Motion | Mark morph 750 ms ease-in-out. Unmatched marks fade out in 0–250 ms or in at 500–750 ms. Labels fade out before the move and in after it (150 ms). With `prefers-reduced-motion: reduce` the new view shows at once. |
| Color | About 22 tokens per palette: `stage`, `grid`, `panel`, `panel-border`, `ink`, `ink-muted`, `accent`, `on-accent`, `positive`, `negative`, `series-1`–`series-6`, `on-series-1`–`on-series-6` (label color on each series). Defined in `globals.css` under `[data-palette="<name>"]`, so the existing rule "colors live only in globals.css" and `check:theme` stay as they are. Used through classes such as `fill-series-3`. |

## 3. Parts

Built on Base UI headless primitives with tokens only. The shadcn styled components use `text-sm` and arbitrary
values inside, so the showcase does not use them.

| Slot part | Content |
|---|---|
| `KpiPanel` | Total sales (large), three secondary metrics (transactions, average ticket, units per sale), each with the change vs the previous 30 days |
| `ProductMixPanel` | Six product checkboxes with swatch, name, share and amount. Doubles as the legend. |
| `StoreRankingPanel` | Top 8 stores: rank, name, country, amount, share bar |
| `RegionTabs`, `PeriodLabel` | Top bar |
| `ViewSwitcher` | Bottom bar: day, hour, weekday, store, payment method |
| Internal only | `PanelTitle`, `Metric`, `Delta`, `ShareBar`, `Swatch` |

Locked labels (F5). Widths measured at `body` 14 px, weight 500; Latin in Geist, Japanese in the fallback font
(Geist has no Japanese glyphs).

| Control | en | ja | Widest label / room per item |
|---|---|---|---|
| `ViewSwitcher` (560, 5 items) | Day, Hour, Weekday, Store, Payment | 日別, 時間帯, 曜日, 店舗, 決済 | 59 / about 84 after padding |
| `RegionTabs` (440, 4 items) | All, Americas, Europe, Asia | すべて, 米州, 欧州, アジア | 59 / about 86 after padding |
| `PeriodLabel` (220) | Last 30 days vs previous 30 | 直近30日（前30日比） | 174 / 188 after padding |
| KPI metric names | Transactions, Avg. ticket, Units per sale | 取引数, 平均客単価, 1取引の点数 | see section 1 |

The synthetic data uses these three region names, so no translation can make them longer.

## 4. Main chart

- SVG drawing. Shapes are computed with `d3-hierarchy` (ISC; treemap, `packSiblings`, `packEnclose`); stacked
  bars are computed in our own code. Recharts is not used for the main chart.
- Every mark is a rounded rect. A circle is a rect with width = height and rx = r. Moving between bars, treemap and
  bubbles is then a tween of x, y, w, h and rx on the same elements (see `morph-concept.png`).
- Resting marks are laid out inside the plot safe area only. The SVG covers the whole stage under the panels, so a
  mark may pass under a panel in the middle of a transition.
- Views:
  - Day, hour and weekday: stacked bars by product.
  - Store: treemap with store area = sales and cells = products.
  - Payment method: one circle per method with its product circles inside, and a value label on each method.

**Payment bubbles, area-true (F3).** `d3.pack()` sizes a parent from its packed children, so two methods with equal
sales could get different areas. Instead:

1. Each method's outer radius is R = k·√sales.
2. Its product circles get raw radii √(product sales) and are placed with `packSiblings`; `packEnclose` gives the
   raw enclosing radius E.
3. One global factor s = min over methods of (R·(1 − padding)) / (k·E) scales every product circle, so product
   areas are comparable across methods, not only inside one.
4. The outer circles are placed with `packSiblings` (with a gap for the value label), and k is chosen so the whole
   group fits the plot safe area.

**Animation (F4, F6).**

- React renders the set of keyed `<rect>` elements. A small tween controller interpolates x, y, width, height, rx
  and opacity and writes them with `setAttribute` on refs inside `requestAnimationFrame`. React state changes only
  at the start and end of a switch, never per frame.
- Mark key = product × slot index. Views have different bucket counts (day 30, hour 14, weekday 7, store 45,
  payment 5). A key with no counterpart in the next view shrinks into the same-product mark whose new position is
  nearest to it, and fades out in the first 250 ms. A key that appears grows out of the same-product mark whose old
  position is nearest, and fades in at 500–750 ms. On the store → payment example in `morph-pairing.png` this cuts
  the total travel of unmatched marks from 2384 px to 843 px.
- Pairing is computed once per switch, deterministically (ties go to the lower slot index).

## 5. Data

- `synthetic.ts` builds the data with a fixed seed (mulberry32). Dev server and `build:sample` only; the Tableau
  build never contains it, and `check:package` gets a marker for it.
- Content:
  - 45 stores in 12 countries and 3 regions (Americas, Europe, Asia)
  - 6 products and 5 payment methods
  - 60 days (current 30 and previous 30), trading hours 8:00–21:00
  - Weekend, lunch and evening peaks, plus regional product and payment habits
  - Grain: one row per day × hour × store × product × payment method, with `sales`, `transactions` and `units`.
    Each synthetic transaction holds one product, so transactions add up exactly across products.
- The generated rows go through the starter's in-memory `runQuery`, so the starter's `DataSource` contract is kept.
- Five queries run. Each fetches `sales`, `transactions` and `units` with aggregation `sum`.

  | # | Dimensions | Date filter | Used by |
  |---|---|---|---|
  | 1 | day × region × product | current 30 days | Day and weekday views; KPI current values |
  | 2 | hour × region × product | current 30 days | Hour view |
  | 3 | store × country × region × product | current 30 days | Store view; ranking |
  | 4 | payment × region × product | current 30 days | Payment view |
  | 5 | region × product | previous 30 days | KPI deltas |

  The two periods come from the latest date in the data, as the starter's `getPeriods` does, through the existing
  `DateRangeFilter`.
- Region and product filters are applied by summing rows on screen, so linking is instant. Average ticket =
  Σ sales / Σ transactions and units per sale = Σ units / Σ transactions are recomputed from the filtered sums
  every time; ratios are never averaged. Weekday is derived from the daily rows.
- For Tableau, `fields.ts` maps the logical fields. The data source needs `Hour`, `Country` and `Payment method`
  fields.
- Product, payment and region names are translated for ja through a value map in the locale files; values not in
  the map are shown as they are.

## 6. Checks

New: `npm run check:showcase`.

| # | Stops |
|---|---|
| 1 | Inline `style`: JSX `style=`, DOM `.style` writes and `setAttribute("style", …)`, everywhere |
| 2 | Tailwind arbitrary values: `text-[13px]`, `p-[3px]`, `w-(--x)`, `[&_svg]:` |
| 3 | Type sizes other than the tokens (`text-xs`, `text-sm`, …), and `font-size` in CSS |
| 4 | Dropped for the prototype (Later, F8): spacing outside the steps |
| 5 | Positioning outside `Stage`: `absolute`, `fixed`, `inset-*`, `top-*`, `right-*`, `bottom-*`, `left-*`, `z-*` |
| 6 | Colors other than palette tokens (hex, `bg-primary`, …); color values outside the palette blocks |
| 7 | Palette quality:<br>• Every palette defines the same tokens.<br>• `ink` on `panel` is at least 7:1.<br>• `ink-muted`, `on-series-n` and `on-accent` are at least 4.5:1.<br>• Series are at least a minimum OKLab distance apart.<br>• No `backdrop-blur` outside `FloatingPanel`. |
| 8 | `screen.config.ts` names a known palette and known parts, and fills each slot exactly once |
| 9 | SVG geometry outside its two homes: numeric `x`, `y`, `width`, `height`, `rx`, `r`, `cx`, `cy` attributes, and `setAttribute` of them, are allowed only in `src/showcase/chart/` and `ShareBar.tsx` |

`ShareBar` is an SVG with `viewBox="0 0 100 8"` and a `<rect width={share}>`, so its width needs no `style`.

The check has its own tests with violating fixtures, including one per exception boundary (geometry in a panel
file fails; geometry in `chart/` passes; `setAttribute("style")` in `chart/` fails).

New unit tests:
- The synthetic data is the same on every run.
- All five views add up to the same total, for every region and product filter tried.
- Ratio KPIs equal sum / sum on filtered data (not the mean of per-row ratios).
- KPI deltas use only previous-period rows.
- Treemap areas are proportional to sales.
- Payment outer areas are proportional to method sales; product areas share one factor; every product circle lies
  inside its method circle.
- Mark keys map completely, with no NaN, and pairing picks the nearest same-product survivor.

All existing checks keep passing.

Mid-transition frames for stop 3 are captured with Playwright's `page.clock`, advancing time to fixed points.

## 7. Bundle (F7)

- `src/main.tsx` renders the showcase only.
- At stop 3 the starter's screens, QA page and chart samples are removed from the copy, and `recharts` and
  `@tanstack/react-table` are removed from its `package.json`, so they cannot come back by accident.
- `d3-hierarchy` is added (ISC, small, no browser globals; fine for the IIFE / null-origin build).
- Stop 3 reports the size of `dist/assets/app.js` against the starter's (see section 8 for today's number).

## 8. Baseline checks (unchanged copy)

`npm ci`, then:

| Command | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run lint` | pass |
| `npm run lint:design` | pass (0 warnings) |
| `npm run check:theme` | pass (68 color tokens) |
| `npm test` | pass (48 / 48) |
| `npm run build` | pass |
| `npm run check:package` | pass |

Today's build of the unchanged copy: `dist/assets/app.js` 801.3 kB (250.7 kB gzip), `dist/` 921.8 KB in total by `check:package`. This is the number stop 3 compares against.

## 9. Next stops

- **Stop 2, palettes:** three palettes of about six series colors each, in different directions, applied to the
  same screen. Includes 1440 previews side by side and the contrast and distance numbers. The KPI panel height is
  confirmed with real en / ja copy before it is locked.
- **Stop 3, screen:**
  - Screenshots at 1280, 1440 and 1920
  - Three mid-transition frames for each switch
  - Results of every check, `check:showcase` included, and the bundle size

## Self-review

Scored with `review/RUBRIC.md`. At this stop the evidence is the wireframes and the concept images, not a built
screen.

| # | Item | Score | Evidence |
|---|---|---|---|
| 1 | Layout fidelity | 4 | `layout-1280/1440/1920.png`: every slot has a fixed size, edges 24 and gaps 16 at all widths; the plot is 672 wide at 1280 (53 % of the width, was 46 %) and the panels no longer stretch. Not a 5: at 1440 and 1920 the stage below the panels is empty (180 / 344 px). That is intended, but whether it reads as calm or as unused has to be judged on the built screen. |
| 2 | Color | n/a | No palette yet (stop 2). The wireframes use neutral grays only. |
| 3 | Spacing and type | 4 | Every panel's content fits its fixed height by the token sums in section 1, and every pill label was measured (section 3). Not a 5: Japanese was measured in a fallback font and the top bar alignment still needs a look with real text. |
| 4 | Information priority | 4 | KPI top-left, the chart has the largest area, the ranking on the right; the chart now gains all extra height on tall windows. Not a 5: the screen title sits above the KPI and may take the first glance. |
| 5 | Transitions | n/a | Concept only. `morph-pairing.png` shows nearest-survivor pairing (2384 → 843 px of travel) and the fade timing. Frames come at stop 3. |
| 6 | Linking | n/a | Nothing built. Planned: checkboxes and region tabs drive the chart, KPI and ranking from one filtered state; ratio KPIs recomputed from sums. |
| 7 | Honesty | n/a | No data yet. Planned guards: equal totals across views, sum / sum ratios, previous-period-only deltas, treemap and bubble area tests. The bubble algorithm was run once for `morph-concept.png` and gave exact proportionality. |
| 8 | Data App and language compliance | 5 | All seven existing checks pass on the copy (section 8). `d3-hierarchy` fits the IIFE build; Recharts and TanStack Table leave the copy at stop 3. |
