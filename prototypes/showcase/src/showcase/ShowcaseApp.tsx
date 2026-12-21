import * as React from "react"

import { source } from "@showcase-source"
import { formatNumber, formatPercent, t } from "@/i18n"

import { MainChart } from "./chart/MainChart"
import type { Scale } from "./chart/views"
import { ShowcaseModel, type Filter } from "./data/model"
import { loadShowcase } from "./data/queries"
import { displayValue } from "./format"
import { LOOK_MOTION, LOOKS, type LookName } from "./looks"
import { parts, slotParts, type SlotName } from "./parts/registry"
import { recipe } from "./recipe"
import type { ViewKey } from "./recipe.types"
import { Stage } from "./stage/Stage"
import { standing, toggleSelection, type Selection } from "./select"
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
  const [chosen, setChosen] = React.useState<Selection | null>(null)
  const [peeked, setPeeked] = React.useState<string | null>(null)
  const [scale, setScale] = React.useState<Scale>("amount")
  // A peek wins while the pointer stays on a series row; the clicked selection comes back after.
  // A series turned off is never selected: nothing on screen could show it.
  const wanted: Selection | null = peeked != null && !hidden.has(peeked) ? { kind: "series", series: peeked } : chosen
  const selection: Selection | null = wanted?.kind === "series" && hidden.has(wanted.series) ? null : wanted

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setChosen(null)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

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
  const ranked = React.useMemo(() => model?.ranking(filter, Infinity) ?? [], [model, filter])
  // "You are here": the selected thing's place in the whole ranking, pinned on the chart.
  const spot = selection?.kind === "thing" ? standing(ranked, selection.id) : null
  const spotlight =
    spot && selection?.kind === "thing"
      ? {
          id: selection.id,
          name: displayValue(selection.id),
          text: t.showcaseKit.standing
            .replace("{rank}", formatNumber(spot.rank))
            .replace("{count}", formatNumber(spot.count))
            .replace("{top}", formatPercent(spot.top, { maximumFractionDigits: 0 })),
        }
      : null

  const state: ShowcaseState = {
    status,
    model,
    filter,
    view,
    setFilterValue,
    setView,
    selection,
    select: (next) => setChosen((current) => (next ? toggleSelection(current, next) : null)),
    peek: setPeeked,
    scale,
    setScale,
    ranked,
    toggleSeries: (series) => {
      // Turning a series off also ends its preview and its selection.
      if (!hidden.has(series)) {
        setPeeked((p) => (p === series ? null : p))
        setChosen((c) => (c?.kind === "series" && c.series === series ? null : c))
      }
      setHidden((prev) => {
        const next = new Set(prev)
        if (next.has(series)) next.delete(series)
        else next.add(series)
        return next
      })
    },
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
        chart={(plot) => <MainChart view={spec} buckets={buckets} series={model?.series ?? []} plot={plot} title={t.showcase.views[view]} motion={LOOK_MOTION[look]} selection={selection} onSelect={state.select} scale={scale} spotlight={spotlight} />}
      />
    </ShowcaseContext.Provider>
  )
}
