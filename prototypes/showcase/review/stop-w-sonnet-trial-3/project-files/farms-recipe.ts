import type { ShowcaseRecipe } from "./recipe.types.ts"

// Monthly shipments of 14 farms, for an exhibition screen visitors can touch: the last 12
// months against the 12 before. The unit price and the off-grade share are the two ratios
// that tell farms apart beyond their size.

export const recipe: ShowcaseRecipe = {
  look: "tactile-pop",
  layout: "magnets",
  data: {
    date: "date",
    periodMonths: 12,
    measure: { field: "amount", format: "currency" },
    series: "item",
    filter: "region",
    filterOrder: ["平野", "里山", "高原", "島"],
    ranking: { field: "farm", detail: "region" },
  },
  kpis: [
    { id: "weight", formula: { sum: "weight" }, format: "count" },
    { id: "price", formula: { divide: ["amount", "weight"] }, format: "currency" },
    { id: "offgradeRate", formula: { divide: ["offgrade", "weight"] }, format: "percent", good: "down" },
  ],
  views: [
    { id: "month", form: "bars", by: { date: "month" } },
    { id: "farm", form: "treemap", by: { field: "farm" }, detail: "region" },
    { id: "spread", form: "beeswarm", by: { field: "farm" }, detail: "region" },
    { id: "channel", form: "bubbles", by: { field: "channel" } },
    { id: "item", form: "bridge", by: { field: "item" } },
  ],
}
