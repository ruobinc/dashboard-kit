import { kpiValue, OTHER, type ShowcaseModel } from "./model.ts"
import { LIMITS } from "../recipe.types.ts"
import { thingsOf, type Things } from "./things.ts"

// The magnets layout's data: the things and their properties. A magnet stands for one property
// and pulls a thing the harder, the more it has of it against the other things. The recipe adds nothing: the
// properties are the growth, the size, the ratio KPIs and the share of each large series.

export type Property = {
  id: string
  /** "kpi": `key` is a KPI's id; "series": a series. */
  kind: "growth" | "size" | "kpi" | "series"
  key: string
  /** Per thing; null when it has none (nothing before, nothing to divide by). */
  values: (number | null)[]
  /** Per thing, 0–1: how much it has of it against the others, 1 for the most. */
  pull: number[]
}
export type MagnetScene = { id: "growth" | "sizeGrowth" | "mix"; /** Property ids, in the order of the places. */ on: string[] }
export type Magnets = Things & { properties: Property[]; scenes: MagnetScene[] }

/**
 * The pull per value: half by order, half by amount. By amount alone one far-out thing would leave all the others
 * with none; by order alone nobody would see that it is far out. Equal values pull equally; all zeros when nothing
 * tells the things apart.
 */
export function pulls(values: readonly (number | null)[]): number[] {
  const known = values.filter((v) => v !== null)
  const less = values.map((v) => (v === null ? 0 : known.filter((o) => o < v - 1e-12).length))
  const most = Math.max(...less)
  const low = Math.min(...known)
  const span = Math.max(...known) - low
  return values.map((v, i) => (most > 0 && v !== null ? less[i] / most / 2 + (v - low) / span / 2 : 0))
}

/** Null without its rows (another layout) or with too few things. */
export function magnetsData(model: ShowcaseModel): Magnets | null {
  const things = thingsOf(model, LIMITS.magnets)
  if (!things) return null
  const { list } = things
  const { ratios, series } = LIMITS.magnets
  const property = (kind: Property["kind"], key: string, values: Property["values"]): Property => ({ id: key ? `${kind}:${key}` : kind, kind, key, values, pull: pulls(values) })
  const properties = [
    property("growth", "", list.map((x) => (x.was > 0 ? x.now / x.was - 1 : null))),
    property("size", "", list.map((x) => x.now)),
    ...model.recipe.kpis
      .filter((k) => "divide" in k.formula)
      .slice(0, ratios)
      .map((k) => property("kpi", k.id, list.map((x) => kpiValue(k, x.totals)))),
    ...model.series
      .map((s, i) => ({ s, i }))
      .filter(({ s }) => s !== OTHER)
      .slice(0, series)
      .map(({ s, i }) => property("series", s, list.map((x) => x.series[i] / x.now))),
  ].filter((p) => p.pull.some((v) => v > 0))
  const has = (id: string) => properties.some((p) => p.id === id)
  const mix = properties.filter((p) => p.kind === "series").map((p) => p.id)
  const scenes: MagnetScene[] = [
    ...(has("growth") ? [{ id: "growth" as const, on: ["growth"] }] : []),
    ...(has("growth") && has("size") ? [{ id: "sizeGrowth" as const, on: ["size", "growth"] }] : []),
    ...(mix.length > 1 ? [{ id: "mix" as const, on: mix }] : []),
  ]
  // Neither growth nor mix tells the things apart: what does, starts.
  if (scenes.length === 0 && properties.length > 0) scenes.push({ id: "mix", on: properties.slice(0, series).map((p) => p.id) })
  return scenes.length > 0 ? { ...things, properties, scenes } : null
}
