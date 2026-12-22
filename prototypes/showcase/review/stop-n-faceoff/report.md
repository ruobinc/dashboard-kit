# Stop N — Face-off, the fourth layout

The second of the three layouts of `review/plan-layouts/`. `recipe.layout: "faceoff"`: the screen in two halves, any
two things of one field against each other.

## 1. What the viewer gets

- **Two halves**: name, total and change on top; mirrored bars from a center spine, on one shared scale; a dot per day
  (or month) on the side that won it, with the two counts.
- **Opponents**: a tap on a name opens a searchable list; the arrow keys or a sideways swipe meet the next one by size;
  play shows one every 3.2 s and a press stops it. The bars glide, the side that is ahead pushes the center line, the
  line settles back in the middle and the dots change sides.
- **Breakdowns** (three at most): the series, the weekday, and `{ field }` views. The bars close into the spine before
  the new ones open, so a product never turns into a weekday.
- **Details** on a hover or tap of a row or a dot: both values, each one's share of its own total, the difference.
- **A phone**, held either way: upright, the switch moves to the bottom and the dots take up to three lines.

## 2. How it is built

- `stage/SplitStage.tsx`, `stage/usePlot.ts` (taken out of WideStage, now shared), `data/versus.ts` (numbers),
  `chart/faceoffLayout.ts` (geometry and moves, tested), `chart/FaceoffChart.tsx`, five small parts.
- **Recipe**: one optional entry, `versus: { field }`; without it the ranking field meets. Retail sets `country`.
- **Colors**: four derived tokens, one rule for all looks: a light look's left half is its accent; a dark look's is
  its stage with 24% accent, so the room stays dark. `check:showcase` measures text and bars on both halves for
  every look, and fails when a new dark look is missing from the rule.
- The deal: "How two of them compare" puts the Face-off first. In the skill this option replaces "Let Claude decide
  from the data".

## 3. Honest numbers

- One scale for both halves. The screen opens on the largest two neighbors that make a contest (the loser wins at
  least a fifth of the days), else on the two largest: Japan against Brazil would open at 28 to 0.
- A tie has no dot and is counted in the middle; a day neither side has is not played. With `good: "down"`, less wins.
- A field is a breakdown only when both sides can share its values; stores of two countries are left out.
- Test on all four data sets: every breakdown and the days add up to each thing's total.

## 4. Images

`motion`: `morph-frames-1440.png` · breakdowns: `view-*.png` · hover, next opponent, list: `hover-view-*.png`,
`filtered-ja-1440.png`, `act-pick.png` · eight looks: `looks.png` · phone: `phone.png`, `phone-upright-ja.png` ·
support desk, web traffic and monthly HR with only the layout's name set: `other-data.png`, `other-data-phone.png`.

## 5. Checked

typecheck, lint, lint:design, check:theme, test, check:showcase, build, check:package, sync-template --check: all pass.
In headless Chromium: 60 fps while an opponent changes; hover, tap, swipe, list, swap, play, stop, arrow keys, reduced
motion.

Found and fixed on the way: the label "Days won · 2 tied" covered the first dots; the larger side pushed the line even
when less is better.

**Not checked:** a real iPhone, Safari, a screen reader, Tableau's view. No fresh Sonnet run was made: the three other
data sets run on recipes Sonnet wrote in earlier stops, without `versus`. Whether Sonnet sets `versus` well on new data
is open; a run is planned after the Scene deck, for all three new layouts at once.
