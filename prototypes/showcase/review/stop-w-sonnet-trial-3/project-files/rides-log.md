# LOG (rides showcase trial)
- 09:09 UTC read SKILL.md, looked at rides.csv
- 09:09-09:10 setup (setup.mjs --template=showcase) + npm ci OK; profile: daily, 63 days, 20 stations, 4 districts, 4 rider types, 2 bike types.
- 09:10 recipe written; check:showcase OK first run, no notes.
- 09:10 deal (--purpose "Workshop or training", two --show values with the user's words, grain daily) printed:
  1. Timeline / Tactile Pop (Recommended), looks/tactile-pop.timeline.png
  2. Drop / Precision Glass, looks/precision-glass.drop.png
  3. Guess / Obsidian Stage, looks/obsidian-stage.guess.png
  Choice (as instructed for the user): Guess + Obsidian Stage (the guess layout was dealt, third).

## Times (UTC, 2026-12-22)
- 09:09 start; 09:10 recipe + deal; 09:10-09:12 guess checks and shots; 09:13-09:15 drop; 09:15-09:18 magnets; 09:19-09:22 manual magnet/drag tests, back to guess, all checks + guess shots again; then server stopped (own PIDs 16739/16760/16761).

## Choices and reasons
- Project in rides/showcase (skill step 2). Sample data not used.
- Purpose "Workshop or training"; --show passed twice (Change over time, Which items lead) with the user's words.
- Template: Guess / Obsidian Stage (guess was dealt, third; recommended was Timeline / Tactile Pop). No goal, no currency (no money); locale en.
- measure rides (count, up is good); period 28 days (default; second half 14 days hidden); series rider_type (4 values; bike_type has only 2);
  filter district (4; gives guess its scenes, though it leaves only 4-7 stations per tab, against SHOWCASE.md section 3 "ranking should stay full");
  ranking station, detail district.
- KPIs: minutes/rides (decimal), late_returns/rides (percent, down is good). Two, not three.
- Views (not shown by guess/drop/magnets): day, station treemap, spread beeswarm, rider-type bridge, calendar, bike waffle (2 values; table says 3-8).
- Recipe improvement after first images: ja KPI name "平均(分)" -> "利用分/回". No other recipe change can fix the weaknesses below (they are layout behaviour).
- Follow-up layouts set via recipe.layout (drop, magnets), look kept (obsidian-stage, not the sample images' precision-glass). Ends on layout "guess".

## Checks
- guess (start and end): typecheck, lint, lint:design (1 info), check:theme, test (198 pass), check:showcase, build, check:package: all pass.
- drop, magnets: check:showcase pass, no notes; shots run OK. Other checks were not rerun with those two layouts set (recipe-only change).

## Totals shown (last 28 days, Nov 2-29, vs previous 28)
- All: 97,881 (-3.2%), min/ride 20.06 (+0.4%), late returns 3.0% (-1.3%); first 14 days 51,984; second half actual 45.9K.
- Campus 19,819 (+4.7%), Center 39,662 (-4.1%), Harbor 23,728 (+3.3%), Hills 14,672 (-17.7%). (97,881 and 51,984 re-computed from the CSV: match.)

## Data findings (tell the user before the workshop)
- Nov 18-20: rides fall to about a third in every district; 3 rows missing on each of those days (157 instead of 160). Weather/outage or a broken export: unknown. It dominates the guess (nobody can guess it).
- Nov 28-29: Harbor roughly doubles. Stadium -39% vs previous 28 days. Lake View late returns 11% (others 1-3%).

## Rubric (honest)
| Item | guess | drop | magnets |
|---|---|---|---|
| Layout fidelity | 4 | 3 (flying balls cross the headline, leave the top of the screen) | 4 |
| Color | 4 | 4 | 4 |
| Spacing and type | 4 (odd ticks 0.5K/1K) | 3 (balls unnamed at 1280x720; most unnamed on an upright phone) | 3 (3 stations unnamed even at 1440; most on phones) |
| Information priority | 4 | 3 (Growth bins put Stadium -39% with Library -4%) | 2 (position does not say what the header claims) |
| Transitions | 4 (only still frames seen) | 3 (rubric: >0.9 s is 3; no exemption written for drop) | 3 (same) |
| Linking | 4 | 4 | 4 |
| Honesty | 4 | 4 | 2 |
| Compliance | 5 | 4 | 4 |
Result: guess passes; drop and magnets do NOT pass.

## Images: what is weak
- guess: no station anywhere on screen; verdict "A surprise" + error % is small, top right; KPI "Late returns -1.3%" reads like points (it is relative);
  "filtered-1440.png" is a half-drawn guess, not a filtered state; prefers-reduced-motion not checked.
- drop: the user cannot sort by hand (a thrown ball flies home: tested, shots-drop/extra-after-drag.png); sorting is by 3 buttons only.
- magnets: with only the Late returns magnet, Lake View (11%, 3.7x the next) is NOT the closest; Station Square (2.9%) is (shots-magnets/extra-late-only.png).
  Pull is by rank (19/19 vs 17/19) and large circles jam small ones. Growth view: Stadium (-39%) and City Hall (-5%) look the same.

## Documents / kit: unclear, wrong, missing
- SHOWCASE.md s6 magnets: "the more a thing has of it, the closer it is drawn": not reliable on screen (above). Also "by rank" is only said in the doc, not on screen.
- Deal/SKILL do not say that neither drop nor magnets lets the viewer sort by hand (drop: balls fly home); "play by hand and sort" reads as if it could.
- Deal did not offer magnets although the user asked to sort/play with stations; only Drop.
- SHOWCASE.md s3: "ranking should stay full under every tab (8 values), else rank another field": conflicts with stations-within-districts; check:showcase prints no note; unclear if it applies to layouts without a ranking panel.
- SKILL step 3 requires 3-6 views for layouts that never show them (guess, drop, magnets).
- RUBRIC.md: no notes for drop, magnets or guess in Layout/Linking; Transitions exempts particles/split map/mosaic/deck from 0.9 s but not drop/magnets (2.1 s) or guess (1.9 s).
- SHOWCASE.md s9 / shots.mjs header: guess writes waiting-*, answer and phone images, and "filtered" is a partial drawing; header lists neither for guess. Hover shots on guess hit the same day (the last drawn one) every time, so the guess-vs-actual hover is never shot.
- No way to shoot or check magnets placed from the shelf; the failure above is invisible to `npm run shots`.
- SKILL step 4 says run dev at localhost:3000 and deal prints 3000 links; no mention of another port (--port/--strictPort + shots --url worked).
- A KPI must be good="up" or "down": Min. per ride is neither, yet +0.4% is colored as good news.
- Nothing in profile or check:showcase flags the dip days or missing rows.

## Errors met
- No command failed. `ss` not installed (my own check). Other people's vite servers were running on this machine; untouched.
