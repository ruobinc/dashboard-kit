# Showcase spec

<!--
Template. The `dashboard-kit:build-dashboard` skill fills it in (showcase path), in English, after looking at the
data with `npm run profile`, and the user approves it before the four data-set files are written (SHOWCASE.md).
Replace every {placeholder}.
-->

Status: {draft | approved on YYYY-MM-DD}

## Purpose and audience

{What the screen is shown for (a demo, a workshop, a review) and to whom, in one or two sentences.}

## Data

- Source: {data/showcase.csv from <file> | Tableau data source "<name>"}
- Rows: {n}, dates {first} to {last}
- Captions to confirm before publishing: {list, or "confirmed"}

## Recipe

| Role | Field | Why |
|---|---|---|
| Measure | {field} ({currency or count}, good {up or down}) | {…} |
| Series (colors) | {field} ({n} values) | {…} |
| Filter tabs | {field or none} ({values, in order}) | {…} |
| Ranking | {field} (detail {field or none}) | {…} |
| Period | {n} days (daily data) or {n} months (monthly data) vs the {n} before | {the date grain from npm run profile} |

| KPI | Formula | Format |
|---|---|---|
| {name} | {sum or a / b} | {format} |

| View | Form | Groups by | Answers |
|---|---|---|---|
| {name} | {bars, calendar, treemap, beeswarm, bubbles, waffle, dumbbell} | {field or date} | {the question its shape answers} |

Look: {the one the user picked}. Layout: {the one the user picked; the ones behind buttons}. Languages: en and ja; shown first: {en or ja}.

## Notes from check:showcase

{Folds into Other and anything else it printed, or "None".}
