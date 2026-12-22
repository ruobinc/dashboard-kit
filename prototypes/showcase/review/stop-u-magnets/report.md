# Stop U — Magnets, the ninth layout

The second of the adopted ideas. `recipe.layout: "magnets"`; in Japanese 「磁石」.

## 1. What the viewer gets

- **Every magnet is a property**: growth, size, a ratio KPI, the share of a series. The more a thing has of it, the closer it lies.
- **To grab**: drag a magnet and its things follow; take more from the shelf at the bottom; put one back. A thing can be pulled
  away too: it returns.
- **Three starts**: growth alone; size against growth; the series against one another. In the retail sample the
  last one parts the regions by itself: Asian stores gather at the salads.
- Hover or tap shows a thing's values and a line to every magnet, as strong as its pull. A phone held either way.
- The magnets are buttons for the keyboard: Enter places or removes, the arrow keys move.

## 2. The four questions (review/decisions.md)

1. What do I grab? A property. 2. How does it react? The things that have it come. 3. What does that tell? Which things are alike, and in
what. 4. Unlike the others? The viewer makes the axes.

## 3. How it is built

- **No new recipe entry.** `data/magnets.ts` reads the properties from the measure, the series and the `divide` KPIs; one that is the
  same for all is left out. `data/things.ts` (the things, groups, colors) and `chart/useBalls.ts` (canvas, hand) are shared with Drop.
- The pull goes by **rank**, so one far-out thing does not leave the others with none.
- `check:showcase` refuses fewer than 8 or more than 150 things and notes fewer than 4 properties. The deal offers it for
  "similar", "profile", 似た, 傾向.

## 4. Fixed on the way

- **The picture told untruths**: after a magnet crossed the screen, weak things stuck to it because strong ones could not get past them. Now
  things slip past one another while they travel and push only on arrival. Of all pairs that clearly differ, the stronger one lies closer
  in 81–100% of them (it was as low as 16%), over nine sizes of screen and crowd; a test holds 85% for the usual one.
- One magnet left half the screen empty: what has none of it now goes to the other side.
- Crowds pressed into one another in the middle: a thing that is stopped no longer pulls.

## 5. Checked

typecheck, lint, lint:design, check:theme, test (193), check:showcase, build, check:package: all pass. In headless
Chromium: 60 fps while dragging 45 things, at rest after 3 to 6 s, no frames at rest; drag, shelf, tap, hover, light a group,
keyboard, reset, play, reduced motion. Seven other data sets with only the layout's name set: `other-data.png`.

**Known:** in a dense crowd a thing can lie a little further than its rank says; the values on touch are exact. With two magnets a thing
strong in both and one weak in both lie in the middle alike: the lines tell them apart.

**Not checked:** a real iPhone, Safari, a screen reader, a fresh Sonnet run (after Guess first).
