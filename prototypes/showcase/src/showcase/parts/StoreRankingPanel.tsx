import { formatPercent, t } from "@/i18n"

import { displayValue, moneyFigure } from "../format"
import { FloatingPanel } from "../stage/FloatingPanel"
import { useShowcase } from "../state"
import { ShareBar } from "./internal"
import { PanelMessage } from "./PanelMessage"

/** Top 8 stores. Bars are relative to the leading store; the text gives the share of the total. */
export function StoreRankingPanel() {
  const { model, filter, status } = useShowcase()
  if (!model) return <PanelMessage title={t.showcase.rankingTitle} status={status} />
  const items = model.ranking(filter)
  const lead = items[0]?.sales ?? 0
  return (
    <FloatingPanel title={t.showcase.rankingTitle}>
      <ol className="flex flex-col">
        {items.map((item, i) => (
          <li key={item.store} className="flex h-14 items-center gap-3">
            <span className="w-4 text-caption text-ink-muted tabular-nums">{i + 1}</span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-baseline gap-2">
                <span className="min-w-0 flex-1 truncate text-body font-medium">{item.store}</span>
                <span className="text-body tabular-nums">{moneyFigure(item.sales)}</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="min-w-0 flex-1 truncate text-caption text-ink-muted">{displayValue(item.country)}</span>
                <span className="text-caption text-ink-muted tabular-nums">{formatPercent(item.share, { minimumFractionDigits: 1 })}</span>
              </div>
              <ShareBar value={lead ? item.sales / lead : 0} />
            </div>
          </li>
        ))}
      </ol>
    </FloatingPanel>
  )
}
