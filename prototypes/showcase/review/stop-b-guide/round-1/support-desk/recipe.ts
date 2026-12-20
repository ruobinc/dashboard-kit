import type { ShowcaseRecipe } from "./recipe.types.ts"

// The recipe of this screen: support tickets by day, hour, weekday, agent and channel.
// See SHOWCASE.md for how to choose each value. `npm run check:showcase` validates it.

export const recipe: ShowcaseRecipe = {
  palette: "harbor",
  data: {
    date: "date",
    periodDays: 30,
    measure: { field: "tickets", format: "count", good: "down" },
    series: "category",
    filter: "priority",
    ranking: { field: "agent", detail: "team" },
  },
  kpis: [
    { id: "avgResolution", formula: { divide: ["resolutionMinutes", "tickets"] }, format: "decimal", good: "down" },
    { id: "reopenRate", formula: { divide: ["reopened", "tickets"] }, format: "percent", good: "down" },
  ],
  views: [
    { id: "day", form: "bars", by: { date: "day" } },
    { id: "hour", form: "bars", by: { field: "hour", order: "number", label: "hour" } },
    { id: "weekday", form: "bars", by: { date: "weekday" } },
    { id: "agent", form: "treemap", by: { field: "agent" }, detail: "team" },
    { id: "channel", form: "bubbles", by: { field: "channel" } },
  ],
}
