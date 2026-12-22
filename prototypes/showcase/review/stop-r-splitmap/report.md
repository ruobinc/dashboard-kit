# Stop R — Split map, the seventh layout

The last of the five layouts the owner chose on 2026-12-21. `recipe.layout: "splitmap"`; in Japanese 「分裂マップ」.

## 1. What the viewer gets

- **Size against growth**: further right is larger, higher grew more. The area of a circle is its total.
- **Circles split**: regions fly apart into their countries, countries into their stores, and back. Every thing keeps the
  color of its region.
- **Touch**: hover or tap shows the values and the group above; a name in the color key lights one region in every level;
  swipe, arrow keys or play change the level.
- **A phone**, held either way.

## 2. How it is built

- **No new recipe entry.** `data/splitMap.ts` reads from the rows which fields nest and takes the longest chain, three
  levels at most. With fewer than three it opens on the whole.
- Every thing has one circle in every level; a group's things lie on one another. So nothing morphs by index.
- `check:showcase` refuses fewer than 4 or more than 80 things, and notes when nothing sits above the things.
- The deal offers it for words such as "outlier", "size and growth", 規模, 伸び率, ばらつき.

## 3. Honest numbers

- Tests hold, for all four examples: every level adds up to the same total, for this period and the one before.
- The horizontal scale is a square root and does not start at zero: groups of nearly the same size (support desk: 1,262 to
  1,310) stand far apart. The ticks give the values, the areas look equal, and the corners say "small" and "large"
  only from 1.5 times on.
- A thing without a period before stands on the upper edge; things under 0.5% of the total do not stretch the axis, and
  the edge then reads "≥".

## 4. Images

`levels.png` · `morph-frames-1440.png` · `looks.png` · `hover-1440.png` · `filtered-1440.png` (a lit region) · `phone.png`,
`phone-upright-ja.png` · five other data sets, with only the layout's name set: `other-data.png`, `other-data-phone.png`.

## 5. Checked

typecheck, lint, lint:design, check:theme, test, check:showcase, build, check:package, sync-template --check: all pass.
In headless Chromium: 61 fps during a split; hover, tap, swipe, key, play, stop, arrow keys, six quick steps in a row,
resize, reduced motion.

Fixed on the way: circles swelled over the headline while they parted (they now shrink first); overlapping dimmed circles
mixed their colors; names lay on the zero line; a corner word lay under a circle.

**Known:** circles of nearly the same size and change cover one another (Canada over Germany); the lower one has no name.
When one thing grew far more than all others (music, clinics), the rest lie in one row: true, but dense.

**Not checked:** a real iPhone, Safari, a screen reader, Tableau's view, a fresh Sonnet run (next).
