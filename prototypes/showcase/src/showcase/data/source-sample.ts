import { runQuery } from "@/lib/data/csv"
import { showcaseCsvFields } from "@/lib/data/fields"
import type { DataSource } from "@/lib/data/types"

import { buildSyntheticRecords, SYNTHETIC_MARKER } from "./synthetic"

// The showcase data for `npm run dev` and `npm run build:sample`: seeded synthetic
// rows through the starter's in-memory runQuery. Vite picks this file or
// source-tableau.ts through the "@showcase-source" alias (see vite.config.ts).

let records: Record<string, string>[] | null = null

export const source: DataSource = {
  async query(query) {
    records ??= buildSyntheticRecords()
    // The marker lets check:package prove the Tableau build has no synthetic data.
    if (records.length === 0) throw new Error(`${SYNTHETIC_MARKER}: no rows`)
    return runQuery(records, query, showcaseCsvFields)
  },
}
