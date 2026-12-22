import * as React from "react"

import { bodyAt, type Body } from "./balls"
import { useCanvas, type CanvasEngine, type Point } from "./useCanvas"
import type { useLasso } from "./useLasso"

// The canvas (useCanvas.ts) and the hand of the layouts whose marks are bodies (drop, magnets): a body
// to grab, a tap, a swipe beside the bodies.

/** A press that moves further than this, in px, grabs; less is a tap. */
const TAP = 5
/** Where a dragged pointer on the empty chart counts as a swipe, in px. */
const SWIPE = 60

export type { Point }

export interface BodyEngine extends CanvasEngine {
  readonly balls: readonly Body[]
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
  const { canvasRef, engine, change, run, go, reduced } = useCanvas<E>({ paint, onRest: () => lasso.refit() })
  const down = React.useRef<(Point & { ball: number; moved: boolean; /** The press is on the rubber band. */ band: boolean }) | null>(null)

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
