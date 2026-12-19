import * as React from "react"

import { KpiCards } from "@/components/kpi-cards"
import { RegionFilter } from "@/components/region-filter"
import { RegionTable } from "@/components/region-table"
import { RevenueChart } from "@/components/revenue-chart"
import { useDashboard } from "@/hooks/use-dashboard"
import { locale, locales, t, type LocaleCode } from "@/i18n"
import { useTheme } from "@/lib/theme"
import { mode, type Mode } from "@/lib/motion"
import { Segmented } from "@/qa/qa-page"

import { BarSample, ColumnSample, DifferenceSample, RankingSample, StackedSample } from "./basic"
import { BulletSample, CalendarSample, HeatmapSample, MultiplesSample, TargetLineSample } from "./expressive"
import { m } from "./messages"
import { CountUpSample, DrawSample, RevealSample } from "./motion"

/** Settings live in the URL (?theme, ?locale, ?mode), so every combination has its own address. */
function go(changes: Record<string, string>) {
  const params = new URLSearchParams(window.location.search)
  for (const [key, value] of Object.entries(changes)) params.set(key, value)
  window.location.search = params.toString()
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 md:gap-6">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  )
}

const GRID = "grid grid-cols-1 gap-4 md:gap-6 @3xl/main:grid-cols-2"

export function SamplesPage() {
  const data = useDashboard()
  const { theme } = useTheme()
  const [region, setRegion] = React.useState<string | null>(null)
  const daily = data.daily.status === "ready" ? data.daily.data : null
  const kpis = data.kpis.status === "ready" ? data.kpis.data : null

  return (
    <div className="@container/main mx-auto flex max-w-[1800px] flex-col gap-8 p-4 md:p-6">
      <header className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{m.title}</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">{m.intro}</p>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <Segmented
            label={m.controls.theme}
            options={["light", "dark"] as const}
            value={theme}
            onChange={(v) => go({ theme: v })}
            format={(v) => t.theme[v]}
          />
          <Segmented
            label={m.controls.language}
            options={Object.keys(locales) as LocaleCode[]}
            value={locale}
            onChange={(v) => go({ locale: v })}
            format={(v) => locales[v].label}
          />
          <Segmented<Mode>
            label={m.controls.mode}
            options={["standard", "demo"]}
            value={mode}
            onChange={(v) => go({ mode: v })}
            format={(v) => m.controls[v]}
          />
        </div>
      </header>

      <Section title={m.sections.basic}>
        <p className="text-sm text-muted-foreground">
          {m.kinds.kpi} · {m.kinds.line} · {m.kinds.table}. {m.overviewNote}
        </p>
        <div className="flex flex-col gap-4 md:gap-6">
          <RegionFilter region={region} onClear={() => setRegion(null)} />
          <KpiCards state={data.kpis} daily={data.daily} region={region} />
          <RevenueChart state={data.daily} regions={data.regionRevenue} region={region} />
          <RegionTable state={data.regionRevenue} daily={data.daily} region={region} onSelect={setRegion} />
        </div>
        {daily && (
          <div className={GRID}>
            <ColumnSample data={daily} />
            <BarSample data={daily} />
            <StackedSample data={daily} />
            <DifferenceSample data={daily} />
            <RankingSample data={daily} />
          </div>
        )}
      </Section>

      {daily && kpis && (
        <Section title={m.sections.expressive}>
          <div className={GRID}>
            {/* The table above shows bars and sparklines inside a table. */}
            <BulletSample kpis={kpis} />
            <TargetLineSample data={daily} />
            <MultiplesSample data={daily} />
            <CalendarSample data={daily} />
            <HeatmapSample className="@3xl/main:col-span-2" />
          </div>
        </Section>
      )}

      {daily && kpis && (
        <Section title={m.sections.motion}>
          <div className="grid grid-cols-1 gap-4 md:gap-6 @3xl/main:grid-cols-3">
            <CountUpSample kpis={kpis} />
            <DrawSample data={daily} />
            <RevealSample />
          </div>
        </Section>
      )}
    </div>
  )
}
