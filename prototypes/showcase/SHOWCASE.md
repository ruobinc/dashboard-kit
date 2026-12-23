# Showcase: a new data set

How to show a new data set on the showcase screen with the same look. Read this whole file before you change
anything. The look is already decided; your job is to decide **which data goes where**.

## 1. What you change, and what you never change

A data set is four files. You write these and nothing else:

| File | What it holds |
|---|---|
| `data/showcase.csv` | The rows for the dev server (one row per date × the other columns, with numbers to sum) |
| `src/lib/data/fields.ts` | Logical field names → CSV column names (`showcaseCsvFields`) and Tableau captions (`showcaseTableauFields`, same keys), and `tableauDataSourceName` |
| `src/showcase/recipe.ts` | The recipe: the look, roles of the fields, KPIs, views |
| `src/i18n/messages/showcase.ts` | The screen's text in en and ja: title, view names, KPI names, panel titles, value names |

And two settings in `src/dashboard.config.ts`: `locale` (the language shown first, `"en"` or `"ja"`) and
`currency` (the ISO 4217 code of the money in the data, such as `"JPY"` or `"EUR"`; ask the user when the data has
money and the currency is not obvious, in the same question as the look, so it adds no stop). Leave `mode` as it is.

Never change the Stage (`src/showcase/stage/`), the parts, the chart, `globals.css`, `DESIGN.md` or the checks to
fit a data set. Never add colors, sizes, inline styles or new components. If the data does not fit the recipe,
choose different roles or views (this file shows how), or tell the user what does not fit.

Worked examples are in `examples/<name>/` (`retail`, `web-traffic`, `support-desk` with daily data; `hr-monthly`
with monthly data): `recipe.ts`, `fields.ts`, `showcase.ts` and `data.csv` (retail has no CSV: it uses the
synthetic rows). `npm run example -- <name>` copies
them into the four places above. Read at least one example before writing your own. For your own data, write the
four files in place (keep each file's imports and export names as in the examples).

## 2. Look at the data

```
npm run profile -- data/showcase.csv
```

It prints every column: date, number or text; how many distinct values; ranges, or every text value up to 30
(the list you need for display names). For the date it says whether the data is **daily or monthly**. Decide from
that output, not from guesses. The data needs:

- **one date column** (`YYYY-MM-DD`, or a date-time whose first 10 characters are that; months written `YYYY-MM`
  get `-01` added in `data/showcase.csv`) covering at least twice the
  period you show, so the screen can compare with the period before. Daily data (many dates a month) uses
  `periodDays`; monthly data (one date a month, such as an HR or finance export) uses `periodMonths`. Weekly or
  quarterly data does not fit: tell the user;
- **at least one number to sum** (the measure);
- **text columns** to split by: one with 2–6 values for colors, one with many values to rank.

**The screen only sums.** Every number it shows is a sum over the rows of the period, or a sum divided by a sum.
So only **flows** can be summed: things that happen (sales, sessions, tickets, hires, exits). Two kinds of column
must never be the measure or a `{ sum }` KPI:

- **Averages, rates and shares** (`avg_tenure_years`, `conversion_rate`): their sum means nothing. Use them only
  when the CSV also has their parts, and divide the parts (an average ticket is sales / transactions). Otherwise
  leave the column out and tell the user.
- **Counts at a point in time** (`headcount`, `balance`, `inventory`, `open_tickets`): summed over 12 monthly
  rows they count the same people 12 times. Show the flows instead (hires, exits). A point-in-time count may
  still be the **denominator** of a rate: `exits / headcount` over 12 months is exits per person-month, an
  honest average monthly rate (name it so: "Exit rate / mo").

- **Counts of different people** (`unique_users`, `listeners`, `active_customers`): one person counts again on every
  row, so a sum over days is too high. Leave the column out and tell the user.

`check:showcase` prints a note when a summed field's name looks like one of the first two kinds.

**A column of your own** may be added to `data/showcase.csv` when each row's value follows from that row alone: a
part of the measure (`visits_65plus`: the visits on rows of that age, else 0) when there are too few numbers for two
KPIs, or an average turned back into its sum (`wait_minutes` = average wait × visits) so that it can be divided
again. Never estimate. Tell the user which columns you added: the Tableau source needs the same calculated fields.

## 3. Choose the roles (`recipe.data`)

| Role | Pick | Limits and what happens past them |
|---|---|---|
| `date` | The date column | — |
| `periodDays` | Daily data: the days shown, compared with the same number before. **28 by default** (four whole weeks); 14 or 7 for short data. With a weekday view only 7, 14, 21 or 28, so every weekday is counted the same number of times (30 days hold five Fridays and four Mondays, and Friday would look larger). 30 or 31 only without a weekday view | 7–31 |
| `periodMonths` | Monthly data (instead of `periodDays`): the calendar months shown, compared with the same number before. 12 by default; whole months only, so a month of 28 or 31 days never holds two dates | 3–12 |
| `measure` | The number the screen is about: sales, sessions, tickets. `format`: `currency` for money, `count` otherwise. `good`: `"down"` when less is better (tickets, cost, errors) | — |
| `series` | The colors: a text column with **3–6 values** that answers "made of what?" (product, channel, category) | Past 6: the top 5 plus Other |
| `filter` | The top-bar tabs: a text column with **2–4 values** that people compare as separate worlds (region, device, priority). Leave it out if none fits | Past 4: the top 3 plus an Other tab |
| `filterOrder` | When the tab values have an order people know: Low, Normal, High, Urgent; small to large; regions east to west (関東, 中部, 関西). **Always for Japanese values**: without it they are sorted by character code, which means nothing to a reader | Otherwise tabs are in alphabetical order (A–Z) |
| `ranking` | The right panel: a text column with **many values** worth naming (store, page, agent), and an optional `detail` column with **one value per ranked thing** (a store's country, a page's section, an agent's team). A column that varies within one thing (a page's visitors' countries) is not a detail | Top 8 shown; any thing can be found by name and pinned ("you are here") |
| `goal` | Timeline only (section 6): a goal column, or a number the user gave. Leave it out otherwise | — |

Rules (`check:showcase` enforces them): exactly one of `periodDays` and `periodMonths`; a weekday view only with
`periodDays` 7, 14, 21 or 28; `filter` and `series` differ; `ranking` is not the series; every name is a key of `showcaseCsvFields`; with `data/showcase.csv` present,
a detail must have one value per bucket, the data must cover the whole previous period, and the dates must fit the
period (daily data for `periodDays`; every month present, and a last month that is whole, for `periodMonths`).
Folds into Other are printed as notes.

In the layouts with a ranking panel (`stage`, `timeline`) the ranking should stay full under every tab: if a tab leaves fewer than 8 values to rank (a region with only 3
offices), rank a field that every tab has (departments) instead. When the ranked things are what the user asked about
and no other field has 8, keep them and leave the `filter` out.

`fields.ts`: the keys are your logical names (use the column names, in camelCase when they have underscores).
List only the fields the recipe uses. `showcaseTableauFields` has the same keys with the Tableau field captions:
if the user has not told you the data source name and captions, keep the CSV names and tell the user they must
be confirmed before publishing.

## 4. Choose the views (`recipe.views`)

Every view splits the measure into buckets, and each bucket into the series colors. Pick **3–6 views** (2 is
allowed); the first one opens the screen, so make it the one that tells the most (usually the date view). Give the
screen **different forms**, so each switch shows the data from a new side: one date view, one view of the things
(treemap or beeswarm), one of a few categories (bubbles or waffle), and a dumbbell or a bridge when the change
matters.

| Your data has | What the viewer should see | Form | `by` |
|---|---|---|---|
| The date (always), daily | the days in order | `bars` | `{ date: "day" }`: every day of the period (needs `periodDays`) |
| The date (always), monthly | the months in order | `bars` | `{ date: "month" }`: every month (needs `periodMonths`) |
| Daily data, 14–31 days | the weekly rhythm as a month page: weekends, a busy Friday | `calendar` | `{ date: "day" }` (needs `periodDays`); each day filled to its size, the largest day full |
| A weekly rhythm, daily data, when a calendar is not shown | Monday to Sunday summed | `bars` | `{ date: "weekday" }` (needs `periodDays` 7, 14, 21 or 28) |
| Hours 0–23 | the hours in order | `bars` | `{ field: "hour", order: "number", label: "hour" }` |
| Another ordered column (steps, size bands) | the steps in order | `bars` | `{ field, order: "number" }` or `order: "name"`; up to 31 buckets (never folded, so more draws thin) |
| An unordered column with 9–15 values (departments, categories) | the largest first | `bars` | `{ field, order: "size" }`: every value kept |
| Many things compared by size (stores, pages, agents; best 10–24) | who is big | `treemap` | `{ field }`, with `detail` (one value per bucket) for the hover line. Past about 25 the small cells lose their names; past 60, the smallest fold into Other |
| Many things, 12–200 (stores, agents, pages) | the spread: clusters, gaps, the one far out | `beeswarm` | `{ field }`, `detail` allowed; one dot per thing in a lane per series, placed by value. Never folded; past 200, check:showcase fails. Pair it with a treemap of the same field: the cells fold into dots |
| A few categories (channels, methods, types, 3–8) | parts at a glance | `bubbles` | `{ field }`; past 8, the smallest fold into Other |
| A few categories (3–8), when counting matters | how many of a fixed amount each one is | `waffle` | `{ field }`; each square is one round amount (the key at the top left says how much), at most about 150 squares for the largest; past 8, the smallest fold into Other. When the largest is more than about 50 times the smallest, the small ones round to a square or none: use bubbles or bars |
| Up to 12 categories (countries, teams, departments) | what grew and what shrank since the previous period | `dumbbell` | `{ field }`; previous total (outlined) and current total (filled), with a key above the rows (`dumbbellKey`), the line in good- or bad-news color (`measure.good`); past 12, the smallest fold into Other. Shows totals, so the series colors rest here |
| Up to 8 categories, or the series themselves (products, channels, ticket types) | what drove the change: which parts added and which took away | `bridge` | `{ field }`; the only form that may group by the series field. Each row is one category's change from the previous period, a step that starts where the one above ended, largest rise first; the last row is the net change (a bar from zero). Steps are in good- or bad-news color (`measure.good`); past 8, the smallest *changes* fold into Other. The measure is summed, so a bridge is always additive; never use it for an average |

Pie, donut, radar, gauge, 3D and Sankey charts are never used as a view (the `flow` layout is its own thing: its streams answer the hand). A `calendar` is not a color heatmap: it keeps the
series colors and fills each day, so the bars of the day view fold into weeks when the user switches.

Only `treemap` and `beeswarm` take a `detail`; on any other form it is an error.

Do not group a view by the series field (every bucket would be one color), except a `bridge`, or by the filter field
(one bucket per tab). A view id is a key in `showcase.ts` under `views`; keep ids short and meaningful (`day`,
`page`, `channel`).

Two more things show up by themselves, by fixed rules in kit code; the recipe never turns them on or tunes them:

- **Unusual days** (daily recipes of 21 days or more, so each weekday has at least 4 other days to compare with;
  on a `{ date: "day" }` bars or calendar view): a day whose total is far from its own weekday's other days, in
  both periods, gets a soft glow (a ring on the calendar) and a key at the top; its hover details say how far
  ("+61% vs a usual Tuesday"). The rule: modified z-score of 3.5 or more against at least 4 days of the same weekday, and at least 25% from their median. When more than one day a
  week qualifies, the series is just uneven and nothing glows. Many data sets have no unusual day: that is the
  honest answer, not a bug.
- **Concentration** (10 or more things in the ranking field): a line under the ranking rows says how much of the
  total the top 8 hold ("Top 8 of 45: 31% of the total").

## 5. Choose the KPIs (`recipe.kpis`)

Two or three rows under the headline (the headline is the measure's total and its change).

- `{ sum: field }` for a total (`format: "count"` or `"currency"`).
- `{ divide: [numerator, denominator] }` for an average or rate: `"currency"` for money per thing, `"decimal"` for
  things per thing (two decimals, no unit: put the unit in the name, "Resolve (min)"), `"percent"` for a
  share (conversions / sessions).
- `good: "down"` when less is better (resolution time, reopen rate).

Numbers are formatted for you: a `currency` total has no decimals and from a million is shortened to three
figures ("¥12.7M", "$1.55M", "￥1,268万"; the headline from 100 million, "¥125M", "￥1.25億"); a `currency` average keeps the currency's own decimals ($8.42, ¥662). Set `currency` in
`src/dashboard.config.ts`; never switch a money KPI to `count` to hide decimals. A KPI name and its value share one
row: `check:showcase` notes when they do not fit together on this data, and then the name must be shorter.

Pick KPIs that explain the headline: what it is made of (transactions, sessions) and how well (average, rate).

## 6. The layout and the look

The screen is a **layout** × a **look**, and the user chooses both on the pick page, with this data in them: never pick
on your own. `npm run pick -- --purpose "<purpose>" --ask <id> --show "<what to show most>"` works out which layouts fit and in what
order; with `npm run dev` running, the page is at http://localhost:3000/pick/. `npm run pick -- --apply` writes what was picked into the
recipe (`layout`, `look` and `switcher`); `npm run pick -- --layout <name> --look <name> --switch <name>,<name>` does the same from words.

`switcher` is optional: two or three layouts, the recipe's `layout` among them, that the finished screen offers as buttons. Only what the user
asked for goes in. `check:showcase` compares the numbers of each with the CSV. A filter tab stays when the next layout has tabs, and comes off, with a
line that says so, when it has none. A layout that needs a computer screen has no button on a phone.
`npm run pick -- --switch none` takes the buttons away.

**Layouts** (`recipe.layout`, default `"stage"`):

| Layout | What it shows | Fits when | Sample image |
|---|---|---|---|
| `stage` | One large chart that morphs between the recipe's 2–6 views; the ranking panel on the right | Always | `looks/<look>.png` |
| `timeline` | The ranking field races through the period: ranked bars (the series stacked in each) reorder as a time scrubber plays the period day by day (or month by month); a faint band behind each bar is the same thing at the same point of the previous period; the right panel lists the things that climbed or fell most since the scrubber's "compare from" mark. The KPIs and the series panel show the period up to the scrubber, compared with the previous period up to the same point | The purpose is change over time or which items lead, and the ranking field has **6 or more** values over a period of **6 or more** days or months | `looks/<look>.timeline.png` |
| `particles` | No panels: the total as up to about 1,600 dots, each one the same round amount, that fly into new groups scene by scene. The scenes come from the recipe as it is: the whole, the `filter` values, the `series`, up to two of the `{ field }` views, then the days or months (five at most). A dot keeps its color in every scene. Holding or dragging pushes the dots aside; a tap or hover shows the value; play sends the scenes one after another. Also fits a phone, held either way | Always. Best when the question is what the total is made of, or when people will touch the screen | `looks/<look>.particles.png` |
| `faceoff` | The screen in two halves, one thing of a field in each: totals on top, mirrored bars from a center spine on one shared scale, and a dot per day (or month) on the winner's side. Tap a name to choose another opponent, swipe or play to meet one after another; the winner pushes the center line. The switch splits both by the `series`, by weekday, or by a `{ field }` view that crosses the compared field (three at most). Also fits a phone, held either way | The question is how two of them differ: countries, teams, channels, plans. Needs **2 or more** values in the compared field; best with up to about 20 that people know by name | `looks/<look>.faceoff.png` |
| `deck` | The recipe's views as full-screen scenes: one statement, one figure in the largest type the screen allows, and the chart from edge to edge under it. The filter tabs stay in sight, a name in the color key lights that series in every scene. Between views of different things the marks join into one band per series and leave it again. Play, arrow keys or a swipe step through. Also fits a phone, held either way | Always. Best when someone presents the screen: a keynote, a big screen, a meeting | `looks/<look>.deck.png` |
| `mosaic` | (Not dealt; only when the user asks for it by name.) The total as one surface without panels, cut into columns: a column's width is its share of the total, the height of a color its share of the column. Every scene cuts the same total along another field: the `filter`, up to four `{ field }` views, then the weekdays or months (five at most). Between scenes the columns level out to the overall mix and part again. A tap widens a column; a name in the color key puts that series on the baseline, where its columns can be compared. Also fits a phone, held either way | The question is how the mix differs: products by country, reasons by team. Needs **two or more** cuts; flat when every group has the same mix (`check:showcase` says so) | `looks/<look>.mosaic.png` |
| `splitmap` | Size against growth, without panels: every circle stands further right the larger it is and higher the more it grew since the period before; its area is its total. A few things far off the rest stand on an edge marked "≥" or "≤", so the others get the height; new things have a lane above, things with nothing now a dashed mark in a lane below. Where circles lie on one another ("+1" when one is all but hidden), pressing again brings the next one to the front. It opens on the top groups (regions); then every circle splits into the ones below it (countries, then stores), which fly to their own places and keep the color of their top group. A tap or hover shows the values; pressing a circle that stands alone goes inside it (so does pulling two fingers apart, or the wheel): its parts take the whole chart, and the line above, Esc or two fingers together lead out again. A name in the color key lights that group; the scene bar or play changes the level. Also fits a phone, held either way | The question is which things are large, which grow, and which stand out from their group. Needs a `{ field }` view with **4 to 80** things; best when a filter or the series sits above it | `looks/<look>.splitmap.png` |
| `drop` | Every thing (a store, an agent) is a ball that falls into the bin it belongs to; its area is its total, and the larger ball pushes the smaller ones aside. The bins are sorted anew scene by scene: by the fields that hold the things (region, country), by growth against the total, by the series each one has more of than the others do. A ball can be grabbed and thrown, and flies home to its bin; a button shakes them all. A pile's height is no total (large balls leave gaps): the thick bar on the floor under each bin is. A tap or hover shows the values of a ball or, on its name, of a bin; a name in the color key lights that group; the scene bar or play changes the scene. Also fits a phone, held either way | People will touch the screen, or the question is which kind of things there are and how the big and the small ones spread over them. Needs **6 to 80** things | `looks/<look>.drop.png` |
| `magnets` | Every thing (a store, an agent) is a circle, and every magnet stands for one property: growth, size, a ratio KPI, the share of a series. The more a thing has of it against the others, the closer it is drawn. The viewer drags the magnets, puts more in from the shelf at the bottom or takes them away, and sees which things move together. Three arrangements to start from: growth alone, size against growth, the series against one another. Hover or tap a circle for its values and a line to every magnet that pulls it. Also fits a phone, held either way | The question is which things are alike, and in what; people explore together (a workshop, an analysis meeting). Needs **8 to 150** things that differ in more than size | `looks/<look>.magnets.png` |
| `guess` | The period as one line, cut in two: the first half is drawn, the second half is an empty frame. The viewer draws the rest in it with a finger or the mouse; then the real line runs over the drawing, a bar at every step shows the gap (in the color of good or bad news), and one sentence says how close it was, against going on at the same pace. The headline shows the first half until then. The scenes are the whole and the `filter` values (the `series`, when there is no filter). Play draws "the same pace as before" by itself and answers it, scene by scene. Hover or tap a day for the values; arrow keys draw too. Also fits a phone, held either way | People should think before they see: a workshop, a training, an audience that believes it knows the numbers. Needs **6 or more** days or months; dull when the second half repeats the first (`check:showcase` says so) | `looks/<look>.guess.png` |
| `zipper` | Two things along the period, as the two rows of teeth of a zipper. Pull the slider (or press the button, or use the arrow keys): it runs along the days or months, and the teeth open as wide as the two **running totals** have drifted apart so far, on the side of the one that is ahead; the headline says by how much, and when the lead changed hands. The scenes are up to three pairs, chosen by the kit: the filter tabs, the compared things and the series whose lead changes and stays close come first. Hover or tap a step for its values. Also fits a phone, held either way | The question is when a gap opened, or who caught up when. Needs **6 or more** days or months; dull when one leads from start to end in every pair (`check:showcase` says so). For everything else about two things use `faceoff` | `looks/<look>.zipper.png` |
| `cards` | Every thing is a card that shows its mix as shares of its own total. Lay one card on another: what both have fades away and only the difference stays, on the side of the one that has more; the headline names the row in which they differ most, in points. All cards and all pairs share one scale, so little left means alike. The scenes are the ways to split the things: the series, the weekdays, the `{ field }` views that cross them. The button lays the most different card on top. Also fits a phone, held either way | The question is what makes one differ from another, whatever its size. Needs **3 or more** things (the 12 largest are in the hand) whose mix differs | `looks/<look>.cards.png` |
| `strings` | Every line over time is a string. Pluck one, and those that move alike ring with it, the closer the louder, the others stay still; one that moves some days later rings later. Drag one onto another to lay it over: it slides to the days on which the two fit best, and the headline says "moves 2 days earlier"; slide it on by hand to try others. Where both rise or fall together the line glows, and the line below gives the match (1.00 = the same movement, 0 = nothing in common). **Weekday habits and steady growth are taken out first**, and when most lines still go together (a season), so is the wave they share: with them nearly all lines look alike; matches that chance could have made are not shown. Hover or tap for a day's value and how far it is from usual. Also fits a phone, held either way | The question is which things move together, and which follow days later. Needs **3 or more** lines without gaps over **28** days or **12** months (both periods together). In about half of all data nothing moves alike: then `check:showcase` says so and the deal passes over it | `looks/<look>.strings.png` |
| `balloons` | Every thing is a balloon on a string as long as its value. Pull one up or down, or hold it so that it fills: the headline says "if it grew by 23%: past X, to no. 4", what the next place would take and what it means for the total; a dashed ring stays where it really is, and past anything the data has seen it trembles. Only the string says the value, the balloon swells just enough to be felt. It never bursts, so first place can be tried. The button lets the tried one pass the next; where less is better (`good: "down"`: costs, returns) everything goes the other way, below the next smaller one. The scenes are up to four fields (the `filter`, the `series`, the views), the largest 12 things of each. Also fits a phone, held either way | People ask "what would it take": targets, rankings, reviews with a team. Needs **3 or more** things that are not worlds apart | `looks/<look>.balloons.png` |
| `droplets` | Every group is a drop of water, its area its total. Hold one over another for a moment and they run together, **also those that no field puts in one group**, as one with their sum; press a drop twice, or draw a stroke across it, and it falls into its parts. The bar at the bottom is the whole: the chosen drop stands first, so its length is its share of everything. The button puts all back. The scenes are the levels of the nested fields, as in the split map. Also fits a phone, held either way | People add things up on the spot: "these three stores together", a territory, a bundle. Needs **4 to 80** things. For size against growth use `splitmap`, which cannot add across groups | `looks/<look>.droplets.png` |
| `knockout` | Every thing is a tower of the same parts (the `series`), as high as its total. Swipe a block sideways (or press it twice, or use the button): that part flies out of **every** tower, they drop, and then change places by what is left; ▲ and ▼ say by how many places, and the headline says what the total is without it and who climbs and falls most. What is out lies below as chips; a press puts it back. The scale never changes, so heights stay comparable. The 12 largest towers stand at once, others come in when they climb. The scenes are the `filter` and the `{ field }` views whose things hold several parts. Also fits a phone, held either way | The question is who depends on what: "the ranking without coffee", losing a product or a channel. Needs a series with **3 or more** values and **3 or more** things; dull when nobody changes places (`check:showcase` says so) | `looks/<look>.knockout.png` |
| `balance` | Things as weights, their area their value, on the two pans of a balance or on the shelf below. Drag one onto a pan or press it; the beam tips to the side that comes to more, **any number against any number**. The angle follows one rule for every pair of sums and does not depend on where a weight lies; both sums stand under the pans, the difference in the headline. The button looks for the few that together weigh the same as the left pan, never gives a worse match than the one that lies there, and then goes on to the next thing. It opens on such a near tie. The scenes are up to four fields, the largest 14 things of each. Also fits a phone, held either way | People ask "how many of these make one of those", "do these two make up for that one". Needs **4 or more** things. One against one along the way: `faceoff` or `zipper` | `looks/<look>.balance.png` |
| `water` | Every day (or month), or every thing, is a peak as high as its value. Drag the water up or down, or press a peak to bring it to that height: the peaks above it stay in full color, each with a dot on its tip, and the headline counts them, with their share of the total and, for up to three colors, how many of each. It opens at the average, and the button goes back there. Peaks are never joined: nothing lies between two days. Weekends have a color of their own; things stand by the `filter`'s color. The water's color is a token of the look and stands for no series. The scenes are the period and up to three fields. Also fits a phone, held either way | The question is how many pass a level, and which: good days, busy days, stores above a line. Needs **6 or more** days or months, or a field with **8 to 60** things. No target is needed, and none is invented | `looks/<look>.water.png` |
| `jackbox` | (Not dealt; only when the user asks for it by name.) Every thing is a circle on a line by how much it changed since the period before. Press one and **what its change is made of** jumps out of a box: a head on a spring for each part (the `series`), up for more, down for less, beside the change of the whole. Push a head back in and the whole shows the change as if that part had stayed the same; the real figure stays beside it | The question is what made one thing grow or shrink, one at a time. Needs **3 or more** things and rows in the period before | `looks/<look>.jackbox.png` |
| `hops` | (Not dealt; only when the user asks for it by name.) The same circles; press one and it hops from where it was to where it is now, **one hop for each part of its change**, over the line for more, the largest first, then back under it for less. Press an arch to take it out and the thing lands where it would be without it | The same question as the jack-in-the-box, with the parts one after the other. Needs the same | `looks/<look>.hops.png` |
| `flow` | The total as a river of balls, each the same amount, from one field through the `series` to another; every stream always holds as many balls as its amount has (the rest of an amount is a smaller one), and all run at one speed, so a large stream is crowded and a small one nearly empty; each column carries its name, and the headline says which way it goes and which stream is widest. Press a bar and it closes like a sluice: its balls pile up, the headline says what is left "without" it and which bar elsewhere loses the largest share. Press again, or the chip, and it runs on; a long press closes only while it lasts | The question is what runs where: which region buys which product, how it is paid. Needs two or more series and a second field to run to; a field that belongs to another one gets a river of its own | `looks/<look>.flow.png` |
| `trail` | Every thing is a circle, to the right by its amount, up by its change since one period earlier; a moment is 7 days (or 3 months) together. Time runs once, slowly, and everyone wanders to where it is now; the one that turned most is lit, and the headline says what became of it ("Now shrinking"), from what to what; pull a circle back **along its own way** and time goes back for all of them. The view goes near to the chosen way when it is short (the wheel or two fingers bring it nearer to the pointer or back, a drag beside the circles moves it, a press there shows all again; the arrow keys go through time); the way runs from thin to thick, with a dated point every 7 days (or 3 months) | The question is how each thing came to where it is, and whose growth turned. Needs **3 or more** things that have rows all the time (the 14 largest are shown), a period of **10 days or 6 months** at least, and rows in the period before | `looks/<look>.trail.png` |
| `coil` | (Not dealt; only when the user asks for it by name.) The days of this period and the one before as one tape of bars, rolled up. With the right number of days to a turn (5 to 9; with months 3, 4, 6 or 12) the peaks fall into line, and the headline says so. The oldest step is outside, the newest in the middle. Pull it **sideways** and it rolls out; press a bar and all of its place in the turn (every Saturday) are lit, with their average | The question is whether something comes back every so many days or months | `looks/<look>.coil.png` |
| `dice` | Every thing is a dot in a box; one face shows two of its numbers (size, growth, the ratio KPIs, shares of the `series`). **Push the box** sideways or up and it rolls: another number comes to the front, and the headline says whether the two go together, and whether they still do within one color. It opens on the size and what goes with it best | The question is which two numbers go together. Needs **8 or more** things with rows in the period before and **3 or more** numbers that tell them apart | `looks/<look>.dice.png` |
| `town` | Every thing by every part of the `series` as a plane of pillars: up for more, down for less than in the period before, in two colors for just that. It opens at an angle; **turn it** and the pillars pile up into one tower for each part, or, from the other side, for each thing, with a thick line at the difference; from above it is a map. The headline names the tower that moved most and says whether that is common to most, the work of one, or neither. The chips and the button go to the same sides; a press on a pillar or a name lights it. Also fits a phone, held either way | **The whole picture, and piling it up.** The question is whether a change is common or local: "did coffee fall everywhere, or in one country". Needs **3 or more** things (the 16 largest stand there), two or more series and rows in the period before | `looks/<look>.town.png` |
| `curtain` | Every part of the `series` is a lane from less to more; every thing hangs across them as a string of beads, each where its change in that part lies, as large as the thing, in the color of its `filter` group. A thick line marks the average, the sums stand on the right. **Pull a string out** and every sum and average says what is left without it; the chip hangs it again. Press two strings to compare them. The button takes out the one that did most, up to three, then hangs all again | **Taking one out, and holding two against each other.** The question is who carries the change, and what is left without that one. Needs **3 or more** things (24 at most) and rows in the period before | `looks/<look>.curtain.png` |
| `cloth` | Every part of every thing as a bar, as high as its change, under a cloth as high as it would be had that part grown there as it did over all. **Pull the cloth away** to the right and each bar comes down by what is common; what stays is its own, and the three that stand out most are named. The chips sort by part or by thing | **The difference from the pace, and the exceptions.** The question is who did better or worse than the trend of the same part. Needs **3 or more** things (16 at most) and rows in the period before | `looks/<look>.cloth.png` |

The timeline has no view switcher: `views` are still required (the same 2–6, they keep the recipe valid for the
stage), but the timeline screen does not show them. Clicking a bar picks that thing (its pin shows its rank at the
scrubber's "up to"); the series panel's switch shows the race as amounts or as an **index** (each thing against
its own total at the same point last period = 100, so a small store that grew fast leads). The deal tries
every layout on `data/showcase.csv` (`scripts/layout-fit.mjs`): it leaves out those that do not fit, and the data
decides between those the user's words do not. An amount below zero (returns, corrections) fits only `stage`,
`timeline` and `deck`: the others draw areas or bars from zero. `check:showcase` fails a timeline recipe whose period or
ranking field is too short.

`docs/gallery/support-desk-timeline.png` shows it on the support-desk example (`npm run example -- support-desk`,
then `?layout=timeline`): agents who handle many tickets climb and fall as the days play.

The particles layout needs no entry of its own. Three choices you already make decide how good it is: the `filter`
(2–4 values make the first regrouping), a `{ field }` view with **3–8 values** (a scene of its own; a field with many
things, such as 45 stores, is left out when Other would hold more than half; with a `filter`
only one such view gets a scene, the ranking field's first, then in your order), and the `series` order by size (the
bands). It has no filter tabs, because the filter is a scene, and no ranking panel. The name of a scene is the
view's name, `filterLabel` for the filter; keep them to 5 characters in ja so five fit on a phone.

The mosaic needs no entry of its own either. A cut has up to 14 columns, then Other; a field is left out when Other would
hold more than half. Columns stand by size; give a view with ordered groups (age bands) `order: "name"`. The picture is as good as
the differences: choose as `series` the field whose mix differs most between the groups (`check:showcase` notes a flat one). It has no filter tabs, because the filter is a cut.

In the split map, the drop and the magnets layout the viewer can draw a loop around some things: a rubber band snaps around them
and says how many they are, what they add up to, their share of the total and their change. Pulling the band takes in more; a tap beside it or Esc lets
go. It needs nothing in the recipe.

The split map needs no entry of its own. The kit reads from the data which fields nest: every store lies in one country,
every country in one region. The candidates are the `filter`, the `series` and the fields of your `{ field }` views, so give
every step of a hierarchy a view (the retail example has `country` and `store`). It shows the longest chain, three levels
at most, the ranking field last when it can; a field that crosses the others (payment type) is no level. When nothing
sits above the things it opens on the whole, as one circle. A thing with nothing in the period before is no riser: it
stands in a lane of its own, named "New". The few that changed far more than the rest stand in a strip at the end of the growth scale, the largest change furthest out. It opens on the level of your first view when that is a `{ field }` view of the chain, so put the
things the user asked about first (the name of the view is the name in the bar). The top level gives the colors (six at most); when nothing sits above the
things, all circles have one color, and `check:showcase` says so. It has no filter tabs, no ranking panel and no Other.

The drop layout needs no entry of its own. The balls are the ranking field's values (when there are fewer than 6 or more
than 80, those of another `{ field }` view). A field sorts them when every thing has one value of it, so give each step above the
things a view or make it the `filter`. Two scenes come from the measure alone: **Growth** (against the total's own change)
and **Stands out** (the series whose share in the thing is highest against its share in the total). It holds up to 12 bins side by side, 8 on a phone held
sideways and 4 on one held upright, then Other; a scene that would be mostly Other is left out. When nothing sits above the
things, a ball has the color of the series it stands out in, and the headline says so. The names of the bins stand side by side: keep them to 12 characters.

The magnets need no entry of their own. The things are chosen as in the drop layout. The magnets are growth, size, up to two
**ratio KPIs** (`divide`; a plain sum would only repeat the size) and the shares of the four largest series, so a good
ratio KPI is worth a magnet. A property that is the same for every thing is left out. The pull goes half by rank, half by amount,
and the strongest thing always gets the place closest to a lone magnet. A thing without a period before is only an outline while the growth magnet
stands. Keep the names of the things to about 12 letters or 6 Japanese characters (in `values`; ask before you shorten the
user's own names): longer ones do not fit on small circles, here and in the drop layout, and show on hover only. Their names are the KPI names and the series names: keep them short.

The guess needs no entry of its own. Half of the period is hidden, with days in whole weeks (14 of 28); weekends are shaded, because
people guess by them. Prefer a period in which something happens in the second half, and a measure people have a feeling for (sales,
visitors), not a ratio. Better and worse follow `measure.good`. The total is hidden until the answer, so do not write it into the title.
It has no color per series, no filter tabs (the scenes are the tabs) and no ranking panel.

The zipper, the hand of cards, the strings, the balloons, the droplets, the knock-out, the balance and the water need no entry of their own. The zipper, the cards and the
strings play with the compared field (`versus`, else the ranking field). The balloons, the balance and the water take the `filter`, the `series` and the fields of the
`{ field }` views, so give each a view; the knock-out takes the same fields as towers and the `series` as their parts, so choose a series
that every thing holds several values of. Balloons, balance and knock-out open on the `ranking` field when a `{ field }` view (or the `filter`) names
it and it has 15 things at most, so give what the user asked about a view. The droplets take those of them that nest, as the split map does: a field that crosses the others (a product
sold in every office) is no scene, so for "how does the mix differ" use the cards. Each of them does its own thing once when it opens, and its headline says in words
what is on the screen instead of the total: keep the names of things and values short (about 12 letters or 6 Japanese characters),
because they stand in the largest type. The zipper compares **running totals**, never single days: "caught up" on it is the day the total since the start of the period did, so say so to the user. The cards compare shares, never sizes. In the strings, "alike" is not a
cause, and the screen says so. What the balloons and the knock-out say is arithmetic (everything else stays as it is), not a forecast. A measure below zero anywhere rules all eight out.

The jack-in-the-box and the stepping stones need no entry of their own either. They answer "what made this one grow" for each single
thing, so they need rows in the period before. The fields are the `ranking` field and those of the `{ field }` views; the parts are the
`series` (for the values of the series itself, the `filter`, else the first of those fields), so choose the series people would
name as a reason. Six parts at most stand on their own, the rest is Other; of more than 60 things those that changed most are there,
and the screen says so. A part is a share of the change, **not proof of a cause**: say "most of it is sandwiches", never "because of
sandwiches". The two show the same numbers: the box compares the sizes of the parts, the stones add them up one after another. Side by side in a switcher they repeat each other, so offer both only when the user asks. Their tabs carry the names of the views: name a `{ field }` view after its field ("Route"), not after what it shows ("Growth").

The flow needs no entry of its own, but it needs fields: the `filter` (else the field with the fewest values) stands on the left, the `series`
in the middle, and each other field of a `{ field }` view is a tab on the right (twelve bars at most, the rest is Other; an end that is mostly Other
is left out). A field that belongs to the left one (a country to its region) is no end: it gets a river of two columns, from it to the series. So for "where does it come from and where does it go" make the start the filter, what it passes through the series, and the end a view.
What a closed bar says is arithmetic (everything else stays as it is), not a forecast.

The trails need no entry either: the fields are the same as the balloons', the period must be 10 days or 6 months at least, and the period before must
be there. The 14 largest things are shown, and only those that have an amount all the time; the screen says so when some are missing. The figure in the
headline or the note is one moment (7 days or 3 months), **not the total of the period**: say so when the user compares it with another screen.

The coil needs no entry: 28 days or 24 months of data are enough, this period and the one before together. "In line" is the part of all ups and downs that the place in the
turn explains, corrected for chance; under 50% the screen says that nothing comes back. That is a finding too: say it to the user before they show it.

The dice need no entry either, but numbers to roll to: a ratio KPI (`divide`) adds a side. The things are the magnets' (the ranking field, 8 or more), without those that were not
there before. "They go together" compares the order of the things, not a cause: never word it as one. Two shares of the same whole pull apart by themselves, and the screen says so.

The turning town, the bead curtain and the tablecloth need no entry either: they show the same numbers (each part's change in each thing of the `filter` and the
`{ field }` views), so offer more than one of them in a switcher only when the user asks. "Common to all" is a count (three quarters of the things went the same way), and what is under
the cloth is arithmetic (the part's own growth over **all** things, times what the thing had before), **not a forecast or a cause**: say "Brazil's sandwiches grew by more than sandwiches did in general", never "because of".

The face-off has one optional entry, `versus: { field }`: whose values meet (default: the ranking field). Name a field
when people compare something other than the ranked things: the retail example ranks 45 stores but compares countries
(`versus: { field: "country" }`). It may be any text field except the series. **When the user names two things**
("when did A catch up with B"), add them, spelled as in the data: `versus: { field: "store", pair: ["A", "B"] }`. The face-off, the zipper
and the hand of cards open on them. A `{ field }` view becomes a breakdown
only when both sides can have its values: payment types cross countries, stores do not. It has no filter tabs, no KPIs
and no ranking panel. The screen opens on the first two neighbors among the ten largest that make a contest (the loser wins at
least a fifth of the days). Things that have one series value each (an artist's genre) are not split by the series.
When people compare things, also give the recipe a dumbbell of that field: it shows at once which of them grew. With `measure.good: "down"` the smaller value wins a day.

The deck needs no entry of its own: its scenes are your `views`, in your order, so put them in the order a presenter
would tell them. When the user asked for nothing else first, the first place goes to the total over time. The statement of a scene is written by the kit from
the view's form: the first scene the total and its change; bars, calendar, treemap, bubbles and waffle the largest one
and its share; a beeswarm the median; a dumbbell the change of the total; a bridge the net change and its largest
step. Never put such a sentence into the texts yourself.

Every number in the timeline is still a sum (section 2): a total "up to a date" is a running sum of a flow, so it
is honest only because the measure and the `{ sum }` KPIs are flows. Never use the timeline to show a stock.

Under the movers, the timeline's **Compare** panel holds three ways to look again, all kit arithmetic. The KPI panel
says "Adjusted" while the numbers are not the data as it is:

| In the panel | What it does | Recipe |
|---|---|---|
| Goal | The measure against a goal up to the scrubber's "up to", with the gap | `data.goal`, **only when the data has a goal column or the user gives a number; never invent one.** `{ field }`: a summed goal column (a target per day and store), exact under every tab and per ranked thing (a thin mark on each bar). `{ total }`: one number for the whole current period, shown only with every tab and series on, spread evenly over the steps ("Goal pace") |
| Leave one out | The picked thing leaves every sum, rank and KPI: how the whole looks without the biggest store | Nothing: always there |
| What if | A slider lifts one series' measure in the current period by −50% to +50%; bars, ranks, movers, KPIs and the goal gap follow. The previous period never moves | `whatIf: { with: [...] }` turns it on. `with` lists the summed KPI fields that move together with the measure: for "more customers buy coffee", transactions and units move with sales (`["transactions", "units"]`), so the average ticket changes only by mix. A field left out stays as it is, so a ratio over it shows a price-like assumption. List only fields that are counts of the same activity as the measure; leave `whatIf` out when no assumption makes sense for the data |

**Looks**: `look` is a name, nothing else. Each is described in `looks/<name>.md` (read only the chosen one):
`editorial-paper`, `tactile-pop`, `obsidian-stage`, `precision-glass`, `swiss-poster`, `blueprint`, `risograph`
and `aurora-night` today (three dark: `obsidian-stage`, `blueprint` and `aurora-night`). A look sets the colors,
the panels, the heading font, the figures and the motion, on every layout; the series colors follow the order of
the series by size, so you never choose a color for a value. To show the user their own data in a candidate, run
`npm run dev` and open http://localhost:3000/?look=<name>&layout=<layout>.

## 7. Write the text (`src/i18n/messages/showcase.ts`)

Fill every key in `en` and `ja` (typecheck fails when one is missing). Keep them short: they sit in fixed slots.

| Key | Fits in | Example |
|---|---|---|
| `title` | About 24 characters (en), 12 (ja) | "Store performance" / "店舗パフォーマンス" |
| `period`, `deltaNote` | The period pill (about 27 / 13 with the number) and the note under the headline. Use `{days}` with `periodDays` and `{months}` with `periodMonths`; the number is filled from the recipe | "Last {days} days vs previous {days}", "{months} months vs previous {months}" / "直近{months}か月（前{months}か月比）" |
| `views.<id>` | About 9 / 5 characters (up to 6 views share 560 px) | "Store" / "店舗" |
| `kpis.<id>` | About 14 / 7 characters (longer names are cut with "…") | "Avg. ticket" / "平均客単価"; with a unit, "Resolve (min)" / "解決（分）" |
| `measureTitle`, `seriesTitle`, `rankingTitle` | Panel titles, about 20 / 10 characters; `seriesTitle` shares its row with a switch: about 11 / 6. It is also put into sentences ("pile up by …", 「…で積む」), so a plain noun: "Genre", 「分野」, never "By genre", 「分野別」 | "Sales", "Product mix", "Top stores" |
| `tooltipPrevious`, `waffleUnit`, `dumbbellKey` | Chart text of the dumbbell and waffle forms: the previous total in the hover details (`{days}` or `{months}`, and `{value}`), the waffle key (`{value}` is one square), the dumbbell key. Keep them in every data set, also without those forms | "Previous {days} days: {value}", "■ = {value}", "○ Previous   ● Current" / "前{days}日間：{value}", "○ 前の期間　● 今の期間" |
| `filterLabel`, `allFilter` | The tabs' label and the first tab. Keep both even when the recipe has no filter (the type needs them; they are not shown) | "Region", "All" |
| `values` | Display names of data values: every value of the filter, the series, bar and bubble buckets and details (from `npm run profile`). When the CSV values are English, translate them in `ja`, but leave proper names (stores, people, page titles) as they are. When they are Japanese, give **every** value the screen shows an `en` name in `en.values`, proper names too, romanized (渋谷店 → "Shibuya", 大阪市 → "Osaka"), and leave `ja.values` out for them, so the English screen has no Japanese in it. `check:showcase` notes Japanese values without an English name. Series names sit in a narrow column: about 11 / 6 characters ("Organic search" is cut), so give a long value a shorter name too. In the `deck` layout a name can be the headline: about 42 / 23 characters | `Urgent: "緊急"`, `"Feature request": "Requests"`, `営業: "Sales"` |

No numbers, claims or explanations in the text: the screen shows shape and color first, and exact numbers on hover.

## 8. Connect Tableau (when it is published)

`showcaseTableauFields` has the same keys as `showcaseCsvFields`, with the field captions of the Tableau data
source named `tableauDataSourceName`. The Tableau build runs the same recipe on that data source.

## 9. Check it

1. Every command in the Checks table of `CLAUDE.md`. `check:showcase` validates the recipe (rule 8) and, with
   `data/showcase.csv` present, runs it on the data (rule 10): a detail with several values per bucket, a
   missing previous period, or dates that do not fit the period fails. It also prints notes: folds into Other, a
   weekday view over dates missing from the data, display names and titles longer than the lengths in section 7,
   summed fields that look like averages or point-in-time counts (section 2), a KPI name and value (or a series
   name and its figure) that do not fit their row (section 5), Japanese values without an English name (section
   7) and Japanese filter tabs without `filterOrder` (section 3). Act on every note, or say in the report why it
   stays.
2. Start `npm run dev` **in the background** (it keeps running), then run
   `npm run shots -- --out qa-screenshots/showcase`. Leave the server running through the completion report, so
   the user can open the live screen; stop it when the user is done. It shoots every view, its
   hover and the filtered screen in both languages (`-ja-` in the name). The shots need Playwright
   (resolved from the project or a global install, `NODE_PATH=$(npm root -g)`). If it is missing, take the
   screenshots another way, in this order: a built-in browser, `agent-browser`, then ask the user to open
   http://localhost:3000 and look. Open every image.
3. Score them with `review/RUBRIC.md` (every item 4 or higher), next to the chosen look's sample image (`looks/<look>.png`) and the gallery images in `docs/gallery/`
   (the worked examples). Look especially for:
   - a series or tab name cut off or wrapping (shorten the text);
   - a view whose shape says nothing (pick another grouping);
   - an Other bucket or series that dominates (choose a field with fewer values);
   - a KPI panel or ranking with empty rows, also under each filter tab (data too small for the role);
   - a period text or headline that does not match the data's grain (days on monthly data).

At most two rounds of fixes. What still scores under 4 is reported, never rounded up.

## The look, in one paragraph

One large chart fills the screen; panels float over it in fixed places. Shape and color carry the message at first
glance; numbers are one hover away, never printed on the chart. Changing views moves the same marks to their new
places in 0.6–0.9 s, with the motion of the chosen look, the marks starting one after another from the left. Every
part follows the same filter; filter changes glide in under 0.3 s and the KPI figures roll to their new values.
Clicking a mark, a series or a ranking row lights that item in every view and dims the rest; clicking it again, an
empty spot or Esc clears it. The search in the ranking panel finds any thing by name; the chosen thing gets a pin
on the chart with its place in the whole ranking ("7 of 45 · top 16%", the one label shown without a hover), and
keeps the panel's last row when it ranks below 8. Bars and the dumbbell switch between amounts and shares (the
series panel's switch): 100% bars show each bar's mix, the dumbbell shows each category's share of the period's
total. Shares are fixed arithmetic in kit code, never in the recipe. A bridge shows what drove the change; an
unusual day glows on its own, and the ranking says how much its top rows hold. In the timeline layout the same chart plays
through time instead: the bars glide to their new ranks at each step, the names ride with them, and the scrubber's
two marks choose the span the movers panel compares; the Compare panel shows the goal gap, leaves one thing out and
lifts one series by an assumption, all fixed arithmetic in kit code. Nothing else is added: no annotations, no explanations, no
extra panels.
