import * as React from "react"

/** Two fingers this much further apart (or closer) are a zoom; the wheel's way for one, and its rest after it. */
const ZOOM = { pinch: 1.3, wheel: 60, rest: 900 }

/**
 * Pointer and wheel handlers that call `onZoom` with 1 (in) or −1 (out) and the place, in the
 * window's pixels: two fingers moved apart or together, or the wheel. One call per gesture.
 */
export function useZoom(onZoom: (by: 1 | -1, x: number, y: number) => void) {
  const fingers = React.useRef(new Map<number, [number, number]>())
  /** The distance of the two fingers when they came down; null after the zoom. */
  const start = React.useRef<number | null>(null)
  const wheel = React.useRef({ way: 0, last: 0, until: 0 })
  const pair = () => {
    const [a, b] = [...fingers.current.values()]
    return { apart: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }
  }
  const lift = (e: React.PointerEvent) => {
    fingers.current.delete(e.pointerId)
    start.current = null
  }
  return {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") return
      if (e.isPrimary) fingers.current.clear()
      fingers.current.set(e.pointerId, [e.clientX, e.clientY])
      start.current = fingers.current.size === 2 ? pair().apart : null
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (!fingers.current.has(e.pointerId)) return
      fingers.current.set(e.pointerId, [e.clientX, e.clientY])
      if (start.current === null || fingers.current.size !== 2) return
      const { apart, x, y } = pair()
      const by = apart > start.current * ZOOM.pinch ? 1 : apart < start.current / ZOOM.pinch ? -1 : 0
      if (!by) return
      start.current = null
      onZoom(by, x, y)
    },
    onPointerUp: lift,
    onPointerCancel: lift,
    onWheel: (e: React.WheelEvent) => {
      const w = wheel.current
      // A trackpad goes on sending after the fingers have left it: that belongs to the zoom just made.
      if (e.timeStamp < w.until) return
      if (e.timeStamp - w.last > 200) w.way = 0
      w.last = e.timeStamp
      w.way += e.deltaY
      if (Math.abs(w.way) < ZOOM.wheel) return
      const by = w.way < 0 ? 1 : -1
      wheel.current = { way: 0, last: e.timeStamp, until: e.timeStamp + ZOOM.rest }
      onZoom(by, e.clientX, e.clientY)
    },
  }
}
