import type { ShowcaseRecipe } from "./recipe.types.ts"

// The recipe of this screen: the one file, with the locale files, that changes
// for a new data set. The look is fixed elsewhere; see SHOWCASE.md for how to
// choose each value. `npm run check:showcase` validates it.

export const recipe: ShowcaseRecipe = {
  look: "obsidian-stage",
  layout: "guess",
  data: {
    date: "date",
    periodDays: 28,
    measure: { field: "rides", format: "count" },
    series: "riderType",
    filter: "district",
    ranking: { field: "station", detail: "district" },
  },
  kpis: [
    { id: "minutesPerRide", formula: { divide: ["minutes", "rides"] }, format: "decimal" },
    { id: "lateRate", formula: { divide: ["lateReturns", "rides"] }, format: "percent", good: "down" },
  ],
  views: [
    { id: "day", form: "bars", by: { date: "day" } },
    { id: "station", form: "treemap", by: { field: "station" }, detail: "district" },
    { id: "spread", form: "beeswarm", by: { field: "station" }, detail: "district" },
    { id: "change", form: "bridge", by: { field: "riderType" } },
    { id: "calendar", form: "calendar", by: { date: "day" } },
    { id: "bike", form: "waffle", by: { field: "bikeType" } },
  ],
}
