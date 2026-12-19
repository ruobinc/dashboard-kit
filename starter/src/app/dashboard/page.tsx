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
        {/* One spacing value for page padding and card gaps (DESIGN.md: page-gap). */}
        <main className="@container/main mx-auto flex w-full max-w-[1800px] flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
          <KpiCards kpis={kpis} />
          <RevenueChart data={dailyRevenue} />
          <RegionTable data={regionRows} />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
