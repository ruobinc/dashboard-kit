import * as React from "react"

import { PageError } from "@/components/data-state"
import { KpiCards } from "@/components/kpi-cards"
import { RegionFilter } from "@/components/region-filter"
import { RegionTable } from "@/components/region-table"
import { RevenueChart } from "@/components/revenue-chart"
import { useDashboard } from "@/hooks/use-dashboard"

/**
 * The sample screen: KPIs, a line chart and a table, all from one load.
 * Linked: selecting a table row narrows the KPIs and the chart to that region,
 * and hovering a date shows it in every time-series chart (DESIGN.md: Linking).
 */
export function OverviewView() {
  const data = useDashboard()
  const [region, setRegion] = React.useState<string | null>(null)
  const ready = data.regionRevenue.status === "ready"
  return (
    <>
      {data.sourceError && <PageError />}
      {ready && <RegionFilter region={region} onClear={() => setRegion(null)} />}
      <KpiCards state={data.kpis} daily={data.daily} region={region} />
      <RevenueChart state={data.daily} regions={data.regionRevenue} region={region} />
      <RegionTable
        state={data.regionRevenue}
        daily={data.daily}
        region={region}
        onSelect={setRegion}
      />
    </>
  )
}
