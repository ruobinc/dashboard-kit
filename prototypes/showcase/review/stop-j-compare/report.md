# Stop J — Compare on the timeline: index, leave one out, goal, What-if

The timeline gets the four analysis lenses planned with it. They are all kit arithmetic in `data/timeline.ts`
(`Adjust`); a recipe only declares a goal (when there is one) and which fields move with the What-if. The right
column now holds the movers above a new Compare panel.

## 1. The four lenses

| Lens | What the viewer does and sees | Images (`images/interact/`, en and ja) |
|---|---|---|
| Index | The series panel's switch is Amount / Index ("100基準"). Each thing's bar becomes its running total over its own total at the same point last period × 100; every shadow ends at 100 ("■ Same point last period = 100"). The fastest growers lead, whatever their size; ranks, movers and the pin follow. A thing with nothing at that point last period has no base and leaves the race | `j-index-*`, `j-index-asia-*`, `j-index-aurora-night-en.png` |
| Leave one out | Click a bar: the store is selected (pin with its rank) and the Compare panel offers "Leave out Kochi Park". It leaves every sum, rank, mover and KPI; the chip "Without Kochi Park ×" brings it back. Here: without the leader, sales growth is +5.2% instead of +5.6% | `j-select-leader-*`, `j-without-*` |
| Goal | "Goal pace $1,550,000 ▼ −2.9%": the measure against the goal up to "up to". A goal number the user gave covers all tabs and series, so it shows only then ("The goal shows with every tab and series" otherwise). A goal column is exact everywhere and marks each bar at its goal to date (tested; the sample data has no goal column) | `j-select-leader-*`, `j-index-asia-*` |
| What if | "What if ● Sandwiches +20%": the series chip cycles the series, the slider lifts it by −50% to +50%. Bars grow, ranks and movers change, the KPIs and the goal gap follow (−2.9% → +1.1%); the previous period never moves. Transactions and units move with sales (the recipe declares them), so the average ticket changes only by mix. Clicking the figure resets it | `j-whatif-*`, `j-whatif-without-*` (with a store left out too) |

While a store is left out or an assumption is on, the KPI panel shows an "Adjusted" / 「調整中」 badge.

## 2. Number rules

- Everything stays a sum of flows (SHOWCASE.md section 2). The index divides two running sums of the same measure.
  Leave-one-out subtracts a thing's own sums. The What-if multiplies one series' current-period sums, with only the
  declared fields. A goal column is a summed flow too (`summingNotes` checks its name).
- `recipeProblems`: goal total above 0; a goal column must not be the measure; `whatIf.with` must name known fields
  that are in a KPI, never the measure.
- Tests: `data/timeline.test.ts` (index, leave one out, What-if with and without declared fields),
  `data/model.test.ts` (recipe rules; a goal column summed per thing and in the KPIs, also with one thing left out),
  `chart/layout.test.ts` (index buckets, goal marks).

## 3. Other changes

- In the race, clicking a bar or its shadow selects the thing, not the series. The rows are things, and that is the
  only way to pick a top thing to leave out. The series panel still lights a series.
- Movers: 3 climbers and 3 fallers (rows 36 px), so the Compare panel fits under them at 1280 × 720.
- Retail worked example: `goal: { total: 1_550_000 }`, `whatIf: { with: ["transactions", "units"] }`.
- SHOWCASE.md section 6 (Compare panel table, recipe rules) and section 3 (`goal` role); skill: set a goal only
  when the user mentions one, decide `whatIf` for a timeline; README parts list. Timeline sample images and the
  support-desk timeline gallery images retaken (they now show the Compare panel).

## 4. Images (`images/`, 1440 × 900 unless named)

- `interact/`: the four lenses in en and ja, two in Aurora Night (dark).
- `timeline/`: the shots script on the timeline (en, ja, 1280 × 720, 1920 × 1080, filtered, hover, play frames).
- `stage/`: the stage shots, to show nothing regressed (the share switch was refactored into a shared switch).
- Sample images: `../../looks/*.timeline.png`.

## 5. Checks

| Command | Result |
|---|---|
| `npm run typecheck` | OK |
| `npm run lint` | OK |
| `npm run lint:design` | 0 errors |
| `npm run check:theme` | OK (68 tokens) |
| `npm test` | 125 pass, 0 fail |
| `npm run check:showcase` | OK |
| `npm run build` / `check:package` | OK |
| `node scripts/sync-template.mjs --check` | template-showcase matches (155 files) |

No console errors in any shot run.

## 6. Known limits

- The index axis starts at 0 (honest lengths), so differences of a few points look small next to 100.
- Leave one out takes one thing at a time.
- The What-if lifts one series; it is a single assumption, not a model.

## Review (Gemini: Pass; Medium 2, Low 2 — fixed right after)

Gemini reviewed ac1501a: Pass, every rubric item 4 or 5 (Linking 4, Honesty 4; the rest 5).

| # | Finding | Fix |
|---|---|---|
| M1 | `whatIf.with` could name the goal column, so the goal would move with the assumption | `recipeProblems` errs: "a goal never moves with an assumption" (test added) |
| M2 | Index mode ranked things without a base last, so the pin counted them in "k of n"; a store left out under another tab, or a lifted series turned off, kept "Adjusted" and the chip | In index mode only things with a base have a rank (`timeline.ts`, test updated). A lens counts only while it changes something on screen: a store left out under another tab, or a lifted series that is off, adjusts nothing, so the badge and the chip go away, and they come back with the tab or the series (`ShowcaseApp.tsx`). Checked in the browser: Kochi Park left out, Europe tab: no badge and no chip; Asia tab: both back (`interact/j-without-other-tab-en.png`) |
| L1 | The report said +9.5% without the leader; that figure included the +20% assumption | Corrected to +5.2% (checked in the model: $1,434,867, +5.2%) |
| L2 | Index mode could show the index value on hover | Later (decisions.md): the tooltip keeps the amounts for now |

Checks after the fixes: typecheck, lint, lint:design, check:theme, test (125), check:showcase, build, check:package,
sync --check: all pass.
