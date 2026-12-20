# Stop 2 — Palettes

Three hand-tuned palettes, applied to the same screen. To show them on the real screen, this stop builds the static
showcase: the Stage skeleton, the five parts, the five chart views (instant switch), the synthetic data and the
five queries, and linking. The keyed morph, the rest of `check:showcase` and the removal of the starter's screens
come at stop 3.

Branch `showcase-prototype`. Stop 1 (revised) passed Gemini's re-check; the owner approved moving on.

## Choose one palette

| Palette | Direction | Series 1–6 | Stage |
|---|---|---|---|
| **Harbor** | Cool and calm | navy · teal · sky · violet · sand · coral | cool gray |
| **Orchard** | Warm and earthy | terracotta · olive · mustard · plum · sage · slate teal | warm paper |
| **Studio** | Vivid and modern | indigo · magenta · tangerine · emerald · cyan · gold | neutral gray |

Recommendation: **Harbor**. It is the calmest in the 270-cell treemap (`compare-1440.png`, middle row), its two
closest series (sand, coral) are still told apart under deuteranopia (0.073), and its accent and positive blue
match the kit's "good = blue" rule without competing with the chart. Studio is the most striking for a short demo
but the treemap turns busy. Orchard is the most distinctive but the heaviest, and its terracotta and olive are the
closest pair under deuteranopia (0.052).

All three pass every threshold, so any choice is safe. The other two stay in `globals.css` (two to three palettes
were the brief), and `screen.config.ts` names the one in use.

## Images

| File | Shows |
|---|---|
| `compare-1440.png` | The three palettes side by side (columns) in the day, store and payment views (rows); each screen 1440×900, scaled to half |
| `<palette>-<view>-1440.png` | The nine full-size screens behind `compare-1440.png` |
| `harbor-weekday-filtered-1440.png` | Linking: Europe selected, Salads and Snacks unchecked; chart, KPIs, mix and ranking all follow |
| `harbor-store-ja-1280.png` | Japanese at the smallest size (1280×720) |
| `harbor-hour-1920.png` | 1920×1080, the wide band (panels 336, gaps 24) |

The screens are the dev server on the seeded synthetic data, captured with Playwright after the data loaded.
`?palette=`, `?view=` and `?locale=` are dev-only URL overrides; builds use `screen.config.ts`.

## Palette numbers

From `npm run check:showcase -- --report`. Panel colors are measured as the panel is drawn: `bg-panel/88` over the
stage. Distances are OKLab ΔE; color-blind rows use the Machado (2009) simulation at full severity.

| Measure | harbor | orchard | studio |
|---|---|---|---|
| ink on panel (≥ 7) | 16.25 | 15.29 | 17.68 |
| ink on stage (≥ 4.5) | 14.67 | 13.90 | 16.10 |
| ink-muted on panel / stage (≥ 4.5) | 6.64 / 6.00 | 6.17 / 5.60 | 7.18 / 6.54 |
| on-accent on accent (≥ 4.5) | 8.39 | 7.73 | 7.90 |
| positive / negative on panel (≥ 4.5) | 5.85 / 4.94 | 6.43 / 5.42 | 5.72 / 5.09 |
| on-series 1–6 (≥ 4.5) | 8.66 · 5.21 · 7.29 · 5.68 · 7.34 · 5.60 | 6.77 · 4.86 · 6.70 · 8.57 · 6.86 · 5.91 | 7.90 · 4.60 · 6.41 · 5.48 · 6.48 · 9.37 |
| series 1–6 on stage (≥ 1.6) | 7.70 · 4.63 · 2.01 · 5.04 · 2.00 · 2.62 | 5.97 · 4.28 · 2.07 · 7.55 · 2.03 · 5.21 | 7.08 · 4.12 · 2.51 · 4.91 · 2.48 · 1.72 |
| closest series pair, OKLab (≥ 0.1) | 0.117 (5–6) | 0.122 (2–6) | 0.148 (3–6) |
| … under deuteranopia (≥ 0.04) | 0.073 (5–6) | 0.052 (1–2) | 0.087 (3–6) |
| … under protanopia (≥ 0.04) | 0.093 (1–4) | 0.115 (1–4) | 0.096 (2–4) |

- `on-series-n` (the label color on each series) is white or the palette's ink, whichever contrasts more.
- Positive is a blue and negative an orange in every palette, with ▲▼ and a sign, as DESIGN.md requires.
- New thresholds chosen at this stop: series on stage ≥ 1.6 (light series such as sky and gold still read as
  marks on the stage) and color-blind distance ≥ 0.04 (no two series collapse into one; the value labels and the
  legend carry the rest).

## What was built

| Area | Files |
|---|---|
| Tokens and palettes | `src/globals.css`: type steps (`text-caption` … `text-figure`), the 1600 px band (`wide:`), radii, the 22 palette tokens as Tailwind colors, and the three `[data-palette]` blocks |
| Skeleton | `src/showcase/stage/Stage.tsx` (slots and plot safe area, fixed sizes from stop 1), `FloatingPanel.tsx` (the only glass) |
| Config | `src/showcase/screen.config.ts` (palette name and the part in each slot), `palettes.ts`, `parts/registry.tsx` |
| Parts | `TopBar` (title, region tabs, period), `KpiPanel`, `ProductMixPanel` (checkboxes double as the legend), `StoreRankingPanel` (SVG `ShareBar`), `ViewSwitcher`; Base UI `Toggle`, `ToggleGroup` and `Checkbox` |
| Chart | `src/showcase/chart/layout.ts` (pure layouts: stacked bars, treemap, area-true bubbles; every mark a keyed rect), `MainChart.tsx` (one SVG over the stage, full-bleed grid) |
| Data | `src/showcase/data/synthetic.ts` (seeded, 45 stores, 12 countries, 3 regions, 6 products, 5 methods, 60 days), `queries.ts` (the five queries), `model.ts` (filters by summing, ratios as sum / sum), sample and Tableau sources behind a new `@showcase-source` alias, showcase fields in `fields.ts` |
| Text | `showcase` section in `src/i18n/messages/en.ts` and `ja.ts`, with a value map for regions, products, methods and countries |
| Checks | `scripts/check-showcase.mjs` (rules 7 and 8 now), `check:package` now fails on the synthetic-data marker |
| Tests | `src/showcase/data/model.test.ts`, `src/showcase/chart/layout.test.ts` (11 new tests) |

`src/main.tsx` now renders the showcase only. The starter's screens are still in the copy (removed at stop 3), but
they are no longer bundled: `app.js` went from 801.3 kB to 315.6 kB.

**Treemap honesty fix found while building.** `d3.treemap`'s gaps take a larger share of a small store's area, so
store area / sales varied by up to 17 % at 1280. The layout now re-weights each store over three passes; the
spread is 0.3 % at 1280 and under 0.1 % at 1440 and 1920, and a test holds it under 2 %.

## Panel fit (measured, en and ja, 1280 and 1920)

| Panel | Size | Content height | Overflow / truncation |
|---|---|---|---|
| KPI | 264 or 336 × 240 | 234 | none |
| Product mix | 264 or 336 × 280 | 261 | none |
| Ranking | 264 or 336 × 536 | 517 | none |

No pill label is clipped in either language. The KPI height of 240 is confirmed and locked (6 px to spare).

## Checks

| Command | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run lint` | pass |
| `npm run lint:design` | pass (0 warnings) |
| `npm run check:theme` | pass (68 color tokens; palettes do not touch `:root`) |
| `npm run check:showcase` | pass (3 palettes, `screen.config.ts` valid) |
| `npm test` | pass (59 / 59; 48 existing + 11 new) |
| `npm run build` | pass (`app.js` 315.6 kB, 105.2 kB gzip) |
| `npm run check:package` | pass (453.3 KB in total; no synthetic data in the Tableau build) |

## Remaining for stop 3

- The keyed morph between views (750 ms, nearest-survivor pairing, reduced motion), and mid-transition frames.
- `check:showcase` rules 1–3, 5, 6 and 9, with violation fixtures.
- Removing the starter's screens, QA page, samples, `recharts` and `@tanstack/react-table` from the copy.
- Treemap store labels: only stores whose largest cell fits the name get one (two at 1440, none at 1280). See
  Self-review item 4.

## Self-review

Scored with `review/RUBRIC.md` on the images above. Color is scored for the recommended palette (Harbor); the
other two are noted.

| # | Item | Score | Evidence |
|---|---|---|---|
| 1 | Layout fidelity | 4 | `harbor-day-1440.png`, `harbor-store-ja-1280.png`, `harbor-hour-1920.png`: panels sit at their fixed sizes in both bands, marks stay in the plot area, switcher and tabs centered. Not a 5: the empty stage under the panels at 1920 (344 px) reads as unused in the hour view. |
| 2 | Color | 4 | `compare-1440.png`: only palette tokens (check:theme, check:showcase); every threshold passes; product colors match the legend swatches. Not a 5: in the treemap, sand and coral (Harbor 5–6) sit side by side in small cells and need the legend. Orchard 4, Studio 3 (the treemap is busy; tangerine and gold read close in small cells). |
| 3 | Spacing and type | 4 | Only token type steps and spacing steps; measured fit above, en and ja. Not a 5: the KPI panel has 6 px to spare, so any longer copy will not fit. |
| 4 | Information priority | 3 | Total and change read first, the chart has the largest area, every bar view has an axis and value labels (`harbor-hour-1920.png`). But the store view has almost no store names (two at 1440, none at 1280: `harbor-store-ja-1280.png`), so it cannot answer "which store" without the ranking. Fix at stop 3: a label strip or name labels for the top stores in contrast-safe positions. |
| 5 | Transitions | n/a | Views switch instantly at this stop. The morph and its frames come at stop 3. |
| 6 | Linking | 4 | `harbor-weekday-filtered-1440.png`: Europe and two unchecked products change the chart, the KPIs, the mix shares and the ranking together; the state shows in the tabs and the hollow checkboxes; Base UI controls work from the keyboard. Not a 5: nothing yet shows the change happening (the morph comes at stop 3). |
| 7 | Honesty | 4 | Tests: every view, the mix and the ranking add up to the KPI total for five filter sets; ratios are sum / sum; deltas use only previous-period rows; bar heights and bubble areas exactly proportional; treemap store areas within 2 % (0.3 % measured). Not a 5: cells inside one store still lose a little to the 1 px gaps. |
| 8 | Data App and language compliance | 4 | All eight checks pass; en and ja fit; no synthetic data in the Tableau build (marker check). Not a 5: `check:showcase` covers rules 7 and 8 only until stop 3. |

---

## Addendum (2026-12-20): palettes rebuilt from Color Hunt

The owner asked to rebuild the palettes from Color Hunt's popular palettes (https://colorhunt.co/palettes/popular).
Orchard and Studio are replaced by two Color Hunt candidates; Harbor stays for comparison, so the code still holds
three palettes. Images: `compare-colorhunt-1440.png` (Harbor, Coast, Dusk side by side) and
`coast-*-1440.png`, `dusk-*-1440.png`. `orchard-*` and `studio-*` images stay as the record of the first round.

**How the candidates were found.** The 240 most-liked palettes (all time) were read from Color Hunt. A Color Hunt
palette has 4 colors and the screen needs 6 series plus a stage, so every pair of palettes was tried as: palette A
gives the stage (its one light color) and 3 series; palette B gives 3 series. A pair was kept only if all six
series pass the thresholds above (on stage, label contrast, OKLab and color-blind distances). 389 pairs passed;
the two below were picked by popularity and for looking different from Harbor. Pairs with pure black as a series
were skipped.

| Palette | Color Hunt sources (likes, popularity rank) | Stage | Series 1–6 |
|---|---|---|---|
| **Coast** | [364f6b3fc1c9f5f5f5fc5185](https://colorhunt.co/palette/364f6b3fc1c9f5f5f5fc5185) (28,060, #20) + [e5d9b6a4be7b5f8d4e285430](https://colorhunt.co/palette/e5d9b6a4be7b5f8d4e285430) (20,214, #62) | `#f5f5f5` | navy `#364f6b` · pink `#fc5185` · aqua `#3fc1c9` · forest `#285430` · sage `#a4be7b` · leaf `#5f8d4e` |
| **Dusk** | [f1f6f9394867212a3e9ba4b5](https://colorhunt.co/palette/f1f6f9394867212a3e9ba4b5) (18,298, #84) + [f67280c06c846c5b7b355c7d](https://colorhunt.co/palette/f67280c06c846c5b7b355c7d) (25,467, #31) | `#f1f6f9` | slate `#394867` · coral `#f67280` · mist `#9ba4b5` · mauve `#6c5b7b` · midnight `#212a3e` · rose `#c06c84` |

Not from Color Hunt, and why:
- `ink` and `accent` are Color Hunt colors (Coast: the navy; Dusk: midnight and slate). `grid`, `panel-border` and
  `ink-muted` are mixed from the stage and ink, and `panel` is white.
- `positive` is the palette's navy or slate (a blue, as the kit requires). `negative` is the kit's orange
  (`#d55e00`) darkened to `#bb5300` to pass 4.5:1: the Color Hunt oranges in the pool are too light for text.

**Numbers** (`npm run check:showcase -- --report`)

| Measure | harbor | coast | dusk |
|---|---|---|---|
| ink on panel (≥ 7) | 16.25 | 8.37 | 14.18 |
| ink on stage (≥ 4.5) | 14.67 | 7.74 | 13.16 |
| ink-muted on panel / stage (≥ 4.5) | 6.64 / 6.00 | 5.69 / 5.26 | 5.64 / 5.23 |
| on-accent on accent (≥ 4.5) | 8.39 | 8.44 | 9.14 |
| positive / negative on panel (≥ 4.5) | 5.85 / 4.94 | 8.37 / 4.79 | 9.05 / 4.78 |
| on-series 1–6 (≥ 4.5) | 8.66 · 5.21 · 7.29 · 5.68 · 7.34 · 5.60 | 8.44 · 5.69 · 8.29 · 8.75 · 8.75 · 4.63 | 9.14 · 5.21 · 5.71 · 6.14 · 14.33 · 4.89 |
| series 1–6 on stage (≥ 1.6) | 7.70 · 4.63 · 2.01 · 5.04 · 2.00 · 2.62 | 7.74 · 2.89 · 1.99 · 8.02 · 1.88 · 3.56 | 8.40 · 2.53 · 2.30 · 5.64 · 13.16 · 3.37 |
| closest series pair, OKLab (≥ 0.1) | 0.117 (5–6) | 0.107 (1–4) | 0.101 (2–6) |
| … under deuteranopia (≥ 0.04) | 0.073 (5–6) | 0.082 (2–5) | 0.086 (2–3) |
| … under protanopia (≥ 0.04) | 0.093 (1–4) | 0.099 (1–4) | 0.059 (2–6) |

**What the images show** (`compare-colorhunt-1440.png`)

- **Coast** is the liveliest: pink and aqua against navy and greens. Every product is easy to tell apart in the
  bars and bubbles. In the treemap the three greens sit next to each other in small cells; forest and navy are the
  closest pair (0.107).
- **Dusk** is the most restrained and elegant: slate blues with coral and rose. But slate (1) and midnight (5) are
  both very dark and look alike in small treemap cells, even though they pass the distance threshold; coral and
  rose (2, 6) are the closest pair by number.
- **Harbor** (current choice) stays the calmest and the most even.

Recommendation: **Coast**. It is built from the most popular sources (#20 and #62), reads clearly in every view,
and has no pair that collapses in small cells. Dusk would need series 5 swapped for a lighter color, which would
mean leaving its Color Hunt sources.

**Checks after the change:** typecheck, lint, check:theme, check:showcase (3 palettes: harbor, coast, dusk),
test 59 / 59, build and check:package all pass. DESIGN.md and its lint are untouched.
