import * as React from "react"

import { source } from "@showcase-source"
import { t } from "@/i18n"

import { MainChart } from "./chart/MainChart"
import { ShowcaseModel, type Filter, type ViewId } from "./data/model"
import { loadShowcase } from "./data/queries"
import { PALETTES, type PaletteName } from "./palettes"
import { parts } from "./parts/registry"
import { screenConfig, type SlotName } from "./screen.config"
import { Stage } from "./stage/Stage"
import { ShowcaseContext, type LoadState, type ShowcaseState } from "./state"

/** Dev only: ?palette=<name> overrides screen.config.ts, for side-by-side previews. */
function paletteFromUrl(): PaletteName | null {
  if (!import.meta.env.DEV) return null
  const value = new URLSearchParams(window.location.search).get("palette")
  return PALETTES.find((p) => p === value) ?? null
}

/** Dev only: ?view=<id> opens the chart on that view, for previews. */
function viewFromUrl(): ViewId | null {
  if (!import.meta.env.DEV) return null
  const value = new URLSearchParams(window.location.search).get("view")
  return (["day", "hour", "weekday", "store", "payment"] as const).find((v) => v === value) ?? null
}

const palette = paletteFromUrl() ?? screenConfig.palette

export function ShowcaseApp() {
  const [status, setStatus] = React.useState<LoadState>("loading")
  const [model, setModel] = React.useState<ShowcaseModel | null>(null)
  const [region, setRegion] = React.useState<string | null>(null)
  const [hidden, setHidden] = React.useState<ReadonlySet<string>>(new Set())
  const [view, setView] = React.useState<ViewId>(viewFromUrl() ?? "day")

  React.useEffect(() => {
    let live = true
    loadShowcase(source)
      .then((data) => {
        if (!live) return
        if (!data) return setStatus("empty")
        setModel(new ShowcaseModel(data))
        setStatus("ready")
      })
      .catch((error) => {
        console.error("[showcase] data failed:", error)
        if (live) setStatus("error")
      })
    return () => {
      live = false
    }
  }, [])

  const filter = React.useMemo<Filter>(
    () => ({ region, products: new Set((model?.products ?? []).filter((p) => !hidden.has(p))) }),
    [region, hidden, model]
  )
  const buckets = React.useMemo(() => model?.buckets(view, filter) ?? [], [model, view, filter])

  const state: ShowcaseState = {
    status,
    model,
    filter,
    view,
    setRegion,
    setView,
    toggleProduct: (product) =>
      setHidden((prev) => {
        const next = new Set(prev)
        if (next.has(product)) next.delete(product)
        else next.add(product)
        return next
      }),
  }

  const slots = Object.fromEntries(
    (Object.keys(screenConfig.slots) as SlotName[]).map((slot) => {
      const Part = parts[screenConfig.slots[slot]]
      return [slot, <Part key={slot} />]
    })
  ) as Record<SlotName, React.ReactNode>

  return (
    <ShowcaseContext.Provider value={state}>
      <Stage
        palette={palette}
        slots={slots}
        chart={(plot) => <MainChart view={view} buckets={buckets} products={model?.products ?? []} plot={plot} title={t.showcase.views[view]} />}
      />
    </ShowcaseContext.Provider>
  )
}
