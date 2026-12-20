import type * as React from "react"

import { KpiPanel } from "./KpiPanel"
import { RankingPanel } from "./RankingPanel"
import { SeriesPanel } from "./SeriesPanel"
import { TopBar } from "./TopBar"
import { ViewSwitcher } from "./ViewSwitcher"

export type SlotName = "top" | "leftTop" | "leftBottom" | "right" | "bottom"

/** The parts a Stage slot can hold. */
export const parts = {
  topBar: TopBar,
  kpi: KpiPanel,
  series: SeriesPanel,
  ranking: RankingPanel,
  viewSwitcher: ViewSwitcher,
} satisfies Record<string, () => React.ReactNode>

export type PartName = keyof typeof parts

/** Which part fills each Stage slot. Fixed: the layout is part of the look, not of the recipe. */
export const slotParts: Record<SlotName, PartName> = {
  top: "topBar",
  leftTop: "kpi",
  leftBottom: "series",
  right: "ranking",
  bottom: "viewSwitcher",
}
