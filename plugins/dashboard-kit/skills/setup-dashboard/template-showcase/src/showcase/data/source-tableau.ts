import { showcaseTableauFields, tableauDataSourceName } from "@/lib/data/fields"
import { createTableauSource, type QueryableDataSource } from "@/lib/data/tableau"
import type { DataSource } from "@/lib/data/types"
import { connectTableau } from "@/lib/tableau-host"

// The showcase data for the Tableau build (`npm run build`). Carries no synthetic data.

export const source: DataSource = createTableauSource({
  dataSourceName: tableauDataSourceName,
  fields: showcaseTableauFields,
  async getDataSources() {
    const extensions = await connectTableau()
    if (!extensions.workbook) {
      throw new Error("This Tableau host has no workbook data sources (needs Tableau 2026.3.1+).")
    }
    return (await extensions.workbook.getAllDataSourcesAsync()) as unknown as QueryableDataSource[]
  },
})
