import * as React from "react"

import { useReducedMotion } from "@/lib/motion"

import { sameThings } from "../data/deck"
import { sum, type Bucket } from "../data/model"
import { bucketTitle } from "../format"
import type { ViewSpec } from "../recipe.types"
import { DECK_MOTION, ON_SERIES_FILL, SERIES_FILL, UI_MOTION, type LookMotion } from "../looks"
import { recipe } from "../recipe"
import { brightMarks, type Selection } from "../select"
import { RACE_PIN_TOP, markGroup, toShares, type ChartLayout, type Formatters, type Label, type Mark, type Rect, type Rule } from "./layout"
import { buildTransition, frameAt, labelOpacity, riseIn, switchMs, throughBands, type TransitionItem } from "./morph"
import { Spotlight } from "./Spotlight"
import { spotlightBox, spotlightTarget } from "./tooltipPlace"
import { Tooltip } from "./Tooltip"
import { useSwipe } from "./useSwipe"
import { layoutView, type Scale } from "./views"

// The main chart: one SVG over the whole stage. Resting marks are laid out inside
// the plot safe area. There is no background grid (owner, 2026-12-20): only a view's
// own value rules (bars) are drawn. Switching views morphs
// the same keyed rects (morph.ts). Each frame writes SVG attributes on refs inside
// requestAnimationFrame; React state changes only at the start and end of a switch.
// A view switch moves at the look's pace; a data update (filter, series, resize) glides
// at the fast UI pace (looks.ts UI_MOTION). Reduced motion shows the new state at once.
// A selection dims the other marks (select.ts), also while they move.

function labelClass(label: Label) {
  const size = label.size === "body" ? "text-body" : "text-caption"
  const weight = label.weight === "medium" ? "font-medium" : ""
  const tone = label.tone.kind === "series" ? ON_SERIES_FILL[label.tone.product] : label.tone.kind === "muted" ? "fill-ink-muted" : "fill-ink"
  return `${size} ${weight} ${tone} tabular-nums`
}

/** A mark's fill: its series color, a dumbbell dot's tone, or a bridge step's news. */
function markClass(m: { product: number; tone?: Mark["tone"] }) {
  if (m.tone === "now") return "fill-ink"
  if (m.tone === "was") return "fill-stage stroke-ink-muted"
  if (m.tone === "ghost") return "fill-ink/15"
  if (m.tone === "goal") return "pointer-events-none fill-ink"
  if (m.tone === "good") return "fill-positive"
  if (m.tone === "bad") return "fill-negative"
  if (m.tone === "flat") return "fill-ink-muted"
  if (m.tone === "net") return "fill-ink"
  return SERIES_FILL[m.product] ?? ""
}

function ruleClass(r: Rule) {
  if (r.tone === "good") return "stroke-positive"
  if (r.tone === "bad") return "stroke-negative"
  if (r.tone === "flat" || r.tone === "zero") return "stroke-ink-muted"
  return "stroke-grid"
}

/** A running move: a view switch (the look's motion) or a data update (UI_MOTION). */
type Switch = {
  id: number
  items: TransitionItem[]
  old: ChartLayout
  motion: LookMotion
  /** Each mark's selection dimming at the start and at the end of the switch (1 = full). */
  dim: Map<string, [number, number]>
}

/** Opacity of a mark that does not show the selection. */
const DIM_MARK = 0.22
const dimOf = (bright: ((m: Mark) => boolean) | null, m: Mark) => (bright && !bright(m) ? DIM_MARK : 1)

/** Rules and rings sit under the marks, labels over them; both fade as one layer. */
function Annotations({ layout, part, layer, hidden }: { layout: ChartLayout; part: "under" | "over"; layer: "old" | "new"; hidden?: boolean }) {
  return (
    <g data-layer={layer} opacity={hidden ? 0 : undefined}>
      {part === "under" ? (
        <>
          <g aria-hidden="true">
            {layout.frames?.map((f) => (
              <rect
                key={f.key}
                x={f.x}
                y={f.y}
                width={f.w}
                height={f.h}
                rx={f.rx}
                className={f.tone === "glow" ? "fill-accent/20" : f.tone === "ring" ? "fill-accent/10 stroke-accent" : "fill-ink/5"}
                strokeWidth={f.tone === "ring" ? 2 : undefined}
              />
            ))}
            {layout.rules.map((r) => (
              <line
                key={r.key}
                x1={r.x1}
                y1={r.y1}
                x2={r.x2}
                y2={r.y2}
                className={ruleClass(r)}
                strokeWidth={r.tone && r.tone !== "zero" ? 3 : undefined}
                strokeLinecap="round"
              />
            ))}
          </g>
          {layout.rings.map((r) => (
            <circle key={r.key} cx={r.cx} cy={r.cy} r={r.r} className="fill-panel/60 stroke-ink-muted/40" strokeDasharray="4 4" />
          ))}
        </>
      ) : (
        layout.labels
          .filter((l) => !l.follow)
          .map((l) => (
            <text key={l.key} x={l.x} y={l.y} textAnchor={l.anchor} className={labelClass(l)}>
              {l.text}
            </text>
          ))
      )}
    </g>
  )
}

export function MainChart({
  view,
  buckets,
  series,
  plot,
  title,
  motion,
  selection,
  onSelect,
  scale,
  spotlight,
  race,
  deck,
}: {
  view: ViewSpec
  buckets: Bucket[]
  series: string[]
  plot: Rect
  title: string
  /** The look's motion character (looks.ts). */
  motion: LookMotion
  /** The screen's selection (select.ts): marks that do not show it dim. */
  selection: Selection | null
  /** A click on a mark selects its series; a click on the empty chart clears. */
  onSelect: (next: Selection | null) => void
  /** Amounts or shares; a change morphs like a view switch. */
  scale: Scale
  /** "You are here": the selected thing's name and standing, pinned where it is a mark. */
  spotlight: { id: string; name: string; text: string } | null
  /** The timeline's race: the fixed axis end and each row's rank (views.ts). */
  race?: Pick<Formatters, "raceMax" | "rank">
  /**
   * The scene deck (stop O): the chart runs edge to edge, rises once when it opens, and passes
   * through one band per series between views of different things. A swipe steps the scene.
   */
  deck?: { onStep: (by: 1 | -1) => void; onTouch: () => void }
}) {
  const bleed = deck != null
  const swipe = useSwipe(deck?.onStep, deck?.onTouch)
  const [hovered, setHovered] = React.useState<string | null>(null)
  const reduced = useReducedMotion()
  // Details belong to the view they opened in: a finger's stay on screen, so a new scene closes them.
  const [hoveredIn, setHoveredIn] = React.useState(view.id)
  if (hoveredIn !== view.id) {
    setHoveredIn(view.id)
    setHovered(null)
  }
  const layout = React.useMemo(() => layoutView(view, buckets, plot, series, scale, race, bleed), [view, buckets, plot, series, scale, race, bleed])

  // What is on screen now, so a switch during a switch starts from where marks are.
  const drawn = React.useRef<Mark[]>(layout.marks)
  const shownLayout = React.useRef<ChartLayout>(layout)
  // A view switch, or a new way of showing values (amounts or shares), moves at the look's pace.
  const lastView = React.useRef(`${view.id}:${scale}`)
  const shownView = React.useRef(view)
  /** The deck's entrance: still to come or running, then over. */
  const entering = React.useRef(bleed)
  const [active, setActive] = React.useState<Switch | null>(null)

  const isRace = view.form === "race"
  const bright = React.useMemo(
    () => brightMarks(layout.marks, buckets, view, selection, series, recipe.data.ranking.field),
    [layout, buckets, view, selection, series],
  )
  // The pin goes over the selected thing only where it is a mark (bright marks of a thing selection).
  const pin = React.useMemo(
    () =>
      spotlight && selection?.kind === "thing" && bright
        ? spotlightTarget(
            layout.marks.filter((m) => bright(m)),
            view.form,
          )
        : null,
    [spotlight, selection, bright, layout, view.form],
  )
  // A race row runs sideways: its pin goes right of the bar, and never over the race's key.
  const pinBox = React.useMemo(
    () =>
      pin && spotlight
        ? spotlightBox(pin, spotlight.name, spotlight.text, plot, isRace ? { beside: true, ceiling: plot.y + RACE_PIN_TOP } : {})
        : null,
    [pin, spotlight, plot, isRace],
  )
  // Each resting mark's dimming, so a switch starts from what the viewer sees.
  const restDim = React.useRef(new Map<string, number>())
  React.useLayoutEffect(() => {
    if (active) return
    restDim.current = new Map(layout.marks.map((m) => [m.key, dimOf(bright, m)]))
  })

  const rects = React.useRef(new Map<string, SVGRectElement>())
  const svgRef = React.useRef<SVGSVGElement>(null)

  React.useLayoutEffect(() => {
    const viewChanged = lastView.current !== `${view.id}:${scale}`
    lastView.current = `${view.id}:${scale}`
    const oldView = shownView.current
    shownView.current = view
    if (viewChanged) entering.current = false
    // The header takes its place while the first bars rise, so a resize starts the entrance over.
    if (entering.current && !reduced && layout.marks.length) {
      shownLayout.current = layout
      setActive((prev) => ({ id: (prev?.id ?? 0) + 1, items: riseIn(layout.marks, plot), old: { marks: [], labels: [], rules: [], rings: [] }, motion: DECK_MOTION.entrance, dim: new Map() }))
      return
    }
    // Two speeds: a view switch moves at the look's pace; a data update (a filter tab, a
    // series checkbox, a resize) glides at the fast UI pace. Reduced motion shows the end at once.
    // Nothing new to show: a running move goes on.
    if (bleed && !reduced && shownLayout.current === layout) return
    if (reduced || shownLayout.current === layout) {
      drawn.current = layout.marks
      shownLayout.current = layout
      setActive(null)
      return
    }
    const old = shownLayout.current
    const cross = bleed && viewChanged && (!sameThings(oldView, view) || layout.marks.some((m) => m.tone) || drawn.current.some((m) => m.tone))
    const pace = cross ? { ...motion, ms: motion.ms + DECK_MOTION.fold, fold: DECK_MOTION.fold } : viewChanged ? motion : UI_MOTION
    const items = cross
      ? throughBands(
          drawn.current,
          layout.marks,
          series.map((_, i) => sum(buckets.map((b) => b.values[i] ?? 0))),
          plot
        )
      : buildTransition(drawn.current, layout.marks)
    const target = new Map(layout.marks.map((m) => [m.key, dimOf(bright, m)]))
    const dim = new Map(
      items.map((it) => {
        const was = restDim.current.get(it.key.replace(/^old:/, "")) ?? 1
        const next = target.get(it.key) ?? 1
        return [it.key, it.kind === "fold" ? [was, was] : it.kind === "unfold" ? [next, next] : [was, next]] as [string, [number, number]]
      })
    )
    setActive((prev) => ({ id: (prev?.id ?? 0) + 1, items, old, motion: pace, dim }))
    shownLayout.current = layout
    // The selection's dimming is read when a switch starts; a selection change alone moves nothing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, view, scale, reduced, motion])

  React.useEffect(() => {
    if (!active) return
    const svg = svgRef.current
    const oldLayer = svg ? [...svg.querySelectorAll('[data-layer="old"]')] : []
    const newLayer = svg ? [...svg.querySelectorAll('[data-layer="new"]')] : []
    let start: number | null = null
    let handle = 0
    const followers = svg ? [...svg.querySelectorAll<SVGTextElement>("text[data-follow]")] : []
    const tick = (now: number) => {
      start ??= now
      const elapsed = now - start
      const p = Math.min(1, elapsed / active.motion.ms)
      const current: Mark[] = []
      const shown = new Map<string, number>()
      for (const item of active.items) {
        const f = frameAt(item, elapsed, active.motion)
        const el = rects.current.get(item.key)
        if (el) {
          el.setAttribute("x", String(f.x))
          el.setAttribute("y", String(f.y))
          el.setAttribute("width", String(f.w))
          el.setAttribute("height", String(f.h))
          el.setAttribute("rx", String(f.rx))
          const [d0, d1] = active.dim.get(item.key) ?? [1, 1]
          el.setAttribute("opacity", String(f.opacity * (d0 + (d1 - d0) * p)))
        }
        shown.set(item.key, f.opacity)
        // Of a switch through bands, only the marks of the half on screen are there to start from.
        const gone = item.kind === "exit" || ((item.kind === "fold" || item.kind === "unfold") && f.opacity === 0)
        if (!gone) current.push({ key: item.key, product: item.product, slot: 0, tone: item.tone, ...f })
      }
      drawn.current = current
      // Labels that ride with a mark (race names) move with it: centered on its current frame.
      for (const el of followers) {
        const m = current.find((c) => c.key === el.dataset.follow)
        if (m) el.setAttribute("y", String(m.y + m.h / 2 + 4))
        // A thing entering the top rows fades in with its bar, so its name never sits on a neighbor's.
        el.setAttribute("opacity", String(shown.get(el.dataset.follow ?? "") ?? 1))
      }
      const o = labelOpacity(elapsed, active.motion)
      for (const g of oldLayer) g.setAttribute("opacity", String(o.old))
      for (const g of newLayer) g.setAttribute("opacity", String(o.next))
      if (elapsed < switchMs(active.motion)) handle = requestAnimationFrame(tick)
      else {
        drawn.current = layout.marks
        entering.current = false
        setActive(null)
      }
    }
    handle = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(handle)
    // The layout is read only at the end; a new layout starts a new switch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])

  // `hovered` is a hover group (layout.ts markGroup): all squares of one waffle cell light up together.
  const hoveredMark = hovered ? layout.marks.find((m) => markGroup(m) === hovered && m.w * m.h > 0) : undefined
  // A dumbbell's details are placed clear of the whole row (both dots and the line between them).
  // A race row's shadow keeps its tone: its details name the same point of the last period.
  const anchor = React.useMemo(() => {
    if (!hoveredMark?.tone || hoveredMark.tone === "ghost") return hoveredMark
    const row = layout.marks.filter((m) => m.tone && m.slot === hoveredMark.slot)
    const x = Math.min(...row.map((m) => m.x))
    const y = Math.min(...row.map((m) => m.y))
    return {
      ...hoveredMark,
      tone: "now" as const,
      x,
      y,
      w: Math.max(...row.map((m) => m.x + m.w)) - x,
      h: Math.max(...row.map((m) => m.y + m.h)) - y,
    }
  }, [hoveredMark, layout])

  const setRect = (key: string) => (el: SVGRectElement | null) => {
    if (el) rects.current.set(key, el)
    else rects.current.delete(key)
  }

  return (
    <svg
      ref={svgRef}
      className={`size-full ${deck ? "touch-pan-y" : ""}`}
      {...(deck ? swipe : {})}
      role="img"
      aria-label={title}
      data-switching={active ? "true" : undefined}
      data-selected={bright ? "true" : undefined}
      onClick={(e) => {
        // A click on the empty chart clears the selection.
        if (e.target !== e.currentTarget) return
        setHovered(null)
        onSelect(null)
      }}
    >
      {active && <Annotations key={`old-u-${active.id}`} part="under" layout={active.old} layer="old" />}
      <Annotations key={active ? `new-u-${active.id}` : "rest-u"} part="under" layout={layout} layer="new" hidden={active != null} />
      <g>
        {active
          ? active.items.map((it) => (
              <rect
                key={it.key}
                ref={setRect(it.key)}
                x={it.from.x}
                y={it.from.y}
                width={it.from.w}
                height={it.from.h}
                rx={it.from.rx}
                opacity={it.kind === "enter" || it.kind === "unfold" ? 0 : (active.dim.get(it.key)?.[0] ?? 1)}
                className={markClass(it)}
                strokeWidth={it.tone === "was" ? 2 : undefined}
              />
            ))
          : layout.marks.map((m) => {
              const group = markGroup(m)
              const lit = hovered === group
              return (
                <rect
                  key={m.key}
                  ref={setRect(m.key)}
                  data-key={m.key}
                  x={m.x}
                  y={m.y}
                  width={m.w}
                  height={m.h}
                  rx={m.rx}
                  className={`${markClass(m)} ${lit ? "stroke-ink" : ""} ${!m.tone || isRace ? "cursor-pointer" : ""} transition-opacity duration-150`}
                  strokeWidth={lit ? (m.tone ? 3 : 2) : m.tone === "was" ? 2 : undefined}
                  opacity={bright && !bright(m) ? DIM_MARK : undefined}
                  data-dim={bright && !bright(m) ? "true" : undefined}
                  onClick={() => {
                    // A race row is a thing: clicking its bar or shadow selects the thing (the
                    // series panel still lights a series). Elsewhere a mark selects its series.
                    if (isRace && buckets[m.slot]) onSelect({ kind: "thing", id: buckets[m.slot].id })
                    else if (!m.tone && series[m.product]) onSelect({ kind: "series", series: series[m.product] })
                  }}
                  onPointerEnter={() => setHovered(group)}
                  onPointerLeave={(e) => {
                    // A finger leaves as soon as it lifts: its details stay until the next tap.
                    if (e.pointerType !== "touch") setHovered((k) => (k === group ? null : k))
                  }}
                />
              )
            })}
      </g>
      {active && <Annotations key={`old-o-${active.id}`} part="over" layout={active.old} layer="old" />}
      <Annotations key={active ? `new-o-${active.id}` : "rest-o"} part="over" layout={layout} layer="new" hidden={active != null} />
      <g>
        {layout.labels
          .filter((l) => l.follow)
          .map((l) => (
            <text key={l.key} data-follow={l.follow} x={l.x} y={l.y} textAnchor={l.anchor} className={labelClass(l)}>
              {l.text}
            </text>
          ))}
      </g>
      {!active && pin && pinBox && spotlight && <Spotlight target={pin} box={pinBox} name={spotlight.name} text={spotlight.text} />}
      {!active && anchor && buckets[anchor.slot] && (
        <Tooltip
          mark={anchor}
          bucket={buckets[anchor.slot]}
          bucketTitle={bucketTitle(view, buckets[anchor.slot])}
          series={series[anchor.product] ?? ""}
          plot={plot}
          avoid={pinBox}
          shares={anchor.tone && scale === "share" ? toShares("dumbbell", buckets)[anchor.slot] : undefined}
          bridge={view.form === "bridge"}
        />
      )}
    </svg>
  )
}
