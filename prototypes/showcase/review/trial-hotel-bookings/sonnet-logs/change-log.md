# Change log (stage x obsidian-stage + Japanese hotel names)

## Steps
1. Read SKILL.md (section 6: change requests after the report: make the change, rerun checks, show new screenshots; "set the layout or look they name"; deal again only if asked). Read stop1/stop2 notes, recipe.ts, showcase.ts, looks/obsidian-stage.md, SHOWCASE.md section 7 (values), CLAUDE.md, RUBRIC.md.
2. Interpreted "ステージの構成で暗い見た目（Obsidian Stage）" = layout stage + look obsidian-stage.
3. recipe.ts: look "editorial-paper" -> "obsidian-stage"; removed `layout: "timeline"` (stage is default). Kept `goal` and `whatIf` (timeline-only; harmless, checks pass).
4. showcase.ts: added 13 hotel names to `ja.values` (Tokyo Ginza->東京銀座, Tokyo Shinjuku->東京新宿, Kyoto Gion->京都祇園, Osaka Umeda->大阪梅田, Okinawa Naha->沖縄那覇, Yokohama Bay->横浜ベイ, Fukuoka Hakata->福岡博多, Nagoya Sakae->名古屋栄, Sapporo Odori->札幌大通, Kanazawa Castle->金沢城, Kobe Harbor->神戸港, Hiroshima Peace->広島平和, Sendai Station->仙台駅). en unchanged.
5. Checks (all pass): check:showcase OK (no notes), typecheck, lint, lint:design (0 err/0 warn), check:theme, npm test 125/125, build, check:package.
6. Dev server on 3000 was still up (200); HMR picked up changes. `npm run shots -- --out qa-screenshots/showcase-stage` -> 27 images. Old qa-screenshots/showcase untouched.
7. Opened all 27 images (some in batches, each viewed) + looks/obsidian-stage.png sample. Scored rubric: 4,4,3,4,4,4,4,4; no fix round (the only 3 comes from kit panels).
8. Wrote change-report.md, change-question.md.

## Unclear / contradictory / guessed
- Request wording: "ステージの構成" could mean layout stage; I guessed layout=stage + look=obsidian-stage. No ambiguity worth asking, but not explicit.
- Contradiction: SHOWCASE.md section 7 says leave proper names (stores, people) as they are in ja.values; the user explicitly asked for Japanese hotel names. I followed the user. The Japanese names for 'Yokohama Bay', 'Hiroshima Peace', 'Kanazawa Castle', 'Kobe Harbor', 'Sendai Station' are invented transliterations/translations (not real hotel brands); flagged to user.
- SHOWCASE.md says `ja.values` entries are for "every value the screen shows"; hotel names in 'detail' (region) were already there. Not clear whether names about 6 chars limit apply to ranking/treemap labels (only series are narrow); 福岡博多 etc. fit.
- SKILL.md section 6 says "show the new screenshots" and "run the checks again" but not whether to re-score with the rubric or re-open the sample; I did both. Also unclear whether goal/whatIf should be removed when leaving timeline; I kept them (check passes). SKILL says the goal "shows only in the timeline layout".
- Rubric item 5 is now scorable (morph-frames); in the first round it was n/a. Scored 4 from three frames per transition only; real timing/smoothness not measured.
- Rubric 'half-empty panel' wording makes item 3 a 3 again, independent of look. Cannot fix within four files (SKILL forbids parts changes).
- looks/obsidian-stage.png sample shows "Store performance" with 6 series, a different data set; comparison is only broad (layout, color, panel look match; mine has 4 series so panels are emptier).
- Stage views (calendar, treemap, beeswarm, dumbbell) were now seen for the first time; stop1 had chosen them blind.
- shots: no `play-frames`; instead morph-frames. Names differ between layouts.
- Did not test keyboard linking.

## What looked wrong/odd per screenshot (not fixed)
- view-1-1440 (en): headline "¥124,550,600" full, ja shows "￥1.2億" (inconsistent; SHOWCASE.md 5 text says shortened from a million). Channels panel lower third empty. Y axis to ¥8M while tallest bar ~¥7M: fine. Tooltip at hover covers neighbouring bars but not its own.
- view-1-ja-1440: "￥ 1.2億" has a wide gap after ￥ (full-width yen sign + figure style); axis labels "￥800万". Tab labels スタンダード/デラックス tight but fit. Hotel names now Japanese, region labels Japanese: consistent.
- view-1-ja-1280x720: x labels "12月20日" at right edge slightly past plot end (nearly touching the right panel); everything else fits. view-1-en-1280x720: "Dec 20" same, fits.
- view-1-ja-1920: chart grows, side panels keep width; panels half empty; fine.
- view-2 (calendar, en/ja/1920): ~80px empty band above the weekday header and ~100px empty below the grid; cells' top half empty because bars are bottom-aligned (all bars same scale). Weekday pattern (Fri/Sat high) readable. Hover tooltip covers the neighbouring cell (17) and partially 18, not the hovered cell 19.
- view-3 (treemap): the smallest hotel (Sendai Station, bottom of right column) has no label; Kobe Harbor/Hiroshima Peace labels small. Small slivers (travel agency) have no label (legend explains colours). ja names fit.
- view-4 (beeswarm): rows are channels, dots hotels; no hotel names on dots (hover only); Travel row dots overlap near ¥0–0.6M. Row label "旅行代理店" is OK.
- view-5 (dumbbell): Chugoku/Tohoku and Hokkaido dumbbells almost fully overlap (small change); legend text small. Kanto/Kansai in orange (loss) line; fine.
- hover shots: tooltips legible; hover-view-1 highlight outline on the bar is white; no tooltip covers its own mark.
- filtered (en/ja): totals consistent (20.7+16.9+8.6=46.2M); Rev/night shows ±0.0%; "Travel"/旅行代理店 shown struck through with "–" share. Rank list still shows 8 hotels.
- morph-frames: mid-transition frames show overlapping rectangles and ghost bars (expected for the morph); beeswarm -> region frame at 450ms shows almost empty stage (dots nearly invisible) for a moment.
