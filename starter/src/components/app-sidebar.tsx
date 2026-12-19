"use client"

import * as React from "react"
import { ChartLineIcon, FileTextIcon, LayoutDashboardIcon, Settings2Icon, UsersIcon } from "lucide-react"

import { NavMain } from "@/components/nav-main"
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { t } from "@/i18n"

const navItems = [
  { title: t.nav.overview, url: "/dashboard", icon: <LayoutDashboardIcon />, isActive: true },
  { title: t.nav.reports, url: "#", icon: <FileTextIcon /> },
  { title: t.nav.customers, url: "#", icon: <UsersIcon /> },
  { title: t.nav.settings, url: "#", icon: <Settings2Icon /> },
]

export function AppSidebar(props: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton className="data-[slot=sidebar-menu-button]:p-1.5!" render={<a href="/dashboard" />}>
              <ChartLineIcon className="size-5!" />
              <span className="text-base font-semibold">{t.app.title}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navItems} />
      </SidebarContent>
    </Sidebar>
  )
}
