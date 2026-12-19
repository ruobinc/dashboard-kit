"use client"

import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"

import { LoadingRegion, StateMessage } from "@/components/data-state"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"
import { useIsMobile } from "@/hooks/use-mobile"
import { formatCurrency, formatCurrencyAxis, formatDate, t } from "@/i18n"
import type { DailyPoint } from "@/lib/data/dashboard"
import type { DataState } from "@/lib/data/types"

// One emphasized series (chart-1); the comparison is gray (chart-muted).
const chartConfig = {
  current: { label: t.chart.current, color: "var(--chart-1)" },
  previous: { label: t.chart.previous, color: "var(--chart-muted)" },
} satisfies ChartConfig

const shortDate = (value: string) => formatDate(value, { month: "short", day: "numeric" })

/** One tick every 7 days, the same in every language. Offset keeps labels off the edges. */
const TICK_EVERY_DAYS = 7
const TICK_OFFSET = 3

/** A "nice" step (1, 2, 2.5 or 5 × 10^n) close to `raw`. */
function niceStep(raw: number) {
  const power = 10 ** Math.floor(Math.log10(raw))
  const unit = [1, 2, 2.5, 5, 10].find((u) => u * power >= raw) ?? 10
  return unit * power
}

/**
 * Line charts fit the data range plus ~10% (DESIGN.md: Axis baselines),
 * rounded out to round tick values.
 */
function fitAxis(data: DailyPoint[], tickCount: number) {
  const values = data.flatMap((d) => [d.current, d.previous]).filter((v) => v != null)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pad = (max - min) * 0.1
  const step = niceStep((max - min + 2 * pad) / (tickCount - 1))
  const low = Math.max(0, Math.floor((min - pad) / step) * step)
  const high = Math.ceil((max + pad) / step) * step
  const ticks: number[] = []
  for (let v = low; v <= high + step / 2; v += step) ticks.push(v)
  return { domain: [low, high] as [number, number], ticks }
}

/** Plot height, shared by the chart and its loading/empty/error states. */
const PLOT_HEIGHT = "h-72"

export function RevenueChart({ state }: { state: DataState<DailyPoint[]> }) {
  return (
    <Card className="shadow-xs">
      <CardHeader>
        <CardTitle>{t.chart.title}</CardTitle>
        <CardDescription>{t.chart.description}</CardDescription>
      </CardHeader>
      <CardContent>
        {state.status === "ready" ? (
          <RevenueLineChart data={state.data} />
        ) : state.status === "loading" ? (
          <LoadingRegion>
            <Skeleton className={PLOT_HEIGHT} />
          </LoadingRegion>
        ) : (
          <StateMessage status={state.status} className={PLOT_HEIGHT} />
        )}
      </CardContent>
    </Card>
  )
}

function RevenueLineChart({ data }: { data: DailyPoint[] }) {
  const isMobile = useIsMobile()
  const fitted = fitAxis(data, isMobile ? 3 : 5)
  // Phones show three ticks: bottom, middle and top of the fitted range.
  const yAxis = isMobile
    ? {
        ...fitted,
        ticks: [fitted.domain[0], (fitted.domain[0] + fitted.domain[1]) / 2, fitted.domain[1]],
      }
    : fitted
  const ticks = data.filter((_, i) => i % TICK_EVERY_DAYS === TICK_OFFSET).map((d) => d.date)

  return (
    <>
      <ChartContainer config={chartConfig} className={`aspect-auto ${PLOT_HEIGHT} w-full`}>
        <LineChart data={data} margin={{ top: 16, right: 0, left: 0, bottom: 0 }}>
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
          {/* Labels inside the plot, left-aligned at the card padding edge. */}
          <YAxis
            mirror
            domain={yAxis.domain}
            ticks={yAxis.ticks}
            interval={0}
            tickLine={false}
            axisLine={false}
            tickSize={0}
            tickMargin={0}
            // A card-colored halo keeps labels readable where lines pass under them.
            tick={{
              dy: -8,
              textAnchor: "start",
              stroke: "var(--card)",
              strokeWidth: 8,
              strokeLinejoin: "round",
              paintOrder: "stroke",
            }}
            tickFormatter={(v: number) => formatCurrencyAxis(v)}
            className="tabular-nums"
          />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                indicator="line"
                labelFormatter={(value) => formatDate(String(value), { dateStyle: "medium" })}
                valueFormatter={(v) => formatCurrency(v, { maximumFractionDigits: 0 })}
              />
            }
          />
          <Line
            dataKey="previous"
            type="monotone"
            stroke="var(--color-previous)"
            strokeWidth={2}
            strokeDasharray="4 4"
            dot={false}
            isAnimationActive={false}
          />
          <Line
            dataKey="current"
            type="monotone"
            stroke="var(--color-current)"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ChartContainer>
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
        <li className="flex items-center gap-2">
          <span aria-hidden className="h-0.5 w-5 rounded-full bg-chart-1" />
          {t.chart.current}
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="h-0 w-5 border-t-2 border-dashed border-chart-muted" />
          {t.chart.previous}
        </li>
      </ul>
    </>
  )
}
