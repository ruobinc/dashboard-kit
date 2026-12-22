# Stop Q — Mosaic, the sixth layout

The owner chose Mosaic and Split map on 2026-12-21, after trying both in the prototype. `recipe.layout: "mosaic"`.

## 1. What the viewer gets

- **One surface**: the total, cut into columns. Width is a column's share of the total, height a color's share of the
  column, so a color's area is its amount. A line under the headline says how to read it.
- **The cut changes, the total does not**: the columns level out to the overall mix, the seams vanish, new ones open.
- **Touch**: a tap widens a column and shows its value; a name in the color key puts that series on the baseline, where
  its columns can be compared; swipe, arrow keys or play change the cut.
- **A phone**, held either way.

## 2. How it is built

- **No new recipe entry.** The cuts are the `filter`, the `{ field }` views with few values, and the weekdays or months:
  the scenes of the particles, now shared code in `data/particles.ts`.
- `chart/mosaicLayout.ts` moves shares, not pixels: every frame is full, and a test holds the area of each color
  constant through the change of cut.
- `check:showcase` refuses a mosaic with fewer than two cuts, and notes when every column has nearly the same mix.
- The deal offers it for words such as "market share", "segment", 構成比, 偏り.

## 3. Honest numbers

- A widened column breaks "width = amount". It carries the word "widened" in the accent color, and another cut closes it.
- Weekdays appear only in periods of whole weeks.

## 4. Images

`scenes.png` · `morph-frames-1440.png` · `looks.png` · `widened-1440.png` · `filtered-1440.png` (a lit series) ·
`hover-view-2-1440.png` · `phone.png`, `phone-upright-ja.png` · five other data sets, with only the layout's name set:
`other-data.png`, `other-data-phone.png`.

## 5. Checked

typecheck, lint, lint:design, check:theme, test, check:showcase, build, check:package, sync-template --check: all pass.
In headless Chromium: 61 fps during a change of cut; hover, tap, swipe, key, play, stop, arrow keys, six quick steps in a
row, reduced motion.

Fixed on the way: a press during the entrance started it again; on an upright phone the headline's figure ran off the
screen (also in the particles layout).

**Not checked:** a real iPhone, Safari, a screen reader, Tableau's view, a fresh Sonnet run (planned with Split map).
