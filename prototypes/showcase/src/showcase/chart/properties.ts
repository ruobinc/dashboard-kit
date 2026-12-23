import { formatDelta, formatPercent, t } from "@/i18n"

import type { Property } from "../data/magnets"
import { formatKpi, measure, seriesName } from "../format"
import { recipe } from "../recipe"
import type { KpiKey } from "../recipe.types"

// The names and figures of the properties of a thing (magnets, dice).

export function propertyName(p: Pick<Property, "kind" | "key">) {
  if (p.kind === "growth") return t.showcaseKit.sceneGrowth
  if (p.kind === "size") return t.showcaseKit.magnetSize
  return p.kind === "kpi" ? t.showcase.kpis[p.key as KpiKey] : seriesName(p.key)
}

export function propertyValue(p: Pick<Property, "kind" | "key">, v: number | null) {
  if (v === null) return p.kind === "growth" ? t.showcaseKit.splitNew : "—"
  if (p.kind === "growth") return formatDelta(v, { minimumFractionDigits: 1 }).text
  if (p.kind === "size") return measure.figure(v)
  if (p.kind === "series") return formatPercent(v, { maximumFractionDigits: 1 })
  return formatKpi(v, recipe.kpis.find((k) => k.id === p.key)!)
}

/** On an axis a series needs the word that says it is a share. */
export const sideName = (p: Pick<Property, "kind" | "key">) => (p.kind === "series" ? t.showcaseKit.diceShare.replace("{name}", propertyName(p)) : propertyName(p))
