# Stop AJ: safe to show (v0.2.0)

Stage 1 of the roadmap: no new features, no layout taken out; the known gaps of the 23 layouts closed. How flow, trails and dice feel is
as the owner settled it: inside a scene no time, speed or gesture changed.

## What changed

| Gap | Now |
| --- | --- |
| Play left the first scene before it had shown anything | On the layouts that show something in every scene (11 of the 23 dealt), play starts with the scene that stands there, from its beginning. In the browser: the scene stays, something moves within 0.35 s, and the next scene follows after the same time as before. The others (particles, deck, cards, dice, …) go on at once, because there the way between scenes is what plays |
| Monthly data whose last month is not over gave no warning | A note in `check:showcase` and `npm run pick` when the last month is still running, or lies more than 40% below every month before it |
| The keyboard's place was not to be seen on canvas layouts | One solution for all: the item that has the focus stands with its name and values above the bottom bar. A chosen tab shows its focus ring, too (`keyboard-place.png`) |
| SHOWCASE.md was read in full, 63% of it about layouts | SHOWCASE.md holds what everybody needs (57 KB → 28 KB); every layout has a page in `layouts/`, read only when chosen, and the command that writes the choice names the pages |
| Changes of kit code went unnoticed | Rule 11 of `check:showcase`: in a user's project every file but the data set must be as it came (`kit-files.json`, written by `sync-template.mjs`). Windows line ends and the project's name are no change |
| `npm run shots` left out the layouts behind buttons | Each gets a folder of its own |
| The sample's goal could stay in the recipe | An error; the skill says what to take out |

## Sonnet from start to end, twice, on data it had not seen

Aquariums (Japanese, daily, 9,300 rows) and laundry costs of care homes (English, months as `YYYY-MM`, the last one unfinished). Both
were finished with all checks passing, and neither changed a file of the kit. The unfinished month was noticed and left out. Both read the pages of
the chosen layouts only. What they reported:

| Finding | Decision |
| --- | --- |
| Split map: a store's name lay on the name of a corner | Fixed: the corner's name goes (`trial-laundry-splitmap-before.png`, `-fixed.png`) |
| Japanese amounts: "1.1億" now and before, beside "+5.2%" | Fixed: two decimals below 10億 (1.13億, 1.07億) |
| The unfinished month went out only after the pick page was made | Fixed: it goes out before, when it is certain |
| `npm run pick` names port 3000 on any port | Fixed: the text says so |
| Swapping a layout took away the answer to the first question, and nothing said to tell | Fixed in the skill |
| `layouts/splitmap.md` and the flow's row contradicted the kit | Fixed |
| A card of the pick page was still blank after 6 seconds | No fault: the pictures come one after another; the skill says how long to wait |
| "Rounder bars, bigger font" is refused without guidance | Later: belongs to the change requests in everyday words, which the owner keeps back |
| The Tableau build has no way to leave out an unfinished month | Later: a filter in the data source does it |

The fixes after the trials were checked by hand and with the tests, not with another Sonnet run.

## Not checked

A real iPhone, Safari and Windows: only the owner can. The page for it opens all layouts, notes errors and frames per second, and makes a text to
paste (`device-page-phone.png`). In Chromium, on the sizes of an iPhone 13 and of a 1366 × 768 screen, 23 of 23 came up without errors.

Owner's iPhone (iOS 18.7, upright), 2026-12-24: in Safari 23 of 23 came up and moved, no errors, nothing marked as odd, the slowest at 27 frames per
second (the page did not say which one). An earlier run inside the Claude app showed drop, magnets, knockout and balance at 1 to 11. In WebKitGTK the
same four ran at 49 to 60, and dropped to 0 when the test was scrolled out of view, so the page now keeps the test in front and measures a slow one
again.

Owner's Mac (Safari 27.3, 939 × 651), 2026-12-24: 23 of 23 came up and moved, no errors, nothing marked as odd; the slowest were drop 24, trail 26 and
dice 28. The likely reason is the page around them: Safari holds a frame from another site at 30 frames per second until someone touches it. In WebKitGTK
no layout went past 31 inside such a frame, while without it 14 of 23 did (faceoff 60, drop 40, dice 41). The kit's own work for one frame of these three
is about 1 ms (median, Chromium). Nothing was changed. How fast they are on that Mac without the limit was not measured.

Windows is still open.
