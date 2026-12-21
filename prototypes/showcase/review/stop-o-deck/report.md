# Stop O — Scene deck, the fifth layout

The third and last of the three layouts of `review/plan-layouts/`. `recipe.layout: "deck"`: the recipe's views as
full-screen scenes, each with one statement, one huge figure and a chart from edge to edge.

## 1. What the viewer gets

- **A scene**: a statement ("Largest: Kochi Park"), its figure in up to 208 px type, a line under it, the chart below.
  The filter tabs stay in sight; a name in the color key lights that series in every scene.
- **Between scenes**: the bars of the days join into one band per series, and the stores leave those bands. The first
  view rises from below when the screen opens. Filters still glide in 280 ms.
- **Stepping**: the scene bar, arrow keys, a sideways swipe, or play (one every 3.2 s; a press on the chart stops it).
- **A phone**, held either way.

## 2. How it is built

- **No new recipe entry**: the scenes are `views`, in the recipe's order.
- `data/deck.ts` picks the statement by the view's form (total, largest, median, change, net change), so nobody writes
  a sentence that the data may contradict. The words are templates in `en.ts` and `ja.ts`.
- `throughBands` and `riseIn` in `chart/morph.ts`: a day never turns into a store. The band in between is the true
  share of each series. Views of the same things (day bars and calendar, treemap and beeswarm) still move mark to mark.
  Dots and steps without a series sink into the floor and rise from it.
- The Stage and the Timeline keep their old switch. Their sample images, retaken in two looks, are identical.
- `layout.ts` gained an edge-to-edge mode for the existing forms; bubbles stand in a row when the area is wide and low.
- `chart/useSwipe.ts` and `parts/FilterTabs.tsx` are now shared.

## 3. Honest numbers

- "Largest" is never Other, and never a mark the filter hides.
- On a phone held sideways, dumbbells and bridges show the five largest rows and Other, because twelve names do not
  fit. Other can then be the longest row and squeeze the rest: a known weak spot.

## 4. Images

`motion`: `morph-frames-1440.png`, `entrance.png` · scenes: `view-*.png` · eight looks: `looks.png` · phone:
`phone.png`, `phone-upright-ja.png` · filter: `filtered-ja-1440.png` · support desk, web traffic and monthly HR with
only the layout's name set: `other-data.png`, `other-data-phone.png`.

## 5. Checked

typecheck, lint, lint:design, check:theme, test, check:showcase, build, check:package, sync-template --check: all pass.
In headless Chromium: 60 fps during a switch; hover, tap, swipe, key, filter, play, stop, arrow keys, six quick
switches in a row, reduced motion.

Found and fixed on the way: the entrance was cut off when the header took its place; a finger's details stayed over the
next scene; names overlapped on a low phone; two scenes about stores said the same thing.

**Not checked:** a real iPhone, Safari, a screen reader, Tableau's view, a fresh Sonnet run.

## 6. Stage end

The three layouts the owner picked are in the kit: five layouts × eight looks. Next, before the Gemini review of the
stage: a fresh Sonnet run on data it has not seen.
