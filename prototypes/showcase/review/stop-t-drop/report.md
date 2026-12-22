# Stop T — Drop, the eighth layout

The first of the eight ideas the owner adopted on 2026-12-22. `recipe.layout: "drop"`; in Japanese 「落ちる玉」.

## 1. What the viewer gets

- **Every thing is a ball** that falls into the bin it belongs to. Its area is its total; the heavy one pushes the light ones aside.
- **Sorted anew**: by region, by country, by growth against the total, by where a thing stands out. The same balls, other piles.
- **To grab**: hold a ball, push the pile, throw it. It flies home to its bin. One button shakes them all.
- Hover or tap shows a ball's values, or a bin's on its name; a name in the color key lights that group; arrow keys, a
  swipe beside the balls or play change the scene. A phone held either way.

## 2. The four questions (review/decisions.md)

1. What do I grab? Any ball. 2. How does it react? By weight. 3. What does that tell? The size of a thing, felt; the piles
compare the groups. 4. Unlike the others? The only layout with gravity.

## 3. How it is built

- **No new recipe entry.** `data/drop.ts` finds the fields with one value per thing. Growth and "Stands out" need only
  the measure and the series, so every data set has two scenes or more.
- `chart/dropEngine.ts` is plain numbers in fixed steps of 1/60 s; `chart/balls.ts` (bodies that push one another) is
  shared with the layouts to come. At rest no frame is asked for.
- `check:showcase` refuses fewer than 6 or more than 80 things and notes when no field groups them. The deal offers the layout for
  "playful", "sort", 体験, 仕分け, and beside the particles for a fair.

## 4. Fixed on the way

- **The first physics gained energy**: on a low screen balls shot up a thousand pixels. Now nothing leaves a collision faster than the
  fastest ball came in, a ball never lands inside a pile, and a pile that would pass the plot's top makes all balls a
  little smaller. Tried on 222 combinations of screen, number of balls and bins: none passes the top at rest.
- **"Main part" said nothing** where one series is the largest everywhere (clinics: all balls blue). It is now "Stands
  out": the series whose share in a thing is highest against its share in the total.
- Growth used fixed steps (10%); it now compares with the total's own change, so it splits any data.
- Countries folded into Other took most of the picture; up to 12 bins now stand side by side.

## 5. Checked

typecheck, lint, lint:design, check:theme, test (185), check:showcase, build, check:package: all pass. In headless
Chromium: about 60 fps while shaking 45 balls, at rest after about 4 s, no frames at rest; grab, throw, hover, tap, light a group,
arrow keys, play, resize, reduced motion (end state at once, nothing can be thrown). Seven other data sets with only the
layout's name set: `other-data.png`.

**Known:** while they fly, balls pass under the headline (faint there). With few things on a wide screen the pile is flat.
Piles of the same data lie a little differently after each throw; only the bin and the size mean something.

**Not checked:** a real iPhone, Safari, a screen reader, a fresh Sonnet run (after Magnets and Guess first).
