import { Line, LineChart, XAxis, YAxis } from "recharts"

import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import { cn } from "@/lib/utils"

const config = { value: { color: "var(--chart-1)" } } satisfies ChartConfig

/** Every time-series chart on a screen shares this id, so hovering a date shows it in all of them. */
export const SYNC_ID = "dates"

/**
 * A small trend line without axes. Shares hover with every chart that uses
 * SYNC_ID: the hovered date shows as a dot. Its own y range (the shape matters,
 * not the level), so never compare two sparklines' heights.
 */
export function Sparkline({
  data,
  className,
  label,
}: {
  data: { date: string; value: number | null }[]
  className?: string
  /** Accessible summary, e.g. "Revenue trend, last 30 days". */
  label: string
}) {
  return (
    <ChartContainer
      config={config}
      role="img"
      aria-label={label}
      className={cn("aspect-auto", className)}
    >
      <LineChart data={data} margin={{ top: 3, right: 3, bottom: 3, left: 3 }} syncId={SYNC_ID} syncMethod="value">
        <XAxis dataKey="date" hide />
        <YAxis hide domain={["dataMin", "dataMax"]} />
        {/* No tooltip box: only the synced dot. */}
        <ChartTooltip cursor={false} content={() => null} isAnimationActive={false} />
        <Line
          dataKey="value"
          type="monotone"
          stroke="var(--color-value)"
          strokeWidth={1.5}
          dot={false}
          activeDot={{ r: 2.5, strokeWidth: 0, fill: "var(--color-value)" }}
          isAnimationActive={false}
        />
      </LineChart>
    </ChartContainer>
  )
}
