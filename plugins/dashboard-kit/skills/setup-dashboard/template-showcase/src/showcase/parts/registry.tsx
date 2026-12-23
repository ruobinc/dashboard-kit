import type * as React from "react"

import type { LayoutName } from "../recipe.types"
import { BreakdownSwitch } from "./BreakdownSwitch"
import { DeckHeadline } from "./DeckHeadline"
import { DeckFilter } from "./FilterTabs"
import { GuessKey } from "./GuessKey"
import { Headline } from "./Headline"
import { KpiPanel } from "./KpiPanel"
import { PlayKey } from "./PlayKey"
import { RankingPanel } from "./RankingPanel"
import { SceneBar } from "./SceneBar"
import { Scrubber } from "./Scrubber"
import { SeriesKey } from "./SeriesKey"
import { TimelineSide } from "./TimelineSide"
import { SeriesPanel } from "./SeriesPanel"
import { TopBar } from "./TopBar"
import { VersusBar, VersusTitle } from "./VersusBar"
import { VersusLeft, VersusRight } from "./VersusSide"
import { ViewSwitcher } from "./ViewSwitcher"

/** The slots of Stage.tsx (panels), then those of WideStage.tsx (no panels), SplitStage.tsx (two halves) and DeckStage.tsx (scenes). */
export type SlotName = "top" | "leftTop" | "leftBottom" | "right" | "bottom" | "headline" | "key" | "bar" | "sideA" | "sideB" | "breakdown" | "title" | "filter"

/** The parts a Stage slot can hold. */
export const parts = {
  topBar: TopBar,
  kpi: KpiPanel,
  series: SeriesPanel,
  ranking: RankingPanel,
  viewSwitcher: ViewSwitcher,
  timelineSide: TimelineSide,
  scrubber: Scrubber,
  headline: Headline,
  seriesKey: SeriesKey,
  guessKey: GuessKey,
  playKey: PlayKey,
  sceneBar: SceneBar,
  versusLeft: VersusLeft,
  versusRight: VersusRight,
  breakdownSwitch: BreakdownSwitch,
  versusTitle: VersusTitle,
  versusBar: VersusBar,
  deckHeadline: DeckHeadline,
  deckFilter: DeckFilter,
} satisfies Record<string, () => React.ReactNode>

export type PartName = keyof typeof parts

/**
 * Which part fills each Stage slot, per layout. Fixed by the kit: a recipe chooses a layout,
 * never the parts. The timeline swaps the ranking for the movers and the Compare panel (its
 * chart is the ranking) and the view switcher for the time scrubber.
 */
export const SLOT_PARTS: Record<LayoutName, Partial<Record<SlotName, PartName>>> = {
  stage: { top: "topBar", leftTop: "kpi", leftBottom: "series", right: "ranking", bottom: "viewSwitcher" },
  timeline: { top: "topBar", leftTop: "kpi", leftBottom: "series", right: "timelineSide", bottom: "scrubber" },
  particles: { headline: "headline", key: "seriesKey", bar: "sceneBar" },
  faceoff: { sideA: "versusLeft", sideB: "versusRight", breakdown: "breakdownSwitch", title: "versusTitle", bar: "versusBar" },
  splitmap: { headline: "headline", key: "seriesKey", bar: "sceneBar" },
  drop: { headline: "headline", key: "seriesKey", bar: "sceneBar" },
  magnets: { headline: "headline", key: "seriesKey", bar: "sceneBar" },
  guess: { headline: "headline", key: "guessKey", bar: "sceneBar" },
  zipper: { headline: "headline", key: "playKey", bar: "sceneBar" },
  cards: { headline: "headline", key: "playKey", bar: "sceneBar" },
  droplets: { headline: "headline", key: "playKey", bar: "sceneBar" },
  knockout: { headline: "headline", key: "playKey", bar: "sceneBar" },
  balance: { headline: "headline", key: "playKey", bar: "sceneBar" },
  water: { headline: "headline", key: "playKey", bar: "sceneBar" },
  jackbox: { headline: "headline", key: "playKey", bar: "sceneBar" },
  flow: { headline: "headline", key: "playKey", bar: "sceneBar" },
  trail: { headline: "headline", key: "playKey", bar: "sceneBar" },
  coil: { headline: "headline", key: "playKey", bar: "sceneBar" },
  dice: { headline: "headline", key: "playKey", bar: "sceneBar" },
  town: { headline: "headline", key: "playKey", bar: "sceneBar" },
  curtain: { headline: "headline", key: "playKey", bar: "sceneBar" },
  cloth: { headline: "headline", key: "playKey", bar: "sceneBar" },
  hops: { headline: "headline", key: "playKey", bar: "sceneBar" },
  balloons: { headline: "headline", key: "playKey", bar: "sceneBar" },
  strings: { headline: "headline", key: "playKey", bar: "sceneBar" },
  mosaic: { headline: "headline", key: "seriesKey", bar: "sceneBar" },
  deck: { headline: "deckHeadline", filter: "deckFilter", key: "seriesKey", bar: "sceneBar" },
}
