# Trial notes: /dashboard-kit:showcase with クラブ売上_2025年度.xlsx

## Result
- Measure total on screen (FY2025 = Apr 2025 to Mar 2026): JPY 1,130,287,000, +7.8% against FY2024. All 12 quarters in the file: JPY 3,154,640,000.
- Layouts: `splitmap` (opens first, on the store level) and `drop`, with switch buttons. Look: `editorial-paper`.
- Three messages to the user (`ask/question-1..3.md`): fiscal start month, pick (stop 1), completion report (stop 2).
- All eight checks passed (375 of 375 tests). check:showcase printed no notes.
- The dev server (port 4200) was stopped after the user's last reply, so the link in question-3 is dead. SKILL.md says to keep it running
  until the user is done; the trial rules said to stop it. Restart: `npm run dev -- --port 4200` in the project.

## Unclear, wrong or guessed
1. **Period end looks wrong.** `import` says "2023-04-01 to 2026-01-01", `pick` says "2025-04 to 2026-01", and the pick page shows
   "2025年4月 – 2026年1月". The data runs to March 2026: the last date is the start of the last quarter. A user can read this as
   two missing months.
2. The pick page shows the raw names "売上 = value" and "期間 = date". `value` and `date` are names `import` made up. SKILL.md's
   template "I read `<column>` as the amount" does not work well with them; I named the sheet instead.
3. **KPIs.** 2 or 3 are required and the file has one number. SHOWCASE.md section 2 allows part columns but not which parts to
   choose. I guessed region sales (`tokyo_sales`, `kanagawa_sales`, `osaka_sales`), which repeats the split map's region level.
4. **Hand-edited CSV is fragile.** Those columns are added to `data/showcase.csv` after `import`; running `import` again removes them.
   The skill gives no place or script for them.
5. **A new series value inside one store is not flagged.** 川崎店 has no ナイト rows before 2024-07 (475 rows, not 480). Its growth is
   +29.3% with ナイト and +23.8% without. Neither `import`, `profile` nor `check:showcase` said anything; I found it by counting.
6. **Morph frames mislead.** `morph-frames` labels the first splitmap row "Region → Store", but all three frames are the settled store
   level, because the screen opens on Store (the first view) and the script appears to assume Region. It looked like a missing
   animation. I sampled circle positions: the split does animate on a real switch.
7. **`filtered-*.png` show no filter** for splitmap and drop (they look unfiltered), so rubric item 6 cannot be scored from the
   shots. I clicked the color key with my own Playwright script.
8. SKILL.md step 3 ("what grew or shrank → a dumbbell") and SHOWCASE.md section 4 ask for care over views that splitmap and drop do
   not draw. The dumbbell, bridge and quarter bars are not on the finished screen; only the level names come from the views.
9. Split map: the growth axis labels stop at +20% while 川崎 stands at +29% (kit chart; not changed).
10. Split map on a phone held sideways: 品川 and 池袋, two of the four shrinking stores, have no names.
11. SKILL.md step 4 offers a screenshot when the user "cannot open the address"; I could not know that in advance, so I sent the link
    and the image path together.

## Commands that failed
- `ss -ltn` (port check): `ss: command not found`. My loop therefore printed 4200 without checking it. Vite then started on 4200
  and printed that address, so the port was in fact free.
- The first `npm run import` returned an `ASK:` (fiscal start month) and wrote no file. Expected behavior, not a failure.

## Kit files read
`skills/showcase/SKILL.md`; `skills/setup-dashboard/scripts/setup.mjs` (first 80 lines); `.claude-plugin/*.json`; `THIRD_PARTY.md`
(start). In the project copy: `SHOWCASE.md`, `CLAUDE.md`, `examples/hr-monthly/{recipe,showcase,fields}.ts`,
`src/showcase/{recipe,recipe.types}.ts`, `src/lib/data/fields.ts`, `src/i18n/messages/showcase.ts`, `src/dashboard.config.ts`,
a grep of `scripts/check-showcase.mjs`, `layouts/splitmap.md`, `layouts/drop.md`, `looks/editorial-paper.md`, `review/RUBRIC.md`,
`looks/editorial-paper.splitmap.png`, `looks/editorial-paper.drop.png`.
Not opened, although SHOWCASE.md section 9 mentions them for scoring: the `docs/gallery/` images.

## Rubric (splitmap, the layout that opens first; one round, no fixes needed)
| Item | Score | Evidence and limits |
|---|---|---|
| Layout fidelity | 4 | view-2-ja-1440: all 10 stores named; two pairs of circles overlap |
| Color | 4 | three region colors match the key; changes have arrows and signs |
| Spacing and type | 4 | nothing cut in en or ja at 1280/1440/1920; region level is mostly empty space |
| Information priority | 4 | total, then map; axis labels end below the top circle |
| Transitions | 4 | split verified by position sampling; reduced motion not checked |
| Linking | 4 | color key checked in both layouts; keyboard not checked |
| Honesty | 4 | total, region and store figures match the CSV; equal 4-quarter periods |
| Data App and language | 5 | all checks pass; en and ja present |

Drop images were all opened: names and numbers are correct, nothing cut off.

## Files changed
- The four data files: `data/showcase.csv`, `src/lib/data/fields.ts`, `src/showcase/recipe.ts`, `src/i18n/messages/showcase.ts`.
- `src/dashboard.config.ts`: `locale` and `currency` only, as SHOWCASE.md section 1 directs.
- No other kit file was edited (check:showcase rule 11 passes). `npm run pick`, `shots` and `build` wrote their own outputs.
- Outside the project: temporary scripts and probe images in /tmp. I also made an unneeded copy of the user's workbook in /tmp and
  deleted it.
- Nothing was committed.
