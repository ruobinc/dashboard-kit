import * as React from "react"

import { formatDelta, t } from "@/i18n"
import { useReducedMotion } from "@/lib/motion"

import type { Drop, DropBin, DropScene } from "../data/drop"
import { OTHER } from "../data/model"
import { displayValue, measure } from "../format"
import type { Selection } from "../select"
import { Overlay } from "../stage/Overlay"
import { bodyAt, nameSize } from "./balls"
import { DropEngine, dropShape } from "./dropEngine"
import { fitText, textWidth, type Rect } from "./layout"
import { Tooltip } from "./Tooltip"

// The drop layout's chart: every thing is a ball on one canvas; the bins of the scene sort them.
// A ball can be grabbed and thrown: it pushes the lighter ones aside and flies home to its bin.
// The bins' names and the details stay SVG, over the canvas. At rest nothing moves and no
// frame is asked for. Reduced motion shows every end state at once.

/** Opacity of the balls outside the lit group (as in MainChart). */
const DIM = 0.22
/** A press that moves further than this, in px, grabs; less is a tap. */
const TAP = 5
/** Where a dragged pointer on the empty chart counts as a swipe, in px. */
const SWIPE = 60

type Detail = { kind: "ball" | "bin"; index: number; box: Rect }

function binName(scene: DropScene, bin: DropBin, rose: boolean) {
  if (bin.id === OTHER) return t.showcase.other
  if (scene.kind === "whole") return t.showcaseKit.sceneWhole
  if (scene.kind !== "growth") return displayValue(bin.id)
  if (bin.id === "new") return t.showcaseKit.splitNew
  const names = rose
    ? { ahead: t.showcaseKit.dropAhead, behind: t.showcaseKit.dropBehind, against: t.showcaseKit.dropFell }
    : { ahead: t.showcaseKit.dropRose, behind: t.showcaseKit.dropFellLess, against: t.showcaseKit.dropFellMore }
  return names[bin.id as keyof typeof names]
}

export function DropChart({
  drop,
  scene,
  shakes,
  plot,
  selection,
  onSelect,
  onStep,
  onTouch,
}: {
  drop: Drop
  /** Index of the shown scene. */
  scene: number
  /** Counts the presses of the shake button: each one throws the balls up. */
  shakes: number
  plot: Rect
  /** A lit group, as a series selection. */
  selection: Selection | null
  /** A mouse click on a ball lights its group; a click beside the balls clears. */
  onSelect: (next: Selection | null) => void
  /** A sideways swipe on the empty chart. */
  onStep: (by: 1 | -1) => void
  /** Any press on the chart: playing stops there. */
  onTouch: () => void
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const engine = React.useRef<DropEngine | null>(null)
  const frame = React.useRef(0)
  const down = React.useRef<{ x: number; y: number; ball: number; moved: boolean } | null>(null)
  const [detail, setDetail] = React.useState<Detail | null>(null)
  const reduced = useReducedMotion()
  const shown = drop.scenes[Math.min(scene, drop.scenes.length - 1)]
  const low = plot.height < 300
  const names = React.useMemo(() => drop.balls.map((b) => displayValue(b.id)), [drop])
  const shape = React.useMemo(
    () => dropShape(plot, shown.bins.map((b) => b.balls), drop.balls.map((b) => b.now), low ? 22 : 34),
    [plot, shown, drop, low]
  )
  const lit = selection?.kind === "series" ? drop.roots.indexOf(selection.series) : -1

  const paint = React.useCallback(() => {
    const canvas = canvasRef.current
    const g = canvas?.getContext("2d")
    const e = engine.current
    if (!canvas || !g || !e) return
    const ratio = canvas.width / Math.max(1, canvas.clientWidth)
    const css = getComputedStyle(canvas)
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    g.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight)
    g.textAlign = "center"
    g.textBaseline = "middle"
    const font = (size: number) => `600 ${size}px ${css.fontFamily}`
    e.balls.forEach((b, i) => {
      const { root } = drop.balls[i]
      // Above the plot a ball passes under the headline: it is fainter there, so the text stays readable.
      const inside = b.held ? 1 : Math.max(0.25, Math.min(1, (b.y + b.r - shape.top) / (2 * b.r)))
      g.globalAlpha = (lit >= 0 && lit !== root ? DIM : 1) * inside
      g.fillStyle = css.getPropertyValue(`--series-${root + 1}`)
      g.beginPath()
      g.arc(b.x, b.y, b.r, 0, 2 * Math.PI)
      g.fill()
      const size = nameSize((s) => textWidth(names[i], s), b.r)
      if (size) {
        g.font = font(size)
        g.fillStyle = css.getPropertyValue(`--on-series-${root + 1}`)
        g.fillText(names[i], b.x, b.y)
      }
      if (b.held) {
        g.strokeStyle = css.getPropertyValue("--ink")
        g.lineWidth = 2
        g.beginPath()
        g.arc(b.x, b.y, b.r + 3, 0, 2 * Math.PI)
        g.stroke()
      }
    })
    g.globalAlpha = 1
  }, [drop, names, lit, shape])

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
      const busy = e.step(now)
      paintRef.current()
      if (busy) frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }, [])

  /** After a change: the balls move there, or stand there at once with reduced motion. */
  const go = React.useCallback(() => {
    if (reduced) {
      engine.current?.settle()
      paintRef.current()
    } else run()
  }, [reduced, run])

  React.useLayoutEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round(canvas.clientWidth * ratio)
    canvas.height = Math.round(canvas.clientHeight * ratio)
    if (engine.current?.balls.length === shape.radius.length) engine.current.sort(shape)
    else engine.current = new DropEngine(shape)
    go()
  }, [shape, go])

  const shaken = React.useRef(shakes)
  React.useEffect(() => {
    if (shaken.current === shakes) return
    shaken.current = shakes
    // With reduced motion there is nothing to see: the balls end where they are.
    if (reduced) return
    engine.current?.shake()
    run()
  }, [shakes, reduced, run])

  React.useEffect(
    () => () => {
      cancelAnimationFrame(frame.current)
      frame.current = 0
    },
    []
  )

  // Details belong to the scene, the size and the shake they were opened in.
  const [detailOf, setDetailOf] = React.useState({ shape, shakes })
  if (detailOf.shape !== shape || detailOf.shakes !== shakes) {
    setDetailOf({ shape, shakes })
    setDetail(null)
  }

  const at = (ev: React.PointerEvent) => {
    const box = ev.currentTarget.getBoundingClientRect()
    return { x: ev.clientX - box.left, y: ev.clientY - box.top }
  }
  const ballAt = (p: { x: number; y: number }) => (engine.current ? bodyAt(engine.current.balls, p.x, p.y) : -1)
  const detailAt = (p: { x: number; y: number }): Detail | null => {
    const i = ballAt(p)
    const b = engine.current?.balls[i]
    if (b) return { kind: "ball", index: i, box: { x: b.x - b.r, y: b.y - b.r, width: 2 * b.r, height: 2 * b.r } }
    const bin = p.y > shape.floor && p.y < plot.y + plot.height ? shape.bins.findIndex((q) => p.x >= q.x0 && p.x < q.x1) : -1
    if (bin < 0) return null
    return { kind: "bin", index: bin, box: { x: (shape.bins[bin].x0 + shape.bins[bin].x1) / 2 - 20, y: shape.floor, width: 40, height: 20 } }
  }
  const show = (next: Detail | null) => setDetail((d) => (d?.kind === next?.kind && d?.index === next?.index && d?.box.x === next?.box.x && d?.box.y === next?.box.y ? d : next))
  const release = () => {
    const press = down.current
    down.current = null
    if (press?.moved && press.ball >= 0) {
      engine.current?.release()
      go()
    }
    return press
  }

  const about = detail && (detail.kind === "ball" ? drop.balls[detail.index] : shown.bins[detail.index])
  const change = (x: { now: number; was: number }) => (x.was > 0 ? formatDelta(x.now / x.was - 1, { minimumFractionDigits: 1 }).text : t.showcaseKit.splitNew)

  const rootName = (root: number) => (drop.colors === "feature" ? t.showcaseKit.dropFeature.replace("{name}", displayValue(drop.roots[root])) : displayValue(drop.roots[root]))

  const svg = (
    <svg className="size-full" aria-hidden="true">
      <rect x={plot.x} y={shape.floor} width={plot.width} height={2} className="fill-ink" />
      {shape.bins.slice(1).map((b, i) => (
        <rect key={i} x={b.x0 - 1} y={shape.floor - (shape.floor - plot.y) * 0.4} width={2} height={(shape.floor - plot.y) * 0.4} className="fill-ink-muted/40" />
      ))}
      {shown.bins.map((bin, i) => {
        const { x0, x1 } = shape.bins[i]
        const name = binName(shown, bin, drop.rose)
        const large = !low && textWidth(name, 14) < x1 - x0 - 8
        return (
          <text key={bin.id} x={(x0 + x1) / 2} y={shape.floor + (low ? 16 : 22)} textAnchor="middle" className={`fill-ink font-medium ${large ? "text-body" : "text-caption"}`}>
            {large ? name : fitText(name, x1 - x0 - 6)}
          </text>
        )
      })}
      {detail && about && (
        <Tooltip
          mark={{ key: "now", product: 0, slot: 0, x: detail.box.x, y: detail.box.y, w: detail.box.width, h: detail.box.height, rx: 0, tone: "now" }}
          bucket={{ id: about.id, values: [about.now], previous: [about.was] }}
          bucketTitle={detail.kind === "ball" ? `${names[detail.index]} · ${rootName(drop.balls[detail.index].root)}` : binName(shown, shown.bins[detail.index], drop.rose)}
          series=""
          fresh={about.was <= 0}
          plot={{ ...plot, x: plot.x + 12, width: plot.width - 24 }}
        />
      )}
    </svg>
  )

  return (
    <>
      <Overlay over={svg}>
        <canvas
          ref={canvasRef}
          className="block size-full cursor-grab touch-none active:cursor-grabbing"
          aria-hidden="true"
          data-drop={shown.id}
          onPointerDown={(ev) => {
            onTouch()
            const p = at(ev)
            down.current = { ...p, ball: ballAt(p), moved: false }
            ev.currentTarget.setPointerCapture(ev.pointerId)
            setDetail(null)
          }}
          onPointerMove={(ev) => {
            const p = at(ev)
            const press = down.current
            if (!press) {
              if (ev.pointerType === "mouse") show(detailAt(p))
              return
            }
            if (!press.moved && Math.hypot(p.x - press.x, p.y - press.y) > TAP) {
              press.moved = true
              // With reduced motion a ball stays where it is.
              if (press.ball >= 0 && !reduced) {
                engine.current?.grab(press.ball, p)
                run()
              }
            } else if (press.moved && press.ball >= 0) engine.current?.moveTo(p)
          }}
          onPointerUp={(ev) => {
            const p = at(ev)
            const press = release()
            if (!press) return
            if (press.moved) {
              const dx = p.x - press.x
              if (press.ball < 0 && Math.abs(dx) > SWIPE && Math.abs(dx) > 2 * Math.abs(p.y - press.y)) onStep(dx < 0 ? 1 : -1)
              return
            }
            show(detailAt(p))
            // A tap shows the value; a mouse, which shows it on hover, lights the group.
            if (ev.pointerType === "mouse") onSelect(press.ball < 0 ? null : { kind: "series", series: drop.roots[drop.balls[press.ball].root] })
          }}
          onPointerCancel={release}
          onPointerLeave={(ev) => {
            if (ev.pointerType === "mouse" && !down.current) setDetail(null)
          }}
        />
      </Overlay>
      {/* The same bins for a screen reader: each one's total, then its things. */}
      <ul className="sr-only" aria-label={t.showcaseKit.dropKey}>
        {shown.bins.map((bin) => (
          <li key={bin.id}>
            {binName(shown, bin, drop.rose)} {measure.figure(bin.now)} ({change(bin)}): {bin.balls.map((i) => `${names[i]} ${measure.figure(drop.balls[i].now)} (${change(drop.balls[i])})`).join(", ")}
          </li>
        ))}
      </ul>
    </>
  )
}
