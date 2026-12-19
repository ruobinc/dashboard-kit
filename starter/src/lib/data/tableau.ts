import type { Aggregation, DataSource, FieldMap, Query, Row, Value } from "./types"

// Tableau adapter for Data Apps: DataSource.queryAsync() (Extensions API 1.18.1,
// Tableau 2026.3.1+). The query runs in Tableau as the viewing user, so there
// are no credentials anywhere in the app. Queries use the VizQL Data Service
// (VDS) shape: { fields, filters }.

/** The part of a Tableau data source this adapter uses. */
export type QueryableDataSource = {
  name: string
  queryAsync(query: Record<string, unknown>): Promise<unknown>
}

const VDS_FUNCTIONS: Record<Aggregation, string> = {
  sum: "SUM",
  avg: "AVG",
  min: "MIN",
  max: "MAX",
  count: "COUNT",
}

/** Builds the VDS query. Row keys come back as the logical field names (fieldAlias). */
export function buildVdsQuery(query: Query, fields: FieldMap) {
  const caption = (name: string) => {
    const value = fields[name]
    if (!value) throw new Error(`Unknown field "${name}". Add it to fields.ts.`)
    return value
  }
  return {
    fields: [
      ...(query.dimensions ?? []).map((d) => ({
        fieldCaption: caption(d.field),
        fieldAlias: d.field,
        ...(d.grain === "day" ? { function: "TRUNC_DAY" } : {}),
      })),
      ...query.measures.map((m) => ({
        fieldCaption: caption(m.field),
        fieldAlias: m.field,
        function: VDS_FUNCTIONS[m.aggregation],
      })),
    ],
    filters: (query.filters ?? []).map((f) => ({
      field: { fieldCaption: caption(f.field) },
      filterType: "QUANTITATIVE_DATE",
      quantitativeFilterType: "RANGE",
      minDate: f.from,
      maxDate: f.to,
    })),
  }
}

/** Normalizes VDS rows to the common shape. */
export function parseVdsRows(data: unknown, query: Query): Row[] {
  if (!Array.isArray(data)) throw new Error("Tableau returned no data array")
  const dimensions = query.dimensions ?? []
  const rows = data.map((item: Record<string, unknown>) => {
    const row: Row = {}
    for (const d of dimensions) {
      const value = item[d.field]
      row[d.field] =
        value == null ? null : d.grain === "day" ? String(value).slice(0, 10) : String(value)
    }
    for (const m of query.measures) {
      const value = item[m.field]
      row[m.field] =
        typeof value === "number" || typeof value === "string" ? (value as Value) : null
    }
    return row
  })
  // An aggregate-only query that matched nothing comes back as one all-null row.
  if (dimensions.length === 0) {
    return rows.filter((row) => query.measures.some((m) => row[m.field] != null))
  }
  return rows
}

export function createTableauSource(options: {
  /** The data source's name as shown in the workbook's Data pane. */
  dataSourceName: string
  fields: FieldMap
  /** Returns every data source in the workbook (after the Extensions API is initialized). */
  getDataSources: () => Promise<QueryableDataSource[]>
}): DataSource {
  let found: Promise<QueryableDataSource> | null = null
  const find = () => {
    found ??= options.getDataSources().then((all) => {
      const match = all.find((ds) => ds.name === options.dataSourceName)
      if (!match) {
        const names = all.map((ds) => `"${ds.name}"`).join(", ") || "none"
        throw new Error(
          `No data source named "${options.dataSourceName}" in this workbook (found: ${names}). ` +
            "Set tableauDataSourceName in fields.ts."
        )
      }
      return match
    })
    // Let a later call retry after a failure.
    found.catch(() => (found = null))
    return found
  }

  return {
    async query(query) {
      const ds = await find()
      const result = (await ds.queryAsync(buildVdsQuery(query, options.fields))) as {
        data?: unknown
      } | null
      return parseVdsRows(result?.data, query)
    },
  }
}
