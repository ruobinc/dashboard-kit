# Showcase run log: 出荷.csv (Dec 22, 2026)

## Times
| Time | Step |
|---|---|
| 09:09 | Read SKILL.md, set up project (`showcase/`), `npm ci` (Node 22.24.0, 0 vulnerabilities) |
| 09:10 | Four files written, dealt, all 8 checks passed, dev server on port 3302 |
| ~09:11-09:15 | Magnets shots (qa-screenshots + shots-magnets), images reviewed, probe of the shelf magnet |
| 09:17:23-09:19:50 | drop: check:showcase, typecheck, shots |
| 09:19:50-09:21:52 | guess: same |
| ~09:25-09:30 | Short farm names, drop and magnets re-shot, all 8 checks passed, server stopped |

## Request and answers
- Purpose: "Event or keynote" (given). Show: "Which items lead" + "How two of them compare", followed by the user's own words.
  Neither option really means "which are alike"; the user's words carried that.
- Language ja, currency JPY (column 出荷額, Japanese data). No goal in the data.

## Data
5,880 rows, months 2024-11 to 2026-10. Period: 12 months vs the 12 before. 14 farms, 4 areas, 5 crops, 4 buyer types.
青葉農園 has 9 months, all in the current period (new).
`年月` is YYYY-MM: I appended `-01` in `data/showcase.csv`. `profile` reports it as `text`, with no date grain.

## Deal output
| # | Layout | Look | Image |
|---|---|---|---|
| 1 | Particles (Recommended) | Obsidian Stage (dark) | looks/obsidian-stage.particles.png |
| 2 | Magnets | Tactile Pop | looks/tactile-pop.magnets.png |
| 3 | Face-off | Editorial Paper | looks/editorial-paper.faceoff.png |

Chosen: #2 magnets + tactile-pop (scripted user: magnets if dealt).

## Recipe choices
- measure 出荷額: the money the screen is about.
- series 品目 (5): the crop mix differs by area. 出荷先 (4) is nearly identical for every farm except 星野牧場 (飲食店 39% vs ~22%), so it was rejected; the cost is that this one trait is not on the screen.
- filter 地域 (4), filterOrder 平野, 里山, 高原, 島 (roughly low to high, then islands).
- ranking 農園 with detail 地域.
- KPIs: 出荷量kg; kg単価 (amount / kg); 規格外率 (off-grade kg / kg, good = down; assumes 規格外kg relates to 出荷量kg). The two ratios become magnets.
- Views (needed by the recipe, unused by magnets/drop/guess): month bars, farm treemap, farm beeswarm, buyer bubbles, crop bridge.
- look was already set to tactile-pop when I wrote recipe.ts, before the deal (the file needs some look; the docs say "leave look as it is", which is unclear when the file is written from scratch).
- Display names: en for every Japanese value. After review, ja short names 清流, 潮風, 雲海, 栗の木, because those four names did not fit their circle at 1280x720 (magnets). With them all 14 show at 1280 and 390x844. These are exhibitors' names: ask the user; delete `ja.values` to revert.

## Totals and KPIs
¥1,826,477,520 (shown ¥18.3億), +10.4%; 出荷量 314万kg, +10.6%; kg単価 ¥581, -0.1%; 規格外率 7.5%, "-1.2%" (relative; the change is -0.09 points).
Cross-checked with a separate Python sum of the CSV.
Not shown anywhere: without the new 青葉農園 the growth is +6.4%, not +10.4%.

## Checks
typecheck, lint, lint:design, check:theme, test (198 pass), check:showcase, build, check:package: all exit 0 (magnets, final).
check:showcase also passed with layout drop and guess (no notes). Final recipe: `layout: "magnets"`.

## Errors met
- No command failed. `ss` is not installed (only used to look at ports).
- My first probe looked for circle names as DOM text; they are drawn on a canvas.

## Unclear, wrong or missing in the documents and the kit
1. Magnets: a thing with no previous period (青葉農園) is placed with the non-growers. Only hover says 新規. Split map and drop give it its own place; SHOWCASE.md says nothing for magnets.
2. Drop tooltip: the dot is always navy (`Tooltip.tsx` uses `fill-ink` for `mark.tone`), whatever the ball's color. Navy is 平野's color here.
3. Magnets pull by rank: 山田農園's off-grade 15.9% against ~6% elsewhere does not stand out (documented, but it hides the clearest "character" in the data).
4. Magnets: only the four largest series get a magnet, so 根菜 (里山's distinctive crop) has none.
5. Circle names are dropped silently when they do not fit; check:showcase gives no note and SHOWCASE.md gives no length for farm names.
6. Drop 特徴 scene: bins are labelled with a crop only (根菜 for 里山 farms, whose largest crop is いちご, 38%; 根菜 15%). A visitor can read it as "root-vegetable farms".
7. Deal: "which farms are alike / each farm's character" is the magnets' own description, yet Particles (dots of money, not farms as things) is recommended, apparently on 展示会. The table gives the look's summary only, no summary of the layout, though SKILL.md says to show "layout, title and summary".
8. SKILL.md step 3.1 says to note the date grain `profile` reports; for YYYY-MM it reports none.
9. The percent KPI's change looks like points ("7.5% ▼-1.2%") but is relative.
10. RUBRIC.md has no layout-specific criteria for magnets, drop or guess. `shots` only shoots the three preset magnet arrangements, never a ratio or crop magnet taken from the shelf.
11. The port is fixed at 3000 in vite.config and all docs/links; another port needs `npx vite --port` plus `--url` for shots.
12. SKILL.md compares with "the chosen template's sample image"; SHOWCASE.md section 9 says `looks/<look>.png` (the stage).
13. check:showcase has no `--layout`, so checking another layout means editing recipe.ts, although dev and shots can override it.
14. en money is coarse in the guess answer ("Actual ¥0.7B" where ja shows ￥6.8億).

## Rubric (from stills; motion only from contact-sheet frames)
| Item | magnets | drop | guess |
|---|---|---|---|
| 1 Layout | 3 | 3 | 4 |
| 2 Color | 4 | 3 | 4 |
| 3 Spacing and type | 4 | 4 | 4 |
| 4 Information priority | 3 | 4 | 4 |
| 5 Transitions | 4 | 3 | 4 |
| 6 Linking | 4 | 4 | 4 |
| 7 Honesty | 3 | 4 | 4 |
| 8 Data App and language | 5 | 5 | 5 |
| Result | does not pass | does not pass | passes |

Weak in the images:
- magnets: phone held sideways shows few names (phone-3-ja: 4 of 14) under very large magnet halos; circles cover magnet halos; large empty bands in the one-magnet view; new farm looks like a non-grower; no visible answer to "what is special about this farm" without hovering.
- drop: balls fly over the headline in mid-transition; several balls unnamed on phones; navy tooltip dot; 特徴 scene mostly repeats the area scene.
- guess: clear and readable, but has no farms at all, so it does not answer the user's question; only one gridline value on the y axis; on a phone sideways the answer heading is tight under the headline text.

Rounds of fixes: one (short names). The other sub-4 items cannot be fixed from the four data files.
