# Stop AD: Jack-in-the-box, Stepping stones (2026-12-22)

Two layouts for the question "what made this one grow", picked by the owner from three playable ideas (`../plan-why/`). Images: `jackbox.png` and `hops.png`
(desktop: all things, one opened, one part taken out; phone sideways and upright); every look has a sample in `looks/<look>.<layout>.png`.

| Layout | What you grab | What the answer tells |
| --- | --- | --- |
| Jack-in-the-box (`jackbox`) | A thing's circle, then a head on a spring: push it into the box | How large each part of its change is, up or down, and the change without a part |
| Stepping stones (`hops`) | A thing's circle, then an arch: press it away | The way from before to now, one hop for each part, and where it would land without one |

Both use one data module (`data/causes.ts`) and one chart (`CausesChart.tsx`) with an engine and a paint file each, so they cannot show different numbers. The real change always
stands beside an "if". The parts are shares of the change, not proof of a cause; `SHOWCASE.md` says so.

## Tried

- **By Sonnet on two made-up files it had not seen** (passengers of 14 bus routes, daily, Japanese; enrolments in 11 courses, 24 months, English), from the entry.
  Both screens were finished without a change to the kit's code and passed every check. The changes they compared with the file agreed, among them a course one of whose sources went to zero.
  The pick page put the jack-in-the-box second (bus) and first (courses); the stepping stones second for the courses and behind one press for the bus.
- **By two fresh Sonnet viewers** who were told nothing, before the fixes below. The fixed screens have not been shown to a new viewer.
- With a real pointer, also with reduced motion: push half way (springs back), push in, put back by the chip, next, shelf, back, field, play; at rest nothing moves.

| Score (1–5) | Clear at rest | Knew what to grab | Told me about the data | Fun |
| --- | --- | --- | --- | --- |
| Jack-in-the-box | 4 | 4 | 3 | 4 |
| Stepping stones | 3 | 3 | 4 | 4 |

## Found, two rounds of fixes

| Finding | Severity | Decision |
| --- | --- | --- |
| "Largest part: Other +4,411": a bundle of small parts named as the reason | High | Fixed: a named part is said, Other stands after the named ones; a test holds it |
| The pick note said no layout shows this for a single item | High | Fixed in `pick.mjs` and on the pick page |
| "Most of it: Search" where Search was 34% | High | Fixed: "Largest part" |
| Phone and small circles: the things that changed most had no name | Medium | Fixed: names beside the circles, all of up to 14 things, else the six that changed most |
| Scale mark, labels and ball lay on one another; a tiny part was named while a larger one was not | Medium | Fixed: the mark takes a free corner; where a larger part finds no room, no smaller one on that side is named |
| The box of the whole had the color of a series | Medium | Fixed: the color of the text |
| Words and dots touched the edge of the screen | Medium | Fixed |
| The open thing left a gap on the shelf | Low | Fixed: a ring |
| Hints: "press its name", "press an arch to take it out" | Low | Fixed: they say where and what follows |
| Stones: when a thing fell, "now" is left of "before", which can read as time running backwards | Medium | Kept: left is less and right is more on both screens; the axis says so |
| Stones: a very small part may have neither a visible arch nor a name | Low | Kept: the jack-in-the-box shows every part |
| Stray carriage returns in a CSV made empty rows and `check:showcase` passed | Medium | Later: belongs to the profile step |

## Checks

typecheck, lint, lint:design, check:theme, test (290), check:showcase, build, check:package: all pass. Every number of both layouts is compared with the CSV on four data sets (`reconcile.mjs`).

## Not checked

A real iPhone and Safari. No person has touched the two in the kit yet.
