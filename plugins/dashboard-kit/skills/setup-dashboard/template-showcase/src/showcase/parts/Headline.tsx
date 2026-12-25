import { t } from "@/i18n"

import { kpiValue, sum } from "../data/model"
import { formatKpi, measure, withPeriod } from "../format"
import { playPeriod } from "../plays"
import { recipe } from "../recipe"
import { useShowcase } from "../state"
import { Delta } from "./internal"
import { More } from "../stage/More"
import { useRoll } from "./useRoll"

/** The wide layouts' headline: title, the measure's total and change, and one row with the KPIs and the period. */
export function Headline() {
  const { model, filter, status, particles, mosaic, split, drop, magnets, guess, play, saying, scene } = useShowcase()
  const { current, previous } = model ? model.kpis(filter) : { current: {}, previous: {} }
  const bodies = drop ?? magnets
  // Things that sold only in the period before have no body, but the headline's change counts them.
  const gone = bodies?.gone ? [t.showcaseKit.thingsGone.replace("{count}", String(bodies.gone))] : []
  // How to read the picture stays in the line; what the hand can do opens on touch.
  const k = t.showcaseKit
  const key = (guess ? k.guessKey : drop ? k.dropKey : magnets ? k.magnetKey : split ? k.splitKey : k.mosaicKey).split(/\s*[·・]\s*/)
  const seen = bodies ? 1 : 2
  const rest = [...key.slice(seen), ...gone]
  const field = recipe.data.measure.field
  // The guess layout: the total would give the answer away, so it stands at the shown part until the real line has run.
  const early = guess && !guess.open ? sum(guess.data.scenes[scene].values.slice(0, guess.data.known)) : null
  const total = useRoll(model ? (early ?? current[field] ?? 0) : null)
  if (model && play)
    return (
      <div className="flex flex-col">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h1 className="look-heading text-title font-semibold">{t.showcase.title}</h1>
          <p className="text-caption text-ink-muted">{playPeriod(play, scene)}</p>
        </div>
        <div aria-live="polite" className="portrait:min-h-40">
          <p className="min-h-5 text-body font-medium">{saying?.lead}</p>
          <p className="look-figure text-hero text-balance tabular-nums">{saying?.value ?? "\u00a0"}</p>
          <p className="relative min-h-5 max-w-3xl text-body text-pretty text-ink-muted portrait:min-h-10 short:text-caption">
            {saying?.note}
            {saying?.more && <More lines={saying.more} />}
          </p>
        </div>
      </div>
    )
  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h1 className="look-heading text-title font-semibold">{t.showcase.title}</h1>
        <p className="text-caption text-ink-muted">{t.showcase.measureTitle}</p>
      </div>
      {model ? (
        <>
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="look-figure text-hero tabular-nums">{measure.full(total ?? 0)}</span>
            <span className="flex items-baseline gap-2">
              {early === null && <Delta current={current[field] ?? 0} previous={previous[field] ?? 0} good={recipe.data.measure.good} />}
              <span className="text-caption text-ink-muted">
                {early === null ? withPeriod(t.showcase.deltaNote) : t.showcaseKit[guess?.data.unit === "month" ? "guessFirstMonths" : "guessFirstDays"].replace("{count}", String(guess?.data.known))}
              </span>
            </span>
          </p>
          <dl className="relative flex flex-wrap gap-x-5 text-body">
            {(early === null ? recipe.kpis : []).map((k) => {
              const now = kpiValue(k, current)
              return (
                <div key={k.id} className="flex items-baseline gap-1.5 short:hidden max-md:hidden">
                  <dt className="text-ink-muted">{t.showcase.kpis[k.id]}</dt>
                  <dd className="font-medium tabular-nums">{formatKpi(now, k)}</dd>
                  <dd>
                    <Delta current={now} previous={kpiValue(k, previous)} good={k.good} points={k.format === "percent"} />
                  </dd>
                </div>
              )
            })}
            {(mosaic || split || drop || magnets || guess) && (
              <div className="text-ink-muted">
                <dt className="sr-only">{t.showcaseKit.howToRead}</dt>
                <dd>
                  {[...key.slice(0, seen), ...(bodies?.colors === "feature" ? [t.showcaseKit.dropColor] : [])].join(" · ")}
                  {rest.length > 0 && <More lines={rest} />}
                </dd>
              </div>
            )}
            {particles && (
              <div className="flex items-baseline text-ink-muted">
                <dt className="sr-only">{t.showcaseKit.dotLabel}</dt>
                <dd className="tabular-nums"><span aria-hidden="true" className="pr-5 short:hidden max-md:hidden">|</span>
                  {t.showcaseKit.dotUnit.replace("{value}", measure.short(particles.unit))}</dd>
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
