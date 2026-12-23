import * as React from "react"

import type { Point } from "./useCanvas"

// The hand of the layouts that play with one thing at a time (zipper, cards, strings, balloons,
// droplets, knock-out, balance, water, jack-in-the-box, stepping stones, flow, trails, coil, dice): press, drag, let go, tap, hover, and a swipe where nothing was taken.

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
  onPan,
  upright = false,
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
  /** A drag beside everything, by how much; `null` once it is over. With it, such a drag is no swipe: it moves the view. */
  onPan?: (by: { dx: number; dy: number } | null) => void
  /** What is taken only moves up and down: a drag that starts sideways lets it go and is a swipe. */
  upright?: boolean
}) {
  // The pointer that went down first; a second finger is not listened to until it is up.
  const down = React.useRef<(Press & { taken: boolean; pointer: number }) | null>(null)
  const at = (ev: React.PointerEvent): Point => {
    const box = ev.currentTarget.getBoundingClientRect()
    return { x: ev.clientX - box.left, y: ev.clientY - box.top }
  }
  const up = (ev: React.PointerEvent, cancelled: boolean) => {
    const press = down.current
    if (press?.pointer !== ev.pointerId) return
    down.current = null
    if (press.taken) onDrop(press, cancelled)
    else if (press.moved) onPan?.(null)
    if (cancelled) return
    const [dx, dy] = [press.x - press.from.x, press.y - press.from.y]
    if (!press.moved) onTap(press)
    else if (!onPan && !press.taken && Math.abs(dx) > SWIPE && Math.abs(dx) > 2 * Math.abs(dy)) onStep(dx < 0 ? 1 : -1)
  }
  return {
    onPointerDown: (ev: React.PointerEvent) => {
      if (down.current) return
      onTouch()
      const p = at(ev)
      onHover(null)
      down.current = { ...p, from: p, moved: false, mouse: ev.pointerType === "mouse", taken: take(p), pointer: ev.pointerId }
      ev.currentTarget.setPointerCapture(ev.pointerId)
    },
    onPointerMove: (ev: React.PointerEvent) => {
      const press = down.current
      const p = at(ev)
      if (!press) {
        if (ev.pointerType === "mouse") onHover(p)
        return
      }
      if (press.pointer !== ev.pointerId) return
      const before = { x: press.x, y: press.y }
      Object.assign(press, p)
      const [dx, dy] = [p.x - press.from.x, p.y - press.from.y]
      if (!press.moved && Math.hypot(dx, dy) > TAP) {
        press.moved = true
        if (upright && press.taken && Math.abs(dx) > 2 * Math.abs(dy)) {
          press.taken = false
          onDrop(press, true)
        }
      }
      if (press.moved && press.taken) onDrag(press)
      else if (press.moved) onPan?.({ dx: p.x - before.x, dy: p.y - before.y })
    },
    onPointerUp: (ev: React.PointerEvent) => up(ev, false),
    onPointerCancel: (ev: React.PointerEvent) => up(ev, true),
    onLostPointerCapture: (ev: React.PointerEvent) => up(ev, true),
    onPointerLeave: (ev: React.PointerEvent) => {
      if (ev.pointerType === "mouse" && !down.current) onHover(null)
    },
  }
}
