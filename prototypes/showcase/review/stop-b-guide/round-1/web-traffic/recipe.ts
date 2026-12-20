import type { ShowcaseRecipe } from "./recipe.types.ts"

// The recipe of this screen: the one file, with the locale files, that changes
// for a new data set. The look is fixed elsewhere; see SHOWCASE.md for how to
// choose each value. `npm run check:showcase` validates it.

export const recipe: ShowcaseRecipe = {
  palette: "harbor",
  data: {
    date: "date",
    periodDays: 30,
    measure: { field: "sessions", format: "count" },
    series: "section",
    filter: "device",
    ranking: { field: "page", detail: "country" },
  },
  kpis: [
    { id: "conversions", formula: { sum: "conversions" }, format: "count" },
    { id: "conversionRate", formula: { divide: ["conversions", "sessions"] }, format: "percent" },
    { id: "revenuePerSession", formula: { divide: ["revenue", "sessions"] }, format: "currency" },
  ],
  views: [
    { id: "day", form: "bars", by: { date: "day" } },
    { id: "weekday", form: "bars", by: { date: "weekday" } },
    { id: "page", form: "treemap", by: { field: "page" }, detail: "country" },
    { id: "channel", form: "bubbles", by: { field: "channel" } },
  ],
}
