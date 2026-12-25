import type { StageProps } from "./Stage"
import { usePlot } from "./usePlot"

// The skeleton without panels: the chart owns the screen. The headline sits at the top left,
// the series key at the top right, the scene bar at the bottom. Unlike the Stage it also
// fits a phone, held either way (`short`: at most 480 px high; `portrait`): the headline
// drops its KPI row on a short screen, and the key goes under the headline on an upright one.
//
//   edge 24 (12 on a phone) · chart from the header's bottom to the bar's top, edge to edge

export function WideStage({ look, slots, switcher, chart }: StageProps) {
  const { stageRef, plotRef, plot } = usePlot()
  return (
    <div ref={stageRef} data-look={look} className="relative h-dvh w-screen overflow-hidden bg-stage font-sans text-body text-ink">
      <div className="look-backdrop pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="absolute inset-0">{plot && plot.height > 0 && chart(plot)}</div>
      <div className="pointer-events-none absolute inset-0 flex flex-col gap-3 p-6 max-md:p-3 short:gap-1 short:p-3">
        <header className="flex shrink-0 items-start justify-between gap-6 portrait:flex-col portrait:gap-2">
          <div className="pointer-events-auto min-w-0 portrait:shrink-0">{slots.headline}</div>
          <div className="pointer-events-auto max-w-1/2 shrink-0 portrait:max-w-full portrait:shrink">{slots.key}</div>
        </header>
        <div ref={plotRef} data-plot className="-mx-6 min-h-0 flex-1 max-md:-mx-3 short:-mx-3" aria-hidden="true" />
        <footer className="flex shrink-0 items-center justify-center gap-3 portrait:flex-col short:gap-2">
          <div className="pointer-events-auto max-w-full min-w-0 portrait:w-full">{slots.bar}</div>
          {switcher && <div className="pointer-events-auto max-w-full shrink-0">{switcher}</div>}
        </footer>
      </div>
    </div>
  )
}
