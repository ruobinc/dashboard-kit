// The common shape every data source speaks. Screens never see CSV columns or
// Tableau captions: they ask for logical fields (see fields.ts) and get rows
// keyed by those same names.

export type Aggregation = "sum" | "avg" | "min" | "max" | "count"

/** A logical field name, as defined in fields.ts. */
export type FieldName = string

export type Dimension = {
  field: FieldName
  /** For date fields: group by day. Values come back as "YYYY-MM-DD". */
  grain?: "day"
}

export type Measure = {
  field: FieldName
  aggregation: Aggregation
}

/** Inclusive date range. Dates are "YYYY-MM-DD". */
export type DateRangeFilter = {
  field: FieldName
  from: string
  to: string
}

export type Query = {
  /** Optional name, used in error logs and by the dev-only state simulation. */
  name?: string
  dimensions?: Dimension[]
  /** One measure per field: the row key is the field name. */
  measures: Measure[]
  filters?: DateRangeFilter[]
}

export type Value = string | number | null
export type Row = Record<FieldName, Value>

/**
 * A data source runs a Query and returns one row per dimension combination.
 * With no dimensions it returns a single row, or no rows when nothing matched.
 * It throws on failure; the screen queries turn that into an "error" or
 * "unavailable" state.
 */
export type DataSource = {
  query(query: Query): Promise<Row[]>
}

/** Maps logical field names to the source's own names (CSV column or Tableau caption). */
export type FieldMap = Record<FieldName, string>

/**
 * What a screen section receives (see dashboard.ts):
 * - loading:     the query has not finished
 * - empty:       the query worked but matched nothing
 * - error:       this section's query failed
 * - unavailable: the data source itself failed; the page shows one message at
 *                the top and the section keeps its frame without a message
 * - ready:       data to show
 */
export type DataState<T> =
  | { status: "loading" }
  | { status: "empty" }
  | { status: "error" }
  | { status: "unavailable" }
  | { status: "ready"; data: T }

// Metrics ------------------------------------------------------------------

/** currency: money; count: whole things; ratio: a share shown as a percent. */
export type MetricKind = "currency" | "count" | "ratio"

/** Which direction is good news. Decides positive/negative color. */
export type GoodDirection = "up" | "down"

/** How a metric is computed from summed fields. */
export type MetricFormula =
  | { sum: FieldName }
  /** sum(numerator) / sum(denominator), for averages and rates. */
  | { divide: [numerator: FieldName, denominator: FieldName] }

export type MetricDefinition = {
  id: string
  kind: MetricKind
  goodDirection: GoodDirection
  formula: MetricFormula
}

export type MetricValue = {
  id: string
  kind: MetricKind
  goodDirection: GoodDirection
  value: number | null
  previous: number | null
}
