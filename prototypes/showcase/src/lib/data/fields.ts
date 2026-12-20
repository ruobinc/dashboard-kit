import type { FieldMap } from "./types"

// The one place that knows what each logical field is called in each source.
// To connect your own data, change the right-hand names here, not the screens.
//
// - csv:     column names of the synthetic data (src/showcase/data/synthetic.ts)
// - tableau: field captions in the Tableau data source named tableauDataSourceName

/**
 * The Tableau data source the app queries, found by its name (caption) in the
 * workbook's Data pane. Change it to the name of the data source you wire into
 * the Data App workbook.
 */
export const tableauDataSourceName = "Sales"

// The showcase's logical fields.

export const showcaseCsvFields = {
  date: "date",
  hour: "hour",
  store: "store",
  country: "country",
  region: "region",
  product: "product",
  payment: "payment",
  sales: "sales",
  transactions: "transactions",
  units: "units",
} as const satisfies FieldMap

export const showcaseTableauFields = {
  date: "Order Date",
  hour: "Hour",
  store: "Store",
  country: "Country",
  region: "Region",
  product: "Product",
  payment: "Payment Method",
  sales: "Sales",
  transactions: "Transactions",
  units: "Units",
} as const satisfies Record<keyof typeof showcaseCsvFields, string>

export type ShowcaseField = keyof typeof showcaseCsvFields
