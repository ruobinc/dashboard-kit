import type { Recipe } from "./recipe.types.ts"

// The recipe of this screen: the one file, with the locale files, that changes
// for a new data set. The look is fixed elsewhere; see SHOWCASE.md for how to
// choose each value. `npm run check:showcase` validates it.

export const recipe: Recipe = {
  palette: "dusk",
  slots: {
    top: "topBar",
    leftTop: "kpi",
    leftBottom: "series",
    right: "ranking",
    bottom: "viewSwitcher",
  },
  data: {
    date: "date",
    periodDays: 30,
    measure: { field: "sales", format: "currency" },
    series: "product",
    filter: "region",
    ranking: { field: "store", detail: "country" },
  },
  kpis: [
    { id: "transactions", formula: { sum: "transactions" }, format: "count" },
    { id: "averageTicket", formula: { divide: ["sales", "transactions"] }, format: "currency" },
    { id: "unitsPerSale", formula: { divide: ["units", "transactions"] }, format: "decimal" },
  ],
  views: [
    { id: "day", form: "bars", by: { date: "day" } },
    { id: "hour", form: "bars", by: { field: "hour", order: "number", label: "hour" } },
    { id: "weekday", form: "bars", by: { date: "weekday" } },
    { id: "store", form: "treemap", by: { field: "store" }, detail: "country" },
    { id: "payment", form: "bubbles", by: { field: "payment" } },
  ],
}
