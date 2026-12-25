import * as React from "react"

import { formatDelta, formatPercent, t } from "@/i18n"
import { useReducedMotion } from "@/lib/motion"

import { childrenOf, splitInside, type SplitMap } from "../data/splitMap"
import { displayValue, measure } from "../format"
import { ON_SERIES_FILL, SERIES_FILL, type LookMotion } from "../looks"
import type { Selection } from "../select"
import { textWidth, type Rect } from "./layout"
import { hides, layoutSplitMap, pushedOut, splitAt, splitMs, type Circle, type SplitMove } from "./splitMapLayout"
import { Tooltip } from "./Tooltip"
import { useLasso } from "./useLasso"
import { useZoom } from "./useZoom"

// The split map layout's chart: size across, growth up. Every thing has one circle, written on
// refs frame by frame (splitMapLayout.ts); in a level above, the circles of a group lie on one
// another as one. A group with several things in it opens: the view moves into it, its parts take
// the whole chart and the rest leaves the screen. React draws the lines, the names and the hover areas of the shown level.

/** Opacity of the circles outside the lit group (as in MainChart). */
const DIM = 0.22
/** A press that moves further than this, in px, is a drag. */
const TAP = 6
/** The line over the chart that says which group is open, and leads out of it. */
const CRUMB = { height: 32, gap: 8 }

/** The group the view is in: its level and its place there, in the whole map. */
type Inside = { level: number; group: number }

export function SplitMapChart({
  map: whole,
  level: scene,
  plot: room,
  motion,
  selection,
  onTouch,
}: {
  map: SplitMap
  /** Index of the shown level. */
  level: number
  plot: Rect
  motion: LookMotion
  /** A lit group of the coloring level, as a series selection. */
  selection: Selection | null
  /** Any press on the chart: playing stops there. */
  onTouch: () => void
}) {
  const reduced = useReducedMotion()
  const [inside, setInside] = React.useState<Inside | null>(null)
  // Another level, by the bar or play, starts from outside.
  const [scenes, setScenes] = React.useState(scene)
  if (scenes !== scene) {
    setScenes(scene)
    setInside(null)
  }
  const level = inside ? inside.level + 1 : scene
  const map = React.useMemo(() => (inside ? splitInside(whole, inside.level, inside.group) : whole), [whole, inside])
  const plot = React.useMemo(() => (inside ? { ...room, y: room.y + CRUMB.height + CRUMB.gap, height: room.height - CRUMB.height - CRUMB.gap } : room), [room, inside])
  const shown = map.levels[level]
  const open = inside ? whole.levels[inside.level].groups[inside.group] : null
  /** What is on the screen: a level, or a level inside a group. */
  const view = open ? `${open.id}/${shown.id}` : shown.id
  const small = plot.height < 300 || plot.width < 600
  const names = React.useMemo(() => shown.groups.map((g) => (shown.kind === "whole" ? t.showcaseKit.sceneWhole : displayValue(g.id))), [shown])
  const layout = React.useMemo(() => layoutSplitMap(map, level, plot, names), [map, level, plot, names])
  const target = React.useMemo(() => {
    if (!inside) return map.leaves.map((l) => layout.circles[l.group[level]])
    const { circles } = layoutSplitMap(whole, inside.level, room, whole.levels[inside.level].groups.map((g) => g.id))
    const outside = pushedOut(whole.leaves.map((l) => circles[l.group[inside.level]]), circles[inside.group], Math.hypot(room.x + room.width, room.y + room.height) * 1.2)
    return map.leaves.map((l, i) => (l.group[level] < 0 ? outside[i] : layout.circles[l.group[level]]))
  }, [map, layout, level, inside, whole, room])
  const lit = selection?.kind === "series" ? map.roots.indexOf(selection.series) : -1
  /** The group under the pointer, and how many others lie there too. */
  const [pointed, setPointed] = React.useState<{ group: number; more: number } | null>(null)
  const hovered = pointed?.group ?? null
  // Details belong to the view they were opened in.
  const [shownId, setShownId] = React.useState(view)
  if (shownId !== view) {
    setShownId(view)
    setPointed(null)
  }

  const nodes = React.useRef<(SVGGElement | null)[]>([])
  /** The lines and scales under the circles, and the names over them. */
  const texts = React.useRef<(SVGGElement | null)[]>([])
  const drawn = React.useRef<Circle[] | null>(null)
  const last = React.useRef<string | null>(null)
  /** When the entrance began; it goes on through a resize. Null once it has ended. */
  const entrance = React.useRef<number | null>(0)
  /** The press was a rubber band or a zoom, so its end is no click. */
  const dragged = React.useRef(false)
  /** A click brought a covered circle to the front. */
  const raised = React.useRef(false)

  React.useLayoutEffect(() => {
    const draw = (circles: Circle[]) => {
      drawn.current = circles
      circles.forEach((c, i) => {
        for (const el of nodes.current[i]?.children ?? []) {
          el.setAttribute("cx", String(c.x))
          el.setAttribute("cy", String(c.y))
          el.setAttribute("r", String(c.r))
        }
      })
    }
    const fade = (opacity: number) => texts.current.forEach((el) => el?.setAttribute("opacity", String(opacity)))
    const move: SplitMove = entrance.current !== null ? "enter" : last.current !== view ? "split" : "fit"
    last.current = view
    const from = drawn.current ?? target
    const total = splitMs(move, motion)
    if (reduced || total === 0) {
      entrance.current = null
      fade(1)
      draw(target)
      return
    }
    let handle = 0
    let start: number | null = null
    const tick = (time: number) => {
      start ??= (move === "enter" && entrance.current) || time
      if (move === "enter") entrance.current = start
      const elapsed = time - start
      draw(splitAt(from, target, move, elapsed, motion))
      // Lines and names of the new level come in over the last quarter.
      fade(Math.min(1, Math.max(0, (elapsed / total) * 4 - 3)))
      if (elapsed < total) handle = requestAnimationFrame(tick)
      else entrance.current = null
    }
    tick(performance.now())
    return () => cancelAnimationFrame(handle)
  }, [target, view, motion, reduced])

  /** Whether a group of the shown level opens: it has several things in it. */
  const opens = (g: number) => shown.kind !== "whole" && shown.groups[g].now > 0 && childrenOf(map, level, g).length > 1
  const enter = (g: number) => {
    onTouch()
    setInside({ level, group: whole.levels[level].groups.findIndex((x) => x.id === shown.groups[g].id) })
  }
  /** One step out: to the group around this one, or to the level the way in began at. */
  const leave = () => {
    if (!inside) return
    onTouch()
    const leaf = whole.leaves.find((l) => l.group[inside.level] === inside.group)!
    setInside(inside.level > scene ? { level: inside.level - 1, group: leaf.group[inside.level - 1] } : null)
  }
  const isOpen = inside !== null
  React.useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInside(null)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [isOpen])

  const svg = React.useRef<SVGSVGElement | null>(null)

  const everything = whole.levels[0].groups.reduce((a, g) => a + g.now, 0)
  const lasso = useLasso({ marks: () => layout.circles.map((c, g) => ({ ...c, now: shown.groups[g].now, was: shown.groups[g].was })), total: everything, area: layout.area, scene: layout })
  /** Where a press began and whether it is a drag by now: then it draws the rubber band. */
  const drag = React.useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const spot = (e: React.PointerEvent) => {
    const box = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - box.left, y: e.clientY - box.top }
  }

  const { area } = layout
  const hidden = React.useMemo(() => hides(layout.circles, layout.gone), [layout])
  const percent = (v: number) => `${v > 1e-9 ? "+" : v < -1e-9 ? "−" : ""}${formatPercent(Math.abs(v), { maximumFractionDigits: 1 })}`
  const corners = [
    { text: t.showcaseKit.splitSmallUp, x: area.x + 6, y: layout.top + 12, anchor: "start" },
    { text: t.showcaseKit.splitLargeUp, x: area.x + area.width, y: layout.top + 12, anchor: "end" },
    { text: t.showcaseKit.splitSmallDown, x: area.x + 6, y: area.y + area.height - 6, anchor: "start" },
    { text: t.showcaseKit.splitLargeDown, x: area.x + area.width, y: area.y + area.height - 6, anchor: "end" },
  ] as const
  // Small circles on top: large groups first; the lit group over the others.
  const inLit = (g: number) => (lit >= 0 && g >= 0 && shown.groups[g].root === lit ? 1 : 0)
  const order = map.leaves.map((_, i) => i).sort((a, b) => inLit(map.leaves[a].group[level]) - inLit(map.leaves[b].group[level]) || target[b].r - target[a].r || a - b)
  const groupOrder = layout.circles.map((_, i) => i).sort((a, b) => inLit(a) - inLit(b) || layout.circles[b].r - layout.circles[a].r)
  /** The group right above, for the details. */
  const parent = (g: number) => {
    const above = map.levels[level - 1]
    if (!above || above.kind === "whole") return ""
    const leaf = map.leaves.find((l) => l.group[level] === g)
    return leaf ? ` · ${displayValue(above.groups[leaf.group[level - 1]].id)}` : ""
  }
  /** The groups under a point, the one on top first. */
  const under = (clientX: number, clientY: number) => {
    const box = svg.current!.getBoundingClientRect()
    const [x, y] = [clientX - box.left, clientY - box.top]
    return [...groupOrder].reverse().filter((g) => Math.hypot(layout.circles[g].x - x, layout.circles[g].y - y) <= Math.max(layout.circles[g].r, 12))
  }
  const zoom = useZoom((by, x, y) => {
    dragged.current = true
    drag.current = null
    lasso.cancel()
    if (by < 0) return leave()
    const here = under(x, y)
    const g = hovered !== null && here.includes(hovered) ? hovered : here[0]
    if (g !== undefined && opens(g)) enter(g)
  })
  const point = (group: number | undefined, more: number) => {
    if (group === undefined) return setPointed(null)
    if (pointed?.group !== group || pointed.more !== more) setPointed({ group, more })
  }
  const top = layout.xTicks[layout.xTicks.length - 1]?.value ?? 0
  const crumb = open
    ? `‹ ${t.showcaseKit.splitInside.replace("{name}", displayValue(open.id)).replace("{value}", measure.short(open.now)).replace("{share}", formatPercent(open.now / Math.max(1e-9, everything), { maximumFractionDigits: 1 }))}`
    : ""
  /** In line with the headline. */
  const margin = small ? 12 : 24
  const crumbWidth = Math.min(textWidth(crumb, 14) + 36, room.width - 2 * margin)
  const detail = hovered !== null && layout.circles[hovered] ? hovered : null

  return (
    <>
      <svg
        ref={svg}
        className="size-full touch-none select-none"
        role="img"
        aria-label={`${t.showcase.measureTitle}: ${t.showcaseKit.splitKey}`}
        data-splitmap={shown.id}
        data-inside={open?.id}
        onWheel={zoom.onWheel}
        onPointerMove={(e) => {
          zoom.onPointerMove(e)
          const from = drag.current
          if (!from) return
          const p = spot(e)
          if (!from.moved && Math.hypot(p.x - from.x, p.y - from.y) < TAP) return
          if (!from.moved) {
            from.moved = true
            e.currentTarget.setPointerCapture(e.pointerId)
            setPointed(null)
          }
          lasso.move(p)
        }}
        onPointerCancel={(e) => {
          zoom.onPointerCancel(e)
          drag.current = null
          lasso.cancel()
        }}
        onPointerDown={(e) => {
          onTouch()
          dragged.current = false
          zoom.onPointerDown(e)
          // A second finger is for the zoom.
          drag.current = e.isPrimary ? { ...spot(e), moved: false } : null
          if (e.isPrimary) lasso.start(spot(e))
          else lasso.cancel()
        }}
        onPointerUp={(e) => {
          zoom.onPointerUp(e)
          const from = drag.current
          drag.current = null
          if (from?.moved && lasso.end()) dragged.current = true
          else lasso.cancel()
        }}
        onClick={(e) => {
          if (e.target !== e.currentTarget || dragged.current) return
          lasso.tap(spot(e as unknown as React.PointerEvent), false)
          setPointed(null)
        }}
      >
        <g ref={(el) => void (texts.current[0] = el)} className="pointer-events-none">
          <rect x={area.x} y={layout.zero - 0.75} width={area.width} height={1.5} className="fill-ink-muted/50" />
          {/* The size axis does not start at zero: the mark of a broken axis. */}
          {layout.xTicks.length > 0 && (
            <text x={area.x} y={area.y + area.height + 17} className="fill-ink-muted text-caption" aria-hidden="true">
              {"//"}
            </text>
          )}
          {layout.middle !== null && <rect x={layout.middle - 0.75} y={area.y} width={1.5} height={area.height} className="fill-ink-muted/50" />}
          {!small &&
            layout.sized &&
            layout.middle !== null &&
            corners
              .filter((c) => !layout.circles.some((o) => Math.abs(o.x - c.x) < o.r + 90 && Math.abs(o.y - c.y) < o.r + 8))
              // A thing's name goes before the name of a corner.
              .filter((c) => {
                const middle = c.x + ((c.anchor === "start" ? 1 : -1) * textWidth(c.text, 12)) / 2
                return !layout.labels.some((l) => Math.abs(l.y - c.y) < 16 && Math.abs(l.x - middle) < (textWidth(names[l.group], 14) + textWidth(c.text, 12)) / 2 + 6)
              })
              .map((c) => (
              <text key={c.text} x={c.x} y={c.y} textAnchor={c.anchor} className="fill-ink-muted text-caption">
                {c.text}
              </text>
            ))}
          {layout.yTicks.map((tick) => {
            const text = tick.kind === "new" ? t.showcaseKit.splitNew : tick.kind === "gone" ? t.showcaseKit.splitGone : tick.kind === "below" ? t.showcaseKit.splitBelow.replace("{value}", percent(tick.value)) : tick.kind === "beyond" ? t.showcaseKit.splitBeyond.replace("{value}", percent(tick.value)) : percent(tick.value)
            return (
              // A long one ("≤ −53.3%") moves a little into the map instead of off the screen.
              <text key={`${tick.kind}:${tick.value}`} x={Math.max(area.x - 8, textWidth(text, 12) * 1.12 + 4)} y={tick.y + 4} textAnchor="end" className="fill-ink-muted text-caption tabular-nums">
                {text}
              </text>
            )
          })}
          {layout.xTicks.map((tick) => (
            <text key={tick.value} x={tick.x} y={area.y + area.height + 17} textAnchor="middle" className="fill-ink-muted text-caption tabular-nums">
              {measure.axis(tick.value, top)}
            </text>
          ))}
        </g>
        <g className="pointer-events-none">
          {order.map((i) => {
            const group = map.leaves[i].group[level]
            const { root } = group < 0 ? whole.levels[inside!.level].groups[whole.leaves[i].group[inside!.level]] : shown.groups[group]
            return (
              // The stage's color under a dimmed circle: circles that overlap never mix their colors.
              <g key={map.leaves[i].id} ref={(el) => void (nodes.current[i] = el)}>
                <circle className="fill-stage stroke-stage" strokeWidth={3} />
                {layout.gone[group] ? (
                  <circle className="fill-stage stroke-ink" strokeWidth={1.5} strokeDasharray="2.5 2" />
                ) : (
                  <circle className={`${SERIES_FILL[root]} transition-opacity duration-150`} opacity={(lasso.members ? !lasso.members.includes(group) : lit >= 0 && root !== lit) ? DIM : 1} />
                )}
              </g>
            )
          })}
        </g>
        <g ref={(el) => void (texts.current[1] = el)} className="pointer-events-none">
          {layout.labels.map((l) => {
            const { id, root } = shown.groups[l.group]
            // Beside a lit group the other names go: they would lie on its circles.
            if (lit >= 0 && root !== lit) return null
            return (
              <text key={id} x={l.x} y={l.y} textAnchor="middle" className={`font-medium ${l.inside ? `${ON_SERIES_FILL[root]} text-body` : "fill-ink text-caption"}`}>
                {names[l.group]}
              </text>
            )
          })}
        </g>
        {/* "+1": another circle lies right under this one; pressing again shows it. */}
        <g ref={(el) => void (texts.current[2] = el)} className="pointer-events-none">
          {hidden.map((n, g) => {
            const c = layout.circles[g]
            if (n === 0 || (lit >= 0 && shown.groups[g].root !== lit)) return null
            return (
              <g key={shown.groups[g].id}>
                <rect x={c.x + c.r * 0.7 - 13} y={c.y - c.r * 0.7 - 9} width={26} height={18} rx={9} className="fill-panel stroke-panel-border" />
                <text x={c.x + c.r * 0.7} y={c.y - c.r * 0.7 + 4} textAnchor="middle" className="fill-ink text-caption font-medium tabular-nums">
                  {`+${n}`}
                </text>
              </g>
            )
          })}
        </g>
        <g
          opacity={0}
          className="cursor-pointer"
          onPointerMove={(e) => {
            if (e.pointerType !== "mouse") return
            const here = under(e.clientX, e.clientY)
            // One that a click brought to the front stays there while the pointer is on it.
            point(hovered !== null && here.includes(hovered) && pointed!.more > 0 && raised.current ? hovered : here[0], here.length - 1)
            if (hovered === null || !here.includes(hovered)) raised.current = false
          }}
          onPointerLeave={(e) => {
            raised.current = false
            if (e.pointerType === "mouse") setPointed(null)
          }}
          onClick={(e) => {
            if (dragged.current) return
            const here = under(e.clientX, e.clientY)
            const at = hovered === null ? -1 : here.indexOf(hovered)
            if (at === 0 && here.length === 1 && opens(here[0])) return enter(here[0])
            // Again on the same place: the next one under it comes to the front.
            raised.current = at >= 0
            point(here[(at + 1) % Math.max(1, here.length)], here.length - 1)
          }}
        >
          {groupOrder.map((g) => (
            <circle key={shown.groups[g].id} data-key={g} cx={layout.circles[g].x} cy={layout.circles[g].y} r={Math.max(layout.circles[g].r, 12)} />
          ))}
        </g>
        {lasso.node}
        {detail !== null && (
          <>
            {/* The one the details are about, in front of what covers it. */}
            {(pointed?.more ?? 0) > 0 && !layout.gone[detail] && (
              <g className="pointer-events-none">
                <circle cx={layout.circles[detail].x} cy={layout.circles[detail].y} r={layout.circles[detail].r} className={SERIES_FILL[shown.groups[detail].root]} />
                {layout.circles[detail].r * 2 > textWidth(names[detail], 14) + 10 && (
                  <text x={layout.circles[detail].x} y={layout.circles[detail].y + 5} textAnchor="middle" className={`${ON_SERIES_FILL[shown.groups[detail].root]} text-body font-medium`}>
                    {names[detail]}
                  </text>
                )}
              </g>
            )}
            <circle cx={layout.circles[detail].x} cy={layout.circles[detail].y} r={layout.circles[detail].r + 2} className="pointer-events-none fill-transparent stroke-ink" strokeWidth={2} />
            <Tooltip
              mark={{ key: "now", product: 0, slot: detail, x: layout.circles[detail].x - layout.circles[detail].r, y: layout.circles[detail].y - layout.circles[detail].r, w: 2 * layout.circles[detail].r, h: 2 * layout.circles[detail].r, rx: 0, tone: "now" }}
              bucket={{ id: shown.groups[detail].id, values: [shown.groups[detail].now], previous: [shown.groups[detail].was] }}
              bucketTitle={`${names[detail]}${parent(detail)}`}
              series=""
              fresh={shown.groups[detail].was <= 0}
              more={pointed && pointed.more > 0 ? t.showcaseKit.splitMore.replace("{count}", String(pointed.more)) : opens(detail) ? t.showcaseKit.splitOpen : undefined}
              plot={{ ...plot, x: plot.x + 12, width: plot.width - 24 }}
            />
          </>
        )}
        {open && (
          <g
            role="button"
            tabIndex={0}
            aria-label={`${t.showcaseKit.splitBack}: ${crumb}`}
            className="group cursor-pointer outline-none"
            onClick={leave}
            onKeyDown={(e) => {
              if (e.key !== "Enter" && e.key !== " ") return
              e.preventDefault()
              leave()
            }}
          >
            {/* The press area is as high as a finger. */}
            <rect x={room.x + margin} y={room.y - 6} width={crumbWidth} height={44} opacity={0} />
            <rect x={room.x + margin} y={room.y} width={crumbWidth} height={CRUMB.height} rx={CRUMB.height / 2} strokeWidth={1.5} className="fill-panel stroke-panel-border group-focus-visible:stroke-accent" />
            <text x={room.x + margin + 16} y={room.y + 21} className="fill-ink text-body font-medium tabular-nums">
              {crumb}
            </text>
          </g>
        )}
      </svg>
      {/* The same level for a screen reader. */}
      <ul className="sr-only">
        {shown.groups.map((g, i) => (
          <li key={g.id}>
            {names[i]} {measure.figure(g.now)}
            {layout.growth[i] !== null ? ` (${formatDelta(layout.growth[i]!, { minimumFractionDigits: 1 }).text})` : ` (${t.showcaseKit.splitNew})`}
          </li>
        ))}
      </ul>
    </>
  )
}
