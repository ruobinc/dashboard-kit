import { parseCsv, runQuery } from "@/lib/data/csv"
import { showcaseCsvFields } from "@/lib/data/fields"
import type { DataSource } from "@/lib/data/types"

import { recipe } from "../recipe"
import { buildSyntheticRecords, SYNTHETIC_MARKER } from "./synthetic"

// The showcase data for `npm run dev` and `npm run build:sample`. Vite picks this
// file or source-tableau.ts through the "@showcase-source" alias (vite.config.ts).
//
// - data/showcase.csv, when it exists: your data set, columns named in fields.ts.
// - otherwise: seeded synthetic retail rows (the retail example's fields).
// Both go through the starter's in-memory runQuery.

const csvFiles = import.meta.glob("/data/showcase.csv", { query: "?raw", import: "default", eager: true }) as Record<string, string>
const csvText = Object.values(csvFiles)[0]

/** Dev only: ?layout= as in ShowcaseApp.tsx. The strings' sample has weather, so that some lines move alike. */
const layoutInUrl = import.meta.env.DEV ? new URLSearchParams(window.location.search).get("layout") : null

let records: Record<string, string>[] | null = null

export const source: DataSource = {
  async query(query) {
    records ??= csvText !== undefined ? parseCsv(csvText) : buildSyntheticRecords(undefined, recipe.layout === "strings" || layoutInUrl === "strings")
    // The marker lets check:package prove the Tableau build has no synthetic data.
    if (records.length === 0) throw new Error(`${SYNTHETIC_MARKER}: no rows`)
    return runQuery(records, query, showcaseCsvFields)
  },
}
