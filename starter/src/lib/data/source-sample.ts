import sampleCsv from "../../../data/sample.csv?raw"

import { createCsvSource } from "./csv"
import { csvFields } from "./fields"
import type { DataSource, Query } from "./types"

// The data source for `npm run dev` and `npm run build:sample`: data/sample.csv,
// bundled into the page (Data Apps cannot fetch files, so neither does this).
// Vite picks this file or source-tableau.ts through the "@data-source" alias.

const csvSource = createCsvSource({ read: async () => sampleCsv, fields: csvFields })

/**
 * Dev only: ?state=<name> in the URL forces a screen state, for checking how
 * each state looks. Ignored in builds.
 * - loading:      queries never finish
 * - empty:        every query returns no rows
 * - error:        every section's queries fail (the data source itself works)
 * - kpi-error:    only the KPI queries fail
 * - source-error: the data source cannot be reached at all
 */
type SimulatedState = "loading" | "empty" | "error" | "kpi-error" | "source-error"

function simulatedState(): SimulatedState | null {
  if (!import.meta.env.DEV) return null
  const value = new URLSearchParams(window.location.search).get("state")
  const states: SimulatedState[] = ["loading", "empty", "error", "kpi-error", "source-error"]
  return states.find((s) => s === value) ?? null
}

/** The query the loader runs first to find the latest date (no dimensions, no filters). */
const isPeriodQuery = (q: Query) => !q.dimensions?.length && !q.filters?.length
const isKpiQuery = (q: Query) => !q.dimensions?.length && !!q.filters?.length

function simulate(state: SimulatedState, inner: DataSource): DataSource {
  const fail = () => Promise.reject(new Error(`Simulated failure (?state=${state})`))
  return {
    query(q) {
      switch (state) {
        case "loading":
          return new Promise(() => {})
        case "empty":
          return Promise.resolve([])
        case "source-error":
          return fail()
        case "error":
          return isPeriodQuery(q) ? inner.query(q) : fail()
        case "kpi-error":
          return isKpiQuery(q) ? fail() : inner.query(q)
      }
    },
  }
}

const state = simulatedState()

export const source: DataSource = state ? simulate(state, csvSource) : csvSource
