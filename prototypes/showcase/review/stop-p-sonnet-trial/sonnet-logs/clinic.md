# Trial log

## Step 1: reading the request

No question asked (the message gave both). My mapping:

- Purpose "院長会議" -> "Customer demo for executives" (closest of the four labels; none is an internal meeting).
- Show "クリニックどうしを比べて" -> "How two of them compare" ("Which items lead" was the other candidate).
- Language ja. The data holds no money, so currency was not asked (set to JPY, the ja default).
- No goal in the data or message.

## Stop 1: the three dealt templates

Question: which template? (grain: monthly)

1. Face-off x Editorial Paper (Recommended), light. `showcase/looks/editorial-paper.faceoff.png`
2. Stage x Tactile Pop, light. `showcase/looks/tactile-pop.png`
3. Timeline x Obsidian Stage, dark. `showcase/looks/obsidian-stage.timeline.png`

Live links used the dev server on port 3202: `http://localhost:3202/?look=<look>&layout=<layout>`.

User's answer: 「2者を比べる配置（face-off）で。できたら、同じデータで particles と deck も見たいです。」
Look: editorial-paper for all three layouts. The recipe is left on `faceoff`.

## Unclear points and what I guessed

1. 年月 is `YYYY-MM`. The profile reported it as text; SHOWCASE.md requires `YYYY-MM-DD`, SKILL.md says to copy the CSV.
   I appended `-01` in `data/showcase.csv`. The Tableau source needs a date field too.
2. Only one column can be summed (受診数), but the recipe needs 2-3 KPIs. The guide does not cover this.
   I added a column `65歳以上受診数` to `data/showcase.csv` (受診数 where 年齢層 is 65歳以上, else 0).
   The Tableau source will need the same calculated field.
3. 平均待ち時間分 is an average. The guide says to leave it out unless the CSV has its parts, so it is left out.
   This is inconsistent with point 2: a derived "total waiting minutes" column would allow a weighted average.
   Whether deriving columns is allowed is not said.
4. Filter: 区分 (初診/再診) or 年齢層. I took 区分, so that 年齢層 could be a view (face-off breakdown).
5. Particles: the guide asks for a `{ field }` view with 3-8 values. 年齢層 is one, but its scene did not appear:
   the five scenes were all, 区分, 診療科, クリニック (top 7 + Other), month. How the scenes are picked when
   there are more candidates is not clear. No recipe change was needed or made for particles or deck.
6. Tableau data source name and captions are unknown: set to `受診数` and the CSV names. To be confirmed.
7. Readings of clinic names for the English screen are guesses (東雲 Shinonome, 西ヶ丘 Nishigaoka,
   緑が丘 Midorigaoka, みなみ野 Minamino and the others). Please confirm.
8. SKILL.md assumes port 3000; I used 3202 and `shots -- --url`. It also says to keep the server running; the trial
   asked to stop it.
9. "At most two rounds" does not say whether it is per layout or in total. I used one round.

## Checks

- All eight commands passed for faceoff, particles and deck (164 tests, 0 failures).
- One note from `check:showcase`: en period text "Last 30 months vs previous 30" longer than about 27.
  Fix: "{months} months vs previous {months}".

## Fix round 1

The age view was a waffle. In the deck it left wide empty sides, and age is an ordered grouping.
Changed to `bars` with `order: "name"`, then re-ran the checks and shots for all three layouts.

## Looks wrong on screen, not fixable within the four files (or not fixed)

1. 駅前 grew +80.5% while the other 13 clinics moved between -0.9% and +0.8%. No view shows change per clinic;
   in face-off it appears only when 駅前 is picked. A `dumbbell` view by clinic (a sixth view) would show it for the
   11 largest. Not added.
2. Face-off opens on 中央 vs 北町, 12 months to 0: the "months won" row says little.
3. Face-off: switching the breakdown shows a frame with no bars (old bars gone, new ones grow from the spine).
4. Particles: in the clinic scene "その他" (7 clinics) is the biggest circle, larger than 中央.
5. Particles: mid-transition dots fly over the headline figure. Transitions take 1.05 s (rubric limit 0.9 s).
6. Deck: going to and from the change view, marks collapse to thin lines and regrow. Transitions take 1.33 s.
7. Deck on a phone held sideways: four small clinics have no name in the treemap.
8. 内科 and 眼科 are two close navy colors.
9. Japanese kit text counts clinics with 件 (「14件中1位」「14件のまんなか」); 院 would be right.
10. `view-2-ja-1920.png` of the deck has no clinic names: the shot is taken before the labels return.
    A later screenshot at 1920 shows all 14, so this is the shot script's timing.

Not tested: `prefers-reduced-motion`.
