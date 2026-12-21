# Plan: more layouts

A plan, not a build: no kit code changes here. It proposes layouts whose **arrangement itself** differs, picks three
to build first, and lists what must change in the kit. The owner decides after the review.

The images are drawn outside the kit with throwaway HTML, using the kit's synthetic retail rows (28 days against the
28 before, the same numbers as the Stage) and the real look tokens from `src/globals.css`. They show arrangement,
proportion and color. They do not prove motion, hover, Japanese text or performance.

## 1. The problem

The kit has two layouts, Stage and Timeline. Both put a KPI panel and a series panel on the left, one chart in the
middle, one panel column on the right and a control at the bottom. A user who is dealt three candidates sees three
recolorings of one screen. The owner said the looks on one layout feel too similar, and asked for more arrangements.

**Test for a new layout:** shrink it to a thumbnail in the same look as the others. If it can be mistaken for another
layout, it is not a new one. `images/overview.png` is that test: all eight in Precision Glass, on the same data.

## 2. Six candidates

| | Layout | Arrangement | The question it answers | Fits when |
|---|---|---|---|---|
| A | **Scene deck** | No panels. One full-screen scene at a time: a very large figure and one edge-to-edge chart; the next scene replaces it | "What are the three or four things to know?" | Always: the scenes are the recipe's own views |
| B | **Face-off** | The screen split into two solid halves, mirrored bars growing out from the center | "How do these two differ?" | Any filter or ranking field with 2 or more values |
| C | **Particle field** | No panels, no axes. The total becomes about 1,000 dots, each a fixed amount, that regroup | "What is the whole made of?" | Always for the series; other fields with 2–8 values |
| D | Spotlight wall | A 6 × 4 grid of small charts; a clicked one grows to 3 × 3 cells in place | "Which one behaves differently?" | The ranking field has 12 or more values |
| E | Horizon | Horizontal bands: a full-width river of both periods on top, open columns below that follow a dragged window | "What happened in this stretch?" | Daily data over 14 days or more |
| F | Ledger | Full-width rows with a small chart, the mix and the total; a row opens in place | "Give me the list, but alive" | The ranking field has 8 or more values |

### A. Scene deck (`deck-1-total.png`, `deck-2-change.png`)

- **Skeleton:** the scene title and one figure at the top left; the chart owns the rest, bleeding off the edges where
  its form allows; a dot rail at the right edge. Arrow keys, the wheel and the rail move between scenes.
- **Data:** scene 1 is the headline over the first view. Each further view is a scene. A scene's figure is fixed per
  form by kit code (dumbbell: the total change; treemap: the largest thing's share), never written by the AI.
- **Play:** the existing keyed morph carries the marks from scene to scene, so the bars of scene 1 become the next
  chart. Hover and selection stay as they are.
- **Cost:** lowest. It reuses `views`, `MainChart` and the morph. New: full-bleed plot rules per form and the scene
  figure.
- **Risk:** the filter tabs and series checkboxes have no home. Proposal: a slim filter pill that appears at the top on
  pointer move or focus, and no checkboxes (hover or click a color to light it).

### B. Face-off (`faceoff-1-stores.png`, `faceoff-2-regions.png`, `looks-faceoff.png`)

- **Skeleton:** the left half is the look's accent, the right half its stage. Name, total and change in the two outer
  corners; six mirrored rows around a center spine; a strip of dots at the bottom, one per day, on the winner's side.
- **Data:** one new recipe entry, `versus: { field }`. It opens on the top two values. Rows are the series, the
  weekday or the hour.
- **Play:** click a name to pick another opponent: the bars glide to the new lengths and the day dots cross the line.
- **Color:** two colors only, so the split reads from across a room. The series colors rest here, as on the dumbbell.
- **Cost:** medium. A new form (mirrored bars) and a picker; the numbers are the existing sums.
- **Risk:** the split stays at 50:50. A split placed by share looked tempting, but a 90:10 pair would crush one side.
  Both halves use one scale, and a tied day belongs to neither side. (The mock-up gives ties to the right side.)

### C. Particle field (`field-1-region.png`, `field-2-product.png`, `looks-field.png`)

- **Skeleton:** the total at the top left, the dot's value at the top right, clusters across the middle, the grouping
  switch at the bottom. Name and total sit under each cluster.
- **Data:** the series gives the dot colors. The groupings are the series, the filter and every `{ field }` view with
  2–8 values. The dot's amount is a round number chosen so that the total makes 600–1,500 dots.
- **Play:** the best of the six: one click and every dot flies to its new cluster, keeping its color.
- **Honesty:** dots are counts, so the cluster areas are proportional within a grouping. Dots per group are rounded by
  largest remainder so that every grouping holds the same number of dots.
- **Cost:** highest of the three. Up to 1,500 moving marks probably need a canvas: a new, narrow exception in
  `check:showcase` and a separate way to handle hover and the keyboard.
- **Risk:** performance inside Tableau is unknown. Start with a one-screen speed test; if it misses 60 frames a second
  on an ordinary laptop, lower the dot count before anything else.

### D–F, in short

- **D. Spotlight wall** (`wall-1-rest.png`, `wall-2-focus.png`): useful and easy to understand, but it is a grid of
  cards, the arrangement people already know. On similar things (45 coffee shops) every tile looks the same.
- **E. Horizon** (`horizon-1.png`, `horizon-2-moved.png`): beautiful, and dragging the window is satisfying. Its
  question overlaps the Timeline's. The river's smoothing also needs a rule, because it no longer shows exact days.
- **F. Ledger** (`ledger-1.png`, `ledger-2-open.png`): the calmest, and strongest with Editorial Paper. It prints a
  figure on every row, which goes against "values on hover" and needs the owner's exception.

Left out: bento card grids and sidebar admin pages (the look of generated dashboards), maps (need place data), Sankey
(already "later"), long scrolling stories (the owner chose visuals and touch over storytelling).

## 3. Proposal: A, then B, then C

These three differ most from today and from each other, and **all three fit almost any data set**, so a deal can always
show three different arrangements. D and F need many things to rank; E overlaps the Timeline.

| Step | Builds | Why in this order |
|---|---|---|
| 1 | The layout mechanism (section 4) and the **Scene deck** | It reuses the most, so it proves that a layout can have its own skeleton |
| 2 | **Face-off** | One new form, no new technology |
| 3 | The speed test, then the **Particle field** | The largest effect and the largest risk, on a mechanism that already works |

Each step ends like every Stop so far: images, a report, and a Sonnet trial on two data sets that are not the retail
sample, because every added layout is one more thing Sonnet can choose or fill in wrongly.

## 4. What changes in the kit

1. **One skeleton per layout.** `Stage.tsx` holds today's only skeleton and both layouts fill its slots. Each new
   layout gets its own file in `stage/`, with fixed places and sizes. Recipes still never place anything.
2. **Recipe.** `layout` gains the new names. Only Face-off adds an entry (`versus`). `views` keep their meaning.
3. **The deal.** Three candidates always show three different layouts as well as three looks, with exactly one dark
   look. Each layout declares when it fits (the last column of the table in section 2) and its keywords.
4. **Checks.** `check:showcase` allows positioning in the skeleton files in `stage/`, checks the fit rules, and requires a sample image per
   layout and look (8 more images per layout).
5. **Rubric and `SHOWCASE.md`.** Items 1 (layout fidelity) and 4 (information priority) describe the panel skeleton;
   they need one paragraph per layout. New large figure sizes for the deck and Face-off go into `DESIGN.md`.
6. **What stays.** The looks, the data model, sums of flows only, the two motion speeds, hover, selection, both languages.

## 5. What the mock-ups already show

- All eight looks work on the Face-off, Scene deck and Particle field without a new color token (`looks-*.png`).
- At 1280 × 720 all six hold together (`size-1280x720.png`). The Face-off's day dots come close to the count on the
  winner's side when one side wins nearly every day: the pitch must follow the width.
- The gain and loss colors fail on Face-off's accent half, so the mock-up uses the plain on-accent color with ▲▼ and a
  sign there.
- A glass control across Face-off's split is hard to read; it needs a solid background in that layout.

## 6. Questions for the review

1. Do A, B and C differ enough from Stage, Timeline and each other? Would you swap one for D, E or F?
2. Is the order right, or should the Particle field's speed test come first?
3. Is hiding the filter in the Scene deck acceptable, or does it cost too much of the linking (rubric item 6)?
4. Does Face-off lose too much by resting the series colors?
5. Is there a stronger arrangement that is missing here?
