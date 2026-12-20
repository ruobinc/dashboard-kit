import type { MetricDefinition } from "./types"

// KPI definitions. The screen reads `kind` and `goodDirection` to format the
// value and color the change:
// - currency / count: change shown as relative percent (+12.6%)
// - ratio:            change shown in points (+0.4pt)
// - goodDirection:    "down" for metrics where a drop is good news (churn, cost)
// Labels live in the locale messages under `kpi.<id>`.

export const metrics = [
  { id: "revenue", kind: "currency", goodDirection: "up", formula: { sum: "revenue" } },
  { id: "orders", kind: "count", goodDirection: "up", formula: { sum: "orders" } },
  {
    id: "averageOrderValue",
    kind: "currency",
    goodDirection: "up",
    formula: { divide: ["revenue", "orders"] },
  },
  {
    id: "churnRate",
    kind: "ratio",
    goodDirection: "down",
    formula: { divide: ["churnedCustomers", "customers"] },
  },
] as const satisfies readonly MetricDefinition[]

export type MetricId = (typeof metrics)[number]["id"]
