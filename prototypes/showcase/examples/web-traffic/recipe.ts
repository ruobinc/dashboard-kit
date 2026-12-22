import type { ShowcaseRecipe } from "./recipe.types.ts"

// Web traffic: sessions made of channels, split into device tabs, ranked by page.

export const recipe: ShowcaseRecipe = {
  look: "precision-glass",
  data: {
    date: "date",
    periodDays: 28,
    measure: { field: "sessions", format: "count" },
    series: "channel",
    filter: "device",
    ranking: { field: "page", detail: "section" },
  },
  kpis: [
    { id: "conversions", formula: { sum: "conversions" }, format: "count" },
    { id: "conversionRate", formula: { divide: ["conversions", "sessions"] }, format: "percent" },
    { id: "revenuePerSession", formula: { divide: ["revenue", "sessions"] }, format: "currency" },
  ],
  views: [
    { id: "day", form: "bars", by: { date: "day" } },
    { id: "weekday", form: "bars", by: { date: "weekday" } },
    { id: "page", form: "treemap", by: { field: "page" }, detail: "section" },
    { id: "section", form: "bubbles", by: { field: "section" } },
    { id: "country", form: "dumbbell", by: { field: "country" } },
    { id: "change", form: "bridge", by: { field: "channel" } },
  ],
}
