# Showcase: a new data set

How to show a new data set on the showcase screen with the same look. Read this whole file before you change
anything; the pages in `layouts/` and `looks/` only for what the user picks. The look is already decided; your job is to decide **which data goes where**.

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

`check:showcase` fails when any other file of the kit was changed or added (rule 11).

Never change the Stage (`src/showcase/stage/`), the parts, the chart, `globals.css`, `DESIGN.md` or the checks to
fit a data set. Never add colors, sizes, inline styles or new components. If the data does not fit the recipe,
choose different roles or views (this file shows how), or tell the user what does not fit.

Worked examples are in `examples/<name>/` (`retail`, `web-traffic`, `support-desk` with daily data; `hr-monthly`
with monthly data; weeks and quarters are written the same way): `recipe.ts`, `fields.ts`, `showcase.ts` and `data.csv` (retail has no CSV: it uses the
synthetic rows). `npm run example -- <name>` copies
them into the four places above. Read at least one example before writing your own. For your own data, write the
four files in place (keep each file's imports and export names as in the examples).

## 2. Read the user's file, and look at the data

```
npm run import -- "<the user's file>"
npm run profile -- data/showcase.csv
```

`import` reads an Excel workbook (`.xlsx`, `.xlsm`) or a CSV of any program (UTF-8, Shift_JIS, commas, tabs) and writes
`data/showcase.csv`; the user's file is only read. It finds the table under a title, joins headings of two rows, fills merged cells, leaves out
rows and columns that are sums of others (and compares them with the rows), turns months across the top into rows, and writes
dates as `2026-12-31` and amounts as plain numbers (`1,200円`, `▲300`, `令和7年4月`, 千円). **Never do any of that by hand**, and never open
the file in a script of your own: what `import` cannot tell, the user has to. Its lines:

| Line | What to do |
|---|---|
| `Read:`, `Left out:`, `Note:` | Tell the user, in plain words: each of them can make a total differ from what they know |
| `ASK:` | Ask the user, then run `import` again with the option that the line names. Never choose yourself. When it says "Wrote" as well, the file is there and only that point is open |
| `Problem:` | The file cannot be read as it is; say what the line says |

Options, when a line names them or the user's words do: `--sheet "<name>"`, `--header <row>`, `--year <year>` (of the first month across the top),
`--fiscal-start <month>`, `--order mdy` or `dmy`, `--fill "<column>"` (an empty cell means the same as above), `--scale "<column>=1000"`, `--visible-only`.

`profile` prints every column: date, number or text; how many distinct values; ranges, or every text value up to 30
(the list you need for display names). For the date it says whether the data is **daily, weekly, monthly or quarterly**, and names the period key. Decide from
that output, not from guesses. The data needs:

- **one date column** (`YYYY-MM-DD`, as `import` writes it) covering at least twice the
  period you show, so the screen can compare with the period before. Daily data (many dates a month) uses
  `periodDays`; one date a week uses `periodWeeks`, one a month (an HR or finance export) `periodMonths`, one a quarter `periodQuarters`;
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
again. Never estimate. Tell the user which columns you added: the Tableau source needs the same calculated fields. `import` writes the
file anew, so after running it again add them again. With a single number in the file, the KPIs are parts of it that the chosen field does not
already show: for stores ranked by region, the largest kinds of members rather than the regions.

## 3. Choose the roles (`recipe.data`)

| Role | Pick | Limits and what happens past them |
|---|---|---|
| `date` | The date column | — |
| `periodDays` | Daily data: the days shown, compared with the same number before. **28 by default** (four whole weeks); 14 or 7 for short data. With a weekday view only 7, 14, 21 or 28, so every weekday is counted the same number of times (30 days hold five Fridays and four Mondays, and Friday would look larger). 30 or 31 only without a weekday view | 7–31 |
| `periodWeeks` | One date a week, on any weekday (the same for all rows): the weeks shown, compared with the same number before. 13 by default (a quarter of a year); fewer when the data is shorter than 26 weeks | 4–26 |
| `periodMonths` | Monthly data: the calendar months shown, compared with the same number before. 12 by default; whole months only, so a month of 28 or 31 days never holds two dates | 3–12 |
| `periodQuarters` | One date a quarter, or finer data that ends with a quarter: the calendar quarters shown, compared with the same number before. 4 by default (a year against the year before), 8 when the data has 16 or more (some layouts need 6 steps). The screen names a quarter by its months ("Apr – Jun 2026"), never "Q1": business years start in different months | 4–8 |
| `measure` | The number the screen is about: sales, sessions, tickets. `format`: `currency` for money, `count` otherwise. `good`: `"down"` when less is better (tickets, cost, errors) | — |
| `series` | The colors: a text column with **3–6 values** that answers "made of what?" (product, channel, category) | Past 6: the top 5 plus Other |
| `filter` | The top-bar tabs: a text column with **2–4 values** that people compare as separate worlds (region, device, priority). Leave it out if none fits | Past 4: the top 3 plus an Other tab |
| `filterOrder` | When the tab values have an order people know: Low, Normal, High, Urgent; small to large; regions east to west (関東, 中部, 関西). **Always for Japanese values**: without it they are sorted by character code, which means nothing to a reader | Otherwise tabs are in alphabetical order (A–Z) |
| `ranking` | The right panel: a text column with **many values** worth naming (store, page, agent), and an optional `detail` column with **one value per ranked thing** (a store's country, a page's section, an agent's team). A column that varies within one thing (a page's visitors' countries) is not a detail | Top 8 shown; any thing can be found by name and pinned ("you are here") |
| `goal` | Timeline only (`layouts/timeline.md`): a goal column, or a number the user gave. Leave it out otherwise | — |

Rules (`check:showcase` enforces them): exactly one of `periodDays`, `periodWeeks`, `periodMonths` and `periodQuarters`; a weekday view only with
`periodDays` 7, 14, 21 or 28; `filter` and `series` differ; `ranking` is not the series; every name is a key of `showcaseCsvFields`; with `data/showcase.csv` present,
a detail must have one value per bucket, the data must cover the whole previous period, and the dates must fit the
period (daily data for `periodDays`; every month present, and a last month that is whole, for `periodMonths`; the same for weeks and quarters, and quarters must be the calendar's; with one date a month (week, quarter) the file does not say whether the last one is whole, and a note says when it is
still running, so its rows must go, or looks cut off, so the user must be asked). Up to three days without rows at the first or last edge
are fine when the data has gaps as long inside it (a shop closed on New Year's Day); a note names them.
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
| The date (always), weekly, monthly or quarterly | the weeks, months or quarters in order | `bars` | `{ date: "week" }` (needs `periodWeeks`), `{ date: "month" }` (`periodMonths`), `{ date: "quarter" }` (`periodQuarters`) |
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
figures ("¥12.7M", "$1.55M", "¥1,268万"; the headline from 100 million, "¥125M", "¥1.25億"); a `currency` average keeps the currency's own decimals ($8.42, ¥662). Set `currency` in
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

**Layouts** (`recipe.layout`, default `"stage"`). Each has a page of its own, `layouts/<name>.md`: what it shows, how it is touched, what it
takes from the recipe and what to tell the user. **Read the page of the chosen layout, and of every one behind a button, right after the
choice** (`npm run pick -- --apply` names them), and no others. Before the choice this table is enough:

| Layout | Answers | Wants from the recipe |
|---|---|---|
| `stage` | One large chart that morphs between the views, with the ranking beside it | Nothing more; always fits |
| `timeline` | How the ranking moved through the period; the only one with a goal and a What-if | 6 or more ranked things, 6 or more steps (days, weeks, months or quarters) |
| `particles` | What the total is made of | A `{ field }` view with 3–8 values |
| `faceoff` | How two of them differ | `versus` when people compare another field than the ranked one |
| `deck` | The views as full-screen scenes, told one by one | Views in the order a presenter tells them, three forms or more |
| `splitmap` | Size against growth, level by level | A view for every step of a hierarchy (region, country, store); 4–80 things |
| `drop` | Which kind of things there are; to sort by hand | 6–80 things, and a field above them (filter or view) |
| `magnets` | Which things are alike, and in what | 8–150 things; each ratio KPI (`divide`) is a magnet |
| `guess` | Guessing before one sees | 6 or more steps |
| `zipper` | When a gap opened, who caught up when | 6 or more steps; `versus` as for the face-off |
| `cards` | What makes the mix of one differ from another | 3 or more things whose mix by the series differs |
| `strings` | Which lines move together, which follow later | 3 or more lines without gaps, over 28 days, 16 weeks, 12 months or 12 quarters (both periods together) |
| `balloons` | What it would take to pass the next one | 3 or more things in a view, the filter or the series |
| `droplets` | What any of them come to together | 4–80 things, and fields that nest |
| `knockout` | What is left without one part | A series with 3 or more values that every thing holds several of |
| `balance` | Which of them weigh as much as another | 4 or more things |
| `water` | How many days or things lie above a level | 6 or more steps, or 8–60 things |
| `flow` | What runs where, from one field to another | Three columns, `filter` → `series` → a `{ field }` view: so where it starts is the `filter` (else the field with the fewest values), and where it ends has a view and does not belong to the start |
| `trail` | How each thing came to where it is, whose growth turned | 3 or more things present all the time; 10 days, 7 weeks, 6 months or 4 quarters |
| `dice` | Which two numbers go together | 8 or more things; each ratio KPI is a side |
| `town` | Whether a change is common or the work of one | 3 or more things, two or more series, the period before |
| `curtain` | Who carries a change, what is left without them | The same, at most 24 things |
| `cloth` | Who did better or worse than the trend | The same, at most 16 things |

`mosaic`, `jackbox`, `hops` and `coil` are not dealt; they are there only when the user asks for one by name.

The deal tries
every layout on `data/showcase.csv` (`scripts/layout-fit.mjs`): it leaves out those that do not fit, and the data
decides between those the user's words do not. An amount below zero (returns, corrections) fits only `stage`,
`timeline` and `deck`: the others draw areas or bars from zero.

One recipe serves every layout, so write it for all of them before the choice:

- **What the user asked about gets a `{ field }` view of its own**, and so does every step of a hierarchy (region, country, store). Most
  layouts take their things and their scenes from the `filter`, the `series` and these views.
- Include one `{ field }` view with **3–8 values**, and one of a field that crosses the others (payment type), when the data has them.
- The `series` is the field people would name as a reason, one that most things hold several values of.
- A good ratio KPI (`divide`) is worth more than a third sum: it is a magnet and a side of the dice.
- Name a `{ field }` view after its field ("Route"), not after what it shows ("Growth"): the names of the views are the tabs of most layouts.
- Keep the names of things to about 12 letters or 6 Japanese characters (in `values`; ask before you shorten the user's own names).

Three entries belong to some layouts only. The recipe that came with the project has them for the sample data: **take them out for your
own data**, unless one of these holds:

- `versus: { field }` when people compare another field than the ranked one (any text field except the series). **When the user names two
  things** ("when did A catch up with B"), add them, spelled as in the data: `versus: { field: "store", pair: ["A", "B"] }`. The
  face-off, the zipper and the hand of cards open on them. When people compare things, also give the recipe a dumbbell of that field.
- `data.goal` (timeline) **only when the data has a goal column or the user gives a number; never invent one**.
- `whatIf` (timeline): decide it when the timeline is chosen (`layouts/timeline.md`).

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
| `period`, `deltaNote` | The period pill (about 27 / 13 with the number) and the note under the headline. Use `{days}` with `periodDays`, `{weeks}` with `periodWeeks`, `{months}` with `periodMonths`, `{quarters}` with `periodQuarters`; the number is filled from the recipe | "Last {days} days vs previous {days}", "{months} months vs previous {months}" / "直近{months}か月（前{months}か月比）", "直近{weeks}週（前{weeks}週比）", "直近{quarters}四半期（前{quarters}比）" |
| `views.<id>` | About 9 / 5 characters (up to 6 views share 560 px) | "Store" / "店舗" |
| `kpis.<id>` | About 14 / 7 characters (longer names are cut with "…") | "Avg. ticket" / "平均客単価"; with a unit, "Resolve (min)" / "解決（分）" |
| `measureTitle`, `seriesTitle`, `rankingTitle` | Panel titles, about 20 / 10 characters; `seriesTitle` shares its row with a switch: about 11 / 6. It is also put into sentences ("pile up by …", 「…で積む」), so a plain noun: "Genre", 「分野」, never "By genre", 「分野別」 | "Sales", "Product mix", "Top stores" |
| `tooltipPrevious`, `waffleUnit`, `dumbbellKey` | Chart text of the dumbbell and waffle forms: the previous total in the hover details (`{days}`, `{weeks}`, `{months}` or `{quarters}`, and `{value}`), the waffle key (`{value}` is one square), the dumbbell key. Keep them in every data set, also without those forms | "Previous {days} days: {value}", "■ = {value}", "○ Previous   ● Current" / "前{days}日間：{value}", "○ 前の期間　● 今の期間" |
| `filterLabel`, `allFilter` | The tabs' label and the first tab. The label is also the name of a scene in most layouts: about 9 / 5 characters. Keep both even when the recipe has no filter (the type needs them; they are not shown) | "Region", "All" |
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
   the user can open the live screen; stop it when the user is done. The other layouts behind buttons get a folder each. It shoots every view, its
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
