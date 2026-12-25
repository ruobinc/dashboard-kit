import { ComparePanel } from "./ComparePanel"
import { MoversPanel } from "./MoversPanel"

/** The timeline's right column: the movers above the Compare panel (stop J). */
export function TimelineSide() {
  return (
    <div className="flex size-full flex-col gap-4 low:gap-3">
      <div className="min-h-0 flex-1">
        <MoversPanel />
      </div>
      <div className="shrink-0">
        <ComparePanel />
      </div>
    </div>
  )
}
