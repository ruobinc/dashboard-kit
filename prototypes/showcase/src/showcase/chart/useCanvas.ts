import * as React from "react"

import { useReducedMotion } from "@/lib/motion"

import { useShowcase } from "../state"

// One canvas that is only redrawn while something moves. The layout brings an engine (how things
// move) and a paint (how they look).

export type Point = { x: number; y: number }

export interface CanvasEngine {
  /** Moves everything to `now` in ms; true while another frame is needed. */
  step(now: number): boolean
  /** Moves everything to the end at once (reduced motion). */
  settle(): void
}

export function useCanvas<E extends CanvasEngine>({
  paint,
  onRest,
}: {
  /** Draws one frame; the canvas is cleared and scaled to CSS pixels. */
  paint: (g: CanvasRenderingContext2D, engine: E, css: CSSStyleDeclaration) => void
  /** Everything has come to rest. */
  onRest?: () => void
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const engine = React.useRef<E | null>(null)
  const frame = React.useRef(0)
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
  const { look } = useShowcase()
  React.useLayoutEffect(() => {
    drawRef.current = draw
    draw()
    // A canvas at rest has the colors of the look it was painted in.
  }, [draw, look])

  const restRef = React.useRef(onRest)
  React.useLayoutEffect(() => {
    restRef.current = onRest
  })

  const run = React.useCallback(() => {
    if (frame.current) return
    const tick = (now: number) => {
      frame.current = 0
      if (!engine.current) return
      const busy = engine.current.step(now)
      drawRef.current()
      if (busy) frame.current = requestAnimationFrame(tick)
      else restRef.current?.()
    }
    frame.current = requestAnimationFrame(tick)
  }, [])

  /** After a change: things move there, or stand there at once with reduced motion. */
  const go = React.useCallback(() => {
    if (reduced) {
      cancelAnimationFrame(frame.current)
      frame.current = 0
      engine.current?.settle()
      drawRef.current()
      restRef.current?.()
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

  return { canvasRef, engine, change, run, go, reduced }
}
