import * as React from "react"

import type { Filter, ShowcaseModel } from "./data/model"
import type { ViewKey } from "./recipe.types"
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
}

export const ShowcaseContext = React.createContext<ShowcaseState | null>(null)

export function useShowcase() {
  const state = React.useContext(ShowcaseContext)
  if (!state) throw new Error("useShowcase must be used inside ShowcaseContext")
  return state
}
