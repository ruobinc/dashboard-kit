# Stop C — Monthly data, and the fixes from the monthly HR walkthrough

Gemini walked a monthly HR CSV (date, department 9, job_level 5, office_country 14, hires, exits, headcount,
avg_tenure_years; no currency; Japanese UI) through the showcase path at b165a7d. The path finished, but the
engine was daily only and the guide never said so: a 30-day window over monthly dates caught one month or two,
so totals doubled or halved while `check:showcase` said OK. The owner chose to support monthly data. This stop
adds month periods, guards against summing averages and point-in-time counts, fixes every other finding, and adds
a fourth worked example, `hr-monthly`, on monthly data.

## What changed

**Monthly data**

- Recipe: `data.periodMonths` (3–12) instead of `data.periodDays` (7–31); exactly one of the two.
  `recipeProblems()` checks it, and that `{ date: "day" }` goes with days and `{ date: "month" }` with months.
- Month periods are whole calendar months (`monthPeriodsFrom`): the last n months up to the month of the latest
  date, against the n months before. A 28-day February or a 31-day month never holds two monthly dates or none.
- New date grouping `{ date: "month" }`: one bar per month of the period, "Jan" / "1月" on the axis, "Apr 2026" /
  "2026年4月" in the tooltip.
- Text: `period` and `deltaNote` use `{months}` with `periodMonths` (`{days}` with `periodDays`). Rule 8 fails
  when a locale names the wrong unit.
- Rule 10 now fails when the dates do not fit the period: fewer dates than half the days of a day period (the
  data is not daily), a month of a month period with no rows, a last month that is partial (daily data ending
  mid-month), and a weekday view on monthly data.
- `npm run profile` says whether the date column is daily or monthly and which period to use.

Replay of the walkthrough's failure on the new code (hr-monthly data with `periodDays: 30` and `{ date: "day" }`):

```
check:showcase found 1 problem(s):
- data/showcase.csv: only 1 date in the current 30 days: the data is not daily. For weekly or monthly dates use periodMonths and { date: "month" }
```

**Not summing what must not be summed**

- `SHOWCASE.md` section 2: the screen only sums, so only flows can be summed. Averages and rates only through
  their parts; counts at a point in time (headcount, balance, inventory) never as the measure or a `{ sum }` KPI,
  but allowed as a denominator (exits / headcount over 12 months = exits per person-month, named "/ mo").
- `summingNotes()` (rule 8 note): a summed field whose name looks like an average/rate/share anywhere, or like a
  point-in-time count as the measure or a `{ sum }` KPI. Word boundaries in camelCase and snake_case, so
  "operations" is not "open".

**The other findings**

| Finding | Severity | Done |
|---|---|---|
| Daily-only engine, not stated | Critical | Month periods (above); the guide states the grain; rule 10 catches a mismatch |
| No guard against stock measures and averages | Critical | Guide section 2 and `summingNotes()` |
| `{days}` forced in period texts | High | `{days}` or `{months}`, checked against the recipe (rule 8) |
| Duplicate key in `examples/web-traffic/showcase.ts` | High | Removed (`ja.values` kept "自然検索") |
| RUBRIC names retail things and prototype files | High | Rewritten in recipe terms (measure, series, filter tabs, ranking, views); no `review/stop-*` or decisions.md; Linking without a filter scores the checkboxes alone; Honesty names the grain and summing |
| "Show the images" in a terminal | High | `references/showcase.md`: give the gallery paths with a one-line description, or start the dev server in the background and give `?palette=` URLs |
| `order: "size"` for bars undocumented | Medium | `SHOWCASE.md` section 4: a row for unordered 9–15 values |
| Length notes skip titles | Medium | `title`, `measureTitle`, `seriesTitle`, `rankingTitle` and the period pill (with its number) are checked |
| No background-server or fallback for shots | Medium | `SHOWCASE.md` section 9 and `references/showcase.md`: dev server in the background, then stopped; built-in browser → agent-browser → ask the user |
| Japanese CSV values; filter keys when no filter | Medium | `SHOWCASE.md` section 7: give `en` names for Japanese values; keep `filterLabel` / `allFilter` |
| README silent on the showcase | Medium | Root `README.md` and `README.ja.md`: the template choice, the showcase path, maintainers' sync of both templates; project README lists `hr-monthly` |
| Rules 2/3/5/6 read recipe.ts strings as classes | Low | recipe.ts is read for color literals only |
| fields.ts key order stricter than documented | Low | Keys compared as sets |
| Rule comment order | Low | 8, 9, 10, then notes |

Also: `setup-dashboard`'s template table says "daily or monthly data"; `docs/dashboard-spec.md`'s period row
names days or months.

## The monthly example: `examples/hr-monthly`

Seeded synthetic HR data, 24 months (2025-01 to 2026-12, one row per month × office × department × level, dated
on the 1st), the walkthrough's columns plus `region` (APAC, Americas, EMEA; one per office). `npm run profile`:
`date: 2025-01-01 to 2026-12-01, monthly (one date per month, 24 months): use periodMonths`.

| Role | Choice | Why |
|---|---|---|
| Period | 12 months vs the 12 before | Monthly data |
| Measure | `hires` (count) | A flow; headcount is a stock |
| Series | `jobLevel` (5) | "Made of what?", 3–6 values |
| Filter | `region` (3) | Separate worlds, 2–4 values |
| Ranking | `department` | Every region has all 9; ranking offices left 3 rows under Americas (seen in a first shot) |
| KPIs | exits (good down), hire rate / mo = hires / headcount, exit rate / mo = exits / headcount (good down) | headcount only as a denominator |
| Views | month (bars), department (bars, by size), office (treemap, region on hover) | The intake rhythm; where hiring goes; which offices |
| Palette | coast | Shows the third palette on a new data set |

`avg_tenure_years` stays in the CSV and out of the recipe (an average with no parts). `check:showcase` on it:
OK, no notes.

## Screenshots

`hr-monthly/`: every view at 1440 (en), the first view at 1280 × 720 (en and ja), two views at 1920 (ja), the
second region tab with Executive unchecked, hover on each view, and the morph frames. Added to the gallery:
`docs/gallery/coast-hr-monthly-month.png`, `docs/gallery/coast-hr-monthly-department-ja.png`.

Regression: the retail screen at 1440 is pixel-identical to `docs/gallery/retail-day.png`; web-traffic and
support-desk pass rule 10 as before (web-traffic keeps its one fold note).

## Self-review (`review/RUBRIC.md`, hr-monthly)

| Item | Score | Evidence |
|---|---|---|
| 1. Layout fidelity | 4 | Every panel in its slot at 1280, 1440 and 1920 (`view-1-ja-1280x720`, `view-1-1440`, `view-2-ja-1920`); marks inside the plot; the period pill fits on one line (`12 months vs previous 12`) |
| 2. Color | 4 | Coast tokens only; five levels told apart with the legend and hover; navy and dark green are the closest pair but both carry legend and tooltip; ▲▼ with signs in positive/negative |
| 3. Spacing and type | 4 | Type steps only; nothing cut in en or ja ("マネージャー", "アジア太平洋" fit; `view-1-ja-1280x720`) |
| 4. Information priority | 4 | Hires and change read first; the month view shows the April and September intakes from shape alone; department bars largest first; no values on the chart; hover gives month with year, level, value and share (`hover-view-1-1440`) |
| 5. Transitions | 4 | Keyed marks move between month, department and office (`morph-frames-1440`); no blank frames |
| 6. Linking | 4 | Americas tab with Executive unchecked: chart, KPIs, level panel and department ranking all follow (`filtered-1440`); ranking full under the tab |
| 7. Honesty | 4 | Whole months on both sides; the headline, month bars, level panel and ranking sum to the same hires (`model.test.ts` monthly test, `examples.test.mjs` under every tab); rates named "/ mo"; headcount never a total |
| 8. Compliance | 4 | Every check passes (below); en and ja complete |

Every item 4 or higher.

## Checks (`prototypes/showcase`, retail active)

| Command | Result |
|---|---|
| typecheck · lint · lint:design · check:theme | pass |
| test | 62 / 62 pass (11 new: month periods, month buckets and totals, rule 10 date fits, period/grouping rules, summing notes, title and period length notes, period text units, recipe.ts strings) |
| check:showcase | OK (rule 10 skipped: retail has no CSV); with each example's CSV: web-traffic OK (1 fold note), support-desk OK, hr-monthly OK |
| build | pass, app.js 322.8 KB (gzip 107.3 KB) |
| check:package | pass, 385.9 KB |
| `node scripts/sync-template.mjs --check` | both templates match |

## Later (recorded in decisions.md)

- Weekly and quarterly dates.
- Showing a point-in-time count as itself (headcount at the period's end) instead of only as a denominator.
- Averages without parts (avg_tenure_years) shown as weighted averages.
- The year on the month axis when the period crosses a year (the tooltip has it).
- A length check for bar labels.

## Revision 1 (Gemini review: passed, Medium 1, Low 2)

| Finding | Severity | Decision | Done |
|---|---|---|---|
| Rule 10 misses a previous period the data covers only in part (18 months with `periodMonths: 12`; 45 days with `periodDays: 30`) | Medium | Fix | The data's first date is read with the latest one; rule 10 fails when it falls inside the previous period ("the data starts on …, inside the previous 12 months"). New test with 18 monthly rows |
| The not-daily error suggested `periodMonths` for weekly data | Low | Fix | "For monthly dates use periodMonths and { date: "month" }; weekly or quarterly dates do not fit" |
| `summingNotes()` skipped a stock as a ratio's numerator | Low | Fix | A point-in-time count as the numerator is noted (`headcount / hires`); as the denominator it stays allowed. Test added |

Checks after the revision: typecheck, lint, lint:design, check:theme pass; test 63 / 63; check:showcase OK
(retail; web-traffic, support-desk and hr-monthly with rule 10); build pass (app.js 323.3 KB); check:package pass
(386.3 KB); both templates match. Screens unchanged (the fixes are in checks and messages).
