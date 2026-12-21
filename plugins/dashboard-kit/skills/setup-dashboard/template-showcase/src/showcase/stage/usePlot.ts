import * as React from "react"

import type { Rect } from "../chart/layout"

/** The chart's area in stage coordinates, measured from the skeleton's empty box; null before the first layout. */
export function usePlot() {
  const stageRef = React.useRef<HTMLDivElement>(null)
  const plotRef = React.useRef<HTMLDivElement>(null)
  const [plot, setPlot] = React.useState<Rect | null>(null)
  React.useLayoutEffect(() => {
    const stage = stageRef.current
    const area = plotRef.current
    if (!stage || !area) return
    const measure = () => {
      const s = stage.getBoundingClientRect()
      const a = area.getBoundingClientRect()
      const next = { x: a.left - s.left, y: a.top - s.top, width: a.width, height: a.height }
      setPlot((p) => (p && p.x === next.x && p.y === next.y && p.width === next.width && p.height === next.height ? p : next))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    observer.observe(area)
    return () => observer.disconnect()
  }, [])
  return { stageRef, plotRef, plot }
}
