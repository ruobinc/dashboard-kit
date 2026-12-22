import * as React from "react"

import { formatDelta, formatPercent, t } from "@/i18n"
import { useReducedMotion } from "@/lib/motion"

import type { SplitMap } from "../data/splitMap"
import { displayValue, measure } from "../format"
import { ON_SERIES_FILL, SERIES_FILL, type LookMotion } from "../looks"
import type { Selection } from "../select"
import { textWidth, type Rect } from "./layout"
import { hides, layoutSplitMap, splitAt, splitMs, type Circle, type SplitMove } from "./splitMapLayout"
import { Tooltip } from "./Tooltip"
import { useSwipe } from "./useSwipe"

// The split map layout's chart: size across, growth up. Every thing has one circle, written on
// refs frame by frame (splitMapLayout.ts); in a level above, the circles of a group lie on one
// another as one. React draws the lines, the names and the hover areas of the shown level.

/** Opacity of the circles outside the lit group (as in MainChart). */
const DIM = 0.22

export function SplitMapChart({
  map,
  level,
  plot,
  motion,
  selection,
  onStep,
  onTouch,
}: {
  map: SplitMap
  /** Index of the shown level. */
  level: number
  plot: Rect
  motion: LookMotion
  /** A lit group of the coloring level, as a series selection. */
  selection: Selection | null
  /** A sideways swipe: the next (1) or previous (−1) level. */
  onStep: (by: 1 | -1) => void
  /** Any press on the chart: playing stops there. */
  onTouch: () => void
}) {
  const reduced = useReducedMotion()
  const shown = map.levels[level]
  const small = plot.height < 300 || plot.width < 600
  const names = React.useMemo(() => shown.groups.map((g) => (shown.kind === "whole" ? t.showcaseKit.sceneWhole : displayValue(g.id))), [shown])
  const layout = React.useMemo(() => layoutSplitMap(map, level, plot, names), [map, level, plot, names])
  const target = React.useMemo(() => map.leaves.map((l) => layout.circles[l.group[level]]), [map, layout, level])
  const lit = selection?.kind === "series" ? map.roots.indexOf(selection.series) : -1
  /** The group under the pointer, and how many others lie there too. */
  const [pointed, setPointed] = React.useState<{ group: number; more: number } | null>(null)
  const hovered = pointed?.group ?? null
  // Details belong to the level they were opened in.
  const [shownId, setShownId] = React.useState(shown.id)
  if (shownId !== shown.id) {
    setShownId(shown.id)
    setPointed(null)
  }

  const nodes = React.useRef<(SVGGElement | null)[]>([])
  /** The lines and scales under the circles, and the names over them. */
  const texts = React.useRef<(SVGGElement | null)[]>([])
  const drawn = React.useRef<Circle[] | null>(null)
  const last = React.useRef<string | null>(null)
  /** When the entrance began; it goes on through a resize. Null once it has ended. */
  const entrance = React.useRef<number | null>(0)
  const swiped = React.useRef(false)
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
    const move: SplitMove = entrance.current !== null ? "enter" : last.current !== shown.id ? "split" : "fit"
    last.current = shown.id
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
  }, [target, shown.id, motion, reduced])

  const swipe = useSwipe(
    (by) => {
      swiped.current = true
      onStep(by)
    },
    () => {
      swiped.current = false
      onTouch()
    }
  )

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
  const inLit = (g: number) => (lit >= 0 && shown.groups[g].root === lit ? 1 : 0)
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
  const under = (e: React.PointerEvent | React.MouseEvent) => {
    const box = e.currentTarget.closest("svg")!.getBoundingClientRect()
    const [x, y] = [e.clientX - box.left, e.clientY - box.top]
    return [...groupOrder].reverse().filter((g) => Math.hypot(layout.circles[g].x - x, layout.circles[g].y - y) <= Math.max(layout.circles[g].r, 12))
  }
  const point = (group: number | undefined, more: number) => {
    if (group === undefined) return setPointed(null)
    if (pointed?.group !== group || pointed.more !== more) setPointed({ group, more })
  }
  const top = layout.xTicks[layout.xTicks.length - 1]?.value ?? 0
  const detail = hovered !== null && layout.circles[hovered] ? hovered : null

  return (
    <>
      <svg
        className="size-full touch-pan-y"
        role="img"
        aria-label={`${t.showcase.measureTitle}: ${t.showcaseKit.splitKey}`}
        data-splitmap={shown.id}
        {...swipe}
        onClick={(e) => {
          if (e.target === e.currentTarget) setPointed(null)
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
            corners.filter((c) => !layout.circles.some((o) => Math.abs(o.x - c.x) < o.r + 90 && Math.abs(o.y - c.y) < o.r + 8)).map((c) => (
              <text key={c.text} x={c.x} y={c.y} textAnchor={c.anchor} className="fill-ink-muted text-caption">
                {c.text}
              </text>
            ))}
          {layout.yTicks.map((tick) => (
            <text key={`${tick.kind}:${tick.value}`} x={area.x - 8} y={tick.y + 4} textAnchor="end" className="fill-ink-muted text-caption tabular-nums">
              {tick.kind === "new" ? t.showcaseKit.splitNew : tick.kind === "gone" ? t.showcaseKit.splitGone : tick.kind === "below" ? t.showcaseKit.splitBelow.replace("{value}", percent(tick.value)) : tick.kind === "beyond" ? t.showcaseKit.splitBeyond.replace("{value}", percent(tick.value)) : percent(tick.value)}
            </text>
          ))}
          {layout.xTicks.map((tick) => (
            <text key={tick.value} x={tick.x} y={area.y + area.height + 17} textAnchor="middle" className="fill-ink-muted text-caption tabular-nums">
              {measure.axis(tick.value, top)}
            </text>
          ))}
        </g>
        <g className="pointer-events-none">
          {order.map((i) => {
            const group = map.leaves[i].group[level]
            const { root } = shown.groups[group]
            return (
              // The stage's color under a dimmed circle: circles that overlap never mix their colors.
              <g key={map.leaves[i].id} ref={(el) => void (nodes.current[i] = el)}>
                <circle className="fill-stage stroke-stage" strokeWidth={3} />
                {layout.gone[group] ? (
                  <circle className="fill-stage stroke-ink" strokeWidth={1.5} strokeDasharray="2.5 2" />
                ) : (
                  <circle className={`${SERIES_FILL[root]} transition-opacity duration-150`} opacity={lit >= 0 && root !== lit ? DIM : 1} />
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
            const here = under(e)
            // One that a click brought to the front stays there while the pointer is on it.
            point(hovered !== null && here.includes(hovered) && pointed!.more > 0 && raised.current ? hovered : here[0], here.length - 1)
            if (hovered === null || !here.includes(hovered)) raised.current = false
          }}
          onPointerLeave={(e) => {
            raised.current = false
            if (e.pointerType === "mouse") setPointed(null)
          }}
          onClick={(e) => {
            if (swiped.current) return
            // Again on the same place: the next one under it comes to the front.
            const here = under(e)
            const at = hovered === null ? -1 : here.indexOf(hovered)
            raised.current = at >= 0
            point(here[(at + 1) % Math.max(1, here.length)], here.length - 1)
          }}
        >
          {groupOrder.map((g) => (
            <circle key={shown.groups[g].id} data-key={g} cx={layout.circles[g].x} cy={layout.circles[g].y} r={Math.max(layout.circles[g].r, 12)} />
          ))}
        </g>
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
              more={pointed && pointed.more > 0 ? t.showcaseKit.splitMore.replace("{count}", String(pointed.more)) : undefined}
              plot={{ ...plot, x: plot.x + 12, width: plot.width - 24 }}
            />
          </>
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
