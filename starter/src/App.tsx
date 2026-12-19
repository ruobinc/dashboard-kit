import * as React from "react"

import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { views, type ViewId } from "@/views"

export function App() {
  const [viewId, setViewId] = React.useState<ViewId>("overview")
  const view = views.find((v) => v.id === viewId) ?? views[0]
  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 64)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar variant="inset" activeView={view.id} onSelectView={setViewId} />
      <SidebarInset>
        <SiteHeader title={view.title} />
        {/* One spacing value for page padding and card gaps (DESIGN.md: page-gap). */}
        {/* SidebarInset is the page's <main>, so this is a plain container. */}
        <div className="@container/main mx-auto flex w-full max-w-[1800px] flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
          <view.Component />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
