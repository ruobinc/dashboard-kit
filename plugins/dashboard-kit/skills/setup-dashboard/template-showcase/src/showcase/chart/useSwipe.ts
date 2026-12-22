import * as React from "react"

/** A swipe that starts this close to the side of the screen belongs to the browser (Safari goes a page back). */
const BROWSER_EDGE = 20

/**
 * Pointer handlers that call `onStep` on a sideways swipe: to the left is the next (1), to the
 * right the previous (−1). `onTouch`: any press.
 */
export function useSwipe(onStep?: (by: 1 | -1) => void, onTouch?: () => void) {
  const down = React.useRef<{ x: number; y: number } | null>(null)
  return {
    onPointerDown: (e: React.PointerEvent) => {
      onTouch?.()
      const edge = e.pointerType !== "mouse" && (e.clientX < BROWSER_EDGE || e.clientX > window.innerWidth - BROWSER_EDGE)
      down.current = edge ? null : { x: e.clientX, y: e.clientY }
    },
    onPointerUp: (e: React.PointerEvent) => {
      const from = down.current
      down.current = null
      if (!from || !onStep) return
      const dx = e.clientX - from.x
      if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(e.clientY - from.y)) onStep(dx < 0 ? 1 : -1)
    },
  }
}
