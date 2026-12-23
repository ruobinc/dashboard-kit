import * as React from "react"

import type { Point } from "./useCanvas"

// The hand of the layouts that play with one thing at a time (zipper, cards, strings, balloons,
// droplets, knock-out, balance, water, jack-in-the-box, stepping stones, flow, trails, coil, dice): press, drag, let go, tap and hover. A drag beside everything
// never changes the scene: whoever just misses the thing must stay where they are.

/** A press that moves further than this, in px, is a drag; less is a tap. */
const TAP = 5

/** What keeps the arrow keys for itself while it has the focus. */
export const CONTROLS = "button, input, select, textarea, [contenteditable], [role=tab], [role=slider], [role=listbox], [role=menu]"

export type Press = Point & { /** Where it started. */ from: Point; moved: boolean; mouse: boolean }

export function usePress({
  take,
  onDrag,
  onDrop,
  onTap,
  onHover,
  onTouch,
  onPan,
  onPinch,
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
  onTouch: () => void
  /** A drag beside everything, by how much; `null` once it is over. It moves the view. */
  onPan?: (by: { dx: number; dy: number } | null) => void
  /** Two fingers: how much further apart since the last call, and where their middle went. They let go of whatever was taken. */
  onPinch?: (by: number, to: Point, from: Point) => void
}) {
  // The pointer that went down first; a second finger is not listened to until it is up.
  const fingers = React.useRef(new Map<number, Point>())
  /** Two fingers are, or were, down: what is left of them does nothing until all are up. */
  const pinched = React.useRef(false)
  const down = React.useRef<(Press & { taken: boolean; pointer: number }) | null>(null)
  const at = (ev: React.PointerEvent): Point => {
    const box = ev.currentTarget.getBoundingClientRect()
    return { x: ev.clientX - box.left, y: ev.clientY - box.top }
  }
  const pair = () => {
    const [a, b] = [...fingers.current.values()]
    return { apart: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }
  }
  const up = (ev: React.PointerEvent, cancelled: boolean) => {
    fingers.current.delete(ev.pointerId)
    if (fingers.current.size === 0) pinched.current = false
    const press = down.current
    if (press?.pointer !== ev.pointerId) return
    end(press, cancelled)
  }
  const end = (press: NonNullable<typeof down.current>, cancelled: boolean) => {
    down.current = null
    if (press.taken) onDrop(press, cancelled)
    else if (press.moved) onPan?.(null)
    if (cancelled) return
    if (!press.moved) onTap(press)
  }
  return {
    onPointerDown: (ev: React.PointerEvent) => {
      if (onPinch && ev.pointerType === "touch") {
        if (ev.isPrimary) fingers.current.clear()
        fingers.current.set(ev.pointerId, at(ev))
        if (fingers.current.size > 1) {
          pinched.current = true
          ev.currentTarget.setPointerCapture(ev.pointerId)
          if (down.current) end(down.current, true)
          return
        }
        pinched.current = false
      }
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
      if (pinched.current && fingers.current.has(ev.pointerId)) {
        const before = fingers.current.size === 2 ? pair() : null
        fingers.current.set(ev.pointerId, p)
        if (!before) return
        const now = pair()
        return onPinch?.(now.apart / before.apart, now.middle, before.middle)
      }
      if (!press) {
        if (ev.pointerType === "mouse") onHover(p)
        return
      }
      if (press.pointer !== ev.pointerId) return
      const before = { x: press.x, y: press.y }
      Object.assign(press, p)
      const [dx, dy] = [p.x - press.from.x, p.y - press.from.y]
      if (Math.hypot(dx, dy) > TAP) press.moved = true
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
