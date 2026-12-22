# New layouts, round 3: six more ideas to touch (2026-12-22)

Status: the owner likes them (2026-12-22, 08:09); they are candidates and not in the kit. The eight adopted ideas of round 2 come first (`../plan-layouts-2/report.md`).

- Playable prototype: `prototype/index.html` (one file, made-up retail data).
- Images: `images/desktop.png` (1440 × 900, two moments of each idea) and `images/phone.png` (844 × 390).

Each idea was judged by the four questions in `../decisions.md`: what do I grab, how does it react, what does that tell me, is it unlike the others at a glance.

## The six playable ideas, in the order we would build them

Difficulty, surprise and risk are estimates, as in round 2.

| # | Idea | Grab | Reaction | What it tells | Difficulty | Surprise | Fitting data | Risk |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Knock-out (だるま落とし) | A layer of a tower | A sideways swipe knocks that product out of every tower; they drop and change places | Who depends on it, and who moves up without it | M | High | 3–15 things × 3–6 parts, additive measure | Low. Negative values cannot be stacked |
| 2 | Rubber band (輪ゴム) | A loop drawn around dots, or the band itself | It snaps tight around them; pull it to take in more | The sum of any group, and what its members share | M | High | 20–150 things, 2 measures | Low. Everything inside the band counts, so picture and sum agree |
| 3 | Water (水面) | The surface | It rises with waves; only the peaks above it stay in full color | How many pass any level, and which ones | S | Medium | 10–60 days or things, one measure | Low. The user sets the level, so no goal is needed |
| 4 | Hand of cards (手札) | A card | Slide along the hand, throw a card on the table; it turns over. Sorting shuffles the hand | What one thing is like, and which of two wins on more measures | M | High | 5–20 things, 3–5 measures | Medium. "Wins" needs a good direction for each measure |
| 5 | Coil (ぜんまい) | The rolled-up time line | Pull to roll it out; change the length of a turn and the peaks fall in or out of line | Whether something repeats, and how often | M | High | 28 or more days | Medium. Monthly data needs two years or more |
| 6 | Dice (サイコロ) | A box of dots | Roll it; another measure comes to the front | Which two measures go together | M | Medium | 20–150 things, 3–5 measures | Medium. At rest it is a flat scatter plot, never a 3D chart |

## The eight ideas that were only words in round 2, judged again

| Idea | Result | Why |
| --- | --- | --- |
| Block tower | Became Knock-out | One tower says little; the same layer leaving all towers changes the ranking |
| Cards | Became Hand of cards | Holds up on all four questions |
| Water tank | Became Water | Pouring needs a goal, which data often lacks. A surface the user moves does not |
| Dial | Became Coil | A ring is only a round bar chart. Rolling up time shows why it is round |
| Lens | Not a layout | Weak reaction. May become a tool in the Particle field |
| Spotlight wall | Not proposed | Light only shows; nothing is grabbed |
| Map | Later | Needs shape data |
| Orbit | Dropped | The movement says nothing about the data |

## Ideas for the adopted eight

- Strings: a plucked row could make the rows with the same rhythm swing along. Then the swing says something.
- Drop: a sieve that lets the small ones fall through could show how few make most of the total.

They wait for Gemini's opinion on weak reactions.

## What was checked in the prototype

Headless Chromium at 1440 × 900, 844 × 390 and 390 × 844:

- No page errors; all six come to rest, also with reduced motion.
- Knock-out: sums match, towers stand on one another and in the order of their sums, everything comes back.
- Rubber band: the dots inside, the count and the sum agree, before and after pulling.
- Coil rolls out and up; Dice shows a new face on each roll; cards slide, land and turn over; the count above the water is right.
- About 60 frames per second right after a touch for Knock-out, Rubber band and Water. The other three were not measured.

Not checked: a real iPhone and Safari. No search for precedents was made in this round.

Known weak spots: on a sideways phone the open cards cover the names of the cards in the middle of the hand; on an upright phone the names under the towers get very small.
