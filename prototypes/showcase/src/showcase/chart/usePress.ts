import * as React from "react"

import type { Point } from "./useCanvas"

// The hand of the layouts that play with one thing at a time (zipper, cards, strings, balloons,
// droplets, knock-out, balance, water): press, drag, let go, tap, hover, and a swipe where nothing was taken.

/** A press that moves further than this, in px, is a drag; less is a tap. */
const TAP = 5
/** Where a dragged pointer beside everything counts as a swipe, in px. */
const SWIPE = 60

export type Press = Point & { /** Where it started. */ from: Point; moved: boolean; mouse: boolean }

export function usePress({
  take,
  onDrag,
  onDrop,
  onTap,
  onHover,
  onStep,
  onTouch,
}: {
  /** The pointer goes down; true when something was taken. */
  take: (at: Point) => boolean
  /** Something was taken and moves. */
  onDrag: (press: Press) => void
  /** It is let go, after a drag or without one; `cancelled` when the system took the pointer away. */
  onDrop: (press: Press, cancelled: boolean) => void
  /** A press that did not move, on something or beside it. */
  onTap: (press: Press) => void
  /** The mouse passes over a point; null when it leaves or something is pressed. */
  onHover: (at: Point | null) => void
  onStep: (by: 1 | -1) => void
  onTouch: () => void
}) {
  const down = React.useRef<(Press & { taken: boolean }) | null>(null)
  const at = (ev: React.PointerEvent): Point => {
    const box = ev.currentTarget.getBoundingClientRect()
    return { x: ev.clientX - box.left, y: ev.clientY - box.top }
  }
  const up = (cancelled: boolean) => {
    const press = down.current
    down.current = null
    if (!press) return
    if (press.taken) onDrop(press, cancelled)
    if (cancelled) return
    const [dx, dy] = [press.x - press.from.x, press.y - press.from.y]
    if (!press.moved) onTap(press)
    else if (!press.taken && Math.abs(dx) > SWIPE && Math.abs(dx) > 2 * Math.abs(dy)) onStep(dx < 0 ? 1 : -1)
  }
  return {
    onPointerDown: (ev: React.PointerEvent) => {
      if (down.current) return
      onTouch()
      const p = at(ev)
      onHover(null)
      down.current = { ...p, from: p, moved: false, mouse: ev.pointerType === "mouse", taken: take(p) }
      ev.currentTarget.setPointerCapture(ev.pointerId)
    },
    onPointerMove: (ev: React.PointerEvent) => {
      const press = down.current
      const p = at(ev)
      if (!press) {
        if (ev.pointerType === "mouse") onHover(p)
        return
      }
      Object.assign(press, p)
      if (!press.moved && Math.hypot(p.x - press.from.x, p.y - press.from.y) > TAP) press.moved = true
      if (press.moved && press.taken) onDrag(press)
    },
    onPointerUp: () => up(false),
    onPointerCancel: () => up(true),
    onPointerLeave: (ev: React.PointerEvent) => {
      if (ev.pointerType === "mouse" && !down.current) onHover(null)
    },
  }
}
