// The connection to Tableau, for builds that run inside a Tableau Data App.
//
// index.html loads tableau.extensions.1.latest.min.js (from the scaffolded
// package) before the app in the Tableau build, which defines `window.tableau`.
// initializeAsync() must run exactly once; everything that needs Tableau
// (the data source, the theme) awaits connectTableau().

import type { DataSource as TableauDataSource } from "@tableau/extensions-api-types"

/** The parts of `tableau.extensions` this app uses. */
export type TableauExtensions = {
  initializeAsync(): Promise<unknown>
  environment: { theme?: "light" | "dark" }
  /** Present in Data App hosts (Tableau 2026.3.1+). Missing from the 1.18.1 type package. */
  workbook?: { getAllDataSourcesAsync(): Promise<TableauDataSource[]> }
}

let connection: Promise<TableauExtensions> | null = null

function getExtensions(): TableauExtensions | null {
  const api = (globalThis as { tableau?: { extensions?: TableauExtensions } }).tableau
  return api?.extensions ?? null
}

/** Initializes the Extensions API once and returns it. Rejects outside Tableau. */
export function connectTableau(): Promise<TableauExtensions> {
  connection ??= (async () => {
    const extensions = getExtensions()
    if (!extensions) {
      throw new Error(
        "The Tableau Extensions API is not loaded. Open this app inside Tableau, " +
          "or use `npm run dev` for the sample data."
      )
    }
    await extensions.initializeAsync()
    return extensions
  })()
  return connection
}
