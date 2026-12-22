# Stop X — Gemini's two reviews worked in, and a deal that looks at the data

Two reviews came on 2026-12-22: the stage review of the four layouts at `78c3b9b` (verdict: pass once the Critical and High
points are fixed), and a text-only opinion on the fourteen ideas. Every point was checked in the code first.

## 1. The four layouts

| Severity | Finding | Sorted | What was done |
|---|---|---|---|
| Critical | Split map: things with nothing now vanish | Fix | They stay, as dashed marks in a lane "Now 0" under the axis. Drop and Magnets, where a thing without an amount has no body, say how many there are |
| Critical | Split map: circles in one row, covering one another | Fix | The scale is widest where most things are; up to 15% far outliers stand on an edge marked "≥" or "≤". Places stay true: "+1" marks a hidden circle, and pressing again brings it to the front |
| Critical | A rate's change reads like points | Fix | Percent KPIs change in points ("±0.0pt") in every layout |
| High | Face-off: long names run into the bars | Fix | Cut with "…"; the details give the whole name |
| High | Particles: dots fly over the headline; no way to light a color by touch | Fix | Arcs bend back under the headline; a second tap lights the color |
| High | Deck on a phone: Other is the longest row | Fix | The dumbbell leaves it out and says "5 of 12, 55% of the total". A bridge keeps it, or its steps would not add up |
| High | Split map: the size axis does not start at zero and exaggerates | Fix | Groups of nearly one size keep together; the axis shows a break mark |
| High | iPhone safe areas | Skip | The page does not ask for the whole screen (`viewport-fit`), so Safari keeps it off the notch by itself. Swipes that start at the very edge are now left to the browser. A real iPhone is still to be checked |
| Medium | Particles: Other is the largest group | Fix | A dashed ring marks it as many small groups; the deal steps back from Particles there |
| Medium | Face-off: small dots, no sense of time | Fix | The dot nearest to the finger answers, with "6 of 28" |
| Medium | Face-off: zero twice | Fix | The spine is zero |
| Medium | Deck: the dumbbell's statement names nobody | Fix | "Moved most: Brazil +15.8%"; its row is always there |
| Medium | Split map: the middle line runs through a circle | Fix | Only from five groups on |
| Low | The dot's unit reads like a KPI | Fix | Set apart |
| Low | Contrast of the change on the left half; a thin moment between two deck scenes | Later | |
| Idea | Deck: grab two points to measure | Later | Likely to the owner's taste |
| Idea | Split map: go into one circle | Later | Becomes the place of "Dive in" |

## 2. The fourteen ideas, where they touch built layouts

| Severity | Finding | Sorted | What was done |
|---|---|---|---|
| Critical | Magnets have no axis, places can mislead | Fix | Stop W already made "closer means more" hold. The key now says that places are approximate; lines show each pull |
| Critical | Amounts below zero | Fix | `check:showcase` refuses a layout that draws areas or bars from zero when a total it would draw is below zero; the deal leaves them out and says why |
| High | Drop: a pile's height is no total | Fix | A bar on the floor under each bin is, on one scale |
| High | Drop: throwing tells nothing; let a ball try another bin | Later | A new interaction; the owner likes the feel as it is |
| High | Conditions of use | Fix | See 3 |

The order of the other ideas, and the four that Gemini would drop, are in `decisions.md`.

## 3. The deal looks at the data

Before, only the user's words chose the layouts (and the timeline's minimum). Now `scripts/layout-fit.mjs` tries each layout on
the data. Errors leave it out; else a score says how much its picture would show. Words still come first; between equals
the data decides; the second and third candidate ask another kind of question. The table prints why.

Scores on the data sets at hand (weak: under 0.25):

| | Timeline | Particles | Face-off | Deck | Split map | Drop | Magnets | Guess |
|---|---|---|---|---|---|---|---|---|
| Support desk | 1.00 | 0.80 | 1.00 | 0.78 | 0.90 | 0.70 | 0.90 | 0.55 |
| Web traffic | 1.00 | 0.80 | 1.00 | 0.70 | 0.90 | 0.70 | 0.70 | 0.55 |
| HR, monthly | 0.20 | 0.80 | 0.62 | 0.54 | 0.90 | 0.20 | 0.70 | 0.55 |
| Music | 0.20 | 0.40 | 0.58 | 0.62 | 0.69 | 0.40 | 0.20 | 0.34 |
| Clinics, monthly | 0.60 | 0.40 | 0.82 | 0.62 | 0.41 | 0.40 | 0.20 | 0.20 |
| Parcels | 0.20 | 0.40 | 0.82 | 0.62 | 0.69 | 0.70 | 0.50 | 0.20 |
| Library, monthly | 0.20 | 0.40 | 0.59 | 0.62 | 0.69 | 0.70 | 0.70 | 0.23 |
| Bike share | 0.73 | 0.40 | 0.82 | 0.78 | 0.69 | 0.70 | 0.90 | 0.55 |
| Farms, monthly | 0.47 | 0.40 | 0.82 | 0.70 | 0.69 | 0.70 | 0.80 | 0.55 |

"Customer demo for executives" alone was dealt Stage, Timeline, Particles on nearly every one of them. Now, for example: Support desk
gets Timeline, Face-off, Magnets; HR gets Split map, Particles, Face-off; Farms gets Face-off, Magnets, Deck. Bike share with
one station's amounts below zero: Particles, Face-off, Split map, Drop and Magnets are out. Guess stays, as it draws only totals of whole
areas, and those are above zero.

Gemini's numbers were not taken over as they were. Its 14-point minimum for Guess would shut out monthly data, where 12 months
worked in both trials; its 15 things for Magnets would shut out the 14 farms, which read well.

The scores were set on synthetic data and read by one person. Sonnet has not used the new deal yet.

## 4. Images

`splitmap.png`, `others.png`, `phone.png`. The sample images in `looks/` were retaken for five layouts.

## 5. Checked

typecheck, lint, lint:design, check:theme, test, check:showcase, build, check:package: all pass. Interactions in headless Chromium.
Not checked: a real iPhone, Safari, a screen reader, Tableau's view.
