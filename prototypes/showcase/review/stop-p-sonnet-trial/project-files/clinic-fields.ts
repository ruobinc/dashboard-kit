import type { FieldMap } from "./types"

// The one place that knows what each logical field is called in each source.
// To connect your own data, change the right-hand names here, not the screens.
//
// - csv:     column names in data/showcase.csv (dev server)
// - tableau: field captions in the Tableau data source named tableauDataSourceName
// The keys (logical names) are what recipe.ts uses. SHOWCASE.md explains the rest.

/**
 * The Tableau data source the app queries, found by its name (caption) in the
 * workbook's Data pane. To be confirmed before publishing.
 */
export const tableauDataSourceName = "受診数"

// The showcase's logical fields.

export const showcaseCsvFields = {
  date: "年月",
  clinic: "クリニック",
  department: "診療科",
  visitType: "区分",
  age: "年齢層",
  visits: "受診数",
  seniorVisits: "65歳以上受診数",
} as const satisfies FieldMap

export const showcaseTableauFields = {
  date: "年月",
  clinic: "クリニック",
  department: "診療科",
  visitType: "区分",
  age: "年齢層",
  visits: "受診数",
  seniorVisits: "65歳以上受診数",
} as const satisfies Record<keyof typeof showcaseCsvFields, string>

export type ShowcaseField = keyof typeof showcaseCsvFields
