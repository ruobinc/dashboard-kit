# Information design

Turn the interview into `docs/dashboard-spec.md`. Fill every section of the template; write "None" where a
section does not apply, never leave a placeholder.

## Read first

1. The closest playbook in [bundled/playbooks.md](bundled/playbooks.md): the screen's question, its numbers, when a number is a
   problem (as numbers, "3% under the target two days running"), and what to do then. Then the page that fits the question
   in [bundled/layouts.md](bundled/layouts.md).
2. DESIGN.md: Chart Selection, Headlines and Annotations, Linking, Motion & Micro-interaction, Data Presentation.
3. The gallery ([gallery/gallery.md](gallery/gallery.md)): pick the one to three examples closest to the planned
   screen by their "When to use" lines, then open those PNG files (next to `gallery.md`) and look at them. Name
   the files in the spec.

## Decide, in this order

1. **Screens**: one question per screen, and the layout it gets (name it and say why in one line). Most dashboards need one or two
   screens. On the page: header, KPI cards, the main view that answers the question, breakdowns, details; what needs attention is
   flagged where it appears. When a table answers the question, it is the main view, not a detail: it comes right after the KPI cards
   and at most one trend chart.
2. **KPIs** (at most four per screen): metric, kind (`currency` / `count` / `ratio`; for another unit, such as minutes, name it and add its
   format), good direction (`up` / `down`), comparison period, target if any. The period fits the data: 28 days when weekdays differ or
   some are closed, 30 days otherwise, counted back from the last date in the data. A limit that nobody gave (when is a wait too long?) is
   your proposal: mark it so in the spec and in the summary for the user. They map to `src/lib/data/metrics.ts`.
3. **Charts**: for each chart, the question it answers and the type from the Chart Selection table, naming the
   row it came from ("Change over time → Line"). Pie, donut, radar, gauge, 3D and Sankey are never options.
4. **Headline** for each chart: the sentence pattern the data will fill ("Revenue is up {change} on the previous
   30 days, led by {leaders}"), following Headlines and Annotations.
5. **Annotations and events**: high, low, target, dated events (`src/lib/data/events.ts`). At most three kinds
   per chart.
6. **Linking**: what selecting filters, and which charts share the hovered date.
7. **States**: what each section shows when loading, empty, failed, and when the whole source fails.
8. **Mode and showpiece**: in demo mode, the one showpiece per screen (count-up, line drawing or staggered reveal)
   and why that one. In standard mode, "None".
9. **Language**: the display language, and the currency (a data setting, not a language setting).
10. **Data**: the Tableau data source name and each logical field → CSV column and Tableau field caption, as they
    will go into `src/lib/data/fields.ts`.
11. **Gallery examples**: the numbers of the closest examples. The self-review compares against these.

## Stop

Show the user, in their language, a short summary: screens and their questions, KPIs, chart types, the showpiece,
the data source. Ask for approval. **Stop** until they approve; change the spec when they ask.
