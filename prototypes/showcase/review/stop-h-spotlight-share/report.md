# Stop H — "You are here" and amounts or shares

The owner adopted the analysis-experience study (https://claude.ai/artifact/KLD99gsK9qmxDBVzT38SJG). Its plan puts two
small experiences on the parts Stop G built (selection, two speeds), before the Comparison Timeline. This stop builds
those two. No new layout, form or look; no recipe change, so every example data set works as before.

## 1. "You are here" (`select.ts`, `parts/RankingPanel.tsx`, `chart/Spotlight.tsx`, `chart/tooltipPlace.ts`)

| Step | What the viewer sees | Images |
|---|---|---|
| Search | The magnifier in the ranking panel's title row opens a name field; the list shows matching things in rank order with their real ranks (display name or raw value; full-width and case ignored, so "ＫＯＢＥ" finds Kobe) | `find-typing-*` |
| Pick | Enter or a click selects the thing on the whole screen (Stop G selection); Esc closes the search and keeps the selection | `spot-spread-*` |
| Pin | In views where the thing is a mark (grouped by the ranking field: store treemap, spread beeswarm), a dark pin above it: "Munich Harbor  7 of 45 · top 16%" / "45件中7位・上位16%". Above the topmost dot in a beeswarm, above the whole block in a treemap; below it when there is no room above; always inside the plot. Drawn at rest only, like the hover details | `spot-spread-*`, `spot-store-*` |
| Panel | A thing ranked below 8 takes the last row with its own rank, after a dashed line (`spot-low-store-*`: Leeds Park, 10th) | `spot-low-store-*` |

Rank, count and "top" come from the whole ranking under the current filter (`standing()`); "top" rounds up, so the
leader of 45 is the top 3%, never 0%. The pin is the one chart label shown without a hover: it answers the viewer's
own question, and it appears only after they ask.

## 2. Amounts or shares (`chart/views.ts`, `chart/layout.ts` `toShares`, `parts/SeriesPanel.tsx`)

| Form | Share view | Images |
|---|---|---|
| Bars | 100% bars: each bar's mix, axis 0–100% | `share-day-*`, `share-mid-day-*` (250 ms in) |
| Dumbbell | Each category's share of each period's total: what gained or lost weight in the mix. Hover: share now, change in points, share before | `share-country-*`, `share-country-hover-*` |
| Others | Amounts; the switch is disabled and shows "Amount", so it never claims what the chart does not show | `share-disabled-store-*` |

The switch sits in the series panel's title row ("Amount | Share" / 「実数 | 構成比」). Switching morphs at the look's
pace, like a view switch. Shares are fixed arithmetic on the summed measure in kit code; the recipe declares nothing
new. Fixed on the way: an axis whose values sum to 1.0000000002 got a 150% top tick (`niceStep` and the top tick now
allow a hair of rounding; test added).

## 3. Kit text and docs

The control text is the same for every data set, so it lives in the locale files as `showcaseKit` (en and ja), not in
`showcase.ts`: no example needed a change. SHOWCASE.md: "The look, in one paragraph" describes both; the ranking row of
the data-roles table mentions the search and the pin. `FloatingPanel` gained an optional title-row control.

## 4. Images (`images/`, 1440 × 900 unless named)

Full `npm run shots` set (every view en/ja, hovers, filtered, 1280 × 720, 1920, morph frames) to show nothing else moved;
the share and spotlight sets above in en, ja and Aurora Night (`*-aurora-night-*`).

## 5. Checks

typecheck, lint, lint:design (0 errors), check:theme (68 tokens), test (112 pass; new: standing, ranking rows, find,
shares, 100% top tick, pin placement and target), check:showcase (8 looks), build, check:package all pass;
`sync-template --check` passes.

## 6. Next (planned, not in this stop)

Comparison Timeline layout with What-if, the number rules (measure kind, partial periods), previous-period shadow,
compare-without-one, 100-based index and goal gap (only from a data column or the user's number).

## Review (Gemini: Pass; Medium 2, Low 4 — fixed before the next stop)

| # | Finding | Fix |
|---|---|---|
| M1 | In shares, a dumbbell row with no previous total still showed a points change | The change shows only when the row had a previous total, as in amounts (`Tooltip.tsx`) |
| M2 | With the focus on a search result or the close button, Esc cleared the selection and left the search open | Esc anywhere in the ranking panel closes the search only while it is open (`RankingPanel.tsx`); checked in the browser: Tab to a result, Esc → search closed, selection kept |
| L1 | The Japanese pin's right padding was tight | 8 px of slack in the pin width (`Spotlight.tsx`); `spot-*` retaken |
| L2 | Closing the search dropped the focus | The focus returns to the magnifier |
| L3 | `textWidth` was defined twice | `Tooltip.tsx` uses the one in `layout.ts`, plus 8 px slack |
| L4 | No hint why the disabled switch is disabled | A `title`: "Shares show on bars and the dumbbell" / 「構成比は棒とダンベルで見られます」 |
| Later | `canShare` must also require an additive measure once measure kinds arrive | Carried into the Comparison Timeline stop |

Result: **Pass** (first impression 5, motion 5, selection and linking 4, analysis experience 5, number correctness 4,
Japanese 4, consistency 5, robustness 4). Checks after the fixes: typecheck, lint, lint:design (0 errors),
check:theme, test (112 pass), check:showcase, build, check:package; `sync-template --check` passes.
