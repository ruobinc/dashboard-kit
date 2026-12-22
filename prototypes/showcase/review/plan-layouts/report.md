# Plan: more layouts

A plan, not a build: no kit code changes here. It proposes layouts whose **arrangement itself** differs, picks three
to build first, and lists what must change in the kit. The owner decides after the review.

The images are drawn outside the kit with throwaway HTML, using the kit's synthetic retail rows (28 days against the
28 before, the same numbers as the Stage) and the real look tokens from `src/globals.css`. They show arrangement,
proportion and color, not motion or hover. The Japanese shots use the cloud machine's font, not Meiryo or Hiragino.

**Revision 2 (owner's direction, 2026-12-21).** The owner chose: be surprised by **motion** first; use the screen
**both** while talking and by touching it; move **half** way from today's screen (different at a glance, still
readable as a work screen). Sections 3 and 7 follow this and win over section 2 where they differ. The three layouts can be
tried in `prototype/index.html` (one file; open it in a browser); `images/motion-frames.png` shows moments of it.

**Revision 3 (after Gemini's review of revision 2).** Section 8 has the triage, the fixes and two more playable layouts,
Mosaic and Split map. It wins over sections 2, 3 and 7 where they differ.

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

- **Skeleton:** the scene title, one figure and its change against the previous period at the top left; the filter tabs
  at the top right, **always visible**; the scene rail under them; the chart owns the rest. Arrow keys, the wheel and
  the rail move between scenes.
- **Data:** scene 1 is the headline over the first view. Each further view is a scene. A scene's figure is fixed per
  form by kit code (dumbbell: the total change; treemap: the largest thing's share), never written by the AI.
- **What stays on the chart:** the first, last and weekly dates (or months), a one-line series key, the value ticks of a
  dumbbell and its "○ Previous ● Current" key. No other text.
- **Series:** no checkboxes. Clicking a name in the key lights that series in every scene.
- **Play:** the existing keyed morph carries the marks from scene to scene. Hover and selection stay as they are.
- **Bleed by form:**

| Form | Left and right | Bottom |
|---|---|---|
| Bars, treemap | To the edge | 36 px for the dates; a treemap to the edge |
| Dumbbell, bridge | Names in the left quarter; 12% free on the right | 48 px for the ticks |
| Beeswarm, bubbles, waffle, calendar | 64 px, so pins and names stay on screen | 48 px |

- **Cost:** lowest. It reuses `views`, `MainChart` and the morph.

### B. Face-off (`faceoff-1-stores.png`, `faceoff-2-regions.png`, `faceoff-3-dark.png`, `looks-faceoff.png`)

- **Skeleton:** two halves. Name with a chevron, total, and change "vs previous 28 days" in the outer corners; mirrored
  rows around a center spine; a strip of dots at the bottom, one per day or month, on the winner's side.
- **Color:** two colors only; the series colors rest here, as on the dumbbell. **Light looks:** the left half is the
  accent. **Dark looks:** the left half is the stage tinted with 24% accent, and the accent moves to its bars, so the
  screen stays dark.
- **Data:** one new recipe entry, `versus: { field }`. It opens on the top two values. The rows are the series; the
  switch adds the weekday (only with `periodDays` 7, 14, 21 or 28) and the recipe's views with 2–8 values that are not
  the `versus` field. With one choice there is no switch.
- **Checks:** `versus.field` is a known field, is not the date or the series, and has 2 or more values under every tab.
- **Play:** the two names are buttons that open the kit's search; a new opponent makes the bars glide to their new
  lengths and the dots cross the line.
- **Winning a day:** the larger value wins, or the smaller one when `measure.good` is `"down"`. Ties belong to neither
  side and are counted in the center ("1 tie"). The label follows the grain ("Days won", "Months won"). The dot spacing
  follows the half's width, so 31 dots fit at 1280.
- **Scale:** the split stays at 50:50 and both halves use one scale. A split placed by share would crush one side of a
  90:10 pair.
- **Cost:** medium. One new form (mirrored bars) and a picker.

### C. Particle field (`field-1-region.png`, `field-2-product.png`, `field-3-payment.png`, `looks-field.png`)

- **Skeleton:** the total at the top left, a series key and the dot's value at the top right, clusters across the
  middle, the grouping switch at the bottom. Only the name sits under a cluster; its total is on hover.
- **Data:** the series gives the dot colors. The groupings are the series, the filter and the `{ field }` views; past
  8 groups the smallest fold into Other. The filter is a grouping here, so there are no tabs. The dot's amount is a
  round number chosen so that the total makes 600–1,500 dots.
- **Inside a cluster:** the series lie in level bands, the largest at the bottom, in the same order in every cluster.
  (The first draft had rings, which made the outer series look larger.) Wedges are not used: they would be a pie.
- **Counting:** the series counts are rounded once (largest remainder) and never change. Each grouping splits those same
  dots, choosing the round-ups so that the group totals also come out right. On the retail rows, every group of the
  region, payment and country groupings is within one dot of its exact value, and no dot changes color. A group that
  would get fewer than 2 dots folds into Other.
- **Cost:** highest of the three: a canvas (a narrow exception in `check:showcase`) with its own hover, and keyboard
  access through the key and the grouping switch.

**Speed test (step 0, done in a browser).** A throwaway canvas page flies every dot through six regroupings of 850 ms.
Measured in headless Chromium on a 4-core cloud machine **without a graphics card**:

| Dots | Window | Average | Slowest 5% of frames | Drawing work per frame |
|---|---|---|---|---|
| 1,500 | 1440 × 900 | 60 fps | 16.7 ms | 0.5 ms |
| 1,500 | 1920 × 1080 | 60 fps | 16.7 ms | 0.5 ms |
| 1,500 | 1440 × 900 at 2× | 59 fps | 16.7 ms | 0.4 ms |
| 3,000 | 1440 × 900 at 2× | 48 fps | 33.4 ms | 0.8 ms |

So the limit stays at 1,500 dots. The test ran in a plain browser because the owner set Tableau aside (2026-12-20) and
the kit is a general web design kit. Tableau's own view is **not** tested; test it before anyone publishes this layout
there.

### D–F, in short

- **D. Spotlight wall** (`wall-1-rest.png`, `wall-2-focus.png`): useful and easy to understand, but it is a grid of
  cards, the arrangement people already know. On similar things (45 coffee shops) every tile looks the same.
- **E. Horizon** (`horizon-1.png`, `horizon-2-moved.png`): beautiful, and dragging the window is satisfying. Its
  question overlaps the Timeline's. The river's smoothing also needs a rule, because it no longer shows exact days.
- **F. Ledger** (`ledger-1.png`, `ledger-2-open.png`): the calmest, and strongest with Editorial Paper. It prints a
  figure on every row, which goes against "values on hover" and needs the owner's exception.

Left out: bento card grids and sidebar admin pages (the look of generated dashboards), maps (need place data), Sankey
(already "later"), long scrolling stories (the owner chose visuals and touch over storytelling).

## 3. Proposal: C, then B, then A (D–F are held)

The three differ most from today and from each other, and **all three fit almost any data set**, so a deal can always
show three different arrangements. D and F need many things to rank; E overlaps the Timeline. The order changed with
revision 2: motion leads, and the Particle field's motion is the strongest while its speed is already tested.

| Step | Builds | Why in this order |
|---|---|---|
| 1 | The layout mechanism (section 4), the scene bar (section 7) and the **Particle field** | It answers "surprised by motion" best |
| 2 | **Face-off** | One new form, on the same scene bar |
| 3 | **Scene deck** | It reuses the existing forms and morph; it needs the scene bar and has the least new to prove |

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
   they need one paragraph per layout. Item 6 (linking) says that the Scene deck lights a series instead of hiding it. New large figure sizes for the deck and Face-off go into `DESIGN.md`,
   with their length limits in en and ja (the longest whole figure is "￥99,999,999"; from 1億 the kit shortens it).
6. **What stays.** The looks, the data model, sums of flows only, the two motion speeds, hover, selection, both languages.

## 5. What the mock-ups already show

- All eight looks work on the Face-off, Scene deck and Particle field without a new color token (`looks-*.png`).
- At 1280 × 720 in Japanese the three hold together, with the longest whole figure and 28 dots on one side
  (`size-1280x720-ja.png`).
- The gain and loss colors fail on Face-off's accent half, so the mock-up uses the half's own text color with ▲▼ and a
  sign there.
- A glass control across Face-off's split is hard to read; it needs a solid background in that layout.

## 6. Review (Gemini, 2026-12-21, on 69de08e) and what was done

Verdict: A, B and C are the right three and clearly distinct; each needed changes first. D, E and F: not in this wave.

| Finding | Sorted | What was done |
|---|---|---|
| C1 Face-off turns dark looks half bright | Fix | Dark looks use a tinted dark half. Risograph's pink half stays: it is a light look and this is its character. A brightness check goes into `check:showcase` with the layout |
| C2 Particle field: no key; dot counts conflict between groupings | Fix | Key added. The conflict is solvable: section 2C has the method and the measured error (at most one dot) |
| H1 Scene deck hides the filter | Fix | Always visible, top right |
| H2 Speed test too late | Fix | Done now, in a browser instead of Tableau (section 2C) |
| H3 Period, axis and keys missing | Fix | Added to the deck and Face-off |
| H4 "Days won": ties, months, less-is-better, 31 days | Fix | Rules in section 2B; the spacing is in the mock-up |
| M1 Opponent picker invisible, switch hardcoded | Fix | Chevrons; the switch comes from the recipe |
| M2 Rings distort; totals printed | Fix | Bands instead of rings (not wedges: that is a pie); totals on hover |
| M3 Bleed rules and `versus` checks | Fix | Sections 2A and 2B |
| M4 Horizon's smoothing and window | Later | Applies only if Horizon is built |
| L1 Number of sample images | Skip | The deal can pick any pair, so each pair needs its image |
| L2 Japanese lengths | Fix | Shots added; limits go into `DESIGN.md` with each layout |

**Suggested new arrangements**

- **Size × growth quadrant** (instead of the Spotlight wall): **Later.** It answers "which one behaves differently?" better than
  a wall. It must first pass the thumbnail test, because a scatter in the middle of the Stage would be a chart, not a
  layout.
- **Variance bridge** (instead of the Ledger): **Skip as a layout.** Stop L already added the `bridge` view form, so it
  becomes a full-screen scene in the Scene deck without extra work.

## 7. Revision 2: motion, talking and touching

**Shared by all three: the scene bar.** Every layout has 3–5 named scenes. Play sends them one after another (3.2 s
each); touching the chart stops it at that point, and everything can be touched there. Arrow keys step through the
scenes; Face-off and the Scene deck also step with a sideways swipe. Nothing moves until the viewer asks, apart from one
entrance when the layout opens. With reduced motion, scenes change at once.

**What stays from a work screen ("half way"):** the total and its change against the previous period, the KPIs where there
is room, the filter, the series key, names, dates, and the exact value on hover or tap.

| Layout | Entrance | Between scenes | Under the finger |
|---|---|---|---|
| Particle field | Dots fly in from outside and form one ball | Every dot curves to its new group (1.05 s); the last scene stacks the same dots into days | Dragging pushes the dots aside and they spring back; a tap shows the value |
| Face-off | The halves slide in, bars shoot out, the day dots drop | Bars split and rejoin as weekdays or payments (0.9 s, a small overshoot) | Tapping a name opens the list; the new opponent makes the center line give way and settle at 50:50, and the day dots change sides |
| Scene deck | Blocks rise from below | Days fold into weekdays, fly out into stores, and gather into one dot per country (0.85 s) | A tap shows the value; the filter and the series key act in every scene |

**Changes to section 2**

- Scene deck: the last scene shows the change in percent per country from a center line, not the two totals. The small
  changes are easier to see. It is a new form if we keep it.
- Particle field: a "by day" scene, so it also answers a question about time.
- Particle field on small screens: a dot is worth twice as much, which halves their number.
- The entrance and the 1.05 s regrouping are outside today's motion rule (0.6–0.9 s). `DESIGN.md` needs a line for them.

**Checked:** 1440 × 900 and a phone held sideways (iPhone 15 emulation, 734 × 343) in every scene; upright phone in every
scene. Tap, drag, swipe, play and stop, the filter, the key and the opponent list work. 60 fps while regrouping 1,506 dots in headless
Chromium without a graphics card. **Not checked:** a real iPhone, Safari, a screen reader, monthly data.

## 8. Revision 3: Gemini's review of revision 2 (e64723f)

Verdict: the right three, in the right order; two transitions moved marks by their index, not by the data.

| Finding | Sorted | What was done or decided |
|---|---|---|
| Particle field: a passing mouse pushes the dots away, so they are hard to read | Fix | Only a press or a drag pushes |
| Scene deck, weekdays → stores: blocks fly to unrelated stores | Fix | The days first join into one band per product (a true sum), then each band splits into stores |
| Face-off, products → weekdays: a product seems to become a weekday | Fix | The old bars go back into the spine and new ones come out (0.62 s plus a short stagger). Changing the opponent still glides |
| Face-off: the scene bar is the wrong control | Fix | The breakdown is a switch at the top center; Play steps through the opponents |
| Face-off: ties; no scale | Fix | A tie is a neutral dot counted in the center (the sample has none, so it is not seen). Dollar ticks under the bars |
| Face-off: faint grid lines | Skip | The owner's rule is no background grid lines; ticks do the job |
| Scene deck, change scene: no scale, absolute size hidden | Fix | Percent ticks; the area of a dot is the current amount |
| Scene titles must not be free text | Fix | Fixed templates in en and ja filled by kit code, each with a length limit that `check:showcase` tests with the longest name |
| Step 1 is too big for one commit | Fix | First commit: skeleton per layout and the checks, with no visible change. Second: the Particle field |
| Safari, iOS and monthly data | Fix | Part of closing step 1. A real iPhone needs the owner |

### The five new ideas

| Idea | Sorted | Why |
|---|---|---|
| Mosaic: the same total re-cut along another field | **Adopt, playable** | A full-bleed surface unlike the others. It opens the chart type we put aside on 2026-12-20 (marimekko), now as a layout, because the re-cut is the point |
| Quadrant, here **Split map**: size across, growth up | **Adopt, playable** | Its motion is true: a region bursts into its countries, a country into its stores. It replaces the "Later" of section 6 |
| Pulse matrix: things × hours, rows reorder | **Later, first in line** | It needs data in which things have different rhythms. In the kit's samples every row has the same one, so a prototype would show nothing |
| Rank ribbon | Later | Close to the Timeline's race; 28 days give only four weekly steps. Look again with monthly data |
| Contribution ladder | Skip | The `bridge` form, the deck's change scene and the Timeline's leave-one-out already answer it |

### How many layouts

Gemini's answer to this question was not in the text we received, so this is our proposal. **Stop at eight**, the year's
goal: Stage and Timeline, then Particle field, Face-off, Scene deck, Mosaic, Split map, and one open place. More
variety after that comes from looks, which are values only and cannot be filled in wrongly.

A layout enters the kit only if (1) it passes the thumbnail test, (2) it needs at most one new recipe entry, and (3)
Sonnet fills it in correctly on two data sets that are not the retail sample. One that fails (3) twice is left out. The
AI never chooses among all eight: the deal offers three that fit the data.

### New layouts, as rules

| | Mosaic | Split map |
|---|---|---|
| Data | The series, and 2–4 fields with 2–8 values (the rest fold into Other) | A measure with a full previous period, and 2–3 nested fields (region ⊃ country ⊃ store) |
| Between scenes | Columns level out to the overall mix, are re-cut while level, then spread again: the area of a color never changes | Each circle flies out of its parent; circle areas add up to the same total in every scene |
| Under the finger | A tap widens a column; the key puts one series on the baseline, so it can be compared | A tap shows both periods; the key lights a region |
| Watch | A widened column breaks "width = amount" until it is tapped again; many narrow columns on an upright phone | Circles can cover each other (Germany covers Canada in the sample), names are dropped when they would collide; the horizontal axis does not start at zero |

**Checked for revision 3:** every scene of all five at 1440 × 900, 734 × 343 and 390 × 700 without a page error;
in iPhone 15 emulation (held sideways) tap, drag, swipe, play, the key, the filter, the opponent list and the layout list; 60 fps while regrouping the
dots in headless Chromium. Testing also showed that values vanished as soon as a finger was lifted; they now stay.
**Not checked:** a real iPhone, Safari, a screen reader, monthly data. No kit code changed, so the kit's checks were not run.
