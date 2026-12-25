# Timeline (`timeline`)

## What it shows

The ranking field races through the period: ranked bars (the series stacked in each) reorder as a time scrubber plays the period day by day (or by weeks, months or quarters); a faint band behind each bar is the same thing at the same point of the previous period; the right panel lists the things that climbed or fell most since the scrubber's "compare from" mark. The KPIs and the series panel show the period up to the scrubber, compared with the previous period up to the same point.

## Fits when

The purpose is change over time or which items lead, and the ranking field has **6 or more** values over a period of **6 or more** steps (days, weeks, months or quarters).

## In the recipe, and what to tell the user

The timeline has no view switcher: `views` are still required (the same 2–6, they keep the recipe valid for the
stage), but the timeline screen does not show them. Clicking a bar picks that thing (its pin shows its rank at the
scrubber's "up to"); the series panel's switch shows the race as amounts or as an **index** (each thing against
its own total at the same point last period = 100, so a small store that grew fast leads).

`check:showcase` fails a timeline recipe whose period or
ranking field is too short.

`docs/gallery/support-desk-timeline.png` shows it on the support-desk example (`npm run example -- support-desk`,
then `?layout=timeline`): agents who handle many tickets climb and fall as the days play.

Every number in the timeline is still a sum (SHOWCASE.md section 2): a total "up to a date" is a running sum of a flow, so it
is honest only because the measure and the `{ sum }` KPIs are flows. Never use the timeline to show a stock.

Under the movers, the timeline's **Compare** panel holds three ways to look again, all kit arithmetic. The KPI panel
says "Adjusted" while the numbers are not the data as it is:

| In the panel | What it does | Recipe |
|---|---|---|
| Goal | The measure against a goal up to the scrubber's "up to", with the gap | `data.goal`, **only when the data has a goal column or the user gives a number; never invent one.** `{ field }`: a summed goal column (a target per day and store), exact under every tab and per ranked thing (a thin mark on each bar). `{ total }`: one number for the whole current period, shown only with every tab and series on, spread evenly over the steps ("Goal pace") |
| Leave one out | The picked thing leaves every sum, rank and KPI: how the whole looks without the biggest store | Nothing: always there |
| What if | A slider lifts one series' measure in the current period by −50% to +50%; bars, ranks, movers, KPIs and the goal gap follow. The previous period never moves | `whatIf: { with: [...] }` turns it on. `with` lists the summed KPI fields that move together with the measure: for "more customers buy coffee", transactions and units move with sales (`["transactions", "units"]`), so the average ticket changes only by mix. A field left out stays as it is, so a ratio over it shows a price-like assumption. List only fields that are counts of the same activity as the measure; leave `whatIf` out when no assumption makes sense for the data |

Sample image: `looks/<look>.timeline.png`.
