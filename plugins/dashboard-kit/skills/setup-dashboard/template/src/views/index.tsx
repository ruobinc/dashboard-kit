import {
  FileTextIcon,
  LayoutDashboardIcon,
  type LucideIcon,
  Settings2Icon,
  UsersIcon,
} from "lucide-react"

import { t } from "@/i18n"

import { OverviewView } from "./overview"
import { PlaceholderView } from "./placeholder"

// The screens of the app, in sidebar order. A Data App is one page with no URL
// routing, so the sidebar switches between these in memory.
//
// To add a screen: make a component in src/views/, add its label to the locale
// messages under `nav`, and add an entry here. Reports, Customers and Settings
// are placeholders to replace with your own screens (or delete).

export type View = {
  id: string
  title: string
  icon: LucideIcon
  Component: React.ComponentType
}

export const views = [
  { id: "overview", title: t.nav.overview, icon: LayoutDashboardIcon, Component: OverviewView },
  { id: "reports", title: t.nav.reports, icon: FileTextIcon, Component: PlaceholderView },
  { id: "customers", title: t.nav.customers, icon: UsersIcon, Component: PlaceholderView },
  { id: "settings", title: t.nav.settings, icon: Settings2Icon, Component: PlaceholderView },
] as const satisfies readonly View[]

export type ViewId = (typeof views)[number]["id"]
