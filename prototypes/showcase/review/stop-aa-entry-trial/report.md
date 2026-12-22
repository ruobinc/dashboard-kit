# Stop AA: the whole way from the entry, tried by Sonnet (2026-12-22)

The first run of `/dashboard-kit:showcase` from its first question to the finished screen since the deal looks at the data. Two fresh Claude Sonnet
sessions got a made-up file they had not seen and one sentence of purpose, nothing else.

| File | Purpose | Dealt (recommended first) | Picked |
| --- | --- | --- | --- |
| Watch time of 23 programmes, daily, Japanese | Which programmes grew, which fell | Timeline, Particles, Split map | Split map |
| Energy bills of 14 university buildings, 24 months, English | Where the bill comes from, and what it would take to bring it down | Particles, Droplets, Zipper | Particles |

Both screens were finished, passed every check, and every number compared with the file agreed.

Image: `after.png` (left the split map with its outliers, right the balloons where less is better; both on the trials' data).

## Found

| Finding | Severity | Decision |
| --- | --- | --- |
| Split map: +183% and +42% stood at the same height, on the edge | High | Fixed: outliers stand in a strip of their own at the end of the axis, in their order, and the ticks go up to them |
| The deal went by phrases: "what it would take" missed the balloons, a question on growth got the split map third | High | Fixed: `deal --ask <id>`; Claude picks the ask by its meaning and the script picks the layout |
| Balloons: with costs the demo and the button went up, though less is better | High | Fixed: with `good: "down"` everything goes below the next smaller one |
| Reasons in the deal were in the words of the code | Medium | Fixed for the particles and the split map |
| The split map opened on genres, not on the programmes asked about | Medium | Fixed: it opens on the field of the recipe's first view |
| No unit beside the headline in wide layouts | Medium | Fixed: the measure stands beside the title |
| Nothing says what a layout cannot do (no growth in the particles, no tabs in the split map, What-if only in the timeline) | Medium | Passed on: the flow of the skill is being designed anew |
| A purpose with two wishes gets half an answer from one layout | Medium | Passed on, as above |

With the fixes the same two files are dealt the split map first, and Particles, Balloons, Droplets.

Later: the filter's tab in the split map; a corner label that can cross a name; the particles' "Other" can be the largest circle; the dumbbell folds all
but the 12 largest; names on a phone held sideways; the skill's links assume port 3000.

## Not checked

The corrected deal has not been run by a fresh session. No person has gone the whole way yet.
