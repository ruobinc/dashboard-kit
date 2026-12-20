import type { ShowcaseRecipe } from "./recipe.types.ts"

// The recipe of this screen: monthly HR data, hires over the last 12 months by month,
// department and office. Departments are ranked because every region has all of them
// (a region has only 3–6 offices, which would leave the ranking half empty).
// headcount is a count at a point in time, so it is never the measure or a summed KPI;
// it is only the denominator of the monthly rates (summed over months it is
// person-months). avg_tenure_years is an average and is left out.

export const recipe: ShowcaseRecipe = {
  look: "tactile-pop",
  data: {
    date: "date",
    periodMonths: 12,
    measure: { field: "hires", format: "count" },
    series: "jobLevel",
    filter: "region",
    ranking: { field: "department" },
  },
  kpis: [
    { id: "exits", formula: { sum: "exits" }, format: "count", good: "down" },
    { id: "hireRate", formula: { divide: ["hires", "headcount"] }, format: "percent" },
    { id: "exitRate", formula: { divide: ["exits", "headcount"] }, format: "percent", good: "down" },
  ],
  views: [
    { id: "month", form: "bars", by: { date: "month" } },
    { id: "department", form: "bars", by: { field: "department", order: "size" } },
    { id: "office", form: "treemap", by: { field: "officeCountry" }, detail: "region" },
  ],
}
