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

- Whether marks may run under the glass panels, or stay inside the plot safe area (recommended). Waiting for the
  user's answer.
- Period: a fixed 30 days vs the previous 30 (planned), or a 7 / 14 / 30 day selector. Waiting for the user's
  answer.
- Hover tooltips on the main chart's marks (not in the required experiences).
- Confirming the Tableau field mapping (an `Hour` field) against a real data source.
- Wiring the showcase into `setup-dashboard` or `build-dashboard`.
