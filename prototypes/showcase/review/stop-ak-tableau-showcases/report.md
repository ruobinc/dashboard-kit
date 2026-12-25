# Stop AK: showcases on four real data sets, tried under Tableau's limits

The owner asked for more showcases, tested, judged and published, and then for everything found to be improved together (2026-12-25).

## How it was judged

Four data sets of the owner's Tableau site, each with all 23 dealt layouts and the 8 looks in turn: 92 screens. They ran in a local imitation
of a Data App: a null-origin sandboxed frame, Tableau's CSP, no CORS headers, live queries answered by a fake Extensions API. The frame was
1440 × 660, and 1180 × 600 with the second tab, because Tableau's own bars take a share of the window. A script counted cut texts, buttons and
labels off the screen, scrolling and errors; every contact sheet was looked at.

| Data | Rows | Screen published | Layouts behind the buttons | Look |
| --- | --- | --- | --- | --- |
| Superstore (ja, sales, 12 months) | 5,450 | Superstore Sales Showcase | magnets, balloons, tablecloth | Tactile Pop |
| Life insurance, new policies (ja, 12 months) | 3,357 | Insurance New Policies Showcase | stage, hand of cards, knock-out | Precision Glass |
| Life insurance, claims paid (ja, less is better) | 1,421 | Insurance Claims Showcase | flow, dice, bead curtain | Obsidian Stage |
| eBikes (en, USD, 28 days) | 5,818 | eBikes Sales Showcase | scene deck, strings, face-off | Aurora Night |

All four are in the owner's Personal Space, first with v0.2.0, then again with the fixes below. The totals of each workbook's own data
source agree with the rows the screens were built on, before and after (`published.jpg`).

## Found and decided

| Finding | Weight | Decision |
| --- | --- | --- |
| Stage and timeline need 1280 × 720; in a lower frame the bottom bar (views, play, layout buttons) was cut off | High | Fixed: everything stays in sight down to 1024 × 560 |
| The bundled fonts never load in a Data App (CORS; data: URLs are blocked by the CSP) | High | Fixed: the Tableau build brings them as a script, `assets/fonts.js`, so nothing is requested. `check:package` holds it to that |
| Drop and magnets with English texts: the line on how to read them pushed the color key off the screen | High | Fixed: the line wraps, the key keeps its place |
| Data with no row on the first or last day of a period (Tableau's own Superstore) was refused | High | Fixed: up to three days are fine when the data has gaps as long inside; a note names them |
| `npm run pick` gave every layout 0.50 without a reason when the data did not fit | Medium | Fixed: it says what is wrong and stops |
| Filter tabs and changes such as "▲ +167.1%" broke into two lines | Medium | Fixed |
| Split map: the label at the end of the axis was cut at the left edge | Medium | Fixed |
| Hand of cards: the cards lay on the bottom bar in a low frame | Medium | Fixed: they lie a little higher |
| Trails: "same as 12 months ago" lay on the name of a circle | Medium | Mostly fixed: it goes to the freest of four places. With circles at both ends it can still touch a name (insurance, by age) |
| "0つ" and "10つ" in the reasons of the pick page | Low | Fixed |
| `npm run profile` read a column of numbers with blanks as text | Low | Fixed: the blanks are counted beside it |
| The full-width "￥" left a hole before large figures | Low | Fixed: "¥" of the same font as the digits |
| Turning town: names along the floor stand close with many things, and one can be left out | Low | Later |
| A count from a flag (contracts cancelled) cannot be a measure: the kit only sums | Low | Later |
| The imitation of Tableau is a throwaway script, not part of the kit | Low | Later: a command for it would find such faults before publishing |
| `starter/` ships its font as a file, so it has the same fault | High for starter | Owner's call: `starter/` is kept as it is |

`before-after.jpg` shows four of them; `after-small-superstore.jpg` all 23 layouts at 1180 × 600.

## After the fixes

- 184 of 184 screens (92 at each size): no scrolling, no cut text, nothing off the screen, no errors; both fonts loaded.
- In the four projects: `check:showcase` and `check:package` pass.
- Kit: typecheck, lint, lint:design, check:theme, check:showcase, build, check:package pass; 343 of 343 tests.

## Not checked

- The screens inside the real Tableau in the first round; see the last section.
- No Sonnet run this time: the screens were built with the kit's commands by the thread itself.
- The first workbook, "RuobinConnect Revenue Showcase", was brought up to date later the same day.

## Seen in the real Tableau (second round, 2026-12-25)

The owner sent four pictures of "RuobinConnect Revenue Showcase" (timeline, turning town twice, split map; about 1670 × 846). The fonts load and
the frame is filled as in the imitation, which shows the same picture at the same size.

| Finding | Decision |
| --- | --- |
| Turning town, at an angle: a name lay on a pillar that hangs below the floor ("オンライン") | Fixed: the name steps aside, or back a little when it only touches the pillar. Checked on 9 screens of five data sets; the 8 sample images of the layout are new |
| Turning town, piled up: the note on the thick line stood 8 px from the edge, the key of the other view 24 px. In the picture it is cut, but only by the crop | Fixed: both 24 px |
| Split map: "≤ −19.9%" close to the left edge | Leave: it stands 11 px inside; the picture is cropped by about as much |
