import "server-only"

import { readFile } from "node:fs/promises"
import path from "node:path"

import { cacheLife } from "next/cache"

import { createCsvSource } from "./csv"
import { csvFields, tableauFields } from "./fields"
import { createTableauSource, readTableauConfig } from "./tableau"
import type { DataSource, Query, Row } from "./types"

// Picks the data source from DATA_SOURCE (csv | tableau, default csv).
// Caching uses only Next.js `use cache` + cacheLife. Nothing else caches.

export type DataSourceName = "csv" | "tableau"

export function dataSourceName(): DataSourceName {
  const value = process.env.DATA_SOURCE || "csv"
  if (value !== "csv" && value !== "tableau") {
    throw new Error(`DATA_SOURCE must be "csv" or "tableau" (got "${value}")`)
  }
  return value
}

// The CSV file is read on every request, so edits show up on reload.
const csv = createCsvSource({
  read: () =>
    readFile(path.resolve(process.cwd(), process.env.CSV_FILE || "data/sample.csv"), "utf8"),
  fields: csvFields,
})

// Tableau results are cached for an hour (the "hours" profile revalidates hourly).
// Failed queries throw, so errors are never cached.
async function queryTableau(query: Query): Promise<Row[]> {
  "use cache"
  cacheLife("hours")
  return createTableauSource(readTableauConfig(), tableauFields).query(query)
}

export const source: DataSource = {
  query: (query) => (dataSourceName() === "tableau" ? queryTableau(query) : csv.query(query)),
}
