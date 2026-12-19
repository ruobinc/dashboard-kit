import { Delta } from "@/components/delta"
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCurrency, formatNumber, formatPercent, t } from "@/i18n"
import { currency, type Kpi } from "@/lib/sample-data"

function formatKpiValue(kpi: Kpi) {
  switch (kpi.format) {
    case "currency":
      return formatCurrency(kpi.value, currency, {
        maximumFractionDigits: kpi.value >= 1000 ? 0 : 2,
      })
    case "percent":
      return formatPercent(kpi.value, { minimumFractionDigits: 1 })
    default:
      return formatNumber(kpi.value)
  }
}

export function KpiCards({ kpis }: { kpis: Kpi[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 px-4 lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
      {kpis.map((kpi) => (
        <Card key={kpi.id} data-kpi className="shadow-xs">
          <CardHeader>
            <CardDescription>{t.kpi[kpi.id]}</CardDescription>
            <CardTitle className="text-3xl font-semibold tracking-tight tabular-nums">
              {formatKpiValue(kpi)}
            </CardTitle>
          </CardHeader>
          <CardFooter className="flex-wrap gap-x-2 gap-y-1 text-sm">
            <Delta
              value={(kpi.value - kpi.previous) / kpi.previous}
              goodDirection={kpi.goodDirection}
            />
            <span className="text-muted-foreground">{t.kpi.comparison}</span>
          </CardFooter>
        </Card>
      ))}
    </div>
  )
}
