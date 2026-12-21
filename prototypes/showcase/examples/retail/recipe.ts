import type { ShowcaseRecipe } from "./recipe.types.ts"

// The recipe of this screen: the one file, with the locale files, that changes
// for a new data set. The look is fixed elsewhere; see SHOWCASE.md for how to
// choose each value. `npm run check:showcase` validates it.

export const recipe: ShowcaseRecipe = {
  look: "editorial-paper",
  data: {
    date: "date",
    periodDays: 28,
    measure: { field: "sales", format: "currency" },
    series: "product",
    filter: "region",
    ranking: { field: "store", detail: "country" },
    // The goal the user gave for the whole period (timeline layout); never invented.
    goal: { total: 1_550_000 },
  },
  // What-if (timeline layout): more of a product means more transactions and units with it.
  whatIf: { with: ["transactions", "units"] },
  // The face-off layout compares countries, not single stores.
  versus: { field: "country" },
  kpis: [
    { id: "transactions", formula: { sum: "transactions" }, format: "count" },
    { id: "averageTicket", formula: { divide: ["sales", "transactions"] }, format: "currency" },
    { id: "unitsPerSale", formula: { divide: ["units", "transactions"] }, format: "decimal" },
  ],
  views: [
    { id: "day", form: "bars", by: { date: "day" } },
    { id: "calendar", form: "calendar", by: { date: "day" } },
    { id: "store", form: "treemap", by: { field: "store" }, detail: "country" },
    { id: "spread", form: "beeswarm", by: { field: "store" }, detail: "country" },
    { id: "country", form: "dumbbell", by: { field: "country" } },
    { id: "payment", form: "waffle", by: { field: "payment" } },
  ],
}
