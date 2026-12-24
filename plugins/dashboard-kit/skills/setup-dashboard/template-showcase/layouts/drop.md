# Falling balls (`drop`)

## What it shows

Every thing (a store, an agent) is a ball that falls into the bin it belongs to; its area is its total, and the larger ball pushes the smaller ones aside. The bins are sorted anew scene by scene: by the fields that hold the things (region, country), by growth against the total, by the series each one has more of than the others do. A ball can be grabbed and thrown, and flies home to its bin; a button shakes them all. A pile's height is no total (large balls leave gaps): the thick bar on the floor under each bin is. A tap or hover shows the values of a ball or, on its name, of a bin; a name in the color key lights that group; the scene bar or play changes the scene. Also fits a phone, held either way.

## Fits when

People will touch the screen, or the question is which kind of things there are and how the big and the small ones spread over them. Needs **6 to 80** things.

## In the recipe, and what to tell the user

The drop layout needs no entry of its own. The balls are the ranking field's values (when there are fewer than 6 or more
than 80, those of another `{ field }` view). A field sorts them when every thing has one value of it, so give each step above the
things a view or make it the `filter`. Two scenes come from the measure alone: **Growth** (against the total's own change)
and **Stands out** (the series whose share in the thing is highest against its share in the total). It holds up to 12 bins side by side, 8 on a phone held
sideways and 4 on one held upright, then Other; a scene that would be mostly Other is left out. When nothing sits above the
things, a ball has the color of the series it stands out in, and the headline says so. The names of the bins stand side by side: keep them to 12 characters.

The viewer can draw a loop around some things: a rubber band snaps around them
and says how many they are, what they add up to, their share of the total and their change. Pulling the band takes in more; a tap beside it or Esc lets
go. It needs nothing in the recipe.

Sample image: `looks/<look>.drop.png`.
