import * as React from "react"

import { useReducedMotion } from "@/lib/motion"

import { rollAt } from "./roll"

/**
 * The number to show while `value` changes: it rolls from the old value to the new one at
 * the fast speed (looks.ts ROLL_MS), so a filter change reads as a change. The first value
 * shows at once; null shows at once; reduced motion shows every value at once.
 */
export function useRoll(value: number | null): number | null {
  const reduced = useReducedMotion()
  const [shown, setShown] = React.useState(value)
  const current = React.useRef(value)
  React.useEffect(() => {
    const from = current.current
    if (reduced || value == null || from == null || from === value) {
      current.current = value
      setShown(value)
      return
    }
    let handle = 0
    let start: number | null = null
    const tick = (now: number) => {
      start ??= now
      const v = rollAt(from, value, now - start)
      current.current = v
      setShown(v)
      if (v !== value) handle = requestAnimationFrame(tick)
    }
    handle = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(handle)
  }, [value, reduced])
  return shown
}
