import { connectTableau } from "@/lib/tableau-host"

import { tableauDataSourceName, tableauFields } from "./fields"
import { createTableauSource, type QueryableDataSource } from "./tableau"
import type { DataSource } from "./types"

// The data source for the Tableau build (`npm run build`). Vite picks this file
// or source-sample.ts through the "@data-source" alias (see vite.config.ts), so
// the Tableau build carries no sample data.

export const source: DataSource = createTableauSource({
  dataSourceName: tableauDataSourceName,
  fields: tableauFields,
  async getDataSources() {
    const extensions = await connectTableau()
    if (!extensions.workbook) {
      throw new Error("This Tableau host has no workbook data sources (needs Tableau 2026.3.1+).")
    }
    return (await extensions.workbook.getAllDataSourcesAsync()) as unknown as QueryableDataSource[]
  },
})
