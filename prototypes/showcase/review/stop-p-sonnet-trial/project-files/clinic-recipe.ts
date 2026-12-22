import type { ShowcaseRecipe } from "./recipe.types.ts"

// The recipe of this screen: clinic visits by month, clinic, department, visit type and age.

export const recipe: ShowcaseRecipe = {
  look: "editorial-paper",
  layout: "faceoff",
  data: {
    date: "date",
    periodMonths: 12,
    measure: { field: "visits", format: "count" },
    series: "department",
    filter: "visitType",
    filterOrder: ["初診", "再診"],
    ranking: { field: "clinic" },
  },
  // The face-off compares clinics.
  versus: { field: "clinic" },
  kpis: [
    { id: "seniorVisits", formula: { sum: "seniorVisits" }, format: "count" },
    { id: "seniorShare", formula: { divide: ["seniorVisits", "visits"] }, format: "percent" },
  ],
  views: [
    { id: "month", form: "bars", by: { date: "month" } },
    { id: "clinic", form: "treemap", by: { field: "clinic" } },
    { id: "spread", form: "beeswarm", by: { field: "clinic" } },
    { id: "age", form: "bars", by: { field: "age", order: "name" } },
    { id: "change", form: "bridge", by: { field: "department" } },
  ],
}
