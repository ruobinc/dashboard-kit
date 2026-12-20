import * as React from "react"

const DURATION_MS = 700

/**
 * Demo-mode showpiece: counts from 0 up to `value` once, when first shown.
 * Later changes (a region filter, for example) show the new value at once.
 * With `enabled` false, returns `value` unchanged.
 */
export function useCountUp(value: number | null, enabled: boolean): number | null {
  const [progress, setProgress] = React.useState(enabled ? 0 : 1)
  // Set when the count has finished. An effect that is cleaned up before then
  // (React StrictMode runs effects twice in development) starts it again.
  const done = React.useRef(!enabled)

  React.useEffect(() => {
    if (!enabled || done.current || value == null) return
    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / DURATION_MS)
      setProgress(1 - (1 - p) ** 3) // ease-out
      if (p < 1) frame = requestAnimationFrame(tick)
      else done.current = true
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [enabled, value])

  if (value == null || !enabled) return value
  return value * progress
}
