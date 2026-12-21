# Stop I — The Comparison Timeline layout

The showcase gets its second layout. A template is now a layout × a look: the user picks from three candidates that
can differ in both. The timeline plays the period: the ranking field races, the previous period runs behind it as
a shadow, and a panel names who climbed and who fell. Everything is kit code; a data set only sets
`layout: "timeline"` in its recipe.

## 1. The timeline (`data/timeline.ts`, `chart/layout.ts` `layoutRace`, `parts/Scrubber.tsx`, `parts/MoversPanel.tsx`)

| Part | What the viewer sees | Images |
|---|---|---|
| Race | The top 10 things of the ranking field as bars, the series stacked in each, rank and name on the left. The axis is fixed to the largest total any thing reaches in either period, so the bars grow as time plays | `timeline/view-1-*` |
| Play | The play button runs the period step by step (days, or months for monthly data) in about 4 s; at each step the bars glide to their new ranks and the names ride with them. Play again at the end restarts from "compare from". Reduced motion: the bars jump | `timeline/play-frames-1440.png` (nine frames, 500 ms apart), `interact/reduced-motion-*` |
| Scrubber | Two marks: "compare from" (hollow) and "up to" (filled). Dragging or the keyboard (Tab, arrows, Home/End) moves them and pauses play; the date on the right is "up to" | `interact/span-keyboard-en.png` (focus ring on "up to") |
| Shadow | A faint band behind each bar: the same thing's running total at the same point of the previous period. Hover on it: total now, change, "Same point last period: …" / 「前期の同じ時点：…」 | `interact/hover-ghost-*` |
| Movers | The right panel: the 4 biggest climbers and 4 biggest fallers between the two marks, with their rank now and the places moved. A row selects the thing (pin on the race, the rest dimmed). The arrow color follows `measure.good` (more tickets is bad news) | `interact/select-mover-ja.png`, `docs/gallery/support-desk-timeline.png` |
| KPIs and series | Up to the scrubber, against the previous period up to the same point ("vs the same point last period" / 「前期の同じ時点比」). At the end they equal the stage's numbers | `timeline/view-1-*` |
| Linking | Filter tabs and series checkboxes change the race, the movers and the KPIs together; clicking a bar segment selects the series (Stop G selection) | `timeline/filtered-*`, `interact/filtered-aurora-night-en.png`, `interact/select-bar-en.png` |

## 2. Picking a template (`scripts/deal-looks.mjs`, `scripts/look-images.mjs`)

- `npm run deal` now deals layout × look: layouts are ranked by keywords in the purpose and "show" text (growth,
  rank, race, over time… → timeline), spread across the three cards, always one dark look. The timeline is left out
  when the data has fewer than 6 things to rank.
- Every look has a timeline sample image, `looks/<look>.timeline.png` (8 new images); check:showcase rule 7
  requires it. The root README shows two of them.
- Deal sheets: `deal-race.png` ("店舗の売上の伸びと順位の変化を見せる" → Timeline/Tactile Pop, Stage/Editorial Paper,
  Timeline/Obsidian Stage), `deal-mix.png` (composition → Stage first), `deal-plain.png`.

## 3. Rules, numbers and docs

- **Number rules.** No measure-kind field is added: the kit already sums only flows (SHOWCASE.md section 2,
  `summingNotes`), so "total up to a date" and "the same point last period" are honest by construction. SHOWCASE.md
  section 6 says never to use the timeline for a stock. The Stop H "Later" (`canShare` needs an additive measure)
  is closed for the same reason.
- `recipeProblems`: layout must be known; a timeline needs a period of 6 or more days or months; recipes never name
  the internal form `race`. `dataProblems`: a timeline needs 6 or more things in the ranking field. Tests in
  `data/model.test.ts` and `data/timeline.test.ts`.
- Skill `showcase` step 4: three templates (layout + look), set `look` and `layout`, live link with `&layout=`.
  SHOWCASE.md section 6 is now "The layout and the look"; READMEs updated; dev override `?layout=stage|timeline`.
- `npm run shots` follows the recipe's layout (or `--layout`): for the timeline it shoots the one screen and play
  frames instead of view switches.
- Worked examples stay on the stage (their gallery shots show views). `docs/gallery/support-desk-timeline*.png`
  show the timeline on the support-desk example, the liveliest of the four (top-10 order changes on 27 of 28 days,
  movers up to 6 places). Retail moves only 1–2 places (Later in decisions.md).

## 4. Images (`images/`, 1440 × 900 unless named)

- `timeline/`: the shots script on the timeline (en, ja, 1280 × 720, 1920 × 1080, filtered, hover, play frames).
- `interact/`: selection from a bar and from the movers, the shadow hover (en, ja), keyboard on the scrubber, a dark
  look filtered to Asia with a series off, reduced motion while playing.
- `stage/`: the stage shots, unchanged layout, to show nothing regressed.
- `deal-*.png`: three deals with layouts. Sample images: `../../looks/*.timeline.png`.

## 5. Checks

| Command | Result |
|---|---|
| `npm run typecheck` | OK |
| `npm run lint` | OK |
| `npm run lint:design` | 0 errors, 0 warnings |
| `npm run check:theme` | OK (68 tokens) |
| `npm test` | 118 pass, 0 fail |
| `npm run check:showcase` | OK (rules 1–3, 5–9; 8 looks, each with both sample images) |
| `npm run build` / `check:package` | OK |
| `node scripts/sync-template.mjs --check` | template-showcase matches (153 files) |

No console errors in any shot run.

## 6. Known limits

- The timeline has no ranking search ("you are here"): the movers panel takes the right slot. A thing outside the
  top 10 can still be selected from the movers.
- When nothing changes rank in the span (Asia in the synthetic data), the movers panel says so and stays short.

## 7. Next (Stop J, planned)

What-if (an assumption slider; numbers recompute only as the recipe declares), compare-without-one, the 100-based
index and the goal gap (goal only from a data column or a number the user gives), on the timeline.
