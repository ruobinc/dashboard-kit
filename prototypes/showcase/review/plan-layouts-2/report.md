# New layouts, round 2: ideas that are fun to touch (2026-12-22)

Status: the owner adopted all eight playable ideas on 2026-12-22 (see `../decisions.md`). None is in the kit yet; Gemini gives an opinion on the plan first.

- Playable prototype of eight ideas: `prototype/index.html` (one file, made-up retail data, no network).
- Images: `images/desktop.png` (1440 × 900), `images/phone.png` (844 × 390). Both read left to right, top to bottom, in the build order below.

## What the owner said

All of the five new layouts are good except the Mosaic; the good ones are "fun to touch". There is no limit of eight layouts. Work out many ideas, then build them step by step in an order set by difficulty and so on.

## What the four liked layouts share, and why the Mosaic failed

This is our reading, not something the owner said.

| | Particle field, Face-off, Scene deck, Split map | Mosaic |
| --- | --- | --- |
| What you touch | Separate things: dots, circles, opponents | One sheet; only its seams move |
| What a touch does | The thing travels, splits, or answers | A column gets wider |
| How it is understood | Watch where things go | Read and compare areas |
| With similar mixes | Still moves clearly | Looks the same everywhere |

So a new idea has to pass three questions:

1. Is there a thing to grab, and does it stay the same thing all the way?
2. Does the finger cause a data operation (sort, add, filter, move time), not only an effect?
3. Does it still come to rest as a readable chart?

## The ideas, in build order

Difficulty is for building it in the kit: S = about the size of Face-off, M = about the Particle field, L = larger. Difficulty, surprise and Sonnet risk are estimates; none has been built in the kit or tried with Sonnet.

| # | Idea | What you do | Difficulty | Surprise | Fitting data | Question it answers | Unlike existing layouts because | Recipe / Sonnet risk |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Drop (落ちる玉) | Throw a ball; it flies back to its bin. Change the sorting and all balls re-sort | M | High | 15–80 things with a group | Which group holds the big ones? | Things have weight; the Particle field floats | No new entry. Low |
| 2 | Magnets (磁石) | Drag a property; things that have much of it are pulled | M | High | 20–150 things, 2+ measures or a series mix | Which things are alike, and in what? | The user makes the axes | Properties come from measures, change and series share, so no new entry. Medium: names must be short |
| 3 | Guess first (予想して答え合わせ) | Draw the rest of the line, then the real one runs over it | S | Medium | Any measure over time | Did it go as I thought? | The audience commits before seeing | No new entry. Low |
| 4 | Balance (天秤) | Put things on two pans | S | Medium | 5–20 things, additive measure | How many small ones make one big one? | Any set against any set; Face-off is one against one | No new entry. Low. Never for averages or ratios |
| 5 | Trail (軌跡) | Drag a circle along its own path; time follows | M | Medium | 5–20 things, 2+ periods | How did it get here? | Time is moved by the thing, not by a slider | No new entry. Medium: needs enough history |
| 6 | Strings (弦) | Run a finger across the rows; they swing. Tap one to open it | M | High | 5–40 rows of daily data | Whose rhythm differs? | Rows are lines that answer the hand | No new entry. Medium: monthly data is too short |
| 7 | Dive (飛び込む) | Tap or pinch into a circle, level by level | M | Medium | 3–4 nested levels | What is inside this one? | Close to the Split map; may become its zoom instead of a layout | Levels may need one entry. Medium |
| 8 | Flow (流れ) | Hold a block to dam the stream | L | High | 2–3 category fields on each row | Where does it come from and go to? | The only one about links between fields | One new entry (the fields in order). High: many data sets lack the fields |
| 9 | Lens (レンズ) | Move a magnifier over all things | S | Low | 200+ things | Where am I in the crowd? | Detail without leaving the whole | No new entry. Low. Could be a tool in the Particle field |
| 10 | Block tower (積み木) | Pull a block out; the tower drops by that much | M | Medium | 5–12 parts of a total | What if this one were gone? | Leave-one-out by hand; near Balance | No new entry. Low |
| 11 | Dial (回す円環) | Turn a ring to bring a weekday or hour to the top | M | Medium | Daily or hourly data | When does it peak? | Time as a circle | No new entry. Medium: round bars are harder to compare |
| 12 | Cards (カードの山) | Deal, sort and flip cards | M | Medium | 5–30 things with several measures | What is this one like? | One card for one thing | One entry for the facts on a card. Medium |
| 13 | Water tank (水位) | Pour groups into a tank up to the goal | S | Medium | A goal must exist | Will we reach the goal? | Fills toward a line | Uses the `goal` entry. Fails without a goal, and goals are never invented |
| 14 | Spotlight wall | Sweep a light over small charts | M | Low | 12–60 things over time | Which one stands out? | Many small charts | Held from round 1. More reading than touching |
| 15 | Map (地図) | Lift a region out of the map | L | Medium | Places with coordinates | Where? | Real places | Needs shape data; Later |
| 16 | Orbit (軌道) | Things circle around a center | M | High | None fits well | None | Movement carries no data | Not proposed: breaks "quiet at rest" |

Pulse matrix, Rank ribbon, Horizon and Ledger stay where round 1 put them (Later or held). The Contribution ladder stays skipped.

### Why this order

- 1 and 2 have the highest surprise with no new recipe entry, and they share one small physics part, so the second costs less.
- 3 and 4 are small. They fill the gap between two larger ones.
- 7 waits because it is close to the Split map, and 8 because few data sets have the fields.
- 9 to 13 are not in the prototype. They can be made playable if the owner likes the words.

The condition for staying in the kit does not change: Sonnet fills the layout correctly from two data sets that it has not seen.

## Precedents

- Magnets: [Dust & Magnet](https://sites.cc.gatech.edu/gvu/ii/dnm), Georgia Tech.
- Trail: [DimpVis](https://surfnet.cpsc.ucalgary.ca/projects/162), University of Calgary.
- Drop and weight: [Physical Charts](https://www.informationisbeautifulawards.com/showcase/504-physical-charts), Microsoft Research; [Fun with physics in data visualization](https://www.smashingmagazine.com/2015/03/fun-with-physics-in-data-visualization/).

## The Mosaic

It is no longer dealt (`dealt: false` in `scripts/deal-looks.mjs`) and still works when a user asks for it by name. Keeping it costs its sample images and its existing tests, so we propose to keep it as it is. Remove it if a kit change ever needs work only for the Mosaic.

## What was checked in the prototype

Headless Chromium at 1440 × 900, 844 × 390 and 390 × 844:

- No page errors. With reduced motion, all eight stand still.
- A thrown ball goes home, the balance tips to the heavier side, magnets pull their stores, time follows a dragged circle, strings swing and return to the true values, the zoom goes in and back out, and the dam fills and empties.
- Drop: 60 frames per second right after shaking, without a GPU. The other seven were not measured.

Not checked: a real iPhone, Safari, and a two-finger pinch.

Known weak spots: Drop by country (12 bins) gets very small balls on an upright phone; Trail hides some names where circles overlap; Balance by store shows some names close together on phones.
