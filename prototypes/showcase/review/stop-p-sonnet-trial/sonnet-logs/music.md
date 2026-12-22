# Showcase trial log

## Step 1: read the request
- Data: streams.csv. Language: en. No money columns, so currency stays USD.
- Purpose: "keynote" is in the message -> "Event or keynote". Not asked.
- Show: the user named two things ("how our plays break down and which artists lead"). Nothing was missing, so
  not asked. See unclear point 1.

## Stop 1: templates dealt (`--purpose "Event or keynote" --show "What the total is made of" --grain daily`)
1. Particles x Obsidian Stage (Recommended), dark - showcase/looks/obsidian-stage.particles.png
2. Scene deck x Tactile Pop, light - showcase/looks/tactile-pop.deck.png
3. Stage x Editorial Paper, light - showcase/looks/editorial-paper.png

Question (no AskUserQuestion tool): "Which template?" Options: Particles (Recommended) / Scene deck / Stage.
User's answer: "The deck. When it is finished I also want to see the same data as the face-off and as particles."
-> look tactile-pop, layout deck.

## Unclear points
1. `--show` takes one of four option labels, but the request names two ("what the total is made of" and "which
   items lead"). Guess: the first one the user named.
2. The dev server links printed by `deal` and the skill use port 3000; this trial uses 3201.
3. `listeners` looks like a count at a point in time (distinct people per day and slice), but SHOWCASE.md section 2
   has no word on unique counts. Guess: not summed, left out of the screen.
4. The skill says each look/layout link and the shots use port 3000 and `qa-screenshots/showcase`; used 3201 and
   one folder per layout.
5. Particles: SHOWCASE.md says "up to two of the { field } views" and "Always" fits, but does not say what to do
   when the field the user cares about (artist, 30 values) is dropped. Nothing in the four files brings it back.
6. Face-off: the guide does not cover a ranked field where each thing has only one series value (every artist has
   one genre). Guess: use `versus` for a field that crosses the series (country). See below.
7. Deck motion is 1180 ms (look 700 ms + fold 480 ms), but the rubric caps motion at 900 ms. Scored as written.
8. The rubric's item 6 assumes series checkboxes; the particles and face-off layouts have none. Guess: n/a.

## Failed checks
None. Every command in the Checks table passed on deck, face-off and particles. One check:showcase note:
- `ja: views name "アーティスト" (artist) is longer than about 5; it may be cut` (after my own rename from "歌手")
  -> renamed back to "歌手".

## Fix rounds
- Deck, round 1: the ja color key wrapped onto two lines at 1280x720. Shortened ja genre names
  (ヒップホップ -> ラップ, 電子音楽 -> 電子). Fixed.
- Face-off, round 1: artist against artist, the opening "Mix" split showed one bar per side on different rows
  (each artist has one genre). Added `versus: { field: "country" }`. The split is now meaningful and artists are
  the third breakdown; but the screen no longer opens on artists, and "Other" is the longest artist bar.
  The earlier artist-against-artist shots are kept in qa-screenshots/faceoff-before-versus. To go back: delete
  the `versus` line.

## Remaining problems on screen (not fixable in the four files)
- Deck: view switches that fold marks into bands take 1180 ms.
- Deck: treemap leaves 7 of 30 artists unnamed at 1440; on a landscape phone more are unnamed or cut ("Echo Park T…").
- Deck: the hover box on "Net change" covers that row's label. The screen title "Now playing" is not shown.
- Deck: bubbles view has large empty bands above and below the circles.
- Face-off: "Other" is the longest bar in the Artist split.
- Particles: no scene shows artists, so "which artists lead" is not answered in this layout.
- Particles: mid-flight dots cross the headline, KPI line and footer (Mix -> Country, 450 ms frame).
- Data: `listeners` is not shown (daily distinct counts must not be summed). Tableau data source name ("Streams")
  and field captions are unconfirmed placeholders.
