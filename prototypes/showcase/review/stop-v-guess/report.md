# Stop V — Guess, the tenth layout

The third of the adopted ideas. `recipe.layout: "guess"`; in Japanese 「予想して答え合わせ」.

## 1. What the viewer gets

- **The period as one line, cut in two.** The first half is there, the second is an empty frame.
- **To grab**: the end of the line. Draw on with a finger or the mouse; a line that stops half way can be taken up again.
- **The answer**: the real line runs over the drawing in 1.9 s, and a bar grows at every step, blue where it went better than guessed, orange
  where worse. Then one word (spot on, close, a surprise), the error beside that of "the same pace as before", both totals,
  and the day that was missed by most.
- The headline shows the first half until then: the total would give the answer away. It rolls up with the answer.
- Play draws "the same pace as before" by itself, so a presenter can show scene after scene: here the sentence is how far the
  second half left the earlier pace.

## 2. The four questions (review/decisions.md)

1. What do I grab? The line's end. 2. How does it react? The truth runs over my line. 3. What does that tell? Where the data did not do what
people expect. 4. Unlike the others? The only one that asks before it shows.

## 3. How it is built

- **No new recipe entry.** `data/guess.ts` cuts the period (whole weeks: 14 of 28 days; half the months) and makes the scenes: the whole and the
  `filter` values, or the `series`. `chart/stroke.ts` is the drawn line, as plain numbers.
- `check:showcase` refuses fewer than 6 days or months, or a half without sales, and notes data whose second half repeats the first. The deal
  offers it for "quiz", "guess", "audience", 予想して, クイズ; never for "forecast": it predicts nothing.

## 4. Fixed on the way

- A phone held sideways left 125 px for drawing: the words now stand in one row, and drop the least telling part when it is long.
- Weekends are shaded, since people guess by them; the first shade is named, so it is no unexplained band.
- The scale comes from the first half alone; it makes room only when the real line needs it, so it gives nothing away.

## 5. Checked

typecheck, lint, lint:design, check:theme, test (198), check:showcase, build, check:package: all pass. In headless
Chromium: draw, stop and go on, answer, hover, tap, draw again, other scenes keep their answers, swipe, keyboard,
play, stop, reduced motion, no frames at rest. Seven other data sets, monthly ones too, with only the layout's name set: `other-data.png`.

**Known:** the sample data is regular, so the retail answer is little of a surprise (2% off at the same pace); support tickets
and web traffic show it better.

**Not checked:** a real iPhone, Safari, a screen reader, a fresh Sonnet run (next).
