import type { FieldMap } from "./types"

// The one place that knows what each logical field is called in each source.
// To connect your own data, change the right-hand names here, not the screens.
//
// - csv:     column names in data/sample.csv (the sample data for `npm run dev`)
// - tableau: field captions in the Tableau data source named tableauDataSourceName

/**
 * The Tableau data source the app queries, found by its name (caption) in the
 * workbook's Data pane. Change it to the name of the data source you wire into
 * the Data App workbook.
 */
export const tableauDataSourceName = "Sales"

export const csvFields = {
  date: "date",
  region: "region",
  revenue: "revenue",
  orders: "orders",
  customers: "customers",
  churnedCustomers: "churned_customers",
} as const satisfies FieldMap

export const tableauFields = {
  date: "Order Date",
  region: "Region",
  revenue: "Sales",
  orders: "Orders",
  customers: "Customers",
  churnedCustomers: "Churned Customers",
} as const satisfies Record<keyof typeof csvFields, string>

export type Field = keyof typeof csvFields
