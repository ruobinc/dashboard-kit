import * as React from "react"

import { source } from "@showcase-source"
import { t } from "@/i18n"

import { MainChart } from "./chart/MainChart"
import { ShowcaseModel, type Filter } from "./data/model"
import { loadShowcase } from "./data/queries"
import { LOOK_MOTION, LOOKS, type LookName } from "./looks"
import { parts, slotParts, type SlotName } from "./parts/registry"
import { recipe } from "./recipe"
import type { ViewKey } from "./recipe.types"
import { Stage } from "./stage/Stage"
import { ShowcaseContext, type LoadState, type ShowcaseState } from "./state"

/** Dev only: ?look=<name> overrides recipe.ts, to preview the dealt candidates on the user's data. */
function lookFromUrl(): LookName | null {
  if (!import.meta.env.DEV) return null
  const value = new URLSearchParams(window.location.search).get("look")
  return LOOKS.find((l) => l === value) ?? null
}

/** Dev only: ?view=<id> opens the chart on that view, for previews. */
function viewFromUrl(): ViewKey | null {
  if (!import.meta.env.DEV) return null
  const value = new URLSearchParams(window.location.search).get("view")
  return recipe.views.find((v) => v.id === value)?.id ?? null
}

const look = lookFromUrl() ?? recipe.look

export function ShowcaseApp() {
  const [status, setStatus] = React.useState<LoadState>("loading")
  const [model, setModel] = React.useState<ShowcaseModel | null>(null)
  const [filterValue, setFilterValue] = React.useState<string | null>(null)
  const [hidden, setHidden] = React.useState<ReadonlySet<string>>(new Set())
  const [view, setView] = React.useState<ViewKey>(viewFromUrl() ?? recipe.views[0].id)

  React.useEffect(() => {
    let live = true
    loadShowcase(source, recipe)
      .then((data) => {
        if (!live) return
        if (!data) return setStatus("empty")
        setModel(new ShowcaseModel(data, recipe))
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
    () => ({ value: filterValue, series: new Set((model?.series ?? []).filter((s) => !hidden.has(s))) }),
    [filterValue, hidden, model]
  )
  const spec = recipe.views.find((v) => v.id === view) ?? recipe.views[0]
  const buckets = React.useMemo(() => model?.buckets(spec, filter) ?? [], [model, spec, filter])

  const state: ShowcaseState = {
    status,
    model,
    filter,
    view,
    setFilterValue,
    setView,
    toggleSeries: (series) =>
      setHidden((prev) => {
        const next = new Set(prev)
        if (next.has(series)) next.delete(series)
        else next.add(series)
        return next
      }),
  }

  const slots = Object.fromEntries(
    (Object.keys(slotParts) as SlotName[]).map((slot) => {
      const Part = parts[slotParts[slot]]
      return [slot, <Part key={slot} />]
    })
  ) as Record<SlotName, React.ReactNode>

  return (
    <ShowcaseContext.Provider value={state}>
      <Stage
        look={look}
        slots={slots}
        chart={(plot) => <MainChart view={spec} buckets={buckets} series={model?.series ?? []} plot={plot} title={t.showcase.views[view]} motion={LOOK_MOTION[look]} />}
      />
    </ShowcaseContext.Provider>
  )
}
