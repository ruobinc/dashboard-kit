import { t } from "@/i18n"

import { averageTicket, unitsPerSale } from "../data/model"
import { count, decimal, money, moneyExact } from "../format"
import { FloatingPanel } from "../stage/FloatingPanel"
import { useShowcase } from "../state"
import { Delta } from "./internal"
import { PanelMessage } from "./PanelMessage"

export function KpiPanel() {
  const { model, filter, status } = useShowcase()
  if (!model) return <PanelMessage title={t.showcase.kpiTitle} status={status} />
  const { current, previous } = model.kpis(filter)
  const rows = [
    { label: t.showcase.transactions, value: count(current.transactions), now: current.transactions, before: previous.transactions },
    { label: t.showcase.averageTicket, value: fmt(averageTicket(current), moneyExact), now: averageTicket(current), before: averageTicket(previous) },
    { label: t.showcase.unitsPerSale, value: fmt(unitsPerSale(current), decimal), now: unitsPerSale(current), before: unitsPerSale(previous) },
  ]
  return (
    <FloatingPanel title={t.showcase.kpiTitle}>
      <div className="flex flex-col gap-1">
        <p className="text-figure font-semibold tabular-nums">{money(current.sales)}</p>
        <p className="flex items-baseline gap-2">
          <Delta current={current.sales} previous={previous.sales} />
          <span className="text-caption text-ink-muted">{t.showcase.kpiDeltaNote}</span>
        </p>
      </div>
      <dl className="mt-1 flex flex-col gap-2 border-t border-panel-border pt-3">
        {rows.map((r) => (
          <div key={r.label} className="flex items-baseline gap-2">
            <dt className="min-w-0 flex-1 truncate text-body text-ink-muted">{r.label}</dt>
            <dd className="text-body font-medium tabular-nums">{r.value}</dd>
            <dd className="w-16 text-right">
              <Delta current={r.now} previous={r.before} />
            </dd>
          </div>
        ))}
      </dl>
    </FloatingPanel>
  )
}

function fmt(value: number | null, format: (v: number) => string) {
  return value == null ? "–" : format(value)
}
