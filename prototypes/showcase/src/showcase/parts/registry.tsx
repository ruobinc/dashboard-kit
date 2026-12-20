import type * as React from "react"

import { KpiPanel } from "./KpiPanel"
import { RankingPanel } from "./RankingPanel"
import { SeriesPanel } from "./SeriesPanel"
import { TopBar } from "./TopBar"
import { ViewSwitcher } from "./ViewSwitcher"

/** The parts a Stage slot can hold. recipe.ts names them. */
export const parts = {
  topBar: TopBar,
  kpi: KpiPanel,
  series: SeriesPanel,
  ranking: RankingPanel,
  viewSwitcher: ViewSwitcher,
} satisfies Record<string, () => React.ReactNode>

export type PartName = keyof typeof parts
