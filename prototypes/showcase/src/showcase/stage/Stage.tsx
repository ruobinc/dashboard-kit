import * as React from "react"

import type { Rect } from "../chart/layout"
import type { LookName } from "../looks"
import type { SlotName } from "../parts/registry"

// The skeleton: the only place that decides placement. Slot positions and sizes
// are fixed here in two width bands (1280–1599 and 1600+), see
// review/stop-1-plan/report.md section 1. Parts only fill slots.
//
//   edge 24 · panel gap 16 · panel 264 / 336 · panel–plot gap 16 / 24
//   leftTop 240 high · leftBottom 280 high · right 536 high
//   top bar 56 high · bottom bar 48 high (switcher 560 wide, centered)

/** What every layout's skeleton gets (skeletons.ts picks one per layout). */
export type StageProps = {
  look: LookName
  slots: Partial<Record<SlotName, React.ReactNode>>
  /** The buttons that swap the layout, when the recipe asks for them; beside the bottom bar. */
  switcher?: React.ReactNode
  /** Draws the main chart for the plot safe area (in stage coordinates). */
  chart: (plot: Rect) => React.ReactNode
}

export function Stage({ look, slots, switcher, chart }: StageProps) {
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
      setPlot({ x: a.left - s.left, y: a.top - s.top, width: a.width, height: a.height })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    observer.observe(area)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={stageRef}
      data-look={look}
      className="relative h-screen min-h-180 w-screen min-w-320 overflow-hidden bg-stage font-sans text-body text-ink"
    >
      <div className="look-backdrop pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="absolute inset-0">{plot && chart(plot)}</div>
      <div className="pointer-events-none absolute inset-0 flex flex-col gap-4 p-6">
        <header className="pointer-events-auto flex h-14 shrink-0 items-center">{slots.top}</header>
        <div className="flex min-h-0 flex-1 gap-4 wide:gap-6">
          <div className="pointer-events-auto flex w-66 shrink-0 flex-col gap-4 wide:w-84">
            <div className="h-60 shrink-0">{slots.leftTop}</div>
            <div className="h-70 shrink-0">{slots.leftBottom}</div>
          </div>
          <div ref={plotRef} data-plot className="min-w-0 flex-1" aria-hidden="true" />
          <div className="pointer-events-auto w-66 shrink-0 wide:w-84">
            <div className="h-134">{slots.right}</div>
          </div>
        </div>
        <footer className="flex h-12 shrink-0 justify-center gap-4">
          <div className="pointer-events-auto w-140">{slots.bottom}</div>
          {switcher && <div className="pointer-events-auto shrink-0">{switcher}</div>}
        </footer>
      </div>
    </div>
  )
}
