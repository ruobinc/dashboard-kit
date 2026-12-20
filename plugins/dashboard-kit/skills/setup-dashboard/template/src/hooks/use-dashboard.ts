import * as React from "react"

import { source } from "@data-source"
import { type DashboardData, LOADING_DASHBOARD, loadDashboard } from "@/lib/data/dashboard"

// Loaded once per page view and shared by every component that asks for it.
// There is no other cache: reopening the app (or reloading) loads fresh data.
let loading: Promise<DashboardData> | null = null

/** The overview screen's data. Starts in "loading"; never throws. */
export function useDashboard(): DashboardData {
  const [data, setData] = React.useState<DashboardData>(LOADING_DASHBOARD)
  React.useEffect(() => {
    let active = true
    loading ??= loadDashboard(source)
    loading.then((result) => {
      if (active) setData(result)
    })
    return () => {
      active = false
    }
  }, [])
  return data
}
