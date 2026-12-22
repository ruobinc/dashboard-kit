import type { FieldMap } from "./types"

// The one place that knows what each logical field is called in each source.
// The keys (logical names) are what recipe.ts uses. SHOWCASE.md explains the rest.
// - csv:     column names in data/showcase.csv (dev server)
// - tableau: field captions in the Tableau data source named tableauDataSourceName
//            (not confirmed yet: these are the CSV names and must be checked before publishing)

export const tableauDataSourceName = "Streams"

export const showcaseCsvFields = {
  playDate: "play_date",
  artist: "artist",
  genre: "genre",
  country: "country",
  device: "device",
  plays: "plays",
  minutes: "minutes",
} as const satisfies FieldMap

export const showcaseTableauFields = {
  playDate: "play_date",
  artist: "artist",
  genre: "genre",
  country: "country",
  device: "device",
  plays: "plays",
  minutes: "minutes",
} as const satisfies Record<keyof typeof showcaseCsvFields, string>

export type ShowcaseField = keyof typeof showcaseCsvFields
