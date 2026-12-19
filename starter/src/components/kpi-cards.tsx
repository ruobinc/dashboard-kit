import { Delta } from "@/components/delta"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCurrency, formatNumber, formatPercent, t } from "@/i18n"
import type { Kpi } from "@/lib/sample-data"

function formatKpiValue(kpi: Kpi) {
  switch (kpi.format) {
    case "currency":
      return formatCurrency(kpi.value, { maximumFractionDigits: kpi.value >= 1000 ? 0 : 2 })
    case "percent":
      return formatPercent(kpi.value, { minimumFractionDigits: 1 })
    default:
      return formatNumber(kpi.value)
  }
}

/** Rates change in points; amounts and counts change in relative percent. */
function kpiDelta(kpi: Kpi) {
  return kpi.format === "percent"
    ? { kind: "points" as const, value: kpi.value - kpi.previous }
    : { kind: "relative" as const, value: (kpi.value - kpi.previous) / kpi.previous }
}

// Compact cards (one column on phones) so the first chart starts within the
// first screen at 375×812.
export function KpiCards({ kpis }: { kpis: Kpi[] }) {
  return (
    <div className="grid grid-cols-1 gap-3 px-4 md:gap-4 lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
      {kpis.map((kpi) => {
        const delta = kpiDelta(kpi)
        return (
          <Card key={kpi.id} data-kpi className="gap-2 shadow-xs">
            <CardHeader>
              <CardDescription>{t.kpi[kpi.id]}</CardDescription>
              <CardTitle className="text-3xl font-semibold tracking-tight tabular-nums">
                {formatKpiValue(kpi)}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm">
              <Delta value={delta.value} kind={delta.kind} goodDirection={kpi.goodDirection} />
              <span className="text-muted-foreground">{t.kpi.comparison}</span>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
