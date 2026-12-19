import { Delta } from "@/components/delta"
import { LoadingRegion, StateMessage } from "@/components/data-state"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { formatCurrency, formatNumber, formatPercent, t } from "@/i18n"
import { metrics, type MetricId } from "@/lib/data/metrics"
import type { DataState, MetricValue } from "@/lib/data/types"

const NO_VALUE = "—"

/** Formats a value by metric kind. */
function formatMetric(metric: MetricValue) {
  const { value } = metric
  if (value == null) return NO_VALUE
  switch (metric.kind) {
    case "currency":
      return formatCurrency(value, {
        maximumFractionDigits: Math.abs(value) >= 1000 ? 0 : 2,
      })
    case "ratio":
      return formatPercent(value, {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      })
    case "count":
      return formatNumber(value)
  }
}

/** Ratios change in points; currency and counts change in relative percent. */
function metricDelta({ kind, value, previous }: MetricValue) {
  if (value == null || previous == null) return null
  if (kind === "ratio") return { kind: "points" as const, value: value - previous }
  if (previous === 0) return null
  return { kind: "relative" as const, value: (value - previous) / previous }
}

const label = (id: string) => t.kpi[id as MetricId] ?? id

const GRID = "grid grid-cols-1 gap-4 md:gap-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4"

// Compact cards (one column on phones) so the first chart starts within the
// first screen at 375×812.
export function KpiCards({ state }: { state: DataState<MetricValue[]> }) {
  if (state.status === "loading") {
    // Labels are known up front, so only the numbers are placeholders.
    return (
      <LoadingRegion className={GRID}>
        {metrics.map((metric) => (
          <Card key={metric.id} className="gap-2 shadow-xs">
            <CardHeader>
              <CardDescription>{label(metric.id)}</CardDescription>
              <Skeleton className="h-9 w-32" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-5 w-40" />
            </CardContent>
          </Card>
        ))}
      </LoadingRegion>
    )
  }

  if (state.status !== "ready") {
    return (
      <Card className="shadow-xs">
        <StateMessage status={state.status} className="min-h-24" />
      </Card>
    )
  }

  return (
    <div className={GRID}>
      {state.data.map((metric) => {
        const delta = metricDelta(metric)
        return (
          <Card key={metric.id} data-kpi className="gap-2 shadow-xs">
            <CardHeader>
              <CardDescription>{label(metric.id)}</CardDescription>
              <CardTitle className="text-3xl font-semibold tracking-tight tabular-nums">
                {formatMetric(metric)}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm">
              {delta ? (
                <Delta value={delta.value} kind={delta.kind} goodDirection={metric.goodDirection} />
              ) : (
                <span className="text-muted-foreground">{NO_VALUE}</span>
              )}
              <span className="text-muted-foreground">{t.kpi.comparison}</span>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
