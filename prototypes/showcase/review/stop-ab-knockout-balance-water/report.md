# Stop AB: Knock-out, Balance, Water (2026-12-22)

Three layouts the owner had chosen as playable ideas, built in the kit in the order of Gemini's review. Images: `knockout.png`, `balance.png`,
`water.png` (desktop left, phone sideways and upright right); every look has a sample in `looks/<look>.<layout>.png`.

| Layout | What you grab | What the answer tells |
| --- | --- | --- |
| Knock-out | A block; a sideways swipe takes that part out of every tower | What the total is without it, who climbs and who falls |
| Balance | Any things, onto either pan | Which side comes to more and by how much; the button finds the few that weigh the same |
| Water | The surface | How many days or things stay above it, which kind, and their share |

Gemini's points on the ideas, taken in: where a weight lies on its pan changes nothing, and one rule turns every pair of sums into an angle; peaks are never joined by a line;
the towers show the 12 largest of many things, and a measure below zero rules all three out.

## Tried

- **By Sonnet on two made-up files it had not seen** (job applications of 13 jobs, daily, Japanese; visits to 11 museums, 24 months, English), from the entry. All six screens
  were built without a change to the kit's code and passed every check. Every number compared with the file agreed (sums on the pans, totals with and without a part, places,
  average, count and share).
- **By six fresh Sonnet viewers** who were told nothing, three before the fixes and three between the first and the second round of fixes. The second round has not been shown to a new viewer.

| Score (1–5), first → second viewer | Clear at rest | Knew what to grab | Told me about the data | Fun |
| --- | --- | --- | --- | --- |
| Knock-out | 3 → 3 | 3 → 4 | 4 → 4 | 4 → 4 |
| Balance | 4 → 4 | 4 → 3 | 4 → 3 | 4 → 4 |
| Water | 4 → 4 | 5 → 5 | 4 → 3 | 4 → 4 |

## Found

| Finding | Severity | Decision |
| --- | --- | --- |
| Knock-out: the card gave shares of the tower with the part that was out | High | Fixed: the share is of what is left; both totals are named |
| Knock-out: choosing a tab knocked a part out, unasked | High | Fixed: it shows by itself only when the screen opens and while it plays |
| Balance: "find what weighs the same" replaced a near match by a worse one | High | Fixed: it never gives a worse one, says "the closest there is to …", and prefers pairs within 5% |
| Water: a wave, or the handle, hid tips just above the level, so the count could not be checked by eye | High | Fixed: low waves that die sooner, a dot on every counted tip, the handle keeps clear of the tips |
| The screen opened on another field than the one the user asked about (cities, not museums) | High | Fixed, for the balloons too: the ranked field opens when it has 15 things at most |
| Knock-out: "▼ −25.5%" read as a change since the last period | Medium | Fixed: "25.5% less than with everything in"; the period no longer says "vs previous" |
| Balance: a weight in the hand still counted on its pan; the difference was $1 off the two sums as written | Medium | Fixed |
| Water: the count did not say which kind stays above | Medium | Fixed: "Weekends 8 of 8 · Weekdays 4 of 20", up to three kinds |
| Water: after a tab the headline said "average" while the water was still at the bottom | Medium | Fixed: only the first scene rises |
| Phone: names on stacked weights lay on one another | Medium | Fixed upright; held sideways a name can still touch a rope |
| Later | Low | See `decisions.md` |

## Checks

typecheck, lint, lint:design, check:theme, test, check:showcase, build, check:package: all pass.

## Not checked

A real iPhone and Safari. No person has touched the three in the kit yet.
