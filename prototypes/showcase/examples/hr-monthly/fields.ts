import type { FieldMap } from "./types"

// The one place that knows what each logical field is called in each source.
// - csv:     column names in data/showcase.csv (dev server)
// - tableau: field captions in the Tableau data source named tableauDataSourceName
// The Tableau captions below are assumptions: confirm them before publishing.

export const tableauDataSourceName = "HR Monthly"

export const showcaseCsvFields = {
  date: "date",
  department: "department",
  jobLevel: "job_level",
  officeCountry: "office_country",
  region: "region",
  hires: "hires",
  exits: "exits",
  headcount: "headcount",
} as const satisfies FieldMap

export const showcaseTableauFields = {
  date: "Date",
  department: "Department",
  jobLevel: "Job Level",
  officeCountry: "Office Country",
  region: "Region",
  hires: "Hires",
  exits: "Exits",
  headcount: "Headcount",
} as const satisfies Record<keyof typeof showcaseCsvFields, string>

export type ShowcaseField = keyof typeof showcaseCsvFields
