# Magnets (`magnets`)

## What it shows

Every thing (a store, an agent) is a circle, and every magnet stands for one property: growth, size, a ratio KPI, the share of a series. The more a thing has of it against the others, the closer it is drawn. The viewer drags the magnets, puts more in from the shelf at the bottom or takes them away, and sees which things move together. Three arrangements to start from: growth alone, size against growth, the series against one another. Hover or tap a circle for its values and a line to every magnet that pulls it. Also fits a phone, held either way.

## Fits when

The question is which things are alike, and in what; people explore together (a workshop, an analysis meeting). Needs **8 to 150** things that differ in more than size.

## In the recipe, and what to tell the user

The magnets need no entry of their own. The things are the ranking field's values (when there are too few or too many, those of another `{ field }` view). The magnets are growth, size, up to two
**ratio KPIs** (`divide`; a plain sum would only repeat the size) and the shares of the four largest series, so a good
ratio KPI is worth a magnet. A property that is the same for every thing is left out. The pull goes half by rank, half by amount,
and the strongest thing always gets the place closest to a lone magnet. A thing without a period before is only an outline while the growth magnet
stands. Keep the names of the things to about 12 letters or 6 Japanese characters (in `values`; ask before you shorten the
user's own names): longer ones do not fit on small circles and show on hover only. Their names are the KPI names and the series names: keep them short.

The viewer can draw a loop around some things: a rubber band snaps around them
and says how many they are, what they add up to, their share of the total and their change. Pulling the band takes in more; a tap beside it or Esc lets
go. It needs nothing in the recipe.

Sample image: `looks/<look>.magnets.png`.
