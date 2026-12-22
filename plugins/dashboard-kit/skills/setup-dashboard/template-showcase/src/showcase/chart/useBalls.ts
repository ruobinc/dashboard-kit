import * as React from "react"

import { useReducedMotion } from "@/lib/motion"

import { bodyAt, type Body } from "./balls"
import type { useLasso } from "./useLasso"

// The canvas and the hand of the layouts whose marks are bodies (drop, magnets): frames only while
// something moves, a body to grab, a tap, a swipe beside the bodies. The layout brings an engine (how
// they move) and a paint (how they look).

/** A press that moves further than this, in px, grabs; less is a tap. */
const TAP = 5
/** Where a dragged pointer on the empty chart counts as a swipe, in px. */
const SWIPE = 60

export type Point = { x: number; y: number }

export interface BodyEngine {
  readonly balls: readonly Body[]
  /** Moves everything to `now` in ms; true while another frame is needed. */
  step(now: number): boolean
  /** Moves everything to the end at once (reduced motion). */
  settle(): void
  grab(i: number, at: Point): void
  moveTo(at: Point): void
  release(): void
}

export function useBalls<E extends BodyEngine>({
  paint,
  onHover,
  onTap,
  onStep,
  onTouch,
  lasso,
}: {
  /** Draws one frame; the canvas is cleared and scaled to CSS pixels. */
  paint: (g: CanvasRenderingContext2D, engine: E, css: CSSStyleDeclaration) => void
  /** The mouse passes over a point; null when it leaves or something is pressed. */
  onHover: (at: Point | null) => void
  /** A press without a drag, on a body or beside them (−1). */
  onTap: (body: number, at: Point, mouse: boolean) => void
  onStep: (by: 1 | -1) => void
  onTouch: () => void
  /** The rubber band: it gets the presses beside the bodies. */
  lasso: Pick<ReturnType<typeof useLasso>, "start" | "move" | "end" | "cancel" | "tap" | "clear" | "onBand" | "refit">
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const engine = React.useRef<E | null>(null)
  const frame = React.useRef(0)
  const down = React.useRef<(Point & { ball: number; moved: boolean; /** The press is on the rubber band. */ band: boolean }) | null>(null)
  const reduced = useReducedMotion()

  const draw = React.useCallback(() => {
    const canvas = canvasRef.current
    const g = canvas?.getContext("2d")
    if (!canvas || !g || !engine.current) return
    const ratio = canvas.width / Math.max(1, canvas.clientWidth)
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    g.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight)
    g.textAlign = "center"
    g.textBaseline = "middle"
    paint(g, engine.current, getComputedStyle(canvas))
    g.globalAlpha = 1
  }, [paint])

  // The running frame always calls the newest paint (the selection may change mid-flight).
  const drawRef = React.useRef(draw)
  React.useLayoutEffect(() => {
    drawRef.current = draw
    draw()
  }, [draw])

  const lassoRef = React.useRef(lasso)
  React.useLayoutEffect(() => {
    lassoRef.current = lasso
  })

  const run = React.useCallback(() => {
    if (frame.current) return
    const tick = (now: number) => {
      frame.current = 0
      if (!engine.current) return
      const busy = engine.current.step(now)
      drawRef.current()
      if (busy) frame.current = requestAnimationFrame(tick)
      else lassoRef.current.refit()
    }
    frame.current = requestAnimationFrame(tick)
  }, [])

  /** After a change: the bodies move there, or stand there at once with reduced motion. */
  const go = React.useCallback(() => {
    if (reduced) {
      engine.current?.settle()
      drawRef.current()
    } else run()
  }, [reduced, run])

  /** Fits the canvas to its box, then hands over the engine to be changed, or made, and moves on. */
  const change = React.useCallback(
    (next: (engine: E | null) => E) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ratio = Math.min(2, window.devicePixelRatio || 1)
      const width = Math.round(canvas.clientWidth * ratio)
      const height = Math.round(canvas.clientHeight * ratio)
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
      engine.current = next(engine.current)
      drawRef.current()
      go()
    },
    [go]
  )

  React.useEffect(
    () => () => {
      cancelAnimationFrame(frame.current)
      frame.current = 0
    },
    []
  )

  const at = (ev: React.PointerEvent): Point => {
    const box = ev.currentTarget.getBoundingClientRect()
    return { x: ev.clientX - box.left, y: ev.clientY - box.top }
  }
  const release = () => {
    const press = down.current
    down.current = null
    if (press?.moved && press.ball >= 0) {
      engine.current?.release()
      go()
    }
    return press
  }
  const handlers = {
    onPointerDown: (ev: React.PointerEvent) => {
      onTouch()
      const p = at(ev)
      // Close beside a body, the band goes first.
      const band = lasso.onBand(p, !!engine.current && bodyAt(engine.current.balls, p.x, p.y, 0) >= 0)
      down.current = { ...p, ball: engine.current && !band ? bodyAt(engine.current.balls, p.x, p.y) : -1, moved: false, band }
      if (down.current.ball < 0) lasso.start(p)
      ev.currentTarget.setPointerCapture(ev.pointerId)
      onHover(null)
    },
    onPointerMove: (ev: React.PointerEvent) => {
      const p = at(ev)
      const press = down.current
      if (!press) {
        if (ev.pointerType === "mouse") onHover(p)
      } else if (!press.moved && Math.hypot(p.x - press.x, p.y - press.y) > TAP) {
        press.moved = true
        if (press.ball < 0) lasso.move(p)
        // With reduced motion a body stays where it is.
        if (press.ball >= 0 && !reduced) {
          lasso.clear()
          engine.current?.grab(press.ball, p)
          run()
        }
      } else if (press.moved && press.ball >= 0) engine.current?.moveTo(p)
      else if (press.moved) lasso.move(p)
    },
    onPointerUp: (ev: React.PointerEvent) => {
      const p = at(ev)
      const press = release()
      if (!press) return
      const dx = p.x - press.x
      if (press.moved && press.ball < 0 && lasso.end()) return
      if (!press.moved) lasso.cancel()
      if (!press.moved && lasso.tap(p, press.ball >= 0)) return
      if (!press.moved) onTap(press.ball, p, ev.pointerType === "mouse")
      else if (press.ball < 0 && Math.abs(dx) > SWIPE && Math.abs(dx) > 2 * Math.abs(p.y - press.y)) onStep(dx < 0 ? 1 : -1)
    },
    onPointerCancel: () => {
      lasso.cancel()
      release()
    },
    onPointerLeave: (ev: React.PointerEvent) => {
      if (ev.pointerType === "mouse" && !down.current) onHover(null)
    },
  }
  return { canvasRef, engine, handlers, change, run, reduced }
}
