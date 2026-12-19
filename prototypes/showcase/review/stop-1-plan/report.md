# Stop 1 — Plan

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

## Images

| File | Shows |
|---|---|
| `layout-1280.png` | Stage slots at 1280×720 (the smallest supported size) |
| `layout-1440.png` | Stage slots at 1440×900 |
| `layout-1920.png` | Stage slots at 1920×1080 (wider panels from 1600 px; image scaled to 1440 wide) |
| `morph-concept.png` | How one set of keyed marks moves between stacked bars, treemap and bubbles |

Wireframes are neutral gray on purpose: palettes come at stop 2.

## 1. Skeleton (the only place that decides placement)

| Part | Role |
|---|---|
| `Stage` | Full-viewport canvas with five slots: `top`, `leftTop`, `leftBottom`, `right`, `bottom`. Positions, sizes and gaps are fixed inside it, in two width bands only (1280–1599 and 1600+). It passes the plot safe area (a rectangle) to the main chart. |
| `FloatingPanel` | The panel frame: radius, padding, border, glass. The only part allowed to use `backdrop-blur`, and only on its own background. |
| `src/showcase/screen.config.ts` | The only file a later AI edits: the palette name and which registered part fills each slot. No coordinates or sizes can be written there. |

Fixed geometry (px). Stage edge 24, gap between panels 16, gap between panel and plot 24.

| Slot | 1280–1599 | 1600+ |
|---|---|---|
| Top bar | height 56: title on the stage (no panel), region tabs centered, period on the right | same |
| `leftTop` (KPI) | 296 × 216 | 336 × 216 |
| `leftBottom` (product mix) | 296 × rest of the column | 336 × rest |
| `right` (store ranking) | 296 × full column | 336 × full column |
| `bottom` (view switcher) | 560 × 48, centered | same |
| Plot safe area | 592 × 536 at 1280×720; 752 × 716 at 1440×900 | 1152 × 896 at 1920×1080 |

Heights of at least 720 px are assumed.

## 2. Tokens

| Kind | Steps |
|---|---|
| Type | `caption` 12/16, `body` 14/20, `title` 16/24, `heading` 20/28, `figure` 32/40 (tabular numerals). Defined in Tailwind `@theme` as `text-caption` and so on. |
| Spacing | 4, 8, 12, 16, 24, 32 only. Panel padding 16, panel gap 16, stage edge 24. |
| Radius | Panel 16, controls 8, full. |
| Motion | Mark morph 750 ms ease-in-out; labels fade out before the move and in after it (150 ms). With `prefers-reduced-motion: reduce` the new view shows at once. |
| Color | About 22 tokens per palette: `stage`, `grid`, `panel`, `panel-border`, `ink`, `ink-muted`, `accent`, `on-accent`, `positive`, `negative`, `series-1`–`series-6`, `on-series-1`–`on-series-6` (label color on each series). Defined in `globals.css` under `[data-palette="<name>"]`, so the existing rule "colors live only in globals.css" and `check:theme` stay as they are. Used through classes such as `fill-series-3`. |

## 3. Parts

Built on Base UI headless primitives with tokens only. The shadcn styled components use `text-sm` and arbitrary
values inside, so the showcase does not use them.

| Slot part | Content |
|---|---|
| `KpiPanel` | Total sales (large), three secondary metrics (transactions, average ticket, units per transaction), each with the change vs the previous 30 days |
| `ProductMixPanel` | Six product checkboxes with swatch, name, share and amount. Doubles as the legend. |
| `StoreRankingPanel` | Top 8 stores: rank, name, country, amount, share bar |
| `RegionTabs`, `PeriodLabel` | Top bar |
| `ViewSwitcher` | Bottom bar: day, hour, weekday, store, payment method |
| Internal only | `PanelTitle`, `Metric`, `Delta`, `ShareBar`, `Swatch` |

## 4. Main chart

- SVG drawing. Shapes are computed with `d3-hierarchy` (ISC; treemap and pack); stacked bars are computed in our
  own code. Recharts is not used for the main chart.
- Every mark is a rounded rect. A circle is a rect with width = height and rx = r. Moving between bars, treemap and
  bubbles is then a tween of x, y, w, h and rx on the same elements (see `morph-concept.png`).
- Mark key = product × slot index. Views have different bucket counts (day 30, hour 14, weekday 7, store 45,
  payment 5). Keys with no counterpart grow out of, or shrink into, a sibling of the same product, so color never
  breaks and the viewer sees the same data regroup.
- Views:
  - Day, hour and weekday: stacked bars by product.
  - Store: treemap with store area = sales and cells = products.
  - Payment method: one circle per method, packed with product circles, and a value label on each method.

## 5. Data

- `synthetic.ts` builds the data with a fixed seed (mulberry32). Dev server and `build:sample` only; the Tableau
  build never contains it, and `check:package` gets a marker for it.
- Content:
  - 45 stores in 12 countries and 3 regions
  - 6 products and 5 payment methods
  - 60 days (current 30 and previous 30), trading hours 8:00–21:00
  - Weekend, lunch and evening peaks, plus regional product and payment habits
- The generated rows go through the starter's in-memory `runQuery`, so the starter's `DataSource` contract is kept.
- Four queries run: day × region × product, hour × region × product, store × region × product and
  payment × region × product. Region and product filters are applied by summing on screen, so linking is instant.
  Weekday is derived from the daily rows.
- For Tableau, `fields.ts` maps the logical fields. The data source needs an `Hour` field.
- Product, payment and region names are translated for ja through a value map in the locale files; values not in
  the map are shown as they are.

## 6. Checks

New: `npm run check:showcase`.

| # | Stops |
|---|---|
| 1 | Inline `style` (JSX `style=` and DOM `.style` writes) |
| 2 | Tailwind arbitrary values: `text-[13px]`, `p-[3px]`, `w-(--x)`, `[&_svg]:` |
| 3 | Type sizes other than the tokens (`text-xs`, `text-sm`, …), and `font-size` in CSS |
| 4 | Spacing outside the steps (`p-5`, `gap-0.5`, …) |
| 5 | Positioning and fixed sizes outside `Stage` (`absolute`, `fixed`, `inset-*`, `top-*`, `z-*`, `w-80`, …). Parts get flex, grid, gap and a short list of small sizes. |
| 6 | Colors other than palette tokens (hex, `bg-primary`, …); color values outside the palette blocks |
| 7 | Palette quality:<br>• Every palette defines the same tokens.<br>• `ink` on `panel` is at least 7:1.<br>• `ink-muted`, `on-series-n` and `on-accent` are at least 4.5:1.<br>• Series are at least a minimum OKLab distance apart.<br>• No `backdrop-blur` outside `FloatingPanel`. |
| 8 | `screen.config.ts` names a known palette and known parts, and fills each slot exactly once |

The check has its own tests with violating fixtures.

New unit tests:
- The synthetic data is the same on every run.
- All five views add up to the same total.
- Treemap areas are proportional to sales.
- Mark keys map completely, with no NaN.

All existing checks keep passing.

Mid-transition frames for stop 3 are captured with Playwright's `page.clock`, advancing time to fixed points.

## 7. Baseline checks (unchanged copy)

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

## 8. Next stops

- **Stop 2, palettes:** three palettes of about six series colors each, in different directions, applied to the
  same screen. Includes 1440 previews side by side and the contrast and distance numbers.
- **Stop 3, screen:**
  - Screenshots at 1280, 1440 and 1920
  - Three mid-transition frames for each switch
  - Results of every check, `check:showcase` included

## 9. Open questions

1. **Marks under panels.** Recommended: marks stay inside the plot safe area, and only the background grid runs
   full-bleed. The alternative lets marks run under the glass panels, as in the reference.
2. **Period.** Planned: a fixed current 30 days, compared with the previous 30. The alternative is a 7 / 14 / 30
   day selector.

## Self-review

Scored with `review/RUBRIC.md`. At this stop the evidence is the wireframes and the concept image, not a built
screen.

| # | Item | Score | Evidence |
|---|---|---|---|
| 1 | Layout fidelity | 4 | `layout-1280/1440/1920.png`: every slot has a fixed size, edges are 24 and gaps 16 at all three widths, and the switcher and region tabs are centered. Not a 5: at 1280 the plot area is only 592 wide, so 30 daily bars are about 14 px wide and the 45-store treemap gets small cells. This has to be checked on the built screen. |
| 2 | Color | n/a | No palette yet (stop 2). The wireframes use neutral grays only. |
| 3 | Spacing and type | 4 | Spacing in the wireframes is consistent (24 / 16 everywhere). Not a 5: the type steps are defined but not seen on a screen yet, and the title block (56 high) is vertically centered against the 40-high pills, which still needs a look with real text. |
| 4 | Information priority | 4 | KPI is in the top-left slot, the chart has the largest area, and the ranking sits on the right (`layout-1440.png`). Not a 5: the screen title sits above the KPI and may take the first glance. To be checked with real content. |
| 5 | Transitions | n/a | Concept only (`morph-concept.png`: keyed rects, circle = rect with rx = r). Frames come at stop 3. |
| 6 | Linking | n/a | Nothing built. Planned: checkboxes and region tabs drive the chart, KPI and ranking from one filtered state. |
| 7 | Honesty | n/a | No data yet. Planned guard: a unit test that all five views and the panels add up to the same total. |
| 8 | Data App and language compliance | 5 | All seven existing checks pass on the copy (section 7). No new code yet. |
