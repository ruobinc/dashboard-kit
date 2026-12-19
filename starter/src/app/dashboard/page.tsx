import { Suspense } from "react"

import { AppSidebar } from "@/components/app-sidebar"
import { KpiCards } from "@/components/kpi-cards"
import { RegionTable } from "@/components/region-table"
import { RevenueChart } from "@/components/revenue-chart"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { t } from "@/i18n"
import { getDailyRevenue, getKpis, getRegionRevenue } from "@/lib/data/dashboard"
import { LOADING } from "@/lib/data/types"

// Each section loads on its own: the Suspense fallback is the section's
// "loading" state, and the screen query returns "ready", "empty" or "error".

async function KpiSection() {
  return <KpiCards state={await getKpis()} />
}

async function RevenueSection() {
  return <RevenueChart state={await getDailyRevenue()} />
}

async function RegionSection() {
  return <RegionTable state={await getRegionRevenue()} />
}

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
          <Suspense fallback={<KpiCards state={LOADING} />}>
            <KpiSection />
          </Suspense>
          <Suspense fallback={<RevenueChart state={LOADING} />}>
            <RevenueSection />
          </Suspense>
          <Suspense fallback={<RegionTable state={LOADING} />}>
            <RegionSection />
          </Suspense>
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
