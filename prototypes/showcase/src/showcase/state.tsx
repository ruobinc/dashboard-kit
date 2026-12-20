import * as React from "react"

import type { Filter, ShowcaseModel } from "./data/model"
import type { ViewKey } from "./recipe.types"

export type LoadState = "loading" | "empty" | "error" | "ready"

export type ShowcaseState = {
  status: LoadState
  model: ShowcaseModel | null
  filter: Filter
  view: ViewKey
  setFilterValue: (value: string | null) => void
  toggleSeries: (series: string) => void
  setView: (view: ViewKey) => void
}

export const ShowcaseContext = React.createContext<ShowcaseState | null>(null)

export function useShowcase() {
  const state = React.useContext(ShowcaseContext)
  if (!state) throw new Error("useShowcase must be used inside ShowcaseContext")
  return state
}
