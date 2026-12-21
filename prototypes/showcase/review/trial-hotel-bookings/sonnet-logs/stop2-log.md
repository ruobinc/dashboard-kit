# Stop 2 log (showcase, hotel-bookings, timeline x editorial-paper)

## 1. Steps and results
1. Read SKILL.md, stop1 log/question, looks/editorial-paper.md, SHOWCASE.md, RUBRIC.md, CLAUDE.md. Dev server: curl -> 200.
2. recipe.ts: look already "editorial-paper"; added `layout: "timeline"`. Added top-level `whatIf: { with: ["bookings","roomNights","cancellations"] }` (first tried to look at types: whatIf is top-level, not inside `data`; my first python edit was a no-op, then fixed). Chose those three as counts of the same activity as revenue; cancelRate/rev-per-night then change only by mix.
3. Checks: check:showcase OK (no notes), typecheck OK, lint OK, lint:design OK (0 errors/warnings), check:theme OK, npm test 125/125 pass, build OK, check:package OK. No fixes needed to the four files beyond layout/whatIf.
4. `npm run shots -- --out qa-screenshots/showcase` -> 10 images (view-1 only; no per-view shots because timeline has no views). Opened all 10 plus looks/editorial-paper.timeline.png (opened the sample image; actually it displayed the support-desk-like "Store performance" content, i.e. a generic sample).
5. Scored; no fix rounds (see below). Wrote report.

## 2. Unclear / guessed
- SKILL.md 4: "Read only the chosen look's looks/<name>.md": did so. But SHOWCASE.md section 9 also says compare with gallery images; SKILL.md says only the sample image. I used the sample only.
- Order: SKILL.md 5.1 says run "every command in the Checks table"; build/check:package are in that table (I ran them) although SHOWCASE.md 9 says CLAUDE.md. Fine.
- whatIf: the skill says "when an assumption makes sense"; whether cancellations belongs in `with` is a judgment (I included it). Also the slider defaults to "Direct web", fine.
- The skill's `npm run shots` produced no per-view images in timeline mode; SKILL says "Open every image" - OK, but the stage views (calendar, treemap, beeswarm, dumbbell) were never visually verified at all, and stop1 log says they were chosen with hesitation. They remain unseen; if the user later picks stage they would need a check. Also the views are not shown in the timeline, so "what each view shows" in the report (SKILL section 6) had to be re-interpreted as what each panel shows.
- Rubric item 5 (transitions) has no scorable evidence in a timeline (no view switch); I scored n/a with reason, but SKILL says "every item 4 or higher": unclear whether n/a passes. I treated n/a as not failing.
- Rubric item 1 asks for "Stage slot at fixed size"; timeline's panel sizes at 1280 vs 1440 differ in chart width only; fine.
- Rubric: keyboard linking is not testable from screenshots; scored 4 without testing keyboard (honest note in report).
- Report: SKILL says "attach the screenshots"; I could only list paths. (An earlier draft garbled a sentence about ?lang; fixed.)
- check:showcase printed zero notes, so no notes to report. I could not tell whether it prints notes when there are none or this data simply had none.
- Whether to run fix rounds: the only <4 items come from kit text ("Goal pa…" truncation, half-empty panels), which the four files cannot change (skill forbids touching parts). Options inside the four files: none for the label (ComparePanel uses t.showcaseKit.goalPace, kit i18n files en.ts/ja.ts, not showcase.ts). Changing goal.total would be inventing. So zero rounds; reported as remaining.
- Sample image vs mine: sample shows Store performance with 6 series and ~6 movers; mine has 4 series so bars are shorter and panels emptier; not a defect.

## 3. Scores and observations
Scores: 1 Layout 4; 2 Color 4; 3 Spacing/type 3; 4 Info priority 4; 5 n/a; 6 Linking 4; 7 Honesty 4; 8 Compliance 3.
Evidence/observations per screenshot:
- view-1-1440.png: "Goal pa… ¥180,000,000" truncated in Compare panel; Movers panel only 4 rows, lower half empty; Channels panel lower third empty; x-axis runs to ¥30M while longest bars end near ¥17M (right third of plot empty; prior-period shadow of Kyoto Gion longest). Headline ¥124,550,600 not shortened (SHOWCASE.md 5 says from a million is shortened "¥12.7M"), whereas ja shows ￥1.2億: contradicts the doc text. Tab bar and period pill fine.
- view-1-ja-1440.png: Compare "目標ペース ￥1.8億" fits; headline ￥1.2億 with a wide-space gap after ￥; "1泊単価" fits. Hotel names stay English in ja (proper names), mixed with Japanese UI: acceptable but looks slightly odd.
- hover (en/ja): tooltip shows hotel, series, value, share ("34.9% of ¥17.0M"); sits over the neighboring bars but not over its mark. ja version "￥1,698万 のうち 34.9%".
- 1280x720 en/ja: all fits; ja tab "スタンダード" tight against neighbors; Goal pa… still cut.
- 1920 ja: panels keep width, chart grows; Movers panel emptier; nothing cut.
- filtered (Standard, Travel unchecked by shots script): totals 20.7+16.9+8.6=46.2M matches headline ¥46,202,800; Rev/night shows ±0.0% (fine); Compare panel replaces goal with "The goal shows with every tab and series" (honest). Movers show Kobe Harbor at rank 11 (outside top 10 list shown) - ok. Travel row shows "–" share, strikethrough.
- play-frames: bars grow day by day, headline rises, ranks reorder; frames at 4000ms and 4500ms identical (end reached ~4s). Frame text tiny, can only check broad behaviour.
- Honesty sanity: -30.8% vs goal = (124.55-180)/180 correct.
