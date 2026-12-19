import type { FieldMap } from "./types"

// The one place that knows what each logical field is called in each source.
// To connect your own data, change the right-hand names here, not the screens.
//
// - csv:     column names in the CSV file (CSV_FILE, default data/sample.csv)
// - tableau: field captions in the published data source (TABLEAU_DATASOURCE_LUID)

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
