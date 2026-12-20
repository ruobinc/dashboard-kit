import type { FieldMap } from "./types"

// The one place that knows what each logical field is called in each source.
// To connect your own data, change the right-hand names here, not the screens.
//
// - csv:     column names in data/showcase.csv (dev server)
// - tableau: field captions in the Tableau data source named tableauDataSourceName
// The keys (logical names) are what recipe.ts uses. SHOWCASE.md explains the rest.

/** The Tableau data source the app queries, found by its name (caption). */
export const tableauDataSourceName = "Web Traffic"

// The showcase's logical fields.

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
  date: "Date",
  channel: "Channel",
  device: "Device",
  page: "Page",
  section: "Section",
  country: "Country",
  sessions: "Sessions",
  conversions: "Conversions",
  revenue: "Revenue",
} as const satisfies Record<keyof typeof showcaseCsvFields, string>

export type ShowcaseField = keyof typeof showcaseCsvFields
