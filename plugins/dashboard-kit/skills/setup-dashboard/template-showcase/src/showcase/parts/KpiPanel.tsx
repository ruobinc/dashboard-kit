import { t } from "@/i18n"

import { kpiValue } from "../data/model"
import { formatKpi, measure, withPeriod } from "../format"
import { recipe } from "../recipe"
import { FloatingPanel } from "../stage/FloatingPanel"
import { useShowcase } from "../state"
import { Delta } from "./internal"
import { PanelMessage } from "./PanelMessage"
import { useRoll } from "./useRoll"

/**
 * The measure's total and change, then the recipe's KPIs. In the timeline layout they run up
 * to the scrubber's "up to" step, against the previous period up to the same step, with the
 * Compare panel's adjustments (a thing left out, the What-if lift), marked "Adjusted".
 */
export function KpiPanel() {
  const { model, filter, status, timeline, span, adjust } = useShowcase()
  if (!model) return <PanelMessage title={t.showcase.measureTitle} status={status} />
  const { current, previous } = timeline ? timeline.kpis(span.to, adjust) : model.kpis(filter)
  const field = recipe.data.measure.field
  // The numbers are not the data as it is while a thing is left out or an assumption is on.
  const adjusted = timeline != null && (adjust.without != null || adjust.lift != null)
  return (
    <FloatingPanel
      title={t.showcase.measureTitle}
      action={adjusted ? <span className="rounded-full bg-accent px-2 text-caption font-medium text-on-accent">{t.showcaseKit.adjusted}</span> : undefined}
    >
      <div className="flex flex-col gap-1">
        <p className="look-figure text-figure tabular-nums">
          <Rolled value={current[field] ?? 0} format={(v) => measure.full(v ?? 0)} />
        </p>
        <p className="flex items-baseline gap-2">
          <Delta current={current[field] ?? 0} previous={previous[field] ?? 0} good={recipe.data.measure.good} />
          <span className="text-caption text-ink-muted">{timeline ? t.showcaseKit.paceNote : withPeriod(t.showcase.deltaNote)}</span>
        </p>
      </div>
      {recipe.kpis.length > 0 && (
        <dl className="mt-1 flex flex-col gap-2 border-t border-panel-border pt-3">
          {recipe.kpis.map((k) => {
            const now = kpiValue(k, current)
            return (
              <div key={k.id} className="flex items-baseline gap-2">
                <dt className="min-w-0 flex-1 truncate text-body text-ink-muted">{t.showcase.kpis[k.id]}</dt>
                <dd className="text-body font-medium tabular-nums">
                  <Rolled value={now} format={(v) => formatKpi(v, k)} />
                </dd>
                <dd className="min-w-16 text-right">
                  <Delta current={now} previous={kpiValue(k, previous)} good={k.good} points={k.format === "percent"} />
                </dd>
              </div>
            )
          })}
        </dl>
      )}
    </FloatingPanel>
  )
}

/** A KPI figure that rolls to its new value on a data update (useRoll). */
function Rolled({ value, format }: { value: number | null; format: (v: number | null) => string }) {
  return <>{format(useRoll(value))}</>
}
