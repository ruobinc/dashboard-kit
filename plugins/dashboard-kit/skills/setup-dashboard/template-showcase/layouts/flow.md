# Flow (`flow`)

## What it shows

The total as a river of balls, each the same amount, from one field through the `series` to another; every stream always holds as many balls as its amount has (the rest of an amount is a smaller one), and all run at one speed, so a large stream is crowded and a small one nearly empty; each column carries its name, and the headline says which way it goes and which stream is widest. Press a bar and it closes like a sluice: its balls pile up, the headline says what is left "without" it and which bar elsewhere loses the largest share. Press again, or the chip, and it runs on; a long press closes only while it lasts.

## Fits when

The question is what runs where: which region buys which product, how it is paid. Needs two or more series and a second field to run to; a field that belongs to another one gets a river of its own.

## In the recipe, and what to tell the user

The flow needs no entry of its own, but it needs fields: the `filter` (else the field with the fewest values) stands on the left, the `series`
in the middle, and each other field of a `{ field }` view is a tab on the right (twelve bars at most, the rest is Other; an end that is mostly Other
is left out). A field that belongs to the left one (a country to its region) is no end: it gets a river of two columns, from it to the series. So for "where does it come from and where does it go" make the start the filter, what it passes through the series, and the end a view.
What a closed bar says is arithmetic (everything else stays as it is), not a forecast.

Sample image: `looks/<look>.flow.png`.
