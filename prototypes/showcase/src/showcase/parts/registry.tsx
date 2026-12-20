import type * as React from "react"

import { KpiPanel } from "./KpiPanel"
import { ProductMixPanel } from "./ProductMixPanel"
import { StoreRankingPanel } from "./StoreRankingPanel"
import { TopBar } from "./TopBar"
import { ViewSwitcher } from "./ViewSwitcher"

/** The parts a Stage slot can hold. screen.config.ts names them. */
export const parts = {
  topBar: TopBar,
  kpi: KpiPanel,
  productMix: ProductMixPanel,
  storeRanking: StoreRankingPanel,
  viewSwitcher: ViewSwitcher,
} satisfies Record<string, () => React.ReactNode>

export type PartName = keyof typeof parts
