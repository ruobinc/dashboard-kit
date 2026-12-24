import * as React from "react"

import { source } from "@showcase-source"
import { formatNumber, formatPercent, t } from "@/i18n"

import { MainChart } from "./chart/MainChart"
import { FaceoffChart } from "./chart/FaceoffChart"
import { BalanceChart } from "./chart/BalanceChart"
import { KnockoutChart } from "./chart/KnockoutChart"
import { WaterChart } from "./chart/WaterChart"
import { CardsChart } from "./chart/CardsChart"
import { CausesChart } from "./chart/CausesChart"
import { ClothChart } from "./chart/ClothChart"
import { CoilChart } from "./chart/CoilChart"
import { CurtainChart } from "./chart/CurtainChart"
import { DiceChart } from "./chart/DiceChart"
import { FlowChart } from "./chart/FlowChart"
import { TownChart } from "./chart/TownChart"
import { TrailChart } from "./chart/TrailChart"
import { DropChart } from "./chart/DropChart"
import { MagnetChart } from "./chart/MagnetChart"
import { GuessChart } from "./chart/GuessChart"
import { BalloonsChart } from "./chart/BalloonsChart"
import { DropletsChart } from "./chart/DropletsChart"
import { StringsChart } from "./chart/StringsChart"
import { ZipperChart } from "./chart/ZipperChart"
import { MosaicChart } from "./chart/MosaicChart"
import { ParticleChart } from "./chart/ParticleChart"
import { SplitMapChart } from "./chart/SplitMapChart"
import { CONTROLS } from "./chart/usePress"
import type { Scale } from "./chart/views"
import { keepMover, sceneFact } from "./data/deck"
import { OTHER, ShowcaseModel, sum, type Filter } from "./data/model"
import { dotAmount, particleScenes, wholeParts } from "./data/particles"
import { dropData } from "./data/drop"
import { guessData } from "./data/guess"
import { magnetsData } from "./data/magnets"
import { mosaicScenes } from "./data/mosaic"
import { splitMap } from "./data/splitMap"
import { openingPair, versusData } from "./data/versus"
import type { Adjust } from "./data/timeline"
import { loadShowcase, type ShowcaseData } from "./data/queries"
import { displayValue } from "./format"
import { DROP_SCENE_MS, GUESS_SCENE_MS, LOOK_MOTION, LOOKS, PLAY_SCENE_MS, SCENE_MS, TRAIL_SCENE_MS, type LookName } from "./looks"
import { hasFilter, hasSeriesSwitch, switchLayouts } from "./layoutFacts"
import { LayoutSwitch } from "./parts/LayoutSwitch"
import { playOf, playScenes } from "./plays"
import { parts, SLOT_PARTS, type PartName, type SlotName } from "./parts/registry"
import { recipe } from "./recipe"
import { LAYOUTS, LIMITS, type LayoutName, type ViewKey, type ViewSpec } from "./recipe.types"
import { SKELETONS } from "./stage/skeletons"
import { standing, toggleSelection, type Selection } from "./select"
import { ShowcaseContext, type GuessAnswer, type LoadState, type Saying, type ShowcaseState } from "./state"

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

type Shown = { look: LookName; layout: LayoutName }
/** What the viewer set and keeps when the layout is swapped (an unset filter tab is null). */
type Carried = { filterValue: string | null; hidden: ReadonlySet<string>; chosen: Selection | null }

/** The queries depend on the layout: each is loaded once, so swapping back and forth waits for nothing. */
const loaded = new Map<LayoutName, Promise<ShowcaseData | null>>()
function load(layout: LayoutName) {
  let data = loaded.get(layout)
  if (!data) {
    data = loadShowcase(source, { ...recipe, layout })
    loaded.set(layout, data)
    data.catch(() => loaded.delete(layout))
  }
  return data
}
/** The timeline's chart: the ranking field racing (recipes never name this view). */
const RACE_VIEW: ViewSpec = { id: "race", form: "race", by: { field: recipe.data.ranking.field } }
/** A goal column, when the recipe has one: each thing's goal to date is marked on its row. */
const goalField = recipe.data.goal && "field" in recipe.data.goal ? recipe.data.goal.field : null

/**
 * The layouts that show in every scene, by themselves, what they do. Playing starts with the scene that stands there,
 * from its beginning; the others move to the next one at once, because there the way from scene to scene is what plays.
 */
const PLAYS_ITS_SCENE: readonly LayoutName[] = ["guess", "zipper", "strings", "balloons", "knockout", "balance", "jackbox", "hops", "flow", "trail", "town", "curtain", "cloth"]

/** Time between steps while playing: the whole period in about four seconds, each step long enough to glide. */
const playStepMs = (steps: number) => Math.max(150, Math.min(450, 4200 / Math.max(1, steps)))

/** A phone held either way: fewer, larger dots. */
const PHONE = "(max-height: 480px), (max-width: 767px)"
/** A phone held sideways: rows of names need height. */
const LOW = "(max-height: 480px)"
/** A phone held upright: few bins fit side by side. */
const NARROW = "(max-width: 560px)"

/** Whether the screen matches. Re-read only when that changes. */
function useScreen(query: string) {
  return React.useSyncExternalStore(
    (onChange) => {
      const m = window.matchMedia(query)
      m.addEventListener("change", onChange)
      return () => m.removeEventListener("change", onChange)
    },
    () => window.matchMedia(query).matches
  )
}

/** Inside the pick page (dev server only), whose cards are the choice: the buttons of an earlier one would mislead. */
const onPickPage = import.meta.env.DEV && window.parent !== window

/**
 * The screen, and which layout and look it wears. The finished screen's switch (`recipe.switcher`) swaps the layout; the
 * pick page (dev only, src/pick/) swaps both from outside. A filter tab, series that are off and the selected thing
 * come along, and count wherever the layout has a place for them.
 */
export function ShowcaseApp() {
  const [shown, setShown] = React.useState<Shown>({ look: lookFromUrl() ?? recipe.look, layout: layoutFromUrl() ?? recipe.layout ?? "stage" })
  const [carried, setCarried] = React.useState<Carried>({ filterValue: null, hidden: new Set(), chosen: null })

  React.useEffect(() => {
    if (!import.meta.env.DEV) return
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== "showcase:show") return
      const { look, layout } = e.data as Shown
      if (LOOKS.includes(look) && LAYOUTS.includes(layout)) setShown({ look, layout })
    }
    window.addEventListener("message", onMessage)
    return () => window.removeEventListener("message", onMessage)
  }, [])

  // The other layouts of the switch are fetched once the first one stands.
  React.useEffect(() => {
    if (onPickPage) return
    const id = window.setTimeout(() => switchLayouts(recipe).forEach((l) => load(l).catch(() => {})), 1500)
    return () => window.clearTimeout(id)
  }, [])

  return <ShowcaseScreen key={shown.layout} {...shown} carried={carried} onCarry={setCarried} onLayout={(layout) => setShown((s) => ({ ...s, layout }))} />
}

function ShowcaseScreen({ look, layout, carried, onCarry, onLayout }: Shown & { carried: Carried; onCarry: (carried: Carried) => void; onLayout: (layout: LayoutName) => void }) {
  const [status, setStatus] = React.useState<LoadState>("loading")
  const [model, setModel] = React.useState<ShowcaseModel | null>(null)
  const [filterValue, setFilterValue] = React.useState(carried.filterValue)
  const [hidden, setHidden] = React.useState(carried.hidden)
  const [view, setView] = React.useState<ViewKey>(viewFromUrl() ?? recipe.views[0].id)
  const [chosen, setChosen] = React.useState(carried.chosen)
  const [peeked, setPeeked] = React.useState<string | null>(null)
  const [scale, setScale] = React.useState<Scale>("amount")
  const [span, setSpan] = React.useState<{ from: number; to: number } | null>(null)
  const [playing, setPlaying] = React.useState(false)
  const [scene, setScene] = React.useState(Math.max(0, layout === "deck" ? recipe.views.findIndex((v) => v.id === viewFromUrl()) : 0))
  /** Whether the first scene has been left: a scene shows by itself what it does when the screen opens, not at every tab. */
  const [turned, setTurned] = React.useState(false)
  if (scene !== 0 && !turned) setTurned(true)
  /** Presses of play on a layout that plays its scene: each one starts the chart anew. */
  const [round, setRound] = React.useState(0)
  const small = useScreen(PHONE)
  const low = useScreen(LOW)
  const narrow = useScreen(NARROW)
  const [without, setWithout] = React.useState<string | null>(null)
  const [lift, setLift] = React.useState<{ series: string; by: number } | null>(null)
  // A peek wins while the pointer stays on a series row; the clicked selection comes back after.
  // A series turned off is never selected: nothing on screen could show it.
  const wanted: Selection | null = peeked != null && !hidden.has(peeked) ? { kind: "series", series: peeked } : chosen
  const selection: Selection | null = wanted?.kind === "series" && hasSeriesSwitch(layout) && hidden.has(wanted.series) ? null : wanted

  React.useEffect(() => onCarry({ filterValue, hidden, chosen }), [onCarry, filterValue, hidden, chosen])

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setChosen(null)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  React.useEffect(() => {
    let live = true
    load(layout)
      .then((data) => {
        if (!live) return
        if (!data) return setStatus("empty")
        const loaded = new ShowcaseModel(data, { ...recipe, layout })
        setModel(loaded)
        // The split map opens on the level of the first view, when that is one.
        if (layout === "splitmap") setScene(Math.max(0, splitMap(loaded.data, recipe)?.levels.findIndex((l) => l.id === recipe.views[0].id) ?? 0))
        setStatus("ready")
      })
      .catch((error) => {
        console.error("[showcase] data failed:", error)
        if (live) setStatus("error")
      })
    return () => {
      live = false
    }
  }, [layout])

  // The guess layout: a scene is a filter, so the headline follows it.
  const guess = React.useMemo(() => (layout === "guess" && model ? guessData(model) : null), [model, layout])
  const [answers, setAnswers] = React.useState<Record<string, { answer: GuessAnswer; open: boolean }>>({})
  const guessScene = guess?.scenes[scene]
  const filter = React.useMemo<Filter>(
    () => guessScene?.filter ?? {
        value: hasFilter(layout) ? filterValue : null,
        series: new Set((model?.series ?? []).filter((s) => !hasSeriesSwitch(layout) || !hidden.has(s))),
      },
    [filterValue, hidden, model, guessScene, layout]
  )
  const timeline = React.useMemo(() => (layout === "timeline" && model ? model.timeline(filter) : null), [model, filter, layout])
  const last = timeline ? timeline.last : 0
  // The timeline opens on the whole period, compared with its middle.
  const shownSpan = span ?? { from: Math.floor(last / 2), to: last }
  // The deck shows the recipe's views as scenes.
  const spec = timeline ? RACE_VIEW : layout === "deck" ? recipe.views[scene] : (recipe.views.find((v) => v.id === view) ?? recipe.views[0])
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
  const deckLow = layout === "deck" && low && (spec.form === "dumbbell" || spec.form === "bridge")
  const allBuckets = React.useMemo(
    () => {
      if (timeline) return timeline.race(shownSpan.to, LIMITS.buckets.race, adjust)
      const rows = model?.buckets(spec, filter, deckLow ? LIMITS.deckLowRows : undefined) ?? []
      return model && layout === "deck" && spec.form === "dumbbell" ? keepMover(rows, model.buckets(spec, filter, Infinity)) : rows
    },
    [timeline, shownSpan.to, model, spec, filter, adjust, deckLow, layout]
  )
  // On a low screen a dumbbell's Other is many things in one row, longer than any named one: it goes, and the
  // headline says what the rows cover. A bridge keeps it: without that step it would not add up.
  const noOther = deckLow && spec.form === "dumbbell"
  const buckets = React.useMemo(() => (noOther ? allBuckets.filter((b) => b.id !== OTHER) : allBuckets), [allBuckets, noOther])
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
  }, [model, small, layout])
  const mosaic = React.useMemo(() => (layout === "mosaic" && model ? { scenes: mosaicScenes(model) } : null), [model, layout])
  const split = React.useMemo(() => (layout === "splitmap" && model ? splitMap(model.data, recipe) : null), [model, layout])
  const drop = React.useMemo(() => (layout === "drop" && model ? dropData(model, LIMITS.drop[narrow ? "narrowBins" : small ? "phoneBins" : "bins"]) : null), [model, narrow, small, layout])
  const magnets = React.useMemo(() => (layout === "magnets" && model ? magnetsData(model) : null), [model, layout])
  const play = React.useMemo(() => (model ? playOf(layout, model) : null), [model, layout])
  const [saying, setSaying] = React.useState<Saying | null>(null)
  /** Presses of the scene bar's own button. */
  const [acts, setActs] = React.useState(0)
  // The face-off: any two things, opening on the largest pair that makes a contest.
  const versus = React.useMemo(() => (layout === "faceoff" && model ? versusData(model) : null), [model, layout])
  const [pair, setPair] = React.useState<[string, string] | null>(null)
  const opening = React.useMemo(() => {
    const asked = recipe.versus?.pair
    return versus && (asked?.every((id) => versus.things.some((x) => x.id === id)) ? asked : openingPair(versus, recipe.data.measure.good))
  }, [versus])
  const sides = pair ?? opening
  /** The right side meets the next thing by size, skipping the left one. */
  const nextOpponent = React.useCallback(
    (by: number) => {
      if (!versus || !opening || versus.things.length < 3) return
      setPair((prev) => {
        const [a, b] = prev ?? opening
        const ids = versus.things.map((x) => x.id).filter((id) => id !== a)
        return [a, ids[(ids.indexOf(b) + by + ids.length) % ids.length]]
      })
    },
    [versus, opening]
  )
  const sceneCount = layout === "deck" && model ? recipe.views.length : ((split?.levels ?? (play && playScenes(play)))?.length ?? (particles ?? mosaic ?? drop ?? magnets ?? guess)?.scenes.length ?? 0)
  const deck = React.useMemo(() => {
    if (layout !== "deck" || !model) return null
    const { current, previous } = model.kpis(filter)
    const field = recipe.data.measure.field
    return {
      view: spec.id as ViewKey,
      fact: sceneFact(spec, spec === recipe.views[0], buckets, { now: current[field] ?? 0, was: previous[field] ?? 0 }),
      rest:
        buckets.length < allBuckets.length && "field" in spec.by
          ? { count: buckets.length, all: model.buckets(spec, filter, Infinity).length, share: sum(buckets.flatMap((b) => b.values)) / Math.max(1e-9, sum(allBuckets.flatMap((b) => b.values))) }
          : null,
    }
  }, [model, filter, spec, buckets, allBuckets, layout])
  React.useEffect(() => {
    // The arrow keys turn the deck's scenes and call the next opponent, as a swipe does; everywhere else only the scene
    // bar changes the scene. On a control they keep their usual meaning.
    if (layout !== "deck" && !versus) return
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== "ArrowRight" && e.key !== "ArrowLeft") || (e.target as Element).closest?.(CONTROLS)) return
      setPlaying(false)
      if (versus) return nextOpponent(e.key === "ArrowRight" ? 1 : -1)
      setScene((s) => (s + (e.key === "ArrowRight" ? 1 : sceneCount - 1)) % sceneCount)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [sceneCount, versus, nextOpponent, layout])
  React.useEffect(() => {
    if (!playing || (!sceneCount && !versus)) return
    // With one scene only, playing ends once it has played.
    const id = window.setInterval(() => (versus ? nextOpponent(1) : sceneCount === 1 ? setPlaying(false) : setScene((s) => (s + 1) % sceneCount)), layout === "drop" ? DROP_SCENE_MS : layout === "guess" ? GUESS_SCENE_MS : layout === "trail" ? TRAIL_SCENE_MS : play ? PLAY_SCENE_MS : SCENE_MS)
    return () => window.clearInterval(id)
  }, [playing, sceneCount, versus, nextOpponent, play, layout])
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

  /** Keeps a scene's guess until it is drawn again; null clears it. The headline shows the total once the real line has run. */
  const answerGuess = (id: string, answer: GuessAnswer | null) =>
    setAnswers((all) => ({ ...Object.fromEntries(Object.entries(all).filter(([k]) => k !== id)), ...(answer && { [id]: { answer, open: false } }) }))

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
    look,
    setLayout: onLayout,
    dropped: filterValue !== null && !hasFilter(layout) ? filterValue : null,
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
    mosaic,
    split,
    drop,
    magnets,
    guess: guess && guessScene ? { data: guess, answer: answers[guessScene.id]?.answer ?? null, open: answers[guessScene.id]?.open ?? false } : null,
    play,
    saying,
    act: () => {
      setPlaying(false)
      setActs((n) => n + 1)
      if (guessScene) answerGuess(guessScene.id, null)
    },
    deck,
    versus:
      versus && sides
        ? {
            data: versus,
            sides,
            // Choosing the thing on the other side swaps the two.
            setSide: (side, id) => {
              setPlaying(false)
              const other = sides[1 - side] === id ? sides[side] : sides[1 - side]
              setPair(side === 0 ? [id, other] : [other, id])
            },
            touch: () => setPlaying(false),
          }
        : null,
    scene,
    setScene: (next) => {
      setPlaying(false)
      setScene(next)
    },
    setPlaying: (next) => {
      // Play from the end starts again at "compare from".
      if (next && timeline && shownSpan.to >= timeline.last) setSpan({ ...shownSpan, to: Math.min(shownSpan.from + 1, timeline.last) })
      if (next && versus) nextOpponent(1)
      if (next && PLAYS_ITS_SCENE.includes(layout)) setRound((n) => n + 1)
      else if (next && sceneCount) setScene((s) => (s + 1) % sceneCount)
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

  /** Any press on the chart stops playing. */
  const sceneTouch = { onTouch: () => setPlaying(false) }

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
        switcher={switchLayouts(recipe).length > 1 && !onPickPage && <LayoutSwitch />}
        chart={(plot) =>
          layout === "faceoff" ? (
            versus && sides && (
              <FaceoffChart
                versus={versus}
                breakdown={versus.breakdowns[scene] ?? versus.breakdowns[0]}
                sides={sides}
                plot={plot}
                motion={LOOK_MOTION[look]}
                onStep={(by) => nextOpponent(by)}
                onTouch={() => setPlaying(false)}
              />
            )
          ) : layout === "splitmap" ? (
            split && <SplitMapChart map={split} level={scene} plot={plot} motion={LOOK_MOTION[look]} selection={selection} {...sceneTouch} />
          ) : layout === "drop" ? (
            drop && <DropChart drop={drop} scene={scene} shakes={acts} plot={plot} selection={selection} onSelect={state.select} {...sceneTouch} />
          ) : layout === "magnets" ? (
            magnets && <MagnetChart magnets={magnets} scene={scene} resets={acts} plot={plot} selection={selection} onSelect={state.select} {...sceneTouch} />
          ) : layout === "guess" ? (
            state.guess && guessScene && (
              <GuessChart
                key={round}
                guess={state.guess.data}
                scene={guessScene}
                answer={state.guess.answer}
                playing={playing}
                plot={plot}
                motion={LOOK_MOTION[look]}
                onAnswer={(answer) => answerGuess(guessScene.id, answer)}
                onOpen={(id) => setAnswers((all) => (all[id] && !all[id].open ? { ...all, [id]: { ...all[id], open: true } } : all))}
                onRun={(id) => setAnswers((all) => (all[id]?.open ? { ...all, [id]: { ...all[id], open: false } } : all))}
                {...sceneTouch}
              />
            )
          ) : layout === "zipper" ? (
            play?.layout === "zipper" && (
              <ZipperChart key={round} pair={play.data.pairs[scene]} unit={play.data.unit} steps={play.data.steps} acts={acts} playing={playing} plot={plot} onSay={setSaying} {...sceneTouch} />
            )
          ) : layout === "cards" ? (
            play?.layout === "cards" && <CardsChart data={play.data} scene={scene} acts={acts} plot={plot} onSay={setSaying} {...sceneTouch} />
          ) : layout === "strings" ? (
            play?.layout === "strings" && <StringsChart key={`${play.data.scenes[scene].id} ${round}`} data={play.data} scene={play.data.scenes[scene]} acts={acts} playing={playing} plot={plot} onSay={setSaying} {...sceneTouch} />
          ) : layout === "balloons" ? (
            play?.layout === "balloons" && <BalloonsChart key={`${play.data.scenes[scene].id} ${round}`} data={play.data} scene={play.data.scenes[scene]} acts={acts} plot={plot} onSay={setSaying} {...sceneTouch} />
          ) : layout === "droplets" ? (
            play?.layout === "droplets" && <DropletsChart data={play.data} scene={scene} acts={acts} plot={plot} onSay={setSaying} {...sceneTouch} />
          ) : layout === "knockout" ? (
            play?.layout === "knockout" && <KnockoutChart key={`${play.data.scenes[scene].id} ${round}`} data={play.data} scene={play.data.scenes[scene]} shows={!turned || playing} acts={acts} plot={plot} onSay={setSaying} {...sceneTouch} />
          ) : layout === "balance" ? (
            play?.layout === "balance" && <BalanceChart key={`${play.data.scenes[scene].id} ${round}`} data={play.data} scene={play.data.scenes[scene]} acts={acts} plot={plot} onSay={setSaying} {...sceneTouch} />
          ) : layout === "water" ? (
            play?.layout === "water" && <WaterChart key={play.data.scenes[scene].id} data={play.data} scene={play.data.scenes[scene]} opens={!turned} acts={acts} plot={plot} onSay={setSaying} {...sceneTouch} />
          ) : layout === "jackbox" || layout === "hops" ? (
            (play?.layout === "jackbox" || play?.layout === "hops") && (
              <CausesChart key={`${layout} ${play.data.scenes[scene].id} ${round}`} kind={layout} data={play.data} scene={play.data.scenes[scene]} opens={!turned || playing} acts={acts} plot={plot} onSay={setSaying} {...sceneTouch} />
            )
          ) : layout === "flow" ? (
            play?.layout === "flow" && <FlowChart key={`${play.data.scenes[scene].id} ${round}`} data={play.data} scene={play.data.scenes[scene]} playing={playing} acts={acts} plot={plot} onSay={setSaying} {...sceneTouch} />
          ) : layout === "trail" ? (
            play?.layout === "trail" && <TrailChart key={`${play.data.scenes[scene].id} ${round}`} data={play.data} scene={play.data.scenes[scene]} opens={!turned || playing} acts={acts} plot={plot} onSay={setSaying} {...sceneTouch} />
          ) : layout === "coil" ? (
            play?.layout === "coil" && <CoilChart data={play.data} turn={play.data.turns[scene]} opens={!turned} acts={acts} plot={plot} onSay={setSaying} {...sceneTouch} />
          ) : layout === "town" ? (
            play?.layout === "town" && <TownChart key={`${play.data.scenes[scene].id} ${round}`} scene={play.data.scenes[scene]} opens={!turned || playing} playing={playing} acts={acts} plot={plot} onSay={setSaying} {...sceneTouch} />
          ) : layout === "curtain" ? (
            play?.layout === "curtain" && <CurtainChart key={`${play.data.scenes[scene].id} ${round}`} scene={play.data.scenes[scene]} playing={playing} acts={acts} plot={plot} onSay={setSaying} {...sceneTouch} />
          ) : layout === "cloth" ? (
            play?.layout === "cloth" && <ClothChart key={`${play.data.scenes[scene].id} ${round}`} data={play.data} scene={play.data.scenes[scene]} playing={playing} acts={acts} plot={plot} onSay={setSaying} {...sceneTouch} />
          ) : layout === "dice" ? (
            play?.layout === "dice" && <DiceChart data={play.data} scene={scene} opens={!turned} onScene={setScene} acts={acts} plot={plot} onSay={setSaying} {...sceneTouch} />
          ) : layout === "mosaic" ? (
            mosaic && mosaic.scenes.length > 0 && (
              <MosaicChart scenes={mosaic.scenes} scene={scene} series={model?.series ?? []} plot={plot} motion={LOOK_MOTION[look]} selection={selection} {...sceneTouch} />
            )
          ) : layout === "particles" ? (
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
            // The deck waits for its data: its first view rises into an empty screen.
            (layout !== "deck" || model) && (
              <MainChart
                view={spec}
                buckets={buckets}
                series={model?.series ?? []}
                plot={plot}
                title={timeline ? t.showcase.rankingTitle : t.showcase.views[deck ? deck.view : view]}
                motion={LOOK_MOTION[look]}
                selection={selection}
                onSelect={state.select}
                scale={scale}
                spotlight={spotlight}
                race={race}
                deck={deck ? { ...sceneTouch, onStep: (by) => setScene((s) => (s + by + sceneCount) % sceneCount) } : undefined}
              />
            )
          )
        }
      />
    </ShowcaseContext.Provider>
  )
}
