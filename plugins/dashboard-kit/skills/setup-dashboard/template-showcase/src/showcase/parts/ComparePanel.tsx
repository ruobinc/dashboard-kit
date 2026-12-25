import { Slider } from "@base-ui/react/slider"
import { X } from "lucide-react"

import { formatPercent, t } from "@/i18n"

import { displayValue, measure, seriesName } from "../format"
import { SERIES_BG } from "../looks"
import { recipe } from "../recipe"
import { FloatingPanel } from "../stage/FloatingPanel"
import { useShowcase } from "../state"
import { Delta } from "./internal"
import { PanelMessage } from "./PanelMessage"

/**
 * The timeline's Compare panel (stop J): the goal (only when the recipe has one), leaving one
 * thing out of every sum, and the What-if slider (only when the recipe declares `whatIf`).
 * All of it is kit arithmetic in timeline.ts; the panel only sets the lenses.
 */
export function ComparePanel() {
  const { model, status, timeline } = useShowcase()
  if (!model || !timeline) return <PanelMessage title={t.showcaseKit.compareTitle} status={status} />
  return (
    <FloatingPanel title={t.showcaseKit.compareTitle}>
      <div className="flex flex-col gap-3">
        {recipe.data.goal && <GoalRow />}
        <WithoutRow />
        {recipe.whatIf && <WhatIfRow />}
      </div>
    </FloatingPanel>
  )
}

/**
 * The measure against the goal up to "up to". A goal column is summed like the measure (exact
 * under every tab, series and lens); a goal total the user gave covers the whole current period
 * of all tabs and series, so it shows only then, spread evenly over the steps ("Goal pace").
 */
function GoalRow() {
  const { timeline, span, adjust, filter, model } = useShowcase()
  const goal = recipe.data.goal
  if (!timeline || !model || !goal) return null
  const field = recipe.data.measure.field
  const { current } = timeline.kpis(span.to, adjust)
  const now = current[field] ?? 0
  let target: number | null
  if ("field" in goal) target = current[goal.field] ?? 0
  else {
    const everything = filter.value == null && filter.series.size === model.series.length
    target = everything && adjust.without == null ? (goal.total * (span.to + 1)) / timeline.steps.length : null
    // Say why the goal is hidden: a tab or series narrowing the screen first (bringing a thing
    // back would not show it then), else the thing left out.
    if (target === null)
      return (
        <p className="text-caption text-ink-muted">
          {everything && adjust.without != null ? t.showcaseKit.goalWithout.replace("{name}", displayValue(adjust.without)) : t.showcaseKit.goalAllOnly}
        </p>
      )
  }
  return (
    <div className="flex items-baseline gap-2">
      <span className="min-w-0 flex-1 truncate text-body text-ink-muted">{"field" in goal ? t.showcaseKit.goalToDate : t.showcaseKit.goalPace}</span>
      {/* Three figures from a million ("¥180M", "¥1.80億"), so the label keeps its room. */}
      <span className="shrink-0 text-body font-medium tabular-nums">{measure.short(target)}</span>
      <span className="min-w-16 text-right">
        <Delta current={now} previous={target} good={recipe.data.measure.good} />
      </span>
    </div>
  )
}

/** Leave the selected thing out of every sum, rank and KPI; the chip brings it back. */
function WithoutRow() {
  // The chip shows the thing left out only while it is under the current tab (ShowcaseApp).
  const { adjust, setWithout, selection } = useShowcase()
  const without = adjust.without ?? null
  const chip = "flex h-8 w-full cursor-pointer items-center gap-2 rounded-control border px-3 text-left text-body outline-none focus-visible:ring-2 focus-visible:ring-accent"
  if (without != null) {
    const name = displayValue(without)
    return (
      <button type="button" aria-label={t.showcaseKit.withoutLabel.replace("{name}", name)} onClick={() => setWithout(null)} className={`${chip} border-accent bg-accent/10`}>
        <span className="min-w-0 flex-1 truncate font-medium">{t.showcaseKit.without.replace("{name}", name)}</span>
        <X aria-hidden="true" className="size-4 shrink-0" />
      </button>
    )
  }
  if (selection?.kind !== "thing") return <p className="text-caption text-ink-muted">{t.showcaseKit.leaveOutHint}</p>
  return (
    <button type="button" onClick={() => setWithout(selection.id)} className={`${chip} border-panel-border`}>
      <span className="min-w-0 flex-1 truncate">{t.showcaseKit.leaveOut.replace("{name}", displayValue(selection.id))}</span>
    </button>
  )
}

/** The What-if lift: one series' change this period, −50% to +50% in steps of 5. */
const LIFT_RANGE = 50
const LIFT_STEP = 5

function WhatIfRow() {
  const { model, lift, setLift } = useShowcase()
  if (!model) return null
  const series = lift?.series ?? model.series[0]
  const i = Math.max(0, model.series.indexOf(series))
  const pct = Math.round((lift?.by ?? 0) * 100)
  const name = seriesName(series)
  const next = () => setLift({ series: model.series[(i + 1) % model.series.length], by: lift?.by ?? 0 })
  return (
    <div className="flex flex-col gap-1">
      <div className="flex h-7 items-center gap-2">
        <span className="shrink-0 text-body text-ink-muted">{t.showcaseKit.whatIf}</span>
        <button
          type="button"
          onClick={next}
          title={t.showcaseKit.whatIfSeries}
          aria-label={`${t.showcaseKit.whatIfSeries}: ${name}`}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 rounded-control px-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${SERIES_BG[i]}`} />
          <span className="min-w-0 truncate text-body font-medium">{name}</span>
        </button>
        {/* The figure is also the reset: one click back to the data as it is. */}
        <button
          type="button"
          disabled={pct === 0}
          onClick={() => setLift({ series, by: 0 })}
          aria-label={pct === 0 ? undefined : t.showcaseKit.whatIfReset}
          title={pct === 0 ? undefined : t.showcaseKit.whatIfReset}
          className="flex h-6 shrink-0 cursor-pointer items-center rounded-full px-1.5 text-body font-medium tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-accent enabled:underline enabled:decoration-dotted enabled:underline-offset-4 enabled:hover:bg-grid disabled:cursor-default"
        >
          {formatPercent(pct / 100, { signDisplay: "exceptZero" })}
        </button>
      </div>
      <Slider.Root
        aria-label={t.showcaseKit.whatIfLabel.replace("{series}", name)}
        min={-LIFT_RANGE}
        max={LIFT_RANGE}
        step={LIFT_STEP}
        value={pct}
        onValueChange={(value) => setLift({ series, by: (value as number) / 100 })}
      >
        <Slider.Control className="flex h-6 w-full cursor-pointer touch-none items-center">
          <Slider.Track className="relative h-1.5 w-full rounded-full bg-grid">
            <Slider.Thumb
              getAriaValueText={(_, v) => formatPercent(v / 100, { signDisplay: "exceptZero" })}
              className="size-4 rounded-full bg-accent outline-none has-focus-visible:ring-2 has-focus-visible:ring-accent has-focus-visible:ring-offset-2"
            />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
    </div>
  )
}
