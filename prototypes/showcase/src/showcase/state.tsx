import * as React from "react"

import type { Scale } from "./chart/views"
import type { Filter, RankItem, ShowcaseModel } from "./data/model"
import type { Timeline } from "./data/timeline"
import type { LayoutName, ViewKey } from "./recipe.types"
import type { Selection } from "./select"

export type LoadState = "loading" | "empty" | "error" | "ready"

export type ShowcaseState = {
  status: LoadState
  model: ShowcaseModel | null
  filter: Filter
  view: ViewKey
  setFilterValue: (value: string | null) => void
  toggleSeries: (series: string) => void
  setView: (view: ViewKey) => void
  /** The screen's one selection (select.ts): what every part keeps bright. */
  selection: Selection | null
  /** Clicking: the same selection again clears it; null clears. */
  select: (next: Selection | null) => void
  /** A short-lived selection while the pointer is on a series row; null when it leaves. */
  peek: (series: string | null) => void
  /** Amounts or shares (views.ts); only bars and the dumbbell can show shares. */
  scale: Scale
  setScale: (scale: Scale) => void
  /** Every ranked thing under the current filter, in rank order (for "you are here"). */
  ranked: RankItem[]
  layout: LayoutName
  /** The timeline layout's running sums for the current filter; null in the stage layout. */
  timeline: Timeline | null
  /** The timeline's two moments, as step indexes: compare from `from`, everything shows up to `to`. */
  span: { from: number; to: number }
  setSpan: (span: { from: number; to: number }) => void
  playing: boolean
  setPlaying: (playing: boolean) => void
}

export const ShowcaseContext = React.createContext<ShowcaseState | null>(null)

export function useShowcase() {
  const state = React.useContext(ShowcaseContext)
  if (!state) throw new Error("useShowcase must be used inside ShowcaseContext")
  return state
}
