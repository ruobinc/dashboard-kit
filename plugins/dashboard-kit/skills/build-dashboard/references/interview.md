# Interview

Ask with AskUserQuestion, in the user's language. Each question has options, so people who don't know dashboards
can still answer; AskUserQuestion adds "Other" by itself. Translate the questions and options below into the user's
language; keep their meaning.

## Round 1 (one call, four questions)

| Header | Question | Options |
|---|---|---|
| Purpose | What will this dashboard be used for? | **Monitor** — check every day that things are on track · **Review** — look back at weekly or monthly results · **Present** — show to customers or executives · **Investigate** — find what drives a change |
| Audience | Who will look at it most? | Executives and managers · People who act on it every day · Customers or partners · Analysts |
| Mode | How will it be shown? | **Standard** — everyday internal use; nothing moves on its own · **Demo** — presentations; one showpiece per screen, such as KPIs counting up |
| Language | Which display language? | English (`en`) · Japanese (`ja`) |

Put "(Recommended)" on the Mode option that fits the purpose you can infer from the request: Demo for presenting,
Standard otherwise. Demo is this dashboard with one showpiece. When the user wants
a one-off screen to impress customers instead, say in one line that `/dashboard-kit:showcase` makes one from a CSV file. If the request already answers a question, leave that question out and fill it in yourself.

## Round 2 (one call, two questions)

| Header | Question | Options |
|---|---|---|
| Questions | Which questions must the screen answer at first glance? (multiSelect) | Write 3–4 candidates in the user's own terms, from the purpose and their domain. Examples for sales: "Are we on track against the target?" · "How is it changing, and why?" · "Which regions lead or lag?" · "Where is a problem that needs action?" |
| Data | Where does the data come from? | A published Tableau data source · A file I have (CSV) · Start with the sample data and connect later · Not sure yet |

## Follow-up (only what is still unknown)

- **Tableau data source**: its name, and which fields hold the date, the categories and the measures. If the
  Tableau MCP is connected, look the data source and its fields up with its tools instead of asking. Ask for the
  target values and the comparison period if the questions need them.
- **A file**: read its columns, dates and categories yourself instead of asking. Ask only what the file cannot tell and a number depends on
  (does "visits" include no-shows?), and whether a Tableau data source will replace it later. If its last date is
  well before today, say so. The file is for development: the Tableau build leaves it out.
- **Sample data**: say that the screen will use the bundled sample (`data/sample.csv`: date, region, revenue,
  orders, customers, churned customers) until a data source is connected.

## Summary and stop

Show the answers in a short table in the user's language: purpose, audience, questions, data (source, fields),
mode, language. Ask whether to go on and write the spec. **Stop** until they answer.
