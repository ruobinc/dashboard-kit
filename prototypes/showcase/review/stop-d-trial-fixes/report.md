# Stop D — Fixes from the EV charging trial

A trial built a showcase on new, non-sample data (an EV charging network: daily rows, 19,156 rows, Japanese values,
JPY) by following the skills' steps alone, at master ce7c9af. It finished in one round of fixes, but found two kit
bugs that it worked around inside the four data-set files, and six smaller friction points. The owner chose to fix
the two bugs and the six friction points in the kit. Separately, the owner chose the Japanese font order: Meiryo
on Windows, Hiragino on Mac.

## What changed

**1. Money with cents, and KPI names cut (bug)**

Before: every `currency` KPI had two decimals (`moneyExact`), so a yen total read "¥12,684,064.00" and in English
the name was cut to "Reve…" (`images/before-yen-decimals-1440.png`). `check:showcase` said nothing.

- New `src/showcase/numbers.ts`: number texts as pure functions of locale and currency, used by the screen
  (`format.ts`) and by `check:showcase`, so the check measures what the screen shows.
- A `currency` total has no decimals; from a million it is shortened to about three figures ("¥12.7M",
  "￥1,268万", "$127M"). A `currency` average keeps the currency's own decimals ($8.42, ¥662). `count` totals from
  a million are shortened the same way.
- `check:showcase` (rule 10 notes) formats the headline and every KPI on the data, for en and ja, under "All" and
  each filter tab, and notes a KPI whose name and value need more than the row's 150 px (narrow band), or a
  headline wider than the panel. Widths are estimated at 0.53 em for Latin text (measured on Geist in Chromium:
  "Rev. / session" + "$1.30" fits 150 px exactly, and does not get a note) and 1 em for Japanese.

Replay of the trial's round 0 text: `numberFitNotes` notes `en: KPI "Revenue" (revenue) with its value
"¥12,684,064.00" needs about 156 px of 150` (unit test). With the fix, the same data shows "¥11.8M" / "￥1,182万"
(28 days) and no note (`images/ev-day-en-1280x720.png`).

**2. Weekday view on a 30-day period (bug)**

Before: `SHOWCASE.md` recommended 30 days and a weekday view; 30 days hold five Fridays and Saturdays and four of
the other days, so those weekdays looked larger (Honesty).

- `recipeProblems()` (rule 8) fails a weekday view unless `periodDays` is 7, 14, 21 or 28, and fails a weekday view
  with `periodMonths` (months hold different numbers of each weekday). This replaces rule 10's "weekday view on
  monthly data" error, which rule 8 now covers before the data is read.
- `SHOWCASE.md`: 28 days is the default; 30 or 31 only without a weekday view. The four examples and
  `src/showcase/recipe.ts` use 28; the gallery images are retaken.
- A test checks that 28 days give each weekday four days.

Replay on the trial data with `periodDays: 30`:

```
check:showcase found 1 problem(s):
- recipe.ts: views[2] (weekday): { date: "weekday" } needs periodDays 7, 14, 21 or 28: in 30 days some weekdays come one more time than others and look larger
```

**3. The six friction points**

| Finding | Done |
|---|---|
| Japanese proper names on the English screen | `SHOWCASE.md` section 7: with Japanese CSV values, every value the screen shows gets an `en` name, proper names romanized (渋谷店 → "Shibuya"). `check:showcase` notes the missing ones once, with the places they show (on the trial data: 26 stations, "shown in ranking, view station") |
| "Alphabetical" order for kanji tabs | `SHOWCASE.md` section 3 and the recipe type: give `filterOrder` for Japanese values (their default order is by character code); examples of orders people know (east to west). `check:showcase` notes Japanese tabs without it |
| "1.0万" next to "9,913" in ja | Columns (ranking, series panel, tooltip) use one unit for every value, chosen from the column's largest: "1.0万", "0.9万", "0.5万" (`images/ev-filtered-ja-1440.png`). Axis ticks use the top tick's unit ("0", "0.5万", "1万", "1.5万") |
| "+13%" next to "+10.2%" | Changes always have one decimal ("+13.0%") |
| `npm run shots` shoots hover and filter in English only | It now shoots every view, its hover and the filtered screen in en and ja (`-ja-` in the name); `SHOWCASE.md` section 9 says so |
| setup's report misses hr-monthly | `setup-dashboard` step 7 lists `hr-monthly` (monthly data); `use-example.mjs` comment too |

**4. Japanese font order (owner's choice)**

`Meiryo` now comes before `Yu Gothic UI` in the font stack of `globals.css` and `DESIGN.md`, in `starter/` and
`prototypes/showcase/` (and their templates), so Windows shows Meiryo and Mac shows Hiragino (still first). No
Japanese font is bundled. `README.ja.md` and `docs/publish-trial.md` name the expected faces.

## Not done (Later, in decisions.md)

- A unit for the measure (kWh is shown as `count`; the trial put "(kWh)" in the title) (trial item 8).
- Choosing the palette after seeing the series count (trial item 10).

## Images (`images/`)

| File | Shows |
|---|---|
| `before-yen-decimals-1440.png` | Before: "¥12,684,064.00", "Reve…" (from the trial) |
| `ev-day-en-1280x720.png` | After, narrow band, en: "Revenue ¥11.8M", changes with one decimal, station names in English |
| `ev-weekday-28-days-1440.png` | After: the weekday view on 28 days (each weekday four times); the weekend peak is real |
| `ev-filtered-ja-1440.png` | After, ja, 関東 tab, AC unchecked: ranking and series all in 万, "￥360万" |
| `ev-station-hover-ja-1440.png`, `ev-station-hover-en-1440.png` | Treemap hover in both languages (now in `npm run shots`) |
| `ev-morph-frames-1440.png` | Every view switch at 190, 375 and 560 ms (added in revision 1, for Transitions) |

The trial data and its four files are in the project files (`trials/ev-charging-2026-12-20/`); the replay used
them with `periodDays` 28, revenue as `currency`, the KPI names "Revenue" / "売上" and English station names
added after the note. They are not committed.

## Checks

`prototypes/showcase`: typecheck ✓, lint ✓, lint:design ✓ (0 errors), check:theme ✓, test ✓ (71/71),
check:showcase ✓, build ✓, check:package ✓. `check:showcase` with each example's data: OK, no KPI-fit notes.
`starter`: typecheck ✓, lint ✓, lint:design ✓, check:theme ✓, test ✓ (48/48), build ✓, check:package ✓.
`node scripts/sync-template.mjs --check` ✓.

## Revision 1 (Gemini review: pass, 0 Critical, 0 High, 2 Medium, 5 Low)

| Finding | Severity | Decision | Done |
|---|---|---|---|
| Quarter-step axis ticks read 0.3万 / 0.8万 | Medium | Fix | `axisFormat` keeps up to two decimals: "0", "0.25万", "0.5万", "0.75万", "1万" (test) |
| Series figure column (w-14) too narrow for "￥2,500.0万"; no check | Medium | Fix | Columns drop the decimal from 100 units, like KPI totals ("￥2,500万", "￥430万"); the figure column is `min-w-14 shrink-0`, so it grows and the name gives way; `check:showcase` notes a series name and figure that do not fit their row (142 px), under every tab |
| SHOWCASE.md section 9 still lists "weekday view on monthly data" under rule 10 | Low | Fix | Removed; section 9 lists the new notes |
| English-name note passes `渋谷店: "渋谷店"` or `""`; misses buckets that show only under a tab; empty `filterOrder` | Low | Fix | A name that is empty or still Japanese counts as missing; values are collected under "All" and every tab; `filterOrder: []` counts as none (tests) |
| A tiny negative value reads "-0.0万" | Low | Fix | ">-0.1万" (test) |
| Weekday view over dates missing from the data | Low | Fix (note) | Rule 10 notes when the weekdays that have rows have different numbers of dates ("sums 3 to 4 dates per weekday"); weekdays with no rows (closed on weekends) are fine (test) |
| Headline-width note has no permitted fix | Low | Fix | The headline is shortened from a billion (1億 in ja units): "$1.3B", "￥12.7億"; below that it fits (test) |
| Transitions not scored (no morph image) | — | Fix | `images/ev-morph-frames-1440.png` added |

The gallery images are retaken again (the retail series panel now reads "$383K"), and the EV images are retaken
on the revised code.

Checks after revision 1: `prototypes/showcase`: typecheck ✓, lint ✓, lint:design ✓, check:theme ✓, test ✓ (72/72),
check:showcase ✓ (also with each example's data and with the EV data), build ✓, check:package ✓. `starter`:
unchanged since Stop D. `node scripts/sync-template.mjs --check` ✓.

## Result

Gemini re-checked revision 1 (7c76f25): all seven findings resolved, no new Critical or High, Transitions 5. RUBRIC
for the EV images: Layout 5, Color 5, Spacing and type 4, Information priority 4, Transitions 5, Linking 5,
Honesty 4, Data App and language 4. Stop D passed.
