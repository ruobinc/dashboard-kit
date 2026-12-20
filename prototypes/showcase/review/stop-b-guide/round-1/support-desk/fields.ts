import type { FieldMap } from "./types"

// The one place that knows what each logical field is called in each source.
// - csv:     column names in data/showcase.csv (dev server)
// - tableau: field captions in the Tableau data source named tableauDataSourceName
// The keys (logical names) are what recipe.ts uses. SHOWCASE.md explains the rest.

export const tableauDataSourceName = "Support Tickets"

export const showcaseCsvFields = {
  date: "date",
  hour: "hour",
  category: "category",
  priority: "priority",
  agent: "agent",
  team: "team",
  channel: "channel",
  tickets: "tickets",
  resolutionMinutes: "resolution_minutes",
  reopened: "reopened",
} as const satisfies FieldMap

export const showcaseTableauFields = {
  date: "Created Date",
  hour: "Hour",
  category: "Category",
  priority: "Priority",
  agent: "Agent",
  team: "Team",
  channel: "Channel",
  tickets: "Tickets",
  resolutionMinutes: "Resolution Minutes",
  reopened: "Reopened",
} as const satisfies Record<keyof typeof showcaseCsvFields, string>

export type ShowcaseField = keyof typeof showcaseCsvFields
