import * as React from "react"
import { Line, LineChart, XAxis, YAxis } from "recharts"

import { Button } from "@/components/ui/button"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { useCountUp } from "@/hooks/use-count-up"
import { formatCurrency, formatNumber, formatPercent, t } from "@/i18n"
import { computeKpis, computeRevenueSeries, type DailyData, type RegionTotals } from "@/lib/data/dashboard"
import { useMotion } from "@/lib/motion"

import { m } from "./messages"
import { SampleCard } from "./parts"

// Demo-mode showpieces. A real screen uses one of these at most
// (DESIGN.md: Motion). Each sample here has a replay button in demo mode.

function Replay({ onReplay }: { onReplay: () => void }) {
  const { demo } = useMotion()
  if (!demo) return <p className="mt-4 text-xs text-muted-foreground">{m.motion.standardNote}</p>
  return (
    <Button variant="outline" size="sm" className="mt-4" onClick={onReplay}>
      {m.motion.replay}
    </Button>
  )
}

function CountUpValue({ value, format }: { value: number; format: (v: number) => string }) {
  const { demo } = useMotion()
  return <>{format(useCountUp(value, demo) ?? value)}</>
}

export function CountUpSample({ kpis }: { kpis: RegionTotals[] }) {
  const [run, setRun] = React.useState(0)
  const [revenue, orders, , churn] = computeKpis(kpis, null)
  const items = [
    { id: "revenue", value: revenue.value ?? 0, format: (v: number) => formatCurrency(v, { maximumFractionDigits: 0 }) },
    { id: "orders", value: orders.value ?? 0, format: (v: number) => formatNumber(v, { maximumFractionDigits: 0 }) },
    { id: "churnRate", value: churn.value ?? 0, format: (v: number) => formatPercent(v, { minimumFractionDigits: 1 }) },
  ] as const
  return (
    <SampleCard kind={m.controls.demo} title={m.kinds.countUp} description={m.motion.countUp}>
      <dl key={run} className="grid grid-cols-3 gap-4">
        {items.map((item) => (
          <div key={item.id} className="flex flex-col gap-1">
            <dt className="text-xs text-muted-foreground">{t.kpi[item.id]}</dt>
            <dd className="text-xl font-semibold tracking-tight tabular-nums">
              <CountUpValue value={item.value} format={item.format} />
            </dd>
          </div>
        ))}
      </dl>
      <Replay onReplay={() => setRun((r) => r + 1)} />
    </SampleCard>
  )
}

export function DrawSample({ data }: { data: DailyData }) {
  const [run, setRun] = React.useState(0)
  const { demo } = useMotion()
  const series = computeRevenueSeries(data, null)
  const config = { current: { label: t.chart.current, color: "var(--chart-1)" } } satisfies ChartConfig
  return (
    <SampleCard kind={m.controls.demo} title={m.kinds.draw} description={m.motion.draw}>
      <ChartContainer key={run} config={config} className="aspect-auto h-24 w-full">
        <LineChart data={series} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
          <XAxis dataKey="date" hide />
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Line
            dataKey="current"
            type="monotone"
            stroke="var(--color-current)"
            strokeWidth={2}
            dot={false}
            // The only animated Recharts part in the kit, and only in demo mode.
            isAnimationActive={demo}
            animationDuration={900}
            animationEasing="ease-out"
          />
        </LineChart>
      </ChartContainer>
      <Replay onReplay={() => setRun((r) => r + 1)} />
    </SampleCard>
  )
}

export function RevealSample() {
  const [run, setRun] = React.useState(0)
  return (
    <SampleCard kind={m.controls.demo} title={m.kinds.reveal} description={m.motion.reveal}>
      <div key={run} className="grid grid-cols-4 gap-2">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            // .demo-reveal only moves under <html data-mode="demo"> (globals.css).
            className="demo-reveal h-12 rounded-md border bg-muted"
            style={{ "--reveal-index": i } as React.CSSProperties}
          />
        ))}
      </div>
      <Replay onReplay={() => setRun((r) => r + 1)} />
    </SampleCard>
  )
}
