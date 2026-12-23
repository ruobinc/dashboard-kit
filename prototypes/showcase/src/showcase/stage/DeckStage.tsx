import type { StageProps } from "./Stage"
import { usePlot } from "./usePlot"

// The skeleton of the scene deck: one statement in the largest type at the top left, the
// filter at the top right over it, the color key at the end of the statement's last line, and
// the chart from edge to edge under them. Fits a phone held either way (as WideStage).
//
//   edge 24 (12 on a phone) · chart from the header's bottom to the bar's top, edge to edge

export function DeckStage({ look, slots, switcher, chart }: StageProps) {
  const { stageRef, plotRef, plot } = usePlot()
  return (
    <div ref={stageRef} data-look={look} className="relative h-dvh w-screen overflow-hidden bg-stage font-sans text-body text-ink">
      <div className="look-backdrop pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="absolute inset-0">{plot && plot.height > 0 && chart(plot)}</div>
      <div className="pointer-events-none absolute inset-0 flex flex-col gap-3 p-6 max-md:p-3 short:gap-1 short:p-3">
        <header className="relative flex shrink-0 items-end justify-between gap-6 portrait:flex-col portrait:items-start portrait:gap-2">
          <div className="min-w-0 shrink-0">{slots.headline}</div>
          <div className="pointer-events-auto absolute top-0 right-0 portrait:static portrait:order-first">{slots.filter}</div>
          <div className="pointer-events-auto min-w-0">{slots.key}</div>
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
