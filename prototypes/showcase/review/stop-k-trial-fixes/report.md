# Stop K — Fixes from the hotel-bookings trial

The trial (`review/trial-hotel-bookings/report.md`) ran the one-command entry with Sonnet on new data. The owner
approved its sorting (2026-12-21). This Stop makes the "Fix" items; "Skip" and "Later" are recorded in
`decisions.md`. Images: the trial's data and recipe on a fresh `setup.mjs --template=showcase` project, 1440 × 900
unless named.

## 1. Kit fixes

| # | Trial finding | Fix | Images |
|---|---|---|---|
| B1 | en Compare panel: "Goal pa…" cut, because the goal printed in full (`¥180,000,000`) | The goal figure is shortened like a KPI total, three figures from a million (`measure.short`, `numbers.ts shortFormat`): "Goal pace ¥180M", 「目標ペース ￥1.80億」. The figure no longer shrinks; the label keeps its room | `view-en-1440.png`, `view-en-1280x720.png` |
| B2 | Race: the pin sat on the "Same point last period" key; the hover details covered the pin | In the race the pin goes right of the selected row (pointer on its left) when it fits; otherwise above it, but never above the first row (`RACE_PIN_TOP`), so the key stays clear; the first row's pin then goes below. The hover details avoid the pin box: they move below the mark, or above it (`placeTooltip(..., avoid)`). The Stage keeps its pin above the thing | `select-row6-hover-ja-1440.png` (pin right, details below), `select-hover-en-1440.png` (first row: pin below, key clear), `index-select-ja-1440.png` (full-width row in Index) |
| B3 | With a hotel left out, the goal row said "The goal shows with every tab and series" | The reason follows the cause: "The goal is for the whole: bring Tokyo Shinjuku back to see it" / 「目標は全体の値です。東京新宿を戻すと出ます」 (`goalWithout`); a tab or series still gives the old line | `without-en-1440.png`, `without-ja-1440.png` |
| B4 | Headline: en `¥124,550,600`, ja `￥1.2億` (two figures; What-if 1.2億 → 1.4億) | One rule in every language: the headline is whole below 100 million (1億) and from there three figures: "¥125M", 「￥1.25億」, "$1.27B". KPI totals from a million are three figures too ("$1.55M", was "$1.6M"; "￥1,268万" unchanged). The What-if now reads 1.25億 → 1.41億 | `view-ja-1440.png`, `whatif-ja-1440.png`, `whatif-en-1440.png`, `stage-hotel-ja-1440.png` |

Tests: `numbers.test.ts` (the trial's numbers, the goal figure), `tooltipPlace.test.ts` (race pin right / above /
below the key; details off the pin). SHOWCASE.md states the three-figure rule.

## 2. Skill and procedure fixes

| # | Trial finding | Fix |
|---|---|---|
| S2 | Unclear what `deal --purpose/--show` take | SKILL.md 4: the step-1 option labels in English, as in the table, whatever language the user writes; own words → the closest option |
| S3 | A goal the user gave showed only in the timeline, and nothing said so | `deal` reads the recipe: with a goal it puts the timeline first (`goal` option, test) and prints "Note: only the Timeline shows the goal and the What-if…". SKILL.md 4: say it in one line at stop 1. SKILL.md 6: when a change leaves the timeline for the Stage, tell the user the goal and What-if leave the screen (kept in the recipe) |
| S4 | Rubric item 5 had nothing to score on the timeline | RUBRIC.md 5: on the timeline, score playing (bars grow and overtake smoothly, names ride with bars, play stops at "up to"); never leave the item out |
| S5 | `data/` missing after setup | `setup.mjs --template=showcase` creates `data/` |

Verified on the trial's data: the deal with "Which items lead" (which dealt a Stage first before) now deals
Timeline × Editorial Paper first and prints the goal note; `data/` exists after setup.

## 3. Checks

`prototypes/showcase`: typecheck, lint, lint:design, check:theme, test (129 passed, 0 failed; was 125),
check:showcase, build, check:package: all pass. `node scripts/sync-template.mjs --check`: both templates match.

## 4. Not changed

- Sample images (`looks/*.png`, gallery): not retaken. The sample data's headline is below 100 million, so only a
  KPI total between 1 and 10 million could show a third figure.
- The fullwidth yen sign in ja (`￥`, from `Intl`), which Sonnet read as a wide gap: left as it is (not in the
  approved list).

## 5. Revision 1 — Gemini review of d27a6da

Verdict: Pass after fixes (rubric 5, 5, 3, 4, 4, 5, 5, 5). Fixed:

| # | Finding | Fix | Images (`images/rev1/`) |
|---|---|---|---|
| H1 | Row 1's pin falls below its bar; the hover details then covered it (no spot below or above the mark cleared it) | `placeTooltip` with a pin to avoid tries, in order: below and above the mark, below and above the pin, then right and left of the pin; the first spot inside the plot that clears the pin wins. Test: a top row's pin below its bar | `select-hover-row1-*-1440.png`, `select-hover-row1-*-1280x720.png` |
| L1 | A tab or series filter plus a thing left out said "bring it back to see the goal", which would not show it | The filter is checked first: "The goal shows with every tab and series" until every tab and series is on; only then the line names the thing left out | `without-and-tab-*-1440.png` |
| L2 | No select + hover shot at 1280 × 720 | Taken for row 1 (pin below) and row 6 (pin right), en and ja | `select-hover-row*-*-1280x720.png` |

Checks: typecheck, lint, lint:design, check:theme, test (130 passed, 0 failed), check:showcase, build,
check:package: all pass; `sync-template.mjs --check`: both templates match.
