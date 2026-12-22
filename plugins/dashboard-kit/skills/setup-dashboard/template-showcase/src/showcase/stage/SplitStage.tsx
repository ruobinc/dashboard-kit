import type { StageProps } from "./Stage"
import { usePlot } from "./usePlot"

// The skeleton of two halves. The chart draws the left half's color over the whole height, so
// the line between them can move; the texts of each half sit in its outer top corner, the
// breakdown switch on the line, the title and play at the bottom. Fits a phone held either
// way (`short`, `portrait`, as WideStage); upright, the switch moves to the bottom.
//
//   edge 24 (12 on a phone) · chart from the header's bottom to the footer's top, edge to edge

export function SplitStage({ look, slots, switcher, chart }: StageProps) {
  const { stageRef, plotRef, plot } = usePlot()
  return (
    <div ref={stageRef} data-look={look} className="relative h-dvh w-screen overflow-hidden bg-stage font-sans text-body text-ink">
      <div className="look-backdrop pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="absolute inset-0">{plot && plot.height > 0 && chart(plot)}</div>
      <div className="pointer-events-none absolute inset-0 flex flex-col gap-2 p-6 max-md:p-3 short:gap-0 short:p-3">
        <header className="flex shrink-0 items-start gap-2">
          <div className="min-w-0 flex-1 text-on-side-a">{slots.sideA}</div>
          <div className="pointer-events-auto shrink-0 portrait:hidden">{slots.breakdown}</div>
          <div className="min-w-0 flex-1 text-right">{slots.sideB}</div>
        </header>
        <div ref={plotRef} data-plot className="-mx-6 min-h-0 flex-1 max-md:-mx-3 short:-mx-3" aria-hidden="true" />
        <div className="pointer-events-auto hidden shrink-0 self-center portrait:block">{slots.breakdown}</div>
        {switcher && <div className="pointer-events-auto hidden shrink-0 self-center portrait:block">{switcher}</div>}
        <footer className="flex h-11 shrink-0 items-center gap-2 short:h-9">
          <div className="min-w-0 flex-1 text-on-side-a">{slots.title}</div>
          {switcher && <div className="pointer-events-auto shrink-0 portrait:hidden">{switcher}</div>}
          <div className="flex min-w-0 flex-1 justify-end">
            <div className="pointer-events-auto">{slots.bar}</div>
          </div>
        </footer>
      </div>
    </div>
  )
}
