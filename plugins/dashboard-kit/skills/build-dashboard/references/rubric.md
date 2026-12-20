# Rubric

Score each item from 1 to 5 by looking at the screenshots, next to the closest gallery examples. Give the evidence
for every score: what you see, where. **Pass: every item is 4 or higher.** Score what is on the screen, not what
the code intends.

The scale for every item: **5** as good as the gallery example · **4** right, with only small polish left ·
**3** one clear problem a viewer would notice · **2** several problems, or one that misleads · **1** the rule is
not followed.

Find problems in this order, as the `dashboard-design` skill's critique does: honesty (numbers that disagree,
misleading changes) → salience (where the eye lands) → hierarchy → text → component smells (its
`references/qa.md` smell list) → polish. A score of 4 or 5 is not possible on an item with an honesty problem.

## Items

### 1. Information priority

Does the eye land on the answer to the screen's question first?

- 4–5: KPIs → main chart → details; the most important number top-left; the answer readable in 3 seconds without
  hovering; nothing decorative competes. Cards in a row hold similar amounts of content.
- 3 or lower: the eye lands on a healthy number, a decoration or an empty area first; a card is half empty; the
  main chart is below the fold at 1440.

### 2. Spacing and alignment

- 4–5: one gap between cards, the same horizontally and vertically; every left edge (titles, y-axis labels, first
  table column) on the card padding; the same at 375, 1440 and 3440; no sideways scroll on a phone; content stops
  at the maximum width on ultra-wide screens.
- 3 or lower: a label sticks out past the title edge; uneven gaps; a narrow column floating in white space; text
  cut off or wrapping badly in either language.

### 3. Use of color

- 4–5: blue is the only accent; one emphasized series per chart in `chart-1`, the rest gray; gains and losses in
  `positive` / `negative` with ▲▼ and a sign; at most four series colors plus gray Other; both themes readable.
- 3 or lower: color without meaning; color as the only cue; two color sets mixed in one chart; a color that is not
  a DESIGN.md token.

### 4. Headlines and annotations

- 4–5: every chart title states the conclusion with its number, computed from the data and following the filter;
  the description says what is compared over which period; high, low, target and event labels sit clear of every
  line, dot and label, with no halo.
- 3 or lower: a title that only names the chart once data is loaded; a typed-in number; a label touching a line or
  another label; more than three kinds of annotation on a chart.

### 5. Linking

- 4–5: selecting a row (or legend item) filters the KPIs, charts and headline, and selecting it again clears it;
  the filter in effect shows as a clearable button; the hovered date shows in every time series; it works from the
  keyboard.
- 3 or lower: a chart that ignores the filter; a filter with no visible way to clear it; hover that does not sync.
- If the spec says the screen has nothing to link (for example, a single chart), score "n/a" and say why.

### 6. Showpiece (demo mode only)

- In demo mode, score this only after the motion review (quality-checks.md, step 3); without it, the item is
  not scored and the screen does not pass.
- 4–5: exactly one showpiece on the screen, the one the spec names; it plays once, never loops; later changes
  (filters) show at once; with `prefers-reduced-motion: reduce` the final values show at once.
- 3 or lower: two showpieces competing; motion in standard mode; motion that hides or delays the answer.
- In standard mode, score "n/a" and confirm that nothing moves on its own.

### 7. DESIGN.md compliance

- 4–5: nothing on the screen contradicts DESIGN.md: tokens only, chart types from the Chart Selection table,
  tabular numerals, `—` for missing values, states inside their own cards, no raw error text, sentence case, no
  serif or Mincho, Japanese letter spacing normal.
- 3 or lower: any rule broken. Name the DESIGN.md section for each.

## Rounds

- Round 0 is the first scoring. If every item is 4 or higher, it passes; stop.
- Otherwise fix the causes of every item under 4, take new screenshots, and score all items again (round 1).
  Repeat once more at most (round 2).
- After round 2, report every item still under 4 as a remaining issue, with what would fix it. Do not round a 3
  up, and do not call the screen passed.
