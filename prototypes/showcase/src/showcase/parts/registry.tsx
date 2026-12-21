import type * as React from "react"

import type { LayoutName } from "../recipe.types"
import { KpiPanel } from "./KpiPanel"
import { MoversPanel } from "./MoversPanel"
import { RankingPanel } from "./RankingPanel"
import { Scrubber } from "./Scrubber"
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
  movers: MoversPanel,
  scrubber: Scrubber,
} satisfies Record<string, () => React.ReactNode>

export type PartName = keyof typeof parts

/**
 * Which part fills each Stage slot, per layout. Fixed by the kit: a recipe chooses a layout,
 * never the parts. The timeline swaps the ranking for the movers (its chart is the ranking)
 * and the view switcher for the time scrubber.
 */
export const SLOT_PARTS: Record<LayoutName, Record<SlotName, PartName>> = {
  stage: { top: "topBar", leftTop: "kpi", leftBottom: "series", right: "ranking", bottom: "viewSwitcher" },
  timeline: { top: "topBar", leftTop: "kpi", leftBottom: "series", right: "movers", bottom: "scrubber" },
}
