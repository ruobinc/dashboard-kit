import { Checkbox } from "@base-ui/react/checkbox"
import { Check } from "lucide-react"

import { formatPercent, t } from "@/i18n"

import { measure, seriesName } from "../format"
import { ON_SERIES_TEXT, SERIES_BG } from "../looks"
import { FloatingPanel } from "../stage/FloatingPanel"
import { useShowcase } from "../state"
import { PanelMessage } from "./PanelMessage"

/**
 * Series checkboxes; doubles as the legend of the main chart. Pointing at a row lights its
 * series in the chart (a peek, select.ts); the selected series' row stays bright.
 */
export function SeriesPanel() {
  const { model, filter, toggleSeries, status, selection, peek } = useShowcase()
  if (!model) return <PanelMessage title={t.showcase.seriesTitle} status={status} />
  const items = model.seriesItems(filter)
  const max = Math.max(0, ...items.map((item) => item.value))
  // Other rows dim only while the selected series is a row that is on (like the chart: a
  // selection that cannot be shown dims nothing).
  const lit = selection?.kind === "series" && items.some((item) => item.selected && item.series === selection.series) ? selection.series : null
  const dim = (series: string) => lit != null && lit !== series
  return (
    <FloatingPanel title={t.showcase.seriesTitle}>
      <ul className="flex flex-col">
        {items.map((item, i) => (
          <li
            key={item.series}
            onPointerEnter={() => item.selected && peek(item.series)}
            onPointerLeave={() => peek(null)}
            data-dim={dim(item.series) ? "true" : undefined}
            className={`transition-opacity duration-150 ${dim(item.series) ? "opacity-40" : ""}`}
          >
            <label className="flex h-8 cursor-pointer items-center gap-2">
              <Checkbox.Root
                checked={item.selected}
                onCheckedChange={() => toggleSeries(item.series)}
                className={`flex size-4 shrink-0 items-center justify-center rounded-control border-2 outline-none focus-visible:ring-2 focus-visible:ring-accent ${item.selected ? `border-transparent ${SERIES_BG[i]}` : "border-ink-muted bg-panel"}`}
              >
                <Checkbox.Indicator className={`flex ${ON_SERIES_TEXT[i]}`}>
                  <Check aria-hidden="true" className="size-3" strokeWidth={3.5} />
                </Checkbox.Indicator>
              </Checkbox.Root>
              <span className={`min-w-0 flex-1 truncate text-body ${item.selected ? "" : "text-ink-muted line-through"}`}>
                {seriesName(item.series)}
              </span>
              <span className="w-12 text-right text-caption text-ink-muted tabular-nums">
                {item.share == null ? "–" : formatPercent(item.share, { maximumFractionDigits: 0 })}
              </span>
              <span className="min-w-14 shrink-0 text-right text-body font-medium tabular-nums">{measure.figure(item.value, max)}</span>
            </label>
          </li>
        ))}
      </ul>
    </FloatingPanel>
  )
}
