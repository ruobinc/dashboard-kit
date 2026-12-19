import * as React from "react"
import { ChartLineIcon } from "lucide-react"

import { NavMain } from "@/components/nav-main"
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { t } from "@/i18n"
import { views, type ViewId } from "@/views"

export function AppSidebar({
  activeView,
  onSelectView,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  activeView: ViewId
  onSelectView: (id: ViewId) => void
}) {
  const items = views.map(({ id, title, icon: Icon }) => ({ id, title, icon: <Icon /> }))
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem className="flex items-center gap-2 p-1.5">
            <ChartLineIcon aria-hidden className="size-5" />
            <span className="text-base font-semibold">{t.app.title}</span>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain
          items={items}
          activeId={activeView}
          onSelect={(id) => onSelectView(id as ViewId)}
        />
      </SidebarContent>
    </Sidebar>
  )
}
