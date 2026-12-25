# Stop AO: Excel and CSV as they are, data by week and by quarter (v0.3.0)

Stage 2 of the roadmap. The hand-over file that the plan also held is dropped: the owner does not hand the screen to customers (2026-12-25).

## 1. What changed

| Part | Before | Now |
|---|---|---|
| The user's file | A clean UTF-8 CSV only | `npm run import -- "<file>"` reads `.xlsx`, `.xlsm` and CSV of any program and writes `data/showcase.csv`; the user's file is only read |
| CSV faults | Shift_JIS came out garbled; `2024/1/5` and `1,200` were text | Read right, also `▲300`, `1,200円`, `令和7年4月`, 千円 |
| Excel as people make it | Not read | Titles, two-row headings, merged cells, subtotals, totals, months or quarters across the top, notes under the table |
| Time | Days and months | Also `periodWeeks` (4 to 26) and `periodQuarters` (4 to 8), against the same length before |
| Fonts of `starter/` in Tableau | Files, which Tableau blocks | A script (pull request 15) |
| Version | 0.2.0 | 0.3.0, so that installed copies update |

**The importer does not guess.** It says what it read, what it left out and what it changed, and compares the rows with the file's own total. What only the user
knows (the first month of the business year, day or month first, whether an empty cell repeats the one above) becomes an `ASK:` line, and the skill asks it together with its one question.

New dependencies: `read-excel-file` 9.3.32 and `fflate` 0.8.4, both MIT, used by the import script only and not part of the build (`THIRD_PARTY.md`).

## 2. Trial: Sonnet, from an Excel file it had never seen

An invented workbook (`make-trial-workbook.py`): a cover sheet, a two-row heading, three business years by quarter, merged regions and stores, subtotals, a grand total,
a remark, amounts in 千円, one line that starts late. One sentence from the user, who then answered two questions. Finished in about 9 minutes with split map and drop, no kit file changed, all checks passed.
The importer's rows add up to the grand total that the script put into the workbook (3,154,640 千円). Sonnet's own notes: `sonnet-notes.md`.

Found before the run, when the workbook was first imported:

| # | Severity | Finding | Result |
|---|---|---|---|
| O1 | Critical | Names merged down beside a two-row heading were lost, and the subtotals under them then counted as data: the figures were three times too high, without a warning | Fixed, with a test: the names are kept, and subtotals are found in columns without a name too |

Found by Sonnet:

| # | Severity | Finding | Result |
|---|---|---|---|
| O2 | High | The period ended in "January 2026": the start of the last quarter, not its end | Fixed in the import line and on the pick page |
| O3 | High | A line that starts in the middle of the data makes its store look as if it grew (+29.3%, without it +23.8%); no command said so | Fixed for tables with time across the top: a `Note:` names the rows and the periods. Later for lists of rows |
| O4 | Medium | With one number in the file it is not said what the KPIs should be | One sentence in `SHOWCASE.md` section 2 |
| O5 | Medium | Columns added by hand are lost when the import runs again | Said in `SHOWCASE.md` section 2 |
| O6 | Low | "I read `value` as the amount" means nothing to the user | `SKILL.md` step 4: name the sheet. The pick page still shows the column's name |
| O7 | Low | Split map: the growth axis ends at +20% below a circle at +29%; on a phone two of ten names are missing | Later: as before this stage |
| O8 | Low | `shots`: the pictures of a filter show none on split map and drop; the frames of the first change stand still when the screen opens on the inner step | Later: as before this stage |

The trial was not run a second time. After the fixes the same workbook was imported again and the pick page looked at (`trial-pick-page.jpg`).

## 3. Checks

All pass. `prototypes/showcase/`: typecheck, lint, lint:design, check:theme, test (376 of 376), check:showcase, build, check:package.
`starter/`: typecheck, lint, lint:design, check:theme, test (48 of 48), build, check:package. `node scripts/sync-template.mjs --check`: both templates match.

By hand: a weekly list (2,080 rows) and a quarterly table were taken from the Excel file to the screen; the dated layouts were looked at in Japanese and English at
1280 × 720 and 844 × 390. `reconcile` compares every layout with the rows for weeks (dated Monday and Sunday), quarters (first and last day) and quarters of monthly rows.

**Not checked:** Windows, real iPhone, Safari, the real Tableau, workbooks written by Excel itself (the test files come from openpyxl and from a small writer in the tests), `.xls` (refused with a message).

## 4. Images

`trial-splitmap.jpg`, `trial-drop.jpg` (Sonnet's screens, untouched), `trial-pick-page.jpg` (after the fix of O2), `quarters-stage.jpg`, `weeks-stage.jpg`, `weeks-strings.jpg` (invented data).
