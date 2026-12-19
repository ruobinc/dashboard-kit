"use client"

import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { formatCurrency, formatCurrencyAxis, formatDate, t } from "@/i18n"
import type { DailyPoint } from "@/lib/sample-data"

// One emphasized series (chart-1); the comparison is gray (chart-muted).
const chartConfig = {
  current: { label: t.chart.current, color: "var(--chart-1)" },
  previous: { label: t.chart.previous, color: "var(--chart-muted)" },
} satisfies ChartConfig

const shortDate = (value: string) => formatDate(value, { month: "short", day: "numeric" })

/** One tick every 7 days, the same in every language. */
const TICK_EVERY_DAYS = 7

export function RevenueChart({ data }: { data: DailyPoint[] }) {
  const ticks = data.filter((_, i) => i % TICK_EVERY_DAYS === 0).map((d) => d.date)
  return (
    <Card className="shadow-xs">
      <CardHeader>
        <CardTitle>{t.chart.title}</CardTitle>
        <CardDescription>{t.chart.description}</CardDescription>
      </CardHeader>
      <CardContent className="px-2 sm:px-6">
        <ChartContainer config={chartConfig} className="aspect-auto h-72 w-full">
          <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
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
              tickLine={false}
              axisLine={false}
              width={64}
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
        <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1 px-4 text-sm text-muted-foreground sm:px-0">
          <li className="flex items-center gap-2">
            <span aria-hidden className="h-0.5 w-5 rounded-full bg-chart-1" />
            {t.chart.current}
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden className="h-0 w-5 border-t-2 border-dashed border-chart-muted" />
            {t.chart.previous}
          </li>
        </ul>
      </CardContent>
    </Card>
  )
}
