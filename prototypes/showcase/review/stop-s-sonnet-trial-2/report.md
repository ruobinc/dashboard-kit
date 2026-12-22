# Stop S — Can Sonnet build Mosaic and Split map from scratch?

The same trial as Stop P, for the last two layouts. Kit under test: `617dcac`.

## 1. How it ran

Two fresh Sonnet sessions got the plugin, a CSV they had never seen and one sentence from a user. The main session wrote
the CSVs (`project-files/generate-data.mjs`, seeded, with known stories in them) and gave the user's answers.

| | Parcel depots | Library loans |
|---|---|---|
| Data | daily, 16,663 rows, 20 depots in 4 zones | monthly, 8,352 rows, 15 libraries in 4 wards, Japanese column names |
| Request | which depots stand out: how big, how much they grew | how the mix differs by ward and library (in Japanese) |
| Dealt | Timeline, Particles, Scene deck | Particles, Face-off, Stage |
| Built | split map, mosaic | mosaic, split map |
| Time | 8 min | 6 min |

## 2. Result

**The screens: yes. The way to them: no, until this stop.** All four were built without touching the kit, all eight checks
passed, and the totals agree with the CSVs (218,248 parcels, +7.2%; 439,033 loans, +5.3%). But neither deal offered the
layout made for the question, and both builders scored their screens below 4 on some items, for reasons in the kit.

## 3. Findings

Fixed:

| # | Severity | Finding | Fix |
|---|---|---|---|
| S1 | High | Split map: a library opened this year stood level with the fastest growers | New things have a lane of their own, named "New"; the details say there was nothing before |
| S2 | High | The deal never offered the mosaic or the split map: the skill passed only the fixed option texts | The user's own words are passed too; "made of" and "items lead" bring the two layouts in as neighbors |
| S3 | High | Mosaic: only 7 libraries and a wide Other, on a question about libraries | 14 columns, then Other |
| S4 | Medium | Split map opened on one circle, painted like the largest zone; going back to it painted everything in that color | It opens on the top groups; the single circle stays only when nothing sits above the things |
| S5 | Medium | One outlier pressed all other circles into a row (four of seven data sets) | The growth scale closes up further out; the ticks keep their true values |
| S6 | Medium | With a ward lit, names of other circles lay on its circles | Those names go |
| S7 | Medium | Large circles had no name at 20 things | Up to 24 things are all named where there is room |
| S8 | Low | Mosaic: age bands stood by size | A view's `order: "name"` holds |
| S9 | Low | No hover shots of the split map; `--show` twice kept only the last; two rules on the first view disagreed | Fixed in the scripts and the skill |

Later (`decisions.md`): a rate's change reads like points; a KPI has no neutral tone; old images stay in the shots folder.

## 4. Images

`as-built.png`: Sonnet's screens, untouched. `after-fixes.png`: the same recipes on the fixed kit.
`splitmap-seven-data-sets.png`, `phone.png`.

## 5. Checked

typecheck, lint, lint:design, check:theme, test, check:showcase, build, check:package, sync-template --check: all pass.
Interactions of both layouts pass in headless Chromium. With the users' sentences the deal now puts the split map and
the mosaic first. The builders have not run again on the fixed kit. Not checked: a real iPhone, Safari, a screen reader,
Tableau's view.
