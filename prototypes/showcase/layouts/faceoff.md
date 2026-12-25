# Face-off (`faceoff`)

## What it shows

The screen in two halves, one thing of a field in each: totals on top, mirrored bars from a center spine on one shared scale, and a dot per day (week, month or quarter) on the winner's side. Tap a name to choose another opponent, swipe or play to meet one after another; the winner pushes the center line. The switch splits both by the `series`, by weekday, or by a `{ field }` view that crosses the compared field (three at most). Also fits a phone, held either way.

## Fits when

The question is how two of them differ: countries, teams, channels, plans. Needs **2 or more** values in the compared field; best with up to about 20 that people know by name.

## In the recipe, and what to tell the user

The face-off has one optional entry, `versus: { field }`: whose values meet (default: the ranking field). Name a field
when people compare something other than the ranked things: the retail example ranks 45 stores but compares countries
(`versus: { field: "country" }`). It may be any text field except the series. **When the user names two things**
("when did A catch up with B"), add them, spelled as in the data: `versus: { field: "store", pair: ["A", "B"] }`. The face-off, the zipper
and the hand of cards open on them. A `{ field }` view becomes a breakdown
only when both sides can have its values: payment types cross countries, stores do not. It has no filter tabs, no KPIs
and no ranking panel. The screen opens on the first two neighbors among the ten largest that make a contest (the loser wins at
least a fifth of the days). Things that have one series value each (an artist's genre) are not split by the series.
When people compare things, also give the recipe a dumbbell of that field: it shows at once which of them grew. With `measure.good: "down"` the smaller value wins a day.

Sample image: `looks/<look>.faceoff.png`.
