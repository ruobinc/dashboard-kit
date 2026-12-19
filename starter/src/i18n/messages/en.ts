export const en = {
  app: {
    title: "Dashboard",
    description: "Internal dashboard",
    name: "Sales overview",
  },
  nav: {
    overview: "Overview",
    reports: "Reports",
    customers: "Customers",
    settings: "Settings",
    toggleSidebar: "Toggle sidebar",
  },
  units: {
    points: "pt",
  },
  theme: {
    label: "Theme",
    light: "Light",
    dark: "Dark",
  },
  kpi: {
    revenue: "Revenue",
    orders: "Orders",
    averageOrderValue: "Average order value",
    churnRate: "Churn rate",
    comparison: "vs previous 30 days",
  },
  chart: {
    title: "Daily revenue",
    description: "Last 30 days compared with the previous 30 days",
    current: "Last 30 days",
    previous: "Previous 30 days",
  },
  table: {
    title: "Revenue by region",
    region: "Region",
    revenue: "Revenue",
    orders: "Orders",
    change: "Change",
    sortAscending: "Sorted ascending",
    sortDescending: "Sorted descending",
  },
  state: {
    loading: "Loading…",
    empty: "No data for this period.",
    error: "Couldn't load this data.",
    errorHint: "Reload the page. If it keeps failing, contact the dashboard owner.",
    sourceError: "Couldn't connect to the data source.",
  },
  regions: {
    north: "North",
    east: "East",
    south: "South",
    west: "West",
    central: "Central",
    online: "Online",
  },
  qa: {
    title: "QA preview",
    description: "The dashboard at 375px, 1440px and 3440px (scaled to fit).",
    phone: "Phone · 375px",
    laptop: "Laptop · 1440px",
    ultraWide: "Ultra-wide · 3440px (scaled)",
    language: "Language",
    state: "State",
    stateNormal: "Normal",
  },
}

export type Messages = typeof en
