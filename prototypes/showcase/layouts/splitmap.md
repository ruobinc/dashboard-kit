# Split map (`splitmap`)

## What it shows

Size against growth, without panels: every circle stands further right the larger it is and higher the more it grew since the period before; its area is its total. A few things far off the rest stand on an edge marked "≥" or "≤", so the others get the height; new things have a lane above, things with nothing now a dashed mark in a lane below. Where circles lie on one another ("+1" when one is all but hidden), pressing again brings the next one to the front. It opens on the level of the recipe's first view (the top groups, regions, when that is no level of the map); on the next level every circle splits into the ones below it (countries, then stores), which fly to their own places and keep the color of their top group. A tap or hover shows the values; pressing a circle that stands alone goes inside it (so does pulling two fingers apart, or the wheel): its parts take the whole chart, and the line above, Esc or two fingers together lead out again. A name in the color key lights that group; the scene bar or play changes the level. Also fits a phone, held either way.

## Fits when

The question is which things are large, which grow, and which stand out from their group. Needs a `{ field }` view with **4 to 80** things; best when a filter or the series sits above it.

## In the recipe, and what to tell the user

The split map needs no entry of its own. The kit reads from the data which fields nest: every store lies in one country,
every country in one region. The candidates are the `filter`, the `series` and the fields of your `{ field }` views, so give
every step of a hierarchy a view (the retail example has `country` and `store`). It shows the longest chain, three levels
at most, the ranking field last when it can; a field that crosses the others (payment type) is no level. When nothing
sits above the things it opens on the whole, as one circle. A thing with nothing in the period before is no riser: it
stands in a lane of its own, named "New". The few that changed far more than the rest stand in a strip at the end of the growth scale, the largest change furthest out. It opens on the level of your first view when that is a `{ field }` view of the chain, so put the
things the user asked about first (the name of the view is the name in the bar). The top level gives the colors (six at most); when nothing sits above the
things, all circles have one color, and `check:showcase` says so. It has no filter tabs, no ranking panel and no Other.

The viewer can draw a loop around some things: a rubber band snaps around them
and says how many they are, what they add up to, their share of the total and their change. Pulling the band takes in more; a tap beside it or Esc lets
go. It needs nothing in the recipe.

Sample image: `looks/<look>.splitmap.png`.
