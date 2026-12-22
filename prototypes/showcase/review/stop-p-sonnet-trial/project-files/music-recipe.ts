import type { ShowcaseRecipe } from "./recipe.types.ts"

// Music streams: plays made of genres, split into device tabs, ranked by artist.

export const recipe: ShowcaseRecipe = {
  look: "tactile-pop",
  layout: "particles",
  data: {
    date: "playDate",
    periodDays: 28,
    measure: { field: "plays", format: "count" },
    series: "genre",
    filter: "device",
    ranking: { field: "artist", detail: "genre" },
  },
  // Face-off: every artist has one genre, so artist against artist has nothing to split by genre.
  kpis: [
    { id: "minutes", formula: { sum: "minutes" }, format: "count" },
    { id: "minutesPerPlay", formula: { divide: ["minutes", "plays"] }, format: "decimal" },
  ],
  views: [
    { id: "day", form: "bars", by: { date: "day" } },
    { id: "country", form: "bubbles", by: { field: "country" } },
    { id: "artist", form: "treemap", by: { field: "artist" }, detail: "genre" },
    { id: "change", form: "bridge", by: { field: "genre" } },
  ],
}
