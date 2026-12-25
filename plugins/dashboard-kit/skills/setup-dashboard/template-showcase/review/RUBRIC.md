# Showcase rubric

Used to score the screenshots of a showcase screen (`npm run shots`), for any data set. Score each item from 1 to
5 and give the evidence: what you see, where (image name and area). Score what the images show, not what the
code intends. An item the screenshots cannot show is scored `n/a`, with the reason and what would show it.

The words below follow the recipe (`SHOWCASE.md`): the **measure** (the main number), the **series** (the colors
and the series panel's checkboxes), the **filter tabs** (the top bar, when the recipe has a filter), the
**ranking** (the right panel) and the **views** (the bottom switcher).

The scale for every item: **5** ready to show a customer · **4** right, with only small polish left ·
**3** one clear problem a viewer would notice · **2** several problems, or one that misleads ·
**1** the rule is not followed.

Look for problems in this order: honesty → layout → color → spacing and type → motion → polish. A score of 4 or 5
is not possible on an item with an honesty problem.

## Items

### 1. Layout fidelity

The skeleton decides placement; nothing else does.

- 4–5: every panel sits in its Stage slot at the slot's fixed size, at 1280, 1440 and 1920; chart marks stay
  inside the plot safe area; no panel covers a mark, a label or another panel; the bottom switcher and the top
  bar are centered on the stage.
- The particles layout has no panels: 4–5 when the headline, the key and the scene bar keep clear of the dots at
  every size, a phone held either way included, and every group's name is readable under it.
- The face-off has no panels: 4–5 when both names, totals and all row names read at a glance, the two halves tell
  apart at thumbnail size, and nothing covers the spine; 2 when a row name is cut or a bar hides a number.
- The mosaic has no panels: 4–5 when every column of 5% or more has its name, and the widths, not the names, say what is
  large; 2 when all columns look alike in every cut.
- The split map has no panels: 4–5 when the largest and the most changed circles have their names, no name lies on a line or
  another circle, and the level reads at thumbnail size; 2 when most circles lie on one another.
- The drop layout has no panels: 4–5 when every bin has its name, the large balls have theirs, and the piles stay clear of the headline at
  rest. Small balls without a name are right: their names show on hover.
- The magnets have no panels: 4–5 when every magnet and the large circles have their names and no circle covers a magnet's name. Small circles without
  a name are right.
- The guess has no panels: 4–5 when the frame to draw in is seen at once, the answer's sentence reads at a glance and nothing shows the total before.
- The zipper, the cards, the strings, the balloons, the droplets, the knock-out, the balance and the water have no panels: 4–5 when the thing to grab is seen at once, the headline says in words
  what is on the screen, and the names stand clear of the marks. Small drops without a name are right.
- The deck has no panels: 4–5 when the statement and its figure read from across a room, the figure never touches the
  filter tabs or the key, and the chart reaches both edges; 2 when two scenes say the same thing.
- 3 or lower: a panel moved, grew or shrank to fit its content; a mark or label under a panel; a gap that differs
  between slots; content scrolling inside the stage.

### 2. Color

- 4–5: only the chosen look's tokens; the series colors are told apart with the help of the legend and the
  hover detail; no muddy mixes (no transparency stacking of series colors, glass on panel backgrounds only);
  gains and losses in `positive` / `negative` with ▲▼ and a sign; text contrast meets the thresholds in
  `check:showcase`.
- 3 or lower: a color that is not a look token; two series a viewer confuses where no label helps; glass on
  anything but a panel background; color as the only cue.

### 3. Spacing and type

- 4–5: only the type steps (`caption`, `body`, `title`, `heading`, `figure`) and spacing steps (4, 8, 12, 16, 24,
  32); every panel's content on the panel padding; one gap between panels; tabular numerals in every figure;
  nothing cut off or wrapping badly in en or ja.
- 3 or lower: an odd size or gap; labels sticking out of a panel; a cramped or half-empty panel; Japanese text
  overflowing.

### 4. Information priority

Shape and color carry the message at first glance; exact numbers are one hover away.

- 4–5: the total and its change read first (top-left), then the main chart, then the ranking; each view's shape
  answers its question from the axes and legend alone (which bucket is biggest, which series leads); no value
  labels or explanations on the chart; hovering any mark shows its bucket, series, value and share without
  covering the mark; nothing decorative competes.
- 3 or lower: the eye lands on decoration or empty space; a view whose question cannot be answered from its
  shape, axes and legend; numbers or notes crowding the chart; a mark with no hover detail, or a tooltip that
  covers its mark or leaves the stage; a label colliding with another label or a mark.

### 5. Transitions

On the Timeline there is no view switch: score playing instead (the play frames). 4–5: the bars grow and
overtake smoothly step by step, the names ride with their bars, the play stops at "up to"; 3 or lower: bars that
jump or swap places in one frame, or names left behind. Never leave this item out.

- 4–5: switching views moves the same keyed marks to their new places and shapes in 0.6–0.9 s with no flash,
  jump or blank frame; labels leave before the move and return after it; with `prefers-reduced-motion: reduce`
  the new view shows at once; nothing moves on its own.
- The particles and the split map take about 1.1 s, the mosaic up to 1.3 s and the deck up to 1.4 s, because their marks go through a common state: that is their
  right time, not a fault. Dots may cross the headline on their way, and marks may shrink into the spine (face-off) or
  the floor (deck) and rise again.
- The balls of the drop layout fall and rest in about 4 s, the things of the magnets glide in about 1 s, the real line of the guess runs 1.9 s: that is
  their right time. The zipper opens in 2.6 s, balloons and droplets show what they do once and go back in about 6 s: right as well. Balls may cross the headline on their way; they are fainter there.
- 3 or lower: marks disappearing and reappearing instead of moving; a frame where marks overlap labels badly;
  motion longer than 0.9 s or looping.

### 6. Linking

- 4–5: the series checkboxes and the filter tabs change the main chart, the KPIs and the ranking together, at
  once; the active filter is visible in the controls; everything works from the keyboard. A recipe without a
  filter has no tabs: score the checkboxes alone, and say so in the evidence (no tabs is not a problem).
- Layouts without checkboxes: score what the layout has instead. Particles: the color key lights one series in every
  scene. Mosaic: the color key puts one series on the baseline in every cut. Split map: the color key lights one top group in every level. Drop and magnets: the color key lights one group; a moved magnet moves every thing. Guess: the answer changes the headline from the first half to the whole,
  and every scene keeps its own answer. Zipper, cards, strings, balloons, droplets, knock-out, balance, water: what is pulled, laid, knocked out or run together changes the headline at once, and the
  button brings it back or on. Face-off: a new opponent changes both totals, the bars and the wins together. Deck: the tabs change the
  statement, the figure and the chart together, and the color key lights a series.
- 3 or lower: a part that ignores a filter; a filter state that cannot be seen or undone.

### 7. Honesty

- 4–5: the same total in the KPI, the sum of the main chart, the series panel and the ranking shares (for the same
  filters); changes compare equal-length periods and say which, in the data's own grain (days for daily data, weeks,
  months or quarters for data with one date in each); only flows are summed (never an average or a count at a point in time, `SHOWCASE.md` section 2);
  values come from the data, never typed in.
- Magnets: with one magnet, the circle closest to it has the most of its property (hover to compare); a thing without a value is only an outline.
- Balloons: what stands at rest is what is; a tried value says "if". Strings: "alike" is never called a cause. Zipper: the headline names the day its total runs to.
- 3 or lower: any two numbers on screen that should agree and do not; a period text that names the wrong grain;
  a total built by summing averages or point-in-time counts.

### 8. Data App and language compliance

- 4–5: every check in `CLAUDE.md` and `check:showcase` passes; en and ja both fit; no inline strings, no external
  URLs, no synthetic data in the Tableau build.
- 3 or lower: any check failing or skipped; a screen text that exists in one locale only.

## Pass

A screen passes when every scored item is 4 or higher. Items under 4 are reported as remaining issues with what
would fix them; a 3 is never rounded up.
