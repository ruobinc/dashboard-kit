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

## Gemini's review of pull request 10 (4be3aae)

"Passes once fixed": 4 High, 5 Medium, 4 Low. Each was looked up or tried first. All 13 were taken up, one of them in part.

| Weight | Finding | What was done |
| --- | --- | --- |
| High | A demo without data: `showcase` and `setup-dashboard` both seemed right | A finished demo screen, with data or without, is `showcase`; the template alone only for an empty project |
| High | No step of `build-dashboard` said to read `smells.md` | A step before the scoring |
| High | Rules needed before the pick page stood only in `layouts/`; nothing said to change the recipe after reading a layout's page | Length of `filterLabel` and the three columns of flow are in SHOWCASE.md; the skill says to change the four files as the page asks |
| High | Guess: on replay the headline gave the total before the line was drawn (true, seen in the browser) | The headline waits for the line |
| Medium | `mode: "demo"` or `showcase`? | The line between them stands in the skill and in the interview |
| Medium | "Two stops" against the question before the start; conditional questions scattered | At most one question before the two stops; stop 1 lists currency and the unfinished month |
| Medium | Worst-case data was to be looked at before the dev server ran | Prepared in step 2, looked at in step 4; the fixture stays |
| Medium | One scene only: play stood still but said "playing" (true, seen in the browser) | Play ends after its round |
| Medium | A damaged `package.json` broke `check:showcase` off; text outside ASCII was hashed wrongly | Reported like any other finding; hashed as UTF-8; a test |
| Low | Base UI and lucide might be unknown | Unfounded: the starter's CLAUDE.md, DESIGN.md and `components.json` say it. One line added all the same |
| Low | `layouts/hops.md` leaned on another page | Stands on its own |
| Low | Water had a `round` in its key without use | Taken out |
| Low | Deleting `kit-files.json` turns rule 11 off without a word | In part: the message forbids it, and the success line names rule 11 when it ran. A deleted file cannot be told from an older project |

## Sonnet through `build-dashboard`, once

Five clinics, 1,170 rows it had not seen, Japanese, demo mode, from the interview to the completion report (its questions were answered in advance). Finished: all
seven checks pass, every item of the rubric 4 or higher by its own score. The four KPIs and the five rows of the table match a separate count from the CSV. It opened the
reference files at the steps that name them (`build-dashboard-clinic.png`, worst case `build-dashboard-clinic-worst.png`).

| What it reported | Decision |
| --- | --- |
| No way in the interview for "here is my CSV" | Fixed |
| Nothing said what becomes of the sales sample when the data has another shape | Fixed: an own loader next to it |
| The starter's empty screens stayed in the sidebar | Fixed: only the screens of the spec |
| KPIs in another unit; the period with closed weekdays; limits that nobody gave | Fixed |
| Where a table goes that is the main answer | Fixed |
| Hooks were not reviewed, the animation never looked at | Fixed: both are steps |
| The standards on motion speak against the count-up that DESIGN.md allows | Fixed: said which rules do not count |
| Worst case without more categories | Fixed |
| First lines of the Vercel file belong to a command | The file stays as it came; the step says where to start |
| The count-up showed -1,874 in its first frame | Open: it is in `starter/`, which this stage leaves as it is |
| Two comments in `starter/` point to places that are not there | Open, same reason |

These fixes were checked by reading and with the machine checks, not with a second run.
