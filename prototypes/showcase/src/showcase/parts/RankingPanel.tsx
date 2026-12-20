import { formatPercent, t } from "@/i18n"

import { displayValue, measure } from "../format"
import { FloatingPanel } from "../stage/FloatingPanel"
import { useShowcase } from "../state"
import { ShareBar } from "./internal"
import { PanelMessage } from "./PanelMessage"

/** The top 8 of the ranking field. Bars are relative to the leader; the text gives the share of the total. */
export function RankingPanel() {
  const { model, filter, status } = useShowcase()
  if (!model) return <PanelMessage title={t.showcase.rankingTitle} status={status} />
  const items = model.ranking(filter)
  const lead = items[0]?.value ?? 0
  return (
    <FloatingPanel title={t.showcase.rankingTitle}>
      <ol className="flex flex-col">
        {items.map((item, i) => (
          <li key={item.id} className="flex h-14 items-center gap-3">
            <span className="w-4 text-caption text-ink-muted tabular-nums">{i + 1}</span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-baseline gap-2">
                <span className="min-w-0 flex-1 truncate text-body font-medium">{displayValue(item.id)}</span>
                <span className="text-body tabular-nums">{measure.figure(item.value, lead)}</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="min-w-0 flex-1 truncate text-caption text-ink-muted">{item.detail ? displayValue(item.detail) : ""}</span>
                <span className="text-caption text-ink-muted tabular-nums">{formatPercent(item.share, { minimumFractionDigits: 1 })}</span>
              </div>
              <ShareBar value={lead ? item.value / lead : 0} />
            </div>
          </li>
        ))}
      </ol>
    </FloatingPanel>
  )
}
