import { LABEL_GAP, measureLabels, useFontsReady } from "@/lib/chart-axis"

/**
 * Props for a Recharts <YAxis> that follows DESIGN.md: labels in their own
 * column (longest label + 8px), left-aligned at the card padding edge.
 */
export function useYLabelAxis(ticks: number[], domain: [number, number], format: (v: number) => string) {
  useFontsReady()
  const width = measureLabels(ticks.map(format)) + LABEL_GAP
  return {
    width,
    domain,
    ticks,
    interval: 0 as const,
    tickLine: false,
    axisLine: false,
    tick: ({ y, payload }: { y?: string | number; payload?: { value?: unknown } }) => (
      <text x={0} y={y} dy="0.355em" textAnchor="start" className="fill-muted-foreground text-xs tabular-nums">
        {format(Number(payload?.value))}
      </text>
    ),
  }
}
