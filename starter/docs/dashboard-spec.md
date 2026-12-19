# Dashboard spec

<!--
Template. The `dashboard-kit:build-dashboard` skill fills it in after the interview, in English, and the user
approves it before anything is built. Replace every {placeholder}; write "None" where a section does not apply.
Examples in comments come from the starter's sample screen (Overview).
-->

Status: {draft | approved on YYYY-MM-DD}

## Purpose

{Why this dashboard exists and what decision it supports, in one or two sentences.}

## Audience

{Who looks at it, how often, and what they do next.}

## Screens and questions

One question per screen, answered at first glance.

| Screen | Question | Closest gallery examples |
|---|---|---|
| {name} | {question} | {numbers, e.g. 1, 4} |

<!-- Example: Overview | Is revenue growing, and which region drives it? | 1, 3, 4 -->

## KPIs

At most four per screen. Each maps to an entry in `src/lib/data/metrics.ts`.

| Screen | Metric | Kind | Good direction | Comparison period | Target |
|---|---|---|---|---|---|
| {screen} | {metric and formula} | {currency / count / ratio} | {up / down} | {e.g. previous 30 days} | {value or None} |

<!-- Example: Overview | Churn rate = churned customers ÷ customers | ratio | down | previous 30 days | None -->

## Charts

Each type comes from the Chart Selection table in DESIGN.md; name the row.

| Screen | Question it answers | Chart Selection row → type | Headline pattern |
|---|---|---|---|
| {screen} | {question} | {e.g. Change over time → Line} | {e.g. Revenue is up {change} on the previous 30 days, led by {leaders}} |

## Annotations and events

At most three kinds per chart (high and low, target, events).

| Chart | Annotations | Events (`src/lib/data/events.ts`) |
|---|---|---|
| {chart} | {e.g. high, low} | {date: label, or None} |

## Linking

- Select to filter: {what selecting filters, e.g. a table row filters the KPIs, charts and headline to that region}
- Shared hover: {which time-series charts share the hovered date}

## States

| Section | Loading | Empty | Error |
|---|---|---|---|
| {section} | {placeholder} | {message} | {message and next step} |

Whole data source fails: {one message at the top of the page; what the sections show}

## Mode and showpiece

- Mode: {standard | demo}
- Showpiece per screen (demo only): {screen: count-up / line drawing / staggered reveal, and why}

## Display language

- Locale: {en | ja}
- Currency: {ISO 4217 code, e.g. USD}

## Data

- Source: {Tableau data source name → `tableauDataSourceName`, or "sample data until connected"}
- Field mapping (`src/lib/data/fields.ts`):

| Logical field | CSV column (sample) | Tableau field caption |
|---|---|---|
| {date} | {date} | {Order Date} |

<!-- Example: revenue | revenue | Sales -->
