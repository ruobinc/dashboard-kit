import { showcaseText } from "./showcase.ts"

/** Values for headline templates. Numbers arrive already formatted. */
export type HeadlineParts = {
  /** The selected region's label, or null for all regions. */
  scope: string | null
  direction: "up" | "down" | "flat"
  /** Size of the change without a sign, e.g. "6.1%". */
  change: string
  /** The change with ▲/▼-free sign, e.g. "+6.1%" or "−3.2%". */
  signedChange: string
  /**
   * The regions that drove the growth: none, one, or two when their gains are
   * close (SHARED_LEAD in dashboard.ts). Only used for all regions.
   */
  leaders: string[]
}

export const en = {
  app: {
    title: "Dashboard",
    description: "Internal dashboard",
    name: "Sales overview",
    loadFailed:
      "This dashboard couldn't load. Reload the page. If it keeps failing, contact the dashboard owner.",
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
    trend: (metric: string) => `${metric}, daily, last 30 days`,
  },
  chart: {
    title: "Daily revenue",
    /** The conclusion as the title (DESIGN.md: Headlines and annotations). */
    headline: ({ scope, direction, change, leaders }: HeadlineParts) => {
      const subject = scope ? `${scope} revenue` : "Revenue"
      if (direction === "flat") return `${subject} is flat on the previous 30 days`
      const verb = direction === "up" ? "up" : "down"
      const led =
        !scope && leaders.length > 0 && direction === "up" ? `, led by ${leaders.join(" and ")}` : ""
      return `${subject} is ${verb} ${change} on the previous 30 days${led}`
    },
    description: "Daily revenue, last 30 days against the previous 30 days",
    current: "Last 30 days",
    previous: "Previous 30 days",
  },
  annotation: {
    high: "High",
    low: "Low",
    target: "Target",
    events: {
      campaign: "Winter campaign",
    },
  },
  filter: {
    showing: (region: string) => `Showing ${region}`,
    clear: "Clear filter",
  },
  table: {
    title: "Revenue by region",
    headline: (leader: string, share: string) => `${leader} brings in ${share} of revenue`,
    description: "Revenue by region, last 30 days. Select a row to filter the dashboard.",
    share: "Share",
    trend: "Trend",
    select: (region: string) => `Filter the dashboard to ${region}`,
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
  showcase: showcaseText.en,
  /** The showcase screen's own controls: the same for every data set. */
  showcaseKit: {
    scaleLabel: "Show values as",
    amount: "Amount",
    share: "Share",
    find: "Find",
    findLabel: "Find by name",
    findPlaceholder: "Find by name…",
    findClose: "Close search",
    findNone: "No match",
    shareUnavailable: "Shares show on bars and the dumbbell",
    standing: "{rank} of {count} · top {top}",
    timeLabel: "Time",
    play: "Play",
    pause: "Pause",
    fromThumb: "Compare from",
    toThumb: "Up to",
    paceNote: "vs the same point last period",
    racePrevious: "Same point last period: {value}",
    raceKey: "■ Same point last period",
    raceKeyIndex: "■ Same point last period = 100",
    index: "Index",
    indexHint: "100 = the same point last period",
    compareTitle: "Compare",
    goalPace: "Goal pace",
    goalToDate: "Goal to date",
    goalAllOnly: "The goal shows with every tab and series",
    goalWithout: "The goal is for the whole: bring {name} back to see it",
    leaveOut: "Leave out {name}",
    leaveOutHint: "Click a bar to leave it out",
    without: "Without {name}",
    withoutLabel: "Bring {name} back",
    whatIf: "What if",
    whatIfSeries: "Change the series",
    whatIfLabel: "Change of {series} this period",
    whatIfReset: "Reset the assumption",
    adjusted: "Adjusted",
    bridgeKey: "Change from the previous period",
    unusualKey: "Unusual day",
    unusualNote: "{change} vs a usual {weekday}",
    concentration: "Top {n} of {count}: {share} of the total",
    netChange: "Net change",
    moversTitle: "Movers",
    moversSince: "Since {date}",
    moversNone: "No rank changes in this span",
    sceneWhole: "All",
    sceneSeries: "Mix",
    sceneDays: "By day",
    sceneMonths: "By month",
    dotUnit: "● = {value}",
    dotLabel: "One dot",
    dotsLabel: "{count} dots, by group",
    weekday: "Weekday",
    daysWon: "Days won",
    monthsWon: "Months won",
    ties: "{count} tied",
    versus: "versus",
    difference: "Difference {value}",
    pickOpponent: "{name}: choose another",
    playOpponents: "Next opponents",
    howToRead: "How to read it",
    splitKey: "Right: larger · Up: growing",
    splitBeyond: "≥ {value}",
    splitNew: "New",
    splitNothingBefore: "New: nothing in the period before",
    splitSmallUp: "Small, growing",
    splitLargeUp: "Large, growing",
    splitSmallDown: "Small, shrinking",
    splitLargeDown: "Large, shrinking",
    sceneGrowth: "Growth",
    sceneFeature: "Stands out",
    dropColor: "Color: what it has more of than the others",
    dropFeature: "stands out in {name}",
    dropKey: "Larger ball: more · Grab one and throw it",
    dropShake: "Shake the balls",
    dropAhead: "Outgrew the total",
    dropBehind: "Grew less",
    dropFell: "Shrank",
    dropRose: "Grew",
    dropFellLess: "Shrank less",
    dropFellMore: "Shrank more",
    magnetKey: "Closer to a magnet: more of it · Move the magnets",
    magnetSize: "Size",
    magnetBoth: "Size & growth",
    magnetLabel: "Magnet: {name}",
    magnetReset: "Put the magnets back",
    mosaicKey: "Width: share of the total · Height: share within",
    mosaicWidth: "{share} of the total",
    mosaicOpen: "widened",
    deckWeekday: "Highest weekday: {name}",
    deckDay: "Highest day: {name}",
    deckMonth: "Highest month: {name}",
    deckThing: "Largest: {name}",
    deckShare: "{share} of the total",
    deckShareOf: "{share} of the total · #1 of {count}",
    deckMiddle: "The middle one of {count} (median)",
    deckRange: "From {low} to {high}",
    deckChange: "{measure}: change from the period before",
    deckFromTo: "{from} → {to}",
    deckNet: "{measure}: net change",
    deckStep: "Largest step: {name} {value}",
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
