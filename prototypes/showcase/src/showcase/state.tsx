import * as React from "react"

import type { Filter, ShowcaseModel, ViewId } from "./data/model"

export type LoadState = "loading" | "empty" | "error" | "ready"

export type ShowcaseState = {
  status: LoadState
  model: ShowcaseModel | null
  filter: Filter
  view: ViewId
  setRegion: (region: string | null) => void
  toggleProduct: (product: string) => void
  setView: (view: ViewId) => void
}

export const ShowcaseContext = React.createContext<ShowcaseState | null>(null)

export function useShowcase() {
  const state = React.useContext(ShowcaseContext)
  if (!state) throw new Error("useShowcase must be used inside ShowcaseContext")
  return state
}
