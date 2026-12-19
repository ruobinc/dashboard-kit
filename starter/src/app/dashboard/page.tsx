import { AppSidebar } from "@/components/app-sidebar"
import { KpiCards } from "@/components/kpi-cards"
import { RegionTable } from "@/components/region-table"
import { RevenueChart } from "@/components/revenue-chart"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { t } from "@/i18n"
import { dailyRevenue, kpis, regionRows } from "@/lib/sample-data"

export default function DashboardPage() {
  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 64)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader title={t.app.name} />
        <main className="@container/main mx-auto flex w-full max-w-[1800px] flex-1 flex-col gap-4 py-4 md:gap-6 md:py-6">
          <KpiCards kpis={kpis} />
          <div className="px-4 lg:px-6">
            <RevenueChart data={dailyRevenue} />
          </div>
          <div className="px-4 lg:px-6">
            <RegionTable data={regionRows} />
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
