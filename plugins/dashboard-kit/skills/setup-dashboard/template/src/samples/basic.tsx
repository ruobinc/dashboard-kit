import * as React from "react"
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, XAxis, YAxis } from "recharts"

import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { formatCurrency, formatCurrencyAxis, formatDate, formatDelta, formatNumber } from "@/i18n"
import type { DailyData } from "@/lib/data/dashboard"
import { LABEL_GAP, measureLabels, useFontsReady, zeroAxis } from "@/lib/chart-axis"
import { regionLabel } from "@/lib/labels"
import { FEEDBACK_MS, useMotion } from "@/lib/motion"
import { cn } from "@/lib/utils"

import { dailyTotals, OTHER, ordersByWeekday, regionRevenue, weekdayLongNames, weeklyByRegion } from "./data"
import { m } from "./messages"
import { SampleCard } from "./parts"
import { useYLabelAxis } from "./use-y-label-axis"

const BAR_HEIGHT = "h-64"

// Column -------------------------------------------------------------------
// Categories with a natural order (days of the week) run left to right.
// The bar that carries the conclusion is chart-1; the rest are gray.

export function ColumnSample({ data }: { data: DailyData }) {
  const rows = ordersByWeekday(data)
  const best = rows.reduce((a, b) => (b.orders > a.orders ? b : a))
  const config = { orders: { label: m.kinds.column, color: "var(--chart-1)" } } satisfies ChartConfig
  return (
    <SampleCard
      kind={m.kinds.column}
      title={m.column.headline(weekdayLongNames[best.index])}
      description={m.column.description}
    >
      <ChartContainer config={config} className={cn("aspect-auto w-full", BAR_HEIGHT)}>
        <BarChart data={rows} margin={{ top: 20, right: 0, bottom: 0, left: 0 }}>
          <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} />
          {/* Bars start at zero; direct labels replace the y-axis. */}
          <YAxis hide domain={[0, "dataMax"]} />
          <Bar dataKey="orders" radius={[4, 4, 0, 0]} maxBarSize={48} isAnimationActive={false}>
            {rows.map((row) => (
              <Cell key={row.day} fill={row === best ? "var(--chart-1)" : "var(--chart-muted)"} />
            ))}
            <LabelList
              dataKey="orders"
              position="top"
              offset={6}
              formatter={(v: unknown) => formatNumber(Number(v), { maximumFractionDigits: 0 })}
              className="fill-foreground text-xs tabular-nums"
            />
          </Bar>
        </BarChart>
      </ChartContainer>
    </SampleCard>
  )
}

// Bar ----------------------------------------------------------------------
// Comparing categories without a natural order: horizontal bars, sorted,
// labels at the end of each bar.

/** Category labels get their own column, like y-axis numbers (DESIGN.md: Line chart). */
function useCategoryWidth(labels: string[]) {
  useFontsReady()
  return measureLabels(labels) + LABEL_GAP
}

export function BarSample({ data }: { data: DailyData }) {
  const rows = regionRevenue(data).map((r) => ({ ...r, label: regionLabel(r.region) }))
  const labelWidth = useCategoryWidth(rows.map((r) => r.label))
  const config = { revenue: { label: m.kinds.bar, color: "var(--chart-1)" } } satisfies ChartConfig
  return (
    <SampleCard
      kind={m.kinds.bar}
      title={m.bar.headline(rows[0].label, formatCurrencyAxis(rows[0].revenue))}
      description={m.bar.description}
    >
      <ChartContainer config={config} className={cn("aspect-auto w-full", BAR_HEIGHT)}>
        <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 56, bottom: 0, left: 0 }}>
          <XAxis type="number" hide domain={[0, "dataMax"]} />
          <YAxis
            type="category"
            dataKey="label"
            width={labelWidth}
            tickLine={false}
            axisLine={false}
            tick={({ y, payload }) => (
              <text x={0} y={y} dy="0.355em" textAnchor="start" className="fill-foreground text-xs">
                {String(payload.value)}
              </text>
            )}
          />
          <Bar dataKey="revenue" fill="var(--color-revenue)" radius={[0, 4, 4, 0]} barSize={20} isAnimationActive={false}>
            <LabelList
              dataKey="revenue"
              position="right"
              offset={8}
              formatter={(v: unknown) => formatCurrencyAxis(Number(v))}
              className="fill-foreground text-xs tabular-nums"
            />
          </Bar>
        </BarChart>
      </ChartContainer>
    </SampleCard>
  )
}

// Stacked bar --------------------------------------------------------------
// Composition over time: the four largest regions in chart-1 to chart-4,
// everything else as Other in gray. The legend is a filter: select a region
// to show it alone, select it again to show all.

const STACK_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"]

export function StackedSample({ data }: { data: DailyData }) {
  const { weeks, keys, top, topShare } = weeklyByRegion(data)
  const [selected, setSelected] = React.useState<string | null>(null)
  const [hovered, setHovered] = React.useState<string | null>(null)
  const { demo } = useMotion()
  const label = (key: string) => (key === OTHER ? m.stacked.other : regionLabel(key))
  const color = (key: string, i: number) => (key === OTHER ? "var(--chart-5)" : STACK_COLORS[i])
  const shown = selected ? [selected] : keys
  const max = Math.max(...weeks.map((w) => shown.reduce((a, k) => a + Number(w[k]), 0)))
  const axis = zeroAxis(max, 5)
  const yAxis = useYLabelAxis(axis.ticks, axis.domain, (v) => formatCurrencyAxis(v))
  const config = Object.fromEntries(keys.map((k, i) => [k, { label: label(k), color: color(k, i) }])) satisfies ChartConfig
  // Demo mode: hovering a legend item dims the other series.
  const opacity = (key: string) => (demo && hovered && hovered !== key ? 0.25 : 1)

  return (
    <SampleCard
      kind={m.kinds.stacked}
      title={m.stacked.headline(regionLabel(top), formatNumber(topShare, { style: "percent" }))}
      description={m.stacked.description}
    >
      <ChartContainer config={config} className={cn("aspect-auto w-full", BAR_HEIGHT)}>
        <BarChart data={weeks} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="week"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            tickFormatter={(v) => formatDate(String(v), { month: "short", day: "numeric" })}
            className="tabular-nums"
          />
          <YAxis {...yAxis} />
          <ChartTooltip
            cursor={false}
            isAnimationActive={false}
            content={
              <ChartTooltipContent
                labelFormatter={(v) => m.stacked.weekOf(formatDate(String(v), { month: "short", day: "numeric" }))}
                valueFormatter={(v) => formatCurrency(v, { maximumFractionDigits: 0 })}
              />
            }
          />
          {shown.map((key) => (
            <Bar
              key={key}
              dataKey={key}
              stackId="week"
              fill={`var(--color-${key})`}
              fillOpacity={opacity(key)}
              style={{ transition: `fill-opacity ${FEEDBACK_MS}ms ease-out` }}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ChartContainer>
      <div role="group" aria-label={m.kinds.stacked} className="mt-3 flex flex-wrap gap-1 text-sm">
        {keys.map((key, i) => (
          <button
            key={key}
            type="button"
            aria-pressed={selected === key}
            onClick={() => setSelected(selected === key ? null : key)}
            onPointerEnter={() => setHovered(key)}
            onPointerLeave={() => setHovered(null)}
            className={cn(
              "flex items-center gap-2 rounded-md px-2 py-1 text-muted-foreground transition-colors duration-150 first:-ml-2 hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              selected === key && "bg-muted text-foreground",
              selected && selected !== key && "opacity-50"
            )}
          >
            <span aria-hidden className="size-2.5 rounded-xs" style={{ background: color(key, i) }} />
            {label(key)}
          </button>
        ))}
      </div>
    </SampleCard>
  )
}

// Difference bar -----------------------------------------------------------
// Change, not amount: positive and negative only, from a zero line.

/** Literal class names, so Tailwind generates them. */
const TONE_FILL = {
  positive: "fill-positive",
  negative: "fill-negative",
  "muted-foreground": "fill-muted-foreground",
} as const

/**
 * Gain or loss per region. Color follows meaning, not direction (DESIGN.md: Data
 * Presentation): pass goodDirection="down" for a metric where a drop is good
 * news (cost, churn), as in metrics.ts. No change is neutral.
 */
export function DifferenceSample({
  data,
  goodDirection = "up",
}: {
  data: DailyData
  goodDirection?: "up" | "down"
}) {
  const tone = (change: number) =>
    change === 0 ? "muted-foreground" : (change > 0) === (goodDirection === "up") ? "positive" : "negative"
  const rows = regionRevenue(data)
    .filter((r): r is typeof r & { change: number } => r.change != null)
    .sort((a, b) => b.change - a.change)
    .map((r) => ({ ...r, label: regionLabel(r.region) }))
  const labelWidth = useCategoryWidth(rows.map((r) => r.label))
  const up = rows.filter((r) => r.change > 0).length
  const worst = rows[rows.length - 1]
  const extent = Math.max(...rows.map((r) => Math.abs(r.change)))
  const config = { change: { label: m.kinds.difference } } satisfies ChartConfig
  return (
    <SampleCard
      kind={m.kinds.difference}
      title={
        worst.change >= 0
          ? m.difference.headlineAllUp(rows.length)
          : m.difference.headline(up, rows.length, worst.label, formatDelta(worst.change).text.replace(/^[▲▼]\s*/, ""))
      }
      description={m.difference.description}
    >
      <ChartContainer config={config} className={cn("aspect-auto w-full", BAR_HEIGHT)}>
        <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 64, bottom: 0, left: 64 }}>
          {/* Symmetric around zero so gains and losses compare by length. */}
          <XAxis type="number" hide domain={[-extent, extent]} />
          <YAxis
            type="category"
            dataKey="label"
            width={labelWidth}
            tickLine={false}
            axisLine={false}
            tick={({ y, payload }) => (
              <text x={0} y={y} dy="0.355em" textAnchor="start" className="fill-foreground text-xs">
                {String(payload.value)}
              </text>
            )}
          />
          <ReferenceLine x={0} stroke="var(--border)" />
          <Bar dataKey="change" barSize={20} isAnimationActive={false}>
            {rows.map((r) => (
              <Cell
                key={r.region}
                fill={`var(--${tone(r.change)})`}
                // Rounded on the outer end only.
                radius={(r.change >= 0 ? [0, 4, 4, 0] : [4, 0, 0, 4]) as unknown as number}
              />
            ))}
            <LabelList
              dataKey="change"
              content={({ x, y, width, height, value }) => {
                const v = Number(value)
                const { text } = formatDelta(v)
                const end = Number(x) + Number(width)
                return (
                  <text
                    x={v >= 0 ? end + 8 : end - 8}
                    y={Number(y) + Number(height) / 2}
                    dy="0.355em"
                    textAnchor={v >= 0 ? "start" : "end"}
                    className={cn("text-xs font-medium tabular-nums", TONE_FILL[tone(v)])}
                  >
                    {text}
                  </text>
                )
              }}
            />
          </Bar>
        </BarChart>
      </ChartContainer>
    </SampleCard>
  )
}

// Ranking list ---------------------------------------------------------------
// A list, not a chart: rank, name, value, and a thin bar against the top item.

export function RankingSample({ data }: { data: DailyData }) {
  const { from, to } = data.periods.current
  const days = dailyTotals(data, "revenue", from, to)
    .sort((a, b) => b.value - a.value)
    .slice(0, 5)
  const top = days[0]
  const day = (d: string) => formatDate(d, { month: "short", day: "numeric", weekday: "short" })
  return (
    <SampleCard
      kind={m.kinds.ranking}
      title={m.ranking.headline(day(top.date), formatCurrencyAxis(top.value))}
      description={m.ranking.description}
    >
      <ol className="flex flex-col gap-3">
        {days.map((d, i) => (
          <li key={d.date} className="flex flex-col gap-1.5">
            <div className="flex items-baseline gap-3 text-sm">
              <span className="w-4 text-muted-foreground tabular-nums">{i + 1}</span>
              <span className="flex-1">{day(d.date)}</span>
              <span className="font-medium tabular-nums">
                {formatCurrency(d.value, { maximumFractionDigits: 0 })}
              </span>
            </div>
            <div aria-hidden className="ml-7 h-1 rounded-full bg-muted">
              <div
                className={cn("h-full rounded-full", i === 0 ? "bg-chart-1" : "bg-chart-muted")}
                style={{ width: `${(d.value / top.value) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ol>
    </SampleCard>
  )
}
