import * as React from "react"

import { formatNumber, t } from "@/i18n"
import { useReducedMotion } from "@/lib/motion"

import { OTHER, sum } from "../data/model"
import { splitDots, type ParticleScene } from "../data/particles"
import { bucketName, displayValue, measure, seriesName } from "../format"
import { PARTICLE_MOTION, type LookMotion } from "../looks"
import type { Selection } from "../select"
import { Overlay } from "../stage/Overlay"
import { textWidth, type Rect } from "./layout"
import { ParticleEngine } from "./particleEngine"
import { labelEvery, layoutParticles, nearestDot } from "./particleLayout"
import { Tooltip } from "./Tooltip"

// The particles layout's chart: the total as dots of one amount, on one canvas (SVG cannot
// move 1,500 marks at 60 frames a second). Names and hover details stay SVG, over the canvas.
// A scene change flies every dot to its new group; holding or dragging pushes the dots aside
// and they spring back. Passing the pointer over them never moves them, so they stay readable.
// Reduced motion shows every end state at once and pushes nothing.

/** Opacity of the dots that do not show the selected series (as in MainChart). */
const DIM = 0.22
export function ParticleChart({
  scenes,
  scene,
  counts,
  series,
  plot,
  motion,
  selection,
  onSelect,
  onTouch,
}: {
  scenes: ParticleScene[]
  /** Index of the shown scene. */
  scene: number
  /** Dots per series: the same in every scene. */
  counts: number[]
  series: string[]
  plot: Rect
  motion: LookMotion
  selection: Selection | null
  /** A mouse click on a dot, or a second tap, selects its series; a press beside the dots clears. */
  onSelect: (next: Selection | null) => void
  /** Any press on the chart: playing stops there. */
  onTouch: () => void
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const labelsRef = React.useRef<SVGGElement>(null)
  const engine = React.useRef<ParticleEngine | null>(null)
  const frame = React.useRef(0)
  const down = React.useRef<{ x: number; y: number; moved: boolean; /** The dot whose details were open. */ was: number | null } | null>(null)
  const [hovered, setHovered] = React.useState<number | null>(null)
  const reduced = useReducedMotion()
  const shown = scenes[scene]
  const cells = React.useMemo(() => splitDots(shown.buckets, counts), [shown, counts])
  const layout = React.useMemo(() => layoutParticles(cells, shown.kind === "date", plot), [cells, shown, plot])
  const lit = selection?.kind === "series" ? series.indexOf(selection.series) : -1

  const paint = React.useCallback(() => {
    const canvas = canvasRef.current
    const g = canvas?.getContext("2d")
    const e = engine.current
    if (!canvas || !g || !e) return
    const ratio = canvas.width / Math.max(1, canvas.clientWidth)
    const css = getComputedStyle(canvas)
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    g.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight)
    const r = e.size / 2
    let i = 0
    counts.forEach((n, s) => {
      g.fillStyle = css.getPropertyValue(`--series-${s + 1}`)
      g.globalAlpha = lit >= 0 && lit !== s ? DIM : 1
      g.beginPath()
      for (const end = i + n; i < end; i++) {
        const x = e.px(i)
        const y = e.py(i)
        g.moveTo(x + r, y)
        g.arc(x, y, r, 0, 2 * Math.PI)
      }
      g.fill()
    })
  }, [counts, lit])

  // The running frame always calls the newest paint (the selection may change mid-flight).
  const paintRef = React.useRef(paint)
  React.useLayoutEffect(() => {
    paintRef.current = paint
    paint()
  }, [paint])

  const run = React.useCallback(() => {
    if (frame.current) return
    const tick = (now: number) => {
      frame.current = 0
      const e = engine.current
      if (!e) return
      const { busy, flown } = e.step(now)
      // The names come in over the last quarter of the flight.
      labelsRef.current?.setAttribute("opacity", String(Math.max(0, flown * 4 - 3)))
      paintRef.current()
      if (busy) frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }, [])

  const lastScene = React.useRef<string | null>(null)
  React.useLayoutEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    const width = Math.round(canvas.clientWidth * ratio)
    const height = Math.round(canvas.clientHeight * ratio)
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    const entrance = lastScene.current === null
    const sameDots = engine.current?.n === layout.x.length
    // Only a scene change flies; a resize, or another number of dots, shows its end state.
    const flies = !reduced && (entrance || (sameDots && (lastScene.current !== shown.id || engine.current!.flying)))
    lastScene.current = shown.id
    const e = sameDots ? engine.current! : new ParticleEngine(layout)
    engine.current = e
    if (flies) {
      if (entrance) e.scatter(canvas.clientWidth, canvas.clientHeight)
      const { entrance: first, extraMs, stagger, arc } = PARTICLE_MOTION
      e.fly(layout, { ease: motion.ease, ...(entrance ? first : { ms: motion.ms + extraMs, stagger, arc, top: plot.y + layout.size / 2 }) })
      labelsRef.current?.setAttribute("opacity", "0")
      run()
    } else {
      e.jump(layout)
      labelsRef.current?.setAttribute("opacity", "1")
      paintRef.current()
    }
  }, [layout, shown, reduced, motion, run, plot.y])

  React.useEffect(
    () => () => {
      cancelAnimationFrame(frame.current)
      frame.current = 0
    },
    []
  )

  // Details belong to the scene they were opened in.
  const [detailScene, setDetailScene] = React.useState(shown.id)
  if (detailScene !== shown.id) {
    setDetailScene(shown.id)
    setHovered(null)
  }

  const at = (ev: React.PointerEvent) => {
    const box = ev.currentTarget.getBoundingClientRect()
    return { x: ev.clientX - box.left, y: ev.clientY - box.top }
  }
  const dotAt = (p: { x: number; y: number }) => {
    if (engine.current?.flying) return null
    const i = nearestDot(layout, p.x, p.y, Math.max(18, layout.size * 1.5))
    return i < 0 ? null : i
  }
  const seriesOf = (dot: number) => {
    let s = 0
    for (let left = dot; left >= counts[s]; s++) left -= counts[s]
    return s
  }
  const push = (p: { x: number; y: number }) => {
    if (reduced) return
    const canvas = canvasRef.current
    engine.current?.push({ ...p, reach: Math.min(canvas?.clientWidth ?? 0, canvas?.clientHeight ?? 0) * 0.13 })
    run()
  }
  const release = () => {
    down.current = null
    engine.current?.push(null)
  }

  const group = hovered == null ? -1 : layout.group[hovered]
  // In the series scene a group is one color: its share is of the whole.
  const detail = hovered == null ? null : shown.kind === "series" ? scenes[0].buckets[0] : shown.buckets[group]
  const groupName = (g: number) => {
    const b = shown.buckets[g]
    if (shown.kind === "whole") return t.showcase.measureTitle
    if (shown.kind === "date") return bucketName(shown.view, b)
    return b.id === OTHER ? t.showcase.other : displayValue(b.id)
  }
  const every = shown.kind === "date" ? labelEvery(layout.labels.length, layout.labels[0]?.width ?? 1, 56) : 1
  const lastLabel = layout.labels.length - 1

  const svg = (
      <svg className="size-full" aria-hidden="true">
        <g ref={labelsRef}>
          {/* Other is many small groups together, not one large one: a dashed ring says so. */}
          {shown.kind === "field" &&
            shown.buckets.map((b, g) => {
              const box = layout.boxes[g]
              return b.id === OTHER && box ? <circle key="ring" cx={box.x + box.width / 2} cy={box.y + box.height / 2} r={Math.max(box.width, box.height) / 2 + 5} className="fill-transparent stroke-ink-muted" strokeWidth={1.5} strokeDasharray="4 5" /> : null
            })}
          {layout.labels.map((l, g) => {
            // Dates are named from the last one back; groups all have a name.
            if ((lastLabel - g) % every !== 0) return null
            const name = groupName(g)
            const small = shown.kind === "date" || textWidth(name, 14) > l.width
            return (
              <text key={g} x={shown.kind === "date" ? Math.min(l.x, plot.x + plot.width - 28) : l.x} y={l.y + 13} textAnchor="middle" className={shown.kind === "date" ? "fill-ink-muted text-caption tabular-nums" : `fill-ink font-medium ${small ? "text-caption" : "text-body"}`}>
                {name}
              </text>
            )
          })}
        </g>
        {hovered != null && detail && (
          <Tooltip
            mark={{ key: "dot", product: seriesOf(hovered), slot: 0, x: layout.x[hovered] - layout.size / 2, y: layout.y[hovered] - layout.size / 2, w: layout.size, h: layout.size, rx: 0 }}
            bucket={detail}
            bucketTitle={groupName(group)}
            series={series[seriesOf(hovered)]}
            plot={plot}
            exact
          />
        )}
      </svg>
  )

  return (
    <>
    <Overlay over={svg}>
      <canvas
        ref={canvasRef}
        className="block size-full cursor-pointer touch-none"
        aria-hidden="true"
        data-dots={layout.x.length}
        onPointerDown={(ev) => {
          onTouch()
          const p = at(ev)
          down.current = { ...p, moved: false, was: hovered }
          ev.currentTarget.setPointerCapture(ev.pointerId)
          setHovered(null)
          push(p)
        }}
        onPointerMove={(ev) => {
          const p = at(ev)
          if (down.current) {
            if (Math.hypot(p.x - down.current.x, p.y - down.current.y) > 10) down.current.moved = true
            push(p)
          } else if (ev.pointerType === "mouse") setHovered(dotAt(p))
        }}
        onPointerUp={(ev) => {
          const press = down.current
          release()
          if (!press || press.moved) return
          const dot = dotAt(at(ev))
          setHovered(dot)
          // A tap shows the value, and a second one in the same group and color selects the series; a mouse,
          // which shows the value on hover, selects at once.
          const again = dot != null && press.was != null && layout.group[dot] === layout.group[press.was] && seriesOf(dot) === seriesOf(press.was)
          if (ev.pointerType === "mouse" || again || (dot == null && selection != null)) onSelect(dot == null ? null : { kind: "series", series: series[seriesOf(dot)] })
        }}
        onPointerCancel={release}
        onPointerLeave={(ev) => {
          if (ev.pointerType === "mouse" && !down.current) setHovered(null)
        }}
      />
    </Overlay>
      {/* The same scene for a screen reader: each group's total, then its series. */}
      <ul className="sr-only" aria-label={t.showcaseKit.dotsLabel.replace("{count}", formatNumber(layout.x.length))}>
        {shown.buckets.map((b, g) => (
          <li key={b.id}>
            {groupName(g)} {measure.figure(sum(b.values))}
            {shown.kind !== "series" && `: ${b.values.map((v, s) => `${seriesName(series[s])} ${measure.figure(v)}`).join(", ")}`}
          </li>
        ))}
      </ul>
    </>
  )
}
