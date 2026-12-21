# Trial: hotel bookings through the showcase entry (2026-12-21)

Kit under test: branch `claude/project-thread-s1ltcx` at `ae40499` (Stops E–J: one-command entry, 8 looks,
Stage + Comparison Timeline, spotlight/share, index-100, leave-one-out, goal, What-if). Nothing in the kit was changed.

## How the trial ran

- **Data (new domain)**: a hotel chain's bookings, daily 2026-01-01..12-20, 34,568 rows:
  `date, hotel (13), region (8), channel (4), room_type (3), bookings, room_nights, revenue_jpy, cancellations`.
  Made by `project-files/generate-hotel-data.mjs` (seeded). Stories in the data: Okinawa grows, Kyoto surges in
  Oct–Nov, Sendai declines, Direct web grows against OTA, Corporate is a weekday channel.
- **User (played by the main session)**: an SE preparing an executive customer demo, Japanese:
  `/dashboard-kit:showcase hotel-bookings.csv 来週、ホテルチェーンの経営層向けに顧客デモをします。チェーン全体の売上がホテルごとにどう動いているかを一番見せたい。直近28日の売上目標は1億8,000万円です。`
- **Builder: Sonnet** (Agent subagents, model sonnet), following `skills/showcase/SKILL.md` as written, in three
  sessions: (1) entry to stop 1, (2) after the pick to the completion report, (3) one change request. AskUserQuestion
  was not available: the questions were written to files and answered by the main session. Logs: `sonnet-logs/`.
- **Picks**: stop 1 dealt Timeline × Editorial Paper (recommended), Stage × Tactile Pop, Timeline × Obsidian Stage;
  the user took 1. Change request: "Stage layout, dark look (Obsidian Stage), Japanese hotel names on the ja screen".
- Extra screenshots of What-if, leave-one-out, index and bar selection were taken by the main session
  (`npm run shots` does not cover them). The timeline images predate the Japanese hotel names.

## Result in one line

The whole flow worked on new data without touching the kit: every check passed in both layouts, the numbers are
right (headline ¥124,550,600 = CSV sum of 11-23..12-20; −11.2% vs the 28 days before; What-if Direct web +30% →
¥140.66M, goal gap −21.9%, all verified by hand). Sonnet finished each part in 2–3 minutes. It found four kit bugs
and six places where the skill text made Sonnet guess.

## What worked

- Setup, profile, recipe, `check:showcase` (its message for a view grouped by the filter field was clear and
  Sonnet fixed it in one round), `deal`, all eight checks, `npm run shots`, rubric scoring.
- Timeline: race of 13 hotels with previous-period shadow (Kyoto's autumn surge shows as a long shadow), play,
  range slider, movers, goal pace, leave-one-out (ranks and totals recompute), What-if, index-100.
- Stage: day bars (Friday/Saturday peaks, Corporate on weekdays), calendar, treemap of hotels with Japanese names,
  beeswarm by channel, region dumbbell; morph between views; Obsidian Stage on a dark venue.
- Change request handled in one pass (look + layout + ja names), checks and shots repeated.

## Bugs in the kit

| # | Where | What | Image |
|---|---|---|---|
| B1 | Timeline, Compare panel, en | "Goal pa…" is cut: the goal value is printed in full (`¥180,000,000`) and pushes the label out. ja (`￥1.8億`) fits | `images/timeline/view-1-1440.png` |
| B2 | Timeline, bar click | The pin pill ("Tokyo Shinjuku 1 of 13 · top 8%") sits on the "Same point last period" key, and the hover tooltip covers the pin | `images/timeline/select-bar-en-1440.png` |
| B3 | Timeline, leave-one-out | With a hotel left out, the goal row is replaced by "The goal shows with every tab and series", but no tab or series changed: the reason is wrong | `images/timeline/without-en-1440.png` |
| B4 | Headline number, both layouts | en shows `¥124,550,600`, ja shows `￥1.2億` (two figures, and a wide gap after ￥). In ja the What-if effect reads as 1.2億 → 1.4億; small changes vanish | `images/timeline/whatif-ja-1440.png` |
| B5 | Timeline axis | The axis runs to ¥30M while the longest bar or shadow ends near ¥25M (a quarter of the width unused) | `images/timeline/view-1-ja-1440.png` |
| B6 | Side panels | With 4 series and 4 movers the Channels and Movers panels are half empty; Sonnet scored rubric item 3 a 3 both times for this and could not fix it within the four files | `images/stage/view-1-1440.png` |

## Where Sonnet guessed (skill text)

| # | Text | What happened |
|---|---|---|
| S1 | SKILL.md 1 "what to show most" (four options) | "how revenue moves per hotel" fits both "change over time" and "which items lead". Sonnet chose "change over time". The deal recommends Timeline for that and Stage for "which items lead", so this guess picks the layout |
| S2 | SKILL.md 4 `deal --purpose/--show` | Not said whether to pass the option label (English) or the user's words. The deal matches English keywords: Japanese free text deals different templates |
| S3 | Goal (SKILL.md 1, 4) | The user gave a goal, which only the Timeline shows. The deal does not use it, the stop-1 summary does not say that Stage drops it, and after the switch to Stage the goal and What-if silently disappeared (Sonnet kept them in the recipe) |
| S4 | RUBRIC item 5 on the Timeline | No view switch in the Timeline, so Sonnet scored "n/a" and was unsure whether "every item 4 or higher" passes |
| S5 | SKILL.md 3 step 1 | `data/` does not exist after setup; Sonnet had to create it |
| S6 | SHOWCASE.md 7 "leave proper names as they are" vs the user's request for Japanese hotel names | Sonnet followed the user and invented translations for names that are not real (横浜ベイ, 広島平和, 金沢城); it asked the user to confirm them |

Smaller: the stop-1 message listed five views that the chosen Timeline never shows; section 6 asks for "what each
view shows", which does not fit the Timeline; it is not said whether a change request needs a new rubric round.

## Proposed sorting

| Sort | Items |
|---|---|
| Fix | B1 (shorten the goal value like the headline, or let the label keep its width), B2 (pin pill avoids the key; hide the tooltip of the pinned bar), B3 (reason text per cause), B4 (one rule for both languages, three figures: ¥125M / ￥1.25億), S2 (pass the option labels, say so), S3 (with a goal, the deal puts the Timeline first and the stop-1 summary says which layout shows the goal), S4 (rubric: item 5 scores the play motion on the Timeline), S5 (setup creates `data/`) |
| Skip | B5 (nice axis steps; the room is small), S6 (following the user's request was right) |
| Later | B6 (panel heights follow content, or rubric wording), S1 (map "how each item moves" to the ranking/timeline explicitly), index view shows only the top 10 so the biggest fall (Kyoto) is off screen |

## Files

- `project-files/`: data generator, `fields.ts`, `showcase.ts` (final, with ja hotel names), `recipe.timeline.ts`,
  `recipe.stage.ts` (final).
- `images/timeline/`, `images/stage/`: screenshots (ja/en, 1440 and 1280x720, hover, filter, play frames,
  What-if, leave-one-out, index, bar selection, morph frames).
- `sonnet-logs/`: what Sonnet did, asked and reported at each stop.
