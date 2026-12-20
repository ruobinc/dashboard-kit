import type { FieldMap } from "./types"

// The one place that knows what each logical field is called in each source.
// The keys (logical names) are what recipe.ts uses. SHOWCASE.md explains the rest.
// - csv:     column names in data/showcase.csv (dev server)
// - tableau: field captions in the Tableau data source named tableauDataSourceName
//            (not confirmed yet: these are the CSV names and must be checked before publishing)

export const tableauDataSourceName = "Web traffic"

export const showcaseCsvFields = {
  date: "date",
  channel: "channel",
  device: "device",
  page: "page",
  section: "section",
  country: "country",
  sessions: "sessions",
  conversions: "conversions",
  revenue: "revenue",
} as const satisfies FieldMap

export const showcaseTableauFields = {
  date: "date",
  channel: "channel",
  device: "device",
  page: "page",
  section: "section",
  country: "country",
  sessions: "sessions",
  conversions: "conversions",
  revenue: "revenue",
} as const satisfies Record<keyof typeof showcaseCsvFields, string>

export type ShowcaseField = keyof typeof showcaseCsvFields
