# Stop AI: Gemini's review of pull request 9

Gemini read the six new layouts at `0c15e0d` ("passes once fixed": 27 findings in the code, 5 on the screen) without running them. Each finding was
tried first, in a script or in the browser. 23 are fixed, 8 are not, 1 is for later. How flow and trails feel is as the owner settled it.

| # | Finding | Does it happen? | Decision |
| --- | --- | --- | --- |
| 1 | High: the dice's match, clear, within, partner and ends are not compared with the CSV | Yes | Fixed: worked out again from the rows in `reconcile.mjs` |
| 2 | High: town, curtain, cloth: words, leading part, standouts, pace and changes are not compared, and the way comes from the code under test | Yes | Fixed: all worked out again from the rows |
| 3 | High: +1000, +1, +1, +1 is called "common to all"; +2, +2, +1, −4 "common to most"; +10, +10, −19 "the work of one" | Yes, all three | Fixed: one that made more than half comes first, a common change must not be half taken back, of two alike neither is named |
| 4 | High: flow breaks on a very narrow frame | Not on the screen (windows down to 20 px were tried), the function alone does | Fixed in the function |
| 5 | High: a drag that the system or a second finger cancels still counts | Yes: dice and town went on to the next side, trails chose another circle and time | Fixed: all go back to where they were. A usual drag is unchanged |
| 6 | High: trails take the whole from the first field, which may have no rows | Not with the kit's own queries, the function alone does | Fixed |
| 7 | High: water divides by 0 open days, or counts days outside the period | No: without rows there is no total and no picture; the query holds this period only; `reconcile.mjs` counts the days in the same way | Declined |
| 8 | High: `npm run pick` names layouts that are no longer dealt, and does not ask by what the bridge is | Yes | Fixed |
| 9 | Medium: flow opens a bar that the viewer closed while it played | Yes | Fixed: it opens only what it closed |
| 10 | Medium: dice stand still when the tab changes while the box is held | They wait for the hand and roll on once it lets go | Declined: under a hand nothing moves by itself |
| 11 | Medium: trails set state while painting | Yes, only when the moment changes; no loop, no warning | Declined |
| 12 | Medium: the arrow keys of trails leave out only buttons and inputs | Yes; no such control stands on the screen today | Fixed, for the deck and the face-off too |
| 13 | Medium: differences are rounded to whole numbers | Yes, and so is every total on the screen (`numbers.ts`); without it the three figures would not add up as written | Declined |
| 14 | Medium: trails divide by 0 on a tiny frame | Only below 20 px or so | Fixed |
| 15 | Medium: the canvases stop the page from scrolling on a phone | No: the screen is as high as the window at 390 × 844, 390 × 660, 844 × 390 and 820 × 1180, there is nothing to scroll | Declined |
| 16 | Medium: amounts below zero drop out in silence | In this period they keep the layout out; in the period before they passed | Fixed: both periods |
| 17 | Medium: the pace is that of all things, also of those not shown, so the differences do not add up to 0 | Yes, on purpose: "all" means all | Kept, written down and tested with 20 things |
| 18 | Medium: dice leave out a thing for a property that is cut off later | No: only growth and the two ratios can be missing, and they are among the first four of the five kept | Declined |
| 19 | Medium: more of flow, trails and water is not compared | Yes | Fixed: two closed bars, the largest loss, growth, the words, the first day of a moment, peaks above the average, weekends. "Uneven" is only a score. The limit of 1e-6 stays: that side subtracts running totals |
| 20 | Medium: six rows of the layout table have two columns of four | Yes | Fixed |
| 21 | Medium: play leaves the first tab at once, so its demonstration comes last | Yes | Later: staying would leave the screen still for two seconds after the press, and it would change flow and trails |
| 22 | Medium: tests are missing | Yes | Fixed: `queries.test.ts`, 20 kinds of broken words and names, closed days, new and gone things, zeros, 30 things, the borders of the words |
| 23 | Low: curtain keeps room for the full sums only | Yes | Fixed |
| 24 | Low: balls vanish when the first column is closed | They run out at the end, because nothing comes in any more: that is what "without" means | Declined |
| 25 | Low: the ring of the chosen dot keeps its size while the dice roll | Yes | Fixed |
| 26 | Low: state set while rendering; a play button with one tab | React allows the first; with one tab play shows what the layout does | Declined |
| 27 | Low: a comment without two layouts, a line missing in a loop | The comment yes; the loop can not deal two of a kind | Comment fixed |
| 28 | High: "the pace of all" reads as that of everything | Yes | Fixed: "all in that color", and the note gives an example ("Coffee against the pace of all Coffee") |
| 29 | Medium: Japanese: the share stands loose beside the amount | Yes | Fixed |
| 30 | Medium: curtain does not say what the one pulled out came to, nor how to put it back | Yes | Fixed |
| 31 | Medium: trails: "totals" and what the drag does missing in English, the shortest period missing on the pick page | Yes | Fixed |
| 32 | Medium: town, curtain and cloth need different roles in the guide | Partly: the table named three questions | Fixed: the role stands first in each row, and the cloth's line on the pick page says "better or worse than the others" |

A change of words on the screen: "mostly the work of {name}" is now "the largest part is {name}", because 40% is not most.

Not checked: a real phone, Safari.
