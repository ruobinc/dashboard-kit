import { PageError } from "@/components/data-state"
import { KpiCards } from "@/components/kpi-cards"
import { RegionTable } from "@/components/region-table"
import { RevenueChart } from "@/components/revenue-chart"
import { useDashboard } from "@/hooks/use-dashboard"

/** The sample screen: KPIs, a line chart and a table, all from one load. */
export function OverviewView() {
  const data = useDashboard()
  return (
    <>
      {data.sourceError && <PageError />}
      <KpiCards state={data.kpis} />
      <RevenueChart state={data.dailyRevenue} />
      <RegionTable state={data.regionRevenue} />
    </>
  )
}
