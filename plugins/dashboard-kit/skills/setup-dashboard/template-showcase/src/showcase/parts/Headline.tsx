import { t } from "@/i18n"

import { kpiValue } from "../data/model"
import { formatKpi, measure, withPeriod } from "../format"
import { recipe } from "../recipe"
import { useShowcase } from "../state"
import { Delta } from "./internal"
import { useRoll } from "./useRoll"

/** The wide layouts' headline: title, the measure's total and change, and one row with the KPIs and the period. */
export function Headline() {
  const { model, filter, status, particles, mosaic, split, drop, magnets } = useShowcase()
  const { current, previous } = model ? model.kpis(filter) : { current: {}, previous: {} }
  const bodies = drop ?? magnets
  const field = recipe.data.measure.field
  const total = useRoll(model ? (current[field] ?? 0) : null)
  return (
    <div className="flex flex-col">
      <h1 className="look-heading text-title font-semibold">{t.showcase.title}</h1>
      {model ? (
        <>
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="look-figure text-hero tabular-nums">{measure.full(total ?? 0)}</span>
            <span className="flex items-baseline gap-2">
              <Delta current={current[field] ?? 0} previous={previous[field] ?? 0} good={recipe.data.measure.good} />
              <span className="text-caption text-ink-muted">{withPeriod(t.showcase.deltaNote)}</span>
            </span>
          </p>
          <dl className="flex flex-wrap gap-x-5 text-body">
            {recipe.kpis.map((k) => {
              const now = kpiValue(k, current)
              return (
                <div key={k.id} className="flex items-baseline gap-1.5 short:hidden max-md:hidden">
                  <dt className="text-ink-muted">{t.showcase.kpis[k.id]}</dt>
                  <dd className="font-medium tabular-nums">{formatKpi(now, k)}</dd>
                  <dd>
                    <Delta current={now} previous={kpiValue(k, previous)} good={k.good} />
                  </dd>
                </div>
              )
            })}
            {(mosaic || split || drop || magnets) && (
              <div className="text-ink-muted">
                <dt className="sr-only">{t.showcaseKit.howToRead}</dt>
                <dd>{bodies ? `${drop ? t.showcaseKit.dropKey : t.showcaseKit.magnetKey}${bodies.colors === "feature" ? ` · ${t.showcaseKit.dropColor}` : ""}` : split ? t.showcaseKit.splitKey : t.showcaseKit.mosaicKey}</dd>
              </div>
            )}
            {particles && (
              <div className="flex items-baseline text-ink-muted">
                <dt className="sr-only">{t.showcaseKit.dotLabel}</dt>
                <dd className="tabular-nums">{t.showcaseKit.dotUnit.replace("{value}", measure.short(particles.unit))}</dd>
              </div>
            )}
          </dl>
        </>
      ) : (
        <p className="text-body text-ink-muted">{t.showcase[status === "ready" ? "empty" : status]}</p>
      )}
    </div>
  )
}
