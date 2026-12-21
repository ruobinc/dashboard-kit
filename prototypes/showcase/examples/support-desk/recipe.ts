import type { ShowcaseRecipe } from "./recipe.types.ts"

// The recipe of this screen: support tickets by day, hour, weekday, agent and channel.

export const recipe: ShowcaseRecipe = {
  look: "precision-glass",
  data: {
    date: "date",
    periodDays: 28,
    measure: { field: "tickets", format: "count", good: "down" },
    series: "category",
    filter: "priority",
    filterOrder: ["Low", "Normal", "High", "Urgent"],
    ranking: { field: "agent", detail: "team" },
  },
  kpis: [
    { id: "resolveMinutes", formula: { divide: ["resolutionMinutes", "tickets"] }, format: "decimal", good: "down" },
    { id: "reopenRate", formula: { divide: ["reopened", "tickets"] }, format: "percent", good: "down" },
  ],
  views: [
    { id: "day", form: "bars", by: { date: "day" } },
    { id: "calendar", form: "calendar", by: { date: "day" } },
    { id: "agent", form: "beeswarm", by: { field: "agent" }, detail: "team" },
    { id: "team", form: "dumbbell", by: { field: "team" } },
    { id: "channel", form: "waffle", by: { field: "channel" } },
    { id: "change", form: "bridge", by: { field: "category" } },
  ],
}
