import * as React from "react"

import { source } from "@showcase-source"
import { formatNumber, formatPercent, t } from "@/i18n"

import { MainChart } from "./chart/MainChart"
import { ParticleChart } from "./chart/ParticleChart"
import type { Scale } from "./chart/views"
import { ShowcaseModel, sum, type Filter } from "./data/model"
import { dotAmount, particleScenes, wholeParts } from "./data/particles"
import type { Adjust } from "./data/timeline"
import { loadShowcase } from "./data/queries"
import { displayValue } from "./format"
import { LOOK_MOTION, LOOKS, SCENE_MS, type LookName } from "./looks"
import { parts, SLOT_PARTS, type PartName, type SlotName } from "./parts/registry"
import { recipe } from "./recipe"
import { LAYOUTS, LIMITS, type LayoutName, type ViewKey, type ViewSpec } from "./recipe.types"
import { SKELETONS } from "./stage/skeletons"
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

/** Dev only: ?layout=<name> overrides recipe.ts, to preview a dealt layout on the user's data. */
function layoutFromUrl(): LayoutName | null {
  if (!import.meta.env.DEV) return null
  const value = new URLSearchParams(window.location.search).get("layout")
  return LAYOUTS.find((l) => l === value) ?? null
}

const look = lookFromUrl() ?? recipe.look
const layout: LayoutName = layoutFromUrl() ?? recipe.layout ?? "stage"
/** The timeline's chart: the ranking field racing (recipes never name this view). */
const RACE_VIEW: ViewSpec = { id: "race", form: "race", by: { field: recipe.data.ranking.field } }
/** A goal column, when the recipe has one: each thing's goal to date is marked on its row. */
const goalField = recipe.data.goal && "field" in recipe.data.goal ? recipe.data.goal.field : null

/** Time between steps while playing: the whole period in about four seconds, each step long enough to glide. */
const playStepMs = (steps: number) => Math.max(150, Math.min(450, 4200 / Math.max(1, steps)))

/** Whether the screen is a phone's: fewer, larger dots. Re-read only when it changes size class. */
function useSmallScreen() {
  const query = "(max-height: 480px), (max-width: 767px)"
  return React.useSyncExternalStore(
    (onChange) => {
      const m = window.matchMedia(query)
      m.addEventListener("change", onChange)
      return () => m.removeEventListener("change", onChange)
    },
    () => window.matchMedia(query).matches
  )
}

export function ShowcaseApp() {
  const [status, setStatus] = React.useState<LoadState>("loading")
  const [model, setModel] = React.useState<ShowcaseModel | null>(null)
  const [filterValue, setFilterValue] = React.useState<string | null>(null)
  const [hidden, setHidden] = React.useState<ReadonlySet<string>>(new Set())
  const [view, setView] = React.useState<ViewKey>(viewFromUrl() ?? recipe.views[0].id)
  const [chosen, setChosen] = React.useState<Selection | null>(null)
  const [peeked, setPeeked] = React.useState<string | null>(null)
  const [scale, setScale] = React.useState<Scale>("amount")
  const [span, setSpan] = React.useState<{ from: number; to: number } | null>(null)
  const [playing, setPlaying] = React.useState(false)
  const [scene, setScene] = React.useState(0)
  const small = useSmallScreen()
  const [without, setWithout] = React.useState<string | null>(null)
  const [lift, setLift] = React.useState<{ series: string; by: number } | null>(null)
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
    loadShowcase(source, { ...recipe, layout })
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
  const timeline = React.useMemo(() => (layout === "timeline" && model ? model.timeline(filter) : null), [model, filter])
  const last = timeline ? timeline.last : 0
  // The timeline opens on the whole period, compared with its middle.
  const shownSpan = span ?? { from: Math.floor(last / 2), to: last }
  const spec = timeline ? RACE_VIEW : (recipe.views.find((v) => v.id === view) ?? recipe.views[0])
  // The timeline's lenses (stop J): index, one thing left out, the What-if lift. A lifted
  // series that is turned off lifts nothing; only fields the recipe declares move with it.
  // A lens only counts while it changes something on screen: a thing left out that is not
  // under the current tab, or a lifted series that is turned off, adjusts nothing (and the
  // "Adjusted" badge and the chip follow that); they come back with the tab or the series.
  const liftIndex = lift && model && filter.series.has(lift.series) ? model.series.indexOf(lift.series) : -1
  const withoutHere = without != null && timeline?.things.includes(without) ? without : null
  const adjust = React.useMemo<Adjust>(
    () => ({
      index: scale === "index",
      without: withoutHere,
      lift: lift && liftIndex >= 0 && lift.by !== 0 ? { series: liftIndex, by: lift.by, fields: recipe.whatIf?.with ?? [] } : null,
    }),
    [scale, withoutHere, lift, liftIndex]
  )
  const buckets = React.useMemo(
    () => (timeline ? timeline.race(shownSpan.to, LIMITS.buckets.race, adjust) : (model?.buckets(spec, filter) ?? [])),
    [timeline, shownSpan.to, model, spec, filter, adjust]
  )
  const race = React.useMemo(() => {
    if (!timeline) return undefined
    const ranks = timeline.ranks(shownSpan.to, adjust)
    const goals = goalField ? timeline.fieldTotals(goalField, shownSpan.to, adjust) : null
    return {
      raceMax: timeline.max(adjust),
      rank: (b: { id: string }) => ranks.get(b.id) ?? 0,
      goal: goals ? (b: { id: string }) => goals.get(b.id) : undefined,
    }
  }, [timeline, shownSpan.to, adjust])

  // Playing moves "up to" one step at a time to the end; from the end it starts again at "compare from".
  React.useEffect(() => {
    if (!playing || !timeline) return
    const id = window.setInterval(() => {
      setSpan((prev) => {
        const cur = prev ?? { from: Math.floor(timeline.last / 2), to: timeline.last }
        if (cur.to >= timeline.last) {
          setPlaying(false)
          return cur
        }
        return { ...cur, to: cur.to + 1 }
      })
    }, playStepMs(timeline.steps.length))
    return () => window.clearInterval(id)
  }, [playing, timeline])
  // The particles layout: its scenes, and dots of one amount for them all.
  const particles = React.useMemo(() => {
    if (layout !== "particles" || !model) return null
    const scenes = particleScenes(model)
    const totals = scenes[0].buckets[0].values
    const unit = dotAmount(sum(totals), small ? LIMITS.particles.smallDots : LIMITS.particles.dots)
    return { scenes, unit, counts: wholeParts(totals, Math.round(sum(totals) / unit)) }
  }, [model, small])
  const sceneCount = particles?.scenes.length ?? 0
  React.useEffect(() => {
    if (!sceneCount) return
    // The arrow keys step through the scenes; inside the scene bar they move its focus as usual.
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== "ArrowRight" && e.key !== "ArrowLeft") || (e.target as Element).closest?.("button")) return
      setPlaying(false)
      setScene((s) => (s + (e.key === "ArrowRight" ? 1 : sceneCount - 1)) % sceneCount)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [sceneCount])
  React.useEffect(() => {
    if (!playing || !sceneCount) return
    const id = window.setInterval(() => setScene((s) => (s + 1) % sceneCount), SCENE_MS)
    return () => window.clearInterval(id)
  }, [playing, sceneCount])
  const ranked = React.useMemo(() => model?.ranking(filter, Infinity) ?? [], [model, filter])
  // The ranking the pin reads: in the timeline, the ranks at "up to", as the bars and the movers show them.
  const pinRanks = React.useMemo(
    () => (timeline ? [...timeline.ranks(shownSpan.to, adjust)].map(([id, rank]) => ({ id, rank })) : ranked),
    [timeline, shownSpan.to, ranked, adjust]
  )
  // "You are here": the selected thing's place in the whole ranking, pinned on the chart.
  const spot = selection?.kind === "thing" ? standing(pinRanks, selection.id) : null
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
    layout,
    timeline,
    span: shownSpan,
    setSpan,
    playing,
    without,
    setWithout: (id) => {
      // A thing left out leaves the screen, so it can no longer be the selection.
      if (id) setChosen((c) => (c?.kind === "thing" && c.id === id ? null : c))
      setWithout(id)
    },
    lift,
    setLift,
    adjust,
    particles,
    scene,
    setScene: (next) => {
      setPlaying(false)
      setScene(next)
    },
    setPlaying: (next) => {
      // Play from the end starts again at "compare from".
      if (next && timeline && shownSpan.to >= timeline.last) setSpan({ ...shownSpan, to: Math.min(shownSpan.from + 1, timeline.last) })
      // A scene bar moves at once, so pressing play shows something.
      if (next && particles) setScene((s) => (s + 1) % particles.scenes.length)
      setPlaying(next)
    },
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
    (Object.entries(SLOT_PARTS[layout]) as [SlotName, PartName][]).map(([slot, name]) => {
      const Part = parts[name]
      return [slot, <Part key={slot} />]
    })
  ) as Partial<Record<SlotName, React.ReactNode>>
  const Skeleton = SKELETONS[layout]

  return (
    <ShowcaseContext.Provider value={state}>
      <Skeleton
        look={look}
        slots={slots}
        chart={(plot) =>
          layout === "particles" ? (
            particles && (
              <ParticleChart
                scenes={particles.scenes}
                scene={scene}
                counts={particles.counts}
                series={model?.series ?? []}
                plot={plot}
                motion={LOOK_MOTION[look]}
                selection={selection}
                onSelect={state.select}
                onTouch={() => setPlaying(false)}
              />
            )
          ) : (
            <MainChart view={spec} buckets={buckets} series={model?.series ?? []} plot={plot} title={timeline ? t.showcase.rankingTitle : t.showcase.views[view]} motion={LOOK_MOTION[look]} selection={selection} onSelect={state.select} scale={scale} spotlight={spotlight} race={race} />
          )
        }
      />
    </ShowcaseContext.Provider>
  )
}
