# Stop 3 — Final screen

The showcase screen with all four required experiences: full-screen hero chart, view switch with a keyed morph,
floating panels, and global linked filtering. Palette: Dusk. Since this stop, the chart shows shape and color
first and gives exact numbers on hover (owner's decision, 2026-12-20; see `decisions.md`).

## Images

| Image | Shows |
|---|---|
| `day-1440.png`, `hour-1440.png`, `weekday-1440.png`, `store-1440.png`, `payment-1440.png` | The five views at 1440 × 900, en |
| `day-1280x720.png`, `payment-ja-1280x720.png` | The narrow band at the minimum size (1280 × 720), en and ja |
| `filtered-asia-day-1440.png`, `filtered-europe-store-ja-1440.png` | Linked filtering: a region tab and two products unchecked; chart, KPIs, mix and ranking follow |
| `store-1920.png`, `hour-ja-1920.png` | The wide band (1920 × 1080), en and ja |
| `hover-hour-1440.png`, `hover-payment-1440.png`, `hover-store-ja-1440.png` | The hover detail on a bar, a bubble and a treemap cell (ja) |
| `morph-frames-1440.png` | Each switch in the cycle Day → Hour → Weekday → Store → Payment → Day, at 190, 375 and 560 ms of 750 (Playwright `page.clock`) |

## What changed since stop 2

- **Morph** (`chart/morph.ts`): every mark has a key (bucket + product). On a switch, marks with the same key move
  and reshape over 750 ms (cubic ease in-out). A mark with no partner leaves toward, or arrives from, the nearest
  same-product survivor, so nothing pops in place. Exits fade over 0–400 ms and entries over 300–750 ms; labels
  fade out in the first 150 ms and the new labels fade in over 750–900 ms. Each frame sets SVG attributes in
  `requestAnimationFrame` (no inline styles). With `prefers-reduced-motion: reduce`, and for filter changes, the
  new view shows at once.
- **Values on hover** (`chart/Tooltip.tsx`): hovering a mark outlines it and shows its bucket, product, value and
  share of the bucket. The tooltip is SVG, placed beside the mark (flipped when there is no room) and kept inside
  the stage. Value labels and bar totals are gone from the chart; axes, the legend (product mix) and bucket names
  stay.
- **Treemap store names**: stores large enough get a 16 px name strip above their cells (names cut with "…" when
  long); re-weighting keeps every store's area proportional to its sales despite strips and gaps (spread ≤ 0.2 %
  at 672, 832 and 1152 px wide; test limit 2 %).
- **Starter screens removed** (F7): the starter app, views, QA and samples pages, UI kit, Recharts and TanStack
  Table. `src/main.tsx` renders only the showcase. README and CLAUDE.md describe the showcase.
- **check:showcase** now enforces rules 1, 2, 3, 5, 6 and 9 (inline styles, arbitrary values, type sizes,
  positioning outside the Stage, non-token colors, SVG geometry outside `chart/` and ShareBar), with violation
  fixtures in `scripts/check-showcase.test.mjs`, one per exception boundary.
- `RUBRIC.md` item 4 rewritten for the hover approach; item 2 no longer relies on value labels.

## Checks

| Check | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run lint` | pass |
| `npm run lint:design` | pass (0 errors, 0 warnings) |
| `npm run check:theme` | pass (68 tokens) |
| `npm run check:showcase` | pass (rules 1–3, 5–9; 3 palettes) |
| `npm test` | 38 / 38 pass |
| `npm run build` | pass; `app.js` 325.0 kB (gzip 108.8 kB) |
| `npm run check:package` | pass; package 380.4 KB, no synthetic data |

Bundle: the starter baseline was 801.3 kB; stop 2 was 315.6 kB (starter screens were already not imported). The
increase is the morph, the tooltip and the checkbox icon.

## Self-review

| # | Item | Score | Evidence |
|---|---|---|---|
| 1 | Layout fidelity | 4 | Panels sit in their slots at 1280, 1440 and 1920 (`day-1280x720`, `day-1440`, `store-1920`); marks stay in the plot area; switcher and top bar centered. At 1440 the payment view leaves the lower left of the plot quiet (`payment-1440`), which follows from area-true bubbles. |
| 2 | Color | 4 | Dusk tokens only (check:showcase rule 6). Juices (series 5) and Coffee (series 1) are close in small treemap cells (`store-1920`); the legend and hover tell them apart. Gains and losses in positive/negative with ▲▼ and a sign. |
| 3 | Spacing and type | 4 | Type steps only (rule 3); ja fits in panels and the switcher (`payment-ja-1280x720`, `hour-ja-1920`). Long treemap names are cut with "…" (`store-1920`, e.g. "Manchester…"). |
| 4 | Information priority | 4 | Total and change read first; each view answers from shape, axes and legend; no numbers on the chart. Hover shows bucket, product, value and share beside the mark (`hover-*`). Small item: the hover outline (ink) is hard to see on the darkest series (Juices, `hover-payment`). |
| 5 | Transitions | 4 | Marks move and reshape in 750 ms with no blank frame (`morph-frames-1440`); labels leave first and return after. Mid-switch, the store view's 270 cells crossing to or from other views form a busy cloud at 375 ms; it lasts about a quarter of a second. |
| 6 | Linking | 4 | Region tabs and product checkboxes filter chart, KPIs and ranking together (stop 2, unchanged); keyboard works for the controls. The hover detail is pointer-only. |
| 7 | Honesty | 5 | Tooltip values and shares come from the same buckets as the chart; KPI total = chart sum = product mix sum (model tests). |
| 8 | Data App and language | 5 | All eight checks pass; en and ja both fit; no synthetic data in the Tableau build. |

Every item is 4 or higher. Known small items, not fixed: the hover outline on the darkest series, and pointer-only
hover (a keyboard path for chart details is in decisions.md as Later).

## Gemini review

Please review this stop against `review/RUBRIC.md` using the images above. Findings are sorted into fix / skip /
later; Critical and High are fixed, at most two fix rounds.

## Revision 1 (Gemini review, 2026-12-20)

| # | Severity | Finding | Decision | What changed |
|---|---|---|---|---|
| F1 | High | Product mix reads as a static legend | Fix | Each row has a checkbox: a rounded square in the product color with a check mark when on, an empty outline (name struck through) when off (`filtered-*`, `day-1440`) |
| F2 | High | No filtered screenshot | Fix | `filtered-asia-day-1440.png` and `filtered-europe-store-ja-1440.png` |
| F3 | Medium | Positive change reads like ink | Fix (owner chose) | Dusk `--positive` is the kit's blue `#0072b2` (5.13:1 on panel); series colors unchanged |
| F4 | Medium | Narrow band not at 1280 × 720 | Fix | Narrow-band images now 1280 × 720; panels and switcher fit with no clipping |
| F5 | Medium | Hazy midpoint on store switches | Fix | Exits 0–400 ms, entries 300–750 ms (overlap 100 ms instead of 250 ms). Store → payment is clean at 375 ms; weekday → store still shows the 270 entering cells at low opacity for a moment (`morph-frames-1440`) |
| F6 | Low | `$310K` among `$409.7K` | Fix | Panel and tooltip figures always show one decimal (`$310.0K`, `$64.0K`); axes keep the short form |
| F7 | Low | Heavy name truncation at 1440 | Fix | A name strip needs a 80 px wide store (was 56) and keeps 8 px free at its end; names shorter than 6 characters plus "…" are dropped (`store-1440`) |

Self-review after revision 1: items 1–5 stay 4, item 6 (Linking) is now 4 with the filtered images, items 7–8 stay 5.
