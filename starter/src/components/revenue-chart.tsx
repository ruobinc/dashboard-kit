import * as React from "react"
import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts"

import { LoadingRegion, StateMessage } from "@/components/data-state"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { ChartAnnotations } from "@/components/chart-annotations"
import { SYNC_ID } from "@/components/sparkline"
import { Skeleton } from "@/components/ui/skeleton"
import { useIsMobile } from "@/hooks/use-mobile"
import { formatCurrency, formatCurrencyAxis, formatDate, t } from "@/i18n"
import {
  computeRevenueSeries,
  leadingRegions,
  type DailyData,
  type DailyPoint,
  type RegionRow,
} from "@/lib/data/dashboard"
import { chartEvents } from "@/lib/data/events"
import type { DataState } from "@/lib/data/types"
import { headlineParts, regionLabel } from "@/lib/labels"
import { FEEDBACK_MS, useMotion } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { fitAxis, LABEL_GAP, measureLabels, useFontsReady } from "@/lib/chart-axis"

// One emphasized series (chart-1); the comparison is gray (chart-muted).
const chartConfig = {
  current: { label: t.chart.current, color: "var(--chart-1)" },
  previous: { label: t.chart.previous, color: "var(--chart-muted)" },
} satisfies ChartConfig

const shortDate = (value: string) => formatDate(value, { month: "short", day: "numeric" })

/** One tick every 7 days, the same in every language. Offset keeps labels off the edges. */
const TICK_EVERY_DAYS = 7
const TICK_OFFSET = 3

/** Plot height, shared by the chart and its loading/empty/error states. */
const PLOT_HEIGHT = "h-72"

const sum = (values: (number | null)[]) => values.reduce<number>((a, v) => a + (v ?? 0), 0)

/** "Revenue is up 6.1% on the previous 30 days, led by North". Null when there is no baseline. */
function headline(series: DailyPoint[], regions: DataState<RegionRow[]>, region: string | null) {
  const leaders =
    region === null && regions.status === "ready" ? leadingRegions(regions.data) : []
  const parts = headlineParts(
    sum(series.map((d) => d.current)),
    sum(series.map((d) => d.previous)),
    region === null ? null : regionLabel(region),
    leaders.map((r) => regionLabel(r.region))
  )
  return parts ? t.chart.headline(parts) : t.chart.title
}

/**
 * Daily revenue with the previous period for comparison. `region` narrows it
 * to one region (null = all); the title states the conclusion.
 */
export function RevenueChart({
  state,
  regions,
  region,
}: {
  state: DataState<DailyData>
  regions: DataState<RegionRow[]>
  region: string | null
}) {
  const series = state.status === "ready" ? computeRevenueSeries(state.data, region) : null
  const id = React.useId()
  return (
    <Card className="shadow-xs">
      <CardHeader>
        <CardTitle id={`${id}-title`}>{series ? headline(series, regions, region) : t.chart.title}</CardTitle>
        <CardDescription id={`${id}-description`}>{t.chart.description}</CardDescription>
      </CardHeader>
      <CardContent>
        {series ? (
          <RevenueLineChart data={series} labelledBy={`${id}-title`} describedBy={`${id}-description`} />
        ) : state.status === "loading" ? (
          <LoadingRegion>
            <Skeleton className={PLOT_HEIGHT} />
          </LoadingRegion>
        ) : state.status === "unavailable" ? (
          // The page shows the error at the top; keep the frame so nothing jumps.
          <div className={PLOT_HEIGHT} />
        ) : (
          <StateMessage status={state.status === "ready" ? "empty" : state.status} className={PLOT_HEIGHT} />
        )}
      </CardContent>
    </Card>
  )
}

type Mark = { point: DailyPoint & { current: number }; index: number }

/** Highest and lowest day of the current period, for annotations. */
function extremes(data: DailyPoint[]): { high: Mark; low: Mark } | null {
  const days = data
    .map((point, index) => ({ point, index }))
    .filter((d): d is Mark => d.point.current != null)
  if (days.length < 2) return null
  const high = days.reduce((a, b) => (b.point.current > a.point.current ? b : a))
  const low = days.reduce((a, b) => (b.point.current < a.point.current ? b : a))
  return { high, low }
}

type Series = "current" | "previous"

function RevenueLineChart({
  data,
  labelledBy,
  describedBy,
}: {
  data: DailyPoint[]
  /** Ids of the card title (the conclusion) and description, which name the chart for screen readers. */
  labelledBy: string
  describedBy: string
}) {
  const isMobile = useIsMobile()
  const { demo } = useMotion()
  // Demo mode: hovering a legend item dims the other series.
  const [focus, setFocus] = React.useState<Series | null>(null)
  const dim = (series: Series) => (demo && focus !== null && focus !== series ? 0.2 : 1)

  const fitted = fitAxis(
    data.flatMap((d) => [d.current, d.previous]).filter((v): v is number => v != null),
    isMobile ? 3 : 5
  )
  // Phones show three ticks: bottom, middle and top of the fitted range.
  const yAxis = isMobile
    ? {
        ...fitted,
        ticks: [fitted.domain[0], (fitted.domain[0] + fitted.domain[1]) / 2, fitted.domain[1]],
      }
    : fitted
  const ticks = data.filter((_, i) => i % TICK_EVERY_DAYS === TICK_OFFSET).map((d) => d.date)
  const marks = extremes(data)
  const events = chartEvents.filter((e) => data.some((d) => d.date === e.date))

  // The y-axis labels get their own column: as wide as the longest label plus
  // LABEL_GAP, starting at the card padding edge. Lines start right of it.
  // Measured on every render (a handful of labels); useFontsReady re-renders
  // once the web font has loaded so the width matches Geist, not a fallback.
  useFontsReady()
  const labelWidth = measureLabels(yAxis.ticks.map((v) => formatCurrencyAxis(v)))
  const lineStyle = (series: Series) => ({
    opacity: dim(series),
    transition: `opacity ${FEEDBACK_MS}ms ease-out`,
  })

  return (
    <>
      <ChartContainer
        config={chartConfig}
        className={`aspect-auto ${PLOT_HEIGHT} w-full`}
        role="figure"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
      >
        <LineChart
          data={data}
          margin={{ top: 24, right: 0, left: 0, bottom: 0 }}
          syncId={SYNC_ID}
          syncMethod="value"
        >
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            ticks={ticks}
            interval={0}
            tickFormatter={shortDate}
            className="tabular-nums"
          />
          <YAxis
            width={labelWidth + LABEL_GAP}
            domain={yAxis.domain}
            ticks={yAxis.ticks}
            interval={0}
            tickLine={false}
            axisLine={false}
            tick={({ y, payload }) => (
              // x=0 is the left edge of the chart, which is the card padding edge.
              <text x={0} y={y} dy="0.355em" textAnchor="start" className="fill-muted-foreground tabular-nums">
                {formatCurrencyAxis(Number(payload.value))}
              </text>
            )}
            className="tabular-nums"
          />
          <ChartTooltip
            cursor={{ stroke: "var(--border)" }}
            isAnimationActive={false}
            content={
              <ChartTooltipContent
                indicator="line"
                labelFormatter={(value) => formatDate(String(value), { dateStyle: "medium" })}
                valueFormatter={(v) => formatCurrency(v, { maximumFractionDigits: 0 })}
              />
            }
          />
          {/* Event markers: a dotted vertical line; ChartAnnotations draws the label. */}
          {events.map((event) => (
            <ReferenceLine key={event.date} x={event.date} stroke="var(--muted-foreground)" strokeDasharray="2 3" />
          ))}
          <Line
            dataKey="previous"
            type="monotone"
            stroke="var(--color-previous)"
            strokeWidth={2}
            strokeDasharray="4 4"
            dot={false}
            isAnimationActive={false}
            style={lineStyle("previous")}
          />
          <Line
            dataKey="current"
            type="monotone"
            stroke="var(--color-current)"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
            style={lineStyle("current")}
          />
          {/* High, low and event labels, placed clear of both lines. */}
          <ChartAnnotations
            marks={
              marks
                ? [
                    { ...marks.high, prefer: "above" as const, label: `${t.annotation.high} ${formatCurrencyAxis(marks.high.point.current)}` },
                    { ...marks.low, prefer: "below" as const, label: `${t.annotation.low} ${formatCurrencyAxis(marks.low.point.current)}` },
                  ].map(({ point, prefer, label }) => ({ x: point.date, y: point.current, prefer, label }))
                : []
            }
            events={events.map((e) => ({ x: e.date, label: t.annotation.events[e.label] }))}
          />
        </LineChart>
      </ChartContainer>
      <ul className="mt-3 flex flex-wrap gap-x-2 gap-y-1 text-sm text-muted-foreground">
        {(
          [
            ["current", <span aria-hidden className="h-0.5 w-5 rounded-full bg-chart-1" />],
            [
              "previous",
              <span aria-hidden className="h-0 w-5 border-t-2 border-dashed border-chart-muted" />,
            ],
          ] as const
        ).map(([series, swatch]) => (
          <li
            key={series}
            // Demo mode dims the other series on hover; keyboard focus does the same.
            tabIndex={demo ? 0 : undefined}
            onPointerEnter={() => setFocus(series)}
            onPointerLeave={() => setFocus(null)}
            onFocus={() => setFocus(series)}
            onBlur={() => setFocus(null)}
            className={cn(
              "flex items-center gap-2 rounded-md px-2 py-1 first:-ml-2 transition-opacity duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              demo && focus !== null && focus !== series && "opacity-50"
            )}
          >
            {swatch}
            {t.chart[series]}
          </li>
        ))}
      </ul>
    </>
  )
}
