import { CartesianGrid, Line, LineChart, ReferenceDot, ReferenceLine, XAxis, YAxis } from "recharts"

import { Delta } from "@/components/delta"
import { SYNC_ID } from "@/components/sparkline"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { formatCurrency, formatCurrencyAxis, formatDate, formatNumber, formatPercent, t } from "@/i18n"
import { fitAxis } from "@/lib/chart-axis"
import { computeKpis, type DailyData, type RegionTotals } from "@/lib/data/dashboard"
import { chartEvents } from "@/lib/data/events"
import type { MetricKind } from "@/lib/data/types"
import { regionLabel } from "@/lib/labels"

import { dailyByRegion, dailyTotals, hourlyOrders, regionRevenue, weekday, weekdayLongNames, weekdayNames } from "./data"
import { m } from "./messages"
import { SampleCard } from "./parts"
import { useYLabelAxis } from "./use-y-label-axis"

const shortDate = (d: string) => formatDate(d, { month: "short", day: "numeric" })

function formatKpi(kind: MetricKind, v: number) {
  if (kind === "currency") return formatCurrency(v, { maximumFractionDigits: Math.abs(v) >= 1000 ? 0 : 2 })
  if (kind === "ratio") return formatPercent(v, { minimumFractionDigits: 1 })
  return formatNumber(v)
}

// Bullet ---------------------------------------------------------------------
// One metric against its target: the bar is this period, the band behind it
// the previous period, the tick the target. Plain HTML: no chart library needed.

/** Targets for the sample. In a real dashboard they come from the data or the spec. */
const TARGETS: Partial<Record<string, number>> = {
  revenue: 1_250_000,
  orders: 20_000,
  averageOrderValue: 65,
}

export function BulletSample({ kpis }: { kpis: RegionTotals[] }) {
  const rows = computeKpis(kpis, null)
    .filter((k) => TARGETS[k.id] != null && k.value != null)
    .map((k) => ({ ...k, value: k.value!, target: TARGETS[k.id]! }))
  const met = rows.filter((r) => (r.goodDirection === "up" ? r.value >= r.target : r.value <= r.target)).length
  return (
    <SampleCard kind={m.kinds.bullet} title={m.bullet.headline(met, rows.length)} description={m.bullet.description}>
      <div className="flex flex-col gap-5">
        {rows.map((r) => {
          const scale = Math.max(r.value, r.previous ?? 0, r.target) * 1.15
          const pct = (v: number) => `${(v / scale) * 100}%`
          return (
            <div key={r.id} className="flex flex-col gap-2">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                <span className="text-muted-foreground">{t.kpi[r.id as keyof typeof t.kpi] as string}</span>
                <span className="flex items-baseline gap-2 tabular-nums">
                  <span className="font-medium">{formatKpi(r.kind, r.value)}</span>
                  {/* Neutral: whether it is on target shows as the bar against the tick. */}
                  <span className="text-xs text-muted-foreground">
                    {m.bullet.target(formatKpi(r.kind, r.target))}
                  </span>
                </span>
              </div>
              <div className="relative h-4 rounded-sm bg-muted" aria-hidden>
                {r.previous != null && (
                  <div className="absolute inset-y-0 left-0 rounded-sm bg-chart-muted/30" style={{ width: pct(r.previous) }} />
                )}
                <div className="absolute inset-y-1 left-0 rounded-xs bg-chart-1" style={{ width: pct(r.value) }} />
                <div className="absolute -inset-y-0.5 w-0.5 rounded-full bg-foreground" style={{ left: pct(r.target) }} />
              </div>
            </div>
          )
        })}
      </div>
    </SampleCard>
  )
}

// Small multiples ------------------------------------------------------------
// One small chart per region instead of six colors in one chart. Every panel
// shares one y range, so heights compare across panels. Hover syncs dates.

export function MultiplesSample({ data }: { data: DailyData }) {
  const series = dailyByRegion(data)
  const totals = regionRevenue(data)
  const axis = fitAxis([...series.values()].flatMap((s) => s.map((d) => d.value)), 3)
  const ranked = totals.filter((r) => r.change != null).sort((a, b) => b.change! - a.change!)
  const best = ranked[0]
  const worst = ranked[ranked.length - 1]
  const signed = (v: number) => (v >= 0 ? "+" : "\u2212") + formatPercent(Math.abs(v))
  const config = { value: { label: t.table.revenue, color: "var(--chart-1)" } } satisfies ChartConfig
  return (
    <SampleCard
      kind={m.kinds.multiples}
      title={m.multiples.headline(
        regionLabel(best.region),
        signed(best.change!),
        regionLabel(worst.region),
        signed(worst.change!)
      )}
      description={m.multiples.description(
        `${formatCurrencyAxis(axis.domain[0])}–${formatCurrencyAxis(axis.domain[1])}`
      )}
    >
      <div className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-3">
        {totals.map((r) => (
          <div key={r.region} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="font-medium">{regionLabel(r.region)}</span>
              {r.change != null && <Delta value={r.change} className="text-xs" />}
            </div>
            <span className="text-xs text-muted-foreground tabular-nums">
              {formatCurrency(r.revenue, { maximumFractionDigits: 0 })}
            </span>
            <ChartContainer config={config} className="aspect-auto h-20 w-full">
              <LineChart data={series.get(r.region)} margin={{ top: 4, right: 2, bottom: 4, left: 2 }} syncId={SYNC_ID} syncMethod="value">
                {/* The shared gridlines make the common scale visible. */}
                <CartesianGrid vertical={false} />
                <XAxis dataKey="date" hide />
                <YAxis hide domain={axis.domain} ticks={axis.ticks} />
                <ChartTooltip
                  cursor={{ stroke: "var(--border)" }}
                  isAnimationActive={false}
                  content={
                    <ChartTooltipContent
                      hideIndicator
                      labelFormatter={(v) => shortDate(String(v))}
                      valueFormatter={(v) => formatCurrency(v, { maximumFractionDigits: 0 })}
                    />
                  }
                />
                <Line
                  dataKey="value"
                  type="monotone"
                  stroke="var(--color-value)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 3, strokeWidth: 0 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ChartContainer>
          </div>
        ))}
      </div>
    </SampleCard>
  )
}

// Heatmap: weekday × hour ------------------------------------------------------
// One hue (chart-1) mixed into the card color: more is darker in light mode,
// brighter in dark mode. No new color tokens.

const heat = (share: number) =>
  `color-mix(in oklab, var(--chart-1) ${Math.round(8 + share * 92)}%, var(--card))`

export function HeatmapSample({ className }: { className?: string }) {
  const grid = hourlyOrders()
  const max = Math.max(...grid.flat())
  const hourLabel = (h: number) => `${String(h).padStart(2, "0")}:00`
  return (
    <SampleCard kind={m.kinds.heatmap} title={m.heatmap.headline} description={m.heatmap.description} className={className}>
      <div className="flex flex-col gap-1 overflow-x-auto">
        <div className="grid min-w-[30rem] grid-cols-[2.5rem_repeat(24,minmax(0,1fr))] gap-0.5">
          {grid.map((hours, day) => [
            <span key={`l${day}`} className="pr-2 text-xs leading-6 text-muted-foreground">
              {weekdayNames[day]}
            </span>,
            ...hours.map((v, hour) => (
              <span
                key={`${day}-${hour}`}
                role="img"
                aria-label={m.heatmap.cell(weekdayNames[day], hourLabel(hour), formatNumber(v))}
                title={m.heatmap.cell(weekdayNames[day], hourLabel(hour), formatNumber(v))}
                className="h-6 rounded-[3px]"
                style={{ background: heat(v / max) }}
              />
            )),
          ])}
          <span />
          {Array.from({ length: 24 }, (_, h) => (
            <span key={`h${h}`} className="text-xs text-muted-foreground tabular-nums">
              {h % 3 === 0 ? h : ""}
            </span>
          ))}
        </div>
        <Scale />
      </div>
    </SampleCard>
  )
}

function Scale() {
  return (
    <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground" aria-hidden>
      {m.heatmap.low}
      {[0, 0.25, 0.5, 0.75, 1].map((s) => (
        <span key={s} className="size-3 rounded-[3px]" style={{ background: heat(s) }} />
      ))}
      {m.heatmap.high}
    </div>
  )
}

// Calendar heatmap -------------------------------------------------------------
// Days as squares: columns are weeks, rows are days of the week.

export function CalendarSample({ data }: { data: DailyData }) {
  const days = dailyTotals(data, "revenue", data.periods.previous.from, data.periods.current.to)
  const min = Math.min(...days.map((d) => d.value))
  const max = Math.max(...days.map((d) => d.value))
  // Average by weekday for the headline.
  const sums = Array(7).fill(0)
  const counts = Array(7).fill(0)
  for (const d of days) {
    sums[weekday(d.date)] += d.value
    counts[weekday(d.date)] += 1
  }
  const best = sums.map((s, i) => s / (counts[i] || 1)).reduce((bi, v, i, arr) => (v > arr[bi] ? i : bi), 0)
  // Pad the start so the first column begins on a Monday.
  const lead = weekday(days[0].date)
  const cells: ({ date: string; value: number } | null)[] = [...Array(lead).fill(null), ...days]
  const weeks = Math.ceil(cells.length / 7)
  return (
    <SampleCard kind={m.kinds.calendar} title={m.calendar.headline(weekdayLongNames[best])} description={m.calendar.description}>
      <div className="flex gap-2">
        <div className="grid grid-rows-7 gap-1 text-xs leading-4 text-muted-foreground md:leading-5">
          {weekdayNames.map((name, i) => (
            <span key={name}>{i % 2 === 0 ? name : ""}</span>
          ))}
        </div>
        <div className="grid grid-flow-col grid-rows-7 gap-1" style={{ gridTemplateColumns: `repeat(${weeks}, auto)` }}>
          {cells.map((cell, i) =>
            cell ? (
              <span
                key={cell.date}
                role="img"
                aria-label={`${formatDate(cell.date)}: ${formatCurrency(cell.value, { maximumFractionDigits: 0 })}`}
                title={`${formatDate(cell.date)}: ${formatCurrency(cell.value, { maximumFractionDigits: 0 })}`}
                className="size-4 rounded-[3px] md:size-5"
                style={{ background: heat((cell.value - min) / (max - min || 1)) }}
              />
            ) : (
              <span key={`pad${i}`} className="size-4 md:size-5" />
            )
          )}
        </div>
      </div>
      <div className="mt-1 flex items-center justify-between gap-4">
        <span className="text-xs text-muted-foreground tabular-nums">
          {shortDate(days[0].date)} – {shortDate(days[days.length - 1].date)}
        </span>
        <Scale />
      </div>
    </SampleCard>
  )
}

// Line with a target -----------------------------------------------------------
// Annotations: the target as a labelled dashed line, the high and low days,
// and a dated event.

const TARGET = 650

export function TargetLineSample({ data }: { data: DailyData }) {
  const { from, to } = data.periods.current
  const rows = dailyTotals(data, "orders", from, to)
  const above = rows.filter((r) => r.value > TARGET).length
  const axis = fitAxis([...rows.map((r) => r.value), TARGET], 5)
  const yAxis = useYLabelAxis(axis.ticks, axis.domain, (v) => formatNumber(v))
  const high = rows.reduce((a, b) => (b.value > a.value ? b : a))
  const low = rows.reduce((a, b) => (b.value < a.value ? b : a))
  const anchor = (date: string) => {
    const i = rows.findIndex((r) => r.date === date)
    return i < 4 ? "start" : i > rows.length - 5 ? "end" : "middle"
  }
  const events = chartEvents.filter((e) => e.date >= from && e.date <= to)
  const config = { value: { label: t.table.orders, color: "var(--chart-1)" } } satisfies ChartConfig
  const ticks = rows.filter((_, i) => i % 7 === 3).map((r) => r.date)
  return (
    <SampleCard kind={m.kinds.target} title={m.target.headline(above, rows.length)} description={m.target.description}>
      <ChartContainer config={config} className="aspect-auto h-64 w-full">
        {/* Right margin: the target label sits outside the plot, clear of the line. */}
        <LineChart data={rows} margin={{ top: 24, right: 72, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="date"
            ticks={ticks}
            interval={0}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            tickFormatter={(v) => shortDate(String(v))}
            className="tabular-nums"
          />
          <YAxis {...yAxis} />
          <ChartTooltip
            cursor={{ stroke: "var(--border)" }}
            isAnimationActive={false}
            content={
              <ChartTooltipContent
                labelFormatter={(v) => formatDate(String(v))}
                valueFormatter={(v) => formatNumber(v)}
              />
            }
          />
          <ReferenceLine
            y={TARGET}
            stroke="var(--foreground)"
            strokeDasharray="4 3"
            label={{
              value: m.bullet.target(formatNumber(TARGET)),
              position: "right",
              offset: 8,
              className: "fill-foreground text-xs font-medium",
            }}
          />
          {events.map((e) => (
            <ReferenceLine
              key={e.date}
              x={e.date}
              stroke="var(--muted-foreground)"
              strokeDasharray="2 3"
              label={{
                value: t.annotation.events[e.label],
                position: "insideTopLeft",
                offset: 6,
                className: "fill-muted-foreground text-xs",
              }}
            />
          ))}
          <Line
            dataKey="value"
            type="monotone"
            stroke="var(--color-value)"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
          {[
            { point: high, label: t.annotation.high, dy: -10 },
            { point: low, label: t.annotation.low, dy: 18 },
          ].map(({ point, label, dy }) => (
            <ReferenceDot
              key={label}
              x={point.date}
              y={point.value}
              r={3.5}
              fill="var(--color-value)"
              stroke="var(--card)"
              strokeWidth={2}
              label={(props: { viewBox?: { x?: number; y?: number } }) => (
                <text
                  x={props.viewBox?.x ?? 0}
                  y={(props.viewBox?.y ?? 0) + dy}
                  textAnchor={anchor(point.date)}
                  className="fill-foreground text-xs font-medium tabular-nums"
                >
                  {`${label} ${formatNumber(point.value)}`}
                </text>
              )}
            />
          ))}
        </LineChart>
      </ChartContainer>
    </SampleCard>
  )
}

