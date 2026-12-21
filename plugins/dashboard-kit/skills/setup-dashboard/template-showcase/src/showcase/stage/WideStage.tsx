import * as React from "react"

import type { Rect } from "../chart/layout"
import type { StageProps } from "./Stage"

// The skeleton without panels: the chart owns the screen. The headline sits at the top left,
// the series key at the top right, the scene bar at the bottom. Unlike the Stage it also
// fits a phone, held either way (`short`: at most 480 px high; `portrait`): the headline
// drops its KPI row on a short screen, and the key goes under the headline on an upright one.
//
//   edge 24 (12 on a phone) · chart from the header's bottom to the bar's top, edge to edge

export function WideStage({ look, slots, chart }: StageProps) {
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

  return (
    <div ref={stageRef} data-look={look} className="relative h-dvh w-screen overflow-hidden bg-stage font-sans text-body text-ink">
      <div className="look-backdrop pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="absolute inset-0">{plot && plot.height > 0 && chart(plot)}</div>
      <div className="pointer-events-none absolute inset-0 flex flex-col gap-3 p-6 max-md:p-3 short:gap-1 short:p-3">
        <header className="flex shrink-0 items-start justify-between gap-6 portrait:flex-col portrait:gap-2">
          <div className="pointer-events-auto min-w-0 shrink-0">{slots.headline}</div>
          <div className="pointer-events-auto min-w-0">{slots.key}</div>
        </header>
        <div ref={plotRef} className="-mx-6 min-h-0 flex-1 max-md:-mx-3 short:-mx-3" aria-hidden="true" />
        <footer className="flex shrink-0 justify-center">
          <div className="pointer-events-auto max-w-full">{slots.bar}</div>
        </footer>
      </div>
    </div>
  )
}
