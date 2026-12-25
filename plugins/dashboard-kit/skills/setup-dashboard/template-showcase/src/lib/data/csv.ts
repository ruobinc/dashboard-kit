import type { Aggregation, DataSource, FieldMap, Query, Row, Value } from "./types"

/** The cells of RFC 4180 CSV (quoted fields, "" escapes, CRLF or LF), row by row, as they are. */
export function parseGrid(text: string, delimiter = ","): string[][] {
  const records: string[][] = []
  let record: string[] = []
  let field = ""
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"'
        i++
      } else if (c === '"') {
        quoted = false
      } else {
        field += c
      }
    } else if (c === '"') {
      quoted = true
    } else if (c === delimiter) {
      record.push(field)
      field = ""
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++
      record.push(field)
      records.push(record)
      record = []
      field = ""
    } else {
      field += c
    }
  }
  if (field !== "" || record.length > 0) {
    record.push(field)
    records.push(record)
  }
  return records
}

/** Parses CSV into records. First row is the header. */
export function parseCsv(text: string): Record<string, string>[] {
  const records = parseGrid(text)
  const [header = [], ...body] = records.filter((r) => r.some((v) => v.trim() !== ""))
  const names = header.map((h) => h.trim().replace(/^\uFEFF/, ""))
  return body.map((r) => Object.fromEntries(names.map((name, i) => [name, (r[i] ?? "").trim()])))
}

function toNumber(raw: string): number | null {
  if (raw === "") return null
  const n = Number(raw)
  return Number.isFinite(n) ? n : null
}

function aggregate(values: string[], aggregation: Aggregation): Value {
  const present = values.filter((v) => v !== "")
  if (aggregation === "count") return present.length
  if (present.length === 0) return null
  const numbers = present.map(toNumber)
  const numeric = numbers.every((n) => n !== null)
  if (aggregation === "min" || aggregation === "max") {
    // Dates ("YYYY-MM-DD") and other text compare as strings.
    if (numeric) return (aggregation === "min" ? Math.min : Math.max)(...(numbers as number[]))
    return present.reduce((a, b) => ((aggregation === "min" ? b < a : b > a) ? b : a))
  }
  if (!numeric) throw new Error(`Cannot ${aggregation} non-numeric values`)
  const sum = (numbers as number[]).reduce((a, b) => a + b, 0)
  return aggregation === "sum" ? sum : sum / present.length
}

/** Runs a Query over parsed CSV records, in memory. */
export function runQuery(records: Record<string, string>[], query: Query, fields: FieldMap): Row[] {
  const header = new Set(Object.keys(records[0] ?? {}))
  const column = (name: string) => {
    const col = fields[name]
    if (!col) throw new Error(`Unknown field "${name}". Add it to fields.ts.`)
    if (records.length > 0 && !header.has(col)) {
      throw new Error(`Column "${col}" (field "${name}") is not in the CSV header.`)
    }
    return col
  }

  const filters = (query.filters ?? []).map((f) => ({ ...f, col: column(f.field) }))
  const dimensions = (query.dimensions ?? []).map((d) => ({ ...d, col: column(d.field) }))
  const measures = query.measures.map((m) => ({ ...m, col: column(m.field) }))

  const matched = records.filter((r) =>
    filters.every((f) => {
      const day = r[f.col].slice(0, 10)
      return day >= f.from && day <= f.to
    }),
  )
  if (matched.length === 0) return []

  const groups = new Map<string, { key: Row; records: Record<string, string>[] }>()
  for (const r of matched) {
    const key: Row = {}
    for (const d of dimensions) {
      key[d.field] = d.grain === "day" ? r[d.col].slice(0, 10) : r[d.col]
    }
    const id = JSON.stringify(key)
    const group = groups.get(id) ?? { key, records: [] }
    group.records.push(r)
    groups.set(id, group)
  }

  return [...groups.values()].map(({ key, records: rows }) => {
    const row: Row = { ...key }
    for (const m of measures) {
      row[m.field] = aggregate(
        rows.map((r) => r[m.col]),
        m.aggregation,
      )
    }
    return row
  })
}

export function createCsvSource(options: {
  /** Returns the CSV text. Read on every query, so edits show up on reload. */
  read: () => Promise<string>
  fields: FieldMap
}): DataSource {
  return {
    async query(query) {
      const records = parseCsv(await options.read())
      return runQuery(records, query, options.fields)
    },
  }
}
