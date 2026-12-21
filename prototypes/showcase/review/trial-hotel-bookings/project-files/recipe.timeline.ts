import type { ShowcaseRecipe } from "./recipe.types.ts"

// The recipe of this screen: hotel revenue by day, hotel, region and channel.

export const recipe: ShowcaseRecipe = {
  look: "editorial-paper",
  layout: "timeline",
  data: {
    date: "date",
    periodDays: 28,
    measure: { field: "revenue", format: "currency" },
    series: "channel",
    filter: "roomType",
    filterOrder: ["Standard", "Deluxe", "Suite"],
    ranking: { field: "hotel", detail: "region" },
    // The goal the user gave for the last 28 days (JPY); used by the timeline layout only.
    goal: { total: 180_000_000 },
  },
  // More revenue comes with more bookings, room nights and cancellations of the same activity.
  whatIf: { with: ["bookings", "roomNights", "cancellations"] },
  kpis: [
    { id: "bookings", formula: { sum: "bookings" }, format: "count" },
    { id: "revPerNight", formula: { divide: ["revenue", "roomNights"] }, format: "currency" },
    { id: "cancelRate", formula: { divide: ["cancellations", "bookings"] }, format: "percent", good: "down" },
  ],
  views: [
    { id: "day", form: "bars", by: { date: "day" } },
    { id: "calendar", form: "calendar", by: { date: "day" } },
    { id: "hotel", form: "treemap", by: { field: "hotel" }, detail: "region" },
    { id: "spread", form: "beeswarm", by: { field: "hotel" }, detail: "region" },
    { id: "region", form: "dumbbell", by: { field: "region" } },
  ],
}
