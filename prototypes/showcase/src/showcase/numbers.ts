import type { Format } from "./recipe.types.ts"

// Number texts of the showcase, as pure functions of a locale and a currency, so the
// screen (format.ts) and check:showcase (rule 10 notes) format the same way.
//
// - Columns (ranking, series panel, tooltip, axis ticks) use one unit for every value
//   of the column, chosen from its largest value: "1.2万" and "0.9万", never "1.2万"
//   next to "9,913"; "12.0K" and "0.8K", never "12K" next to "812".
// - Money is never shown with cents in a total: a sum has no decimals, and a currency's
//   minor digits (2 for USD, 0 for JPY) appear only in per-thing averages.
// - KPI values of a million or more are shortened to about three figures ("¥12.7M",
//   "￥1,268万"), so they fit next to their name in the KPI panel.

export type NumberContext = {
  /** A locale code: "en" or "ja". */
  locale: string
  /** ISO 4217 code of the money values. */
  currency: string
  /** Whether this locale's compact units suit the currency (ja units for JPY only). */
  compactMoney: boolean
}

type Unit = { div: number; suffix: string }

const UNITS: Record<string, Unit[]> = {
  en: [
    { div: 1e12, suffix: "T" },
    { div: 1e9, suffix: "B" },
    { div: 1e6, suffix: "M" },
    { div: 1e3, suffix: "K" },
  ],
  ja: [
    { div: 1e12, suffix: "兆" },
    { div: 1e8, suffix: "億" },
    { div: 1e4, suffix: "万" },
  ],
}

/** The locale whose units and digits a value uses: money in a currency the locale's units do not suit uses en. */
function unitLocale(ctx: NumberContext, money: boolean) {
  return money && !ctx.compactMoney ? "en" : ctx.locale in UNITS ? ctx.locale : "en"
}

/** The unit for a column whose largest value is `max`, or null when the values are shown whole. */
export function unitFor(max: number, ctx: NumberContext, money: boolean): Unit | null {
  return UNITS[unitLocale(ctx, money)].find((u) => Math.abs(max) >= u.div) ?? null
}

function plain(value: number, ctx: NumberContext, money: boolean, options: Intl.NumberFormatOptions = {}) {
  const locale = unitLocale(ctx, money)
  return new Intl.NumberFormat(locale, money ? { style: "currency", currency: ctx.currency, ...options } : options).format(value)
}

/**
 * A value in a unit: one decimal ("1.2万", "$12.7M"), "<0.1万" for a value that would
 * round to zero. Without a unit, the whole number with grouping ("9,913", "$812").
 */
export function inUnit(value: number, unit: Unit | null, ctx: NumberContext, money: boolean) {
  if (!unit) return plain(value, ctx, money, { maximumFractionDigits: 0, minimumFractionDigits: 0 })
  const scaled = value / unit.div
  const one = { minimumFractionDigits: 1, maximumFractionDigits: 1 }
  if (value > 0 && Math.round(scaled * 10) === 0) return `<${plain(0.1, ctx, money, one)}${unit.suffix}`
  return `${plain(scaled, ctx, money, one)}${unit.suffix}`
}

/** A column formatter: every value in the unit of the column's largest value. */
export function columnFormat(max: number, ctx: NumberContext, money: boolean) {
  const unit = unitFor(max, ctx, money)
  return (value: number) => inUnit(value, unit, ctx, money)
}

/** Axis ticks: like a column, but a whole unit stays whole ("10K", "1万", "0.5万"); zero is "0". */
export function axisFormat(max: number, ctx: NumberContext, money: boolean) {
  const unit = unitFor(max, ctx, money)
  return (value: number) => {
    if (!unit || value === 0) return plain(value, ctx, money, { maximumFractionDigits: 0, minimumFractionDigits: 0 })
    return `${plain(value / unit.div, ctx, money, { minimumFractionDigits: 0, maximumFractionDigits: 1 })}${unit.suffix}`
  }
}

/** The headline total: the whole number, no decimals ("$1,234,567", "￥12,684,064"). */
export function fullFormat(value: number, ctx: NumberContext, money: boolean) {
  return plain(value, ctx, money, { maximumFractionDigits: 0, minimumFractionDigits: 0 })
}

const LONG = 1e6

/**
 * A KPI value. `sum`: a total (no decimals; from a million, shortened in its own unit);
 * else an average or rate (money with the currency's own minor digits).
 */
export function kpiFormat(value: number | null, format: Format, sum: boolean, ctx: NumberContext) {
  if (value == null) return "–"
  if (format === "percent")
    return new Intl.NumberFormat(ctx.locale, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value)
  if (format === "decimal") return new Intl.NumberFormat(ctx.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)
  const money = format === "currency"
  if (Math.abs(value) >= LONG) {
    // Three figures are enough for a total: "$12.7M", "$127M", "￥1,268万".
    const unit = unitFor(value, ctx, money)!
    const digits = Math.abs(value / unit.div) >= 100 ? 0 : 1
    return `${plain(value / unit.div, ctx, money, { minimumFractionDigits: digits, maximumFractionDigits: digits })}${unit.suffix}`
  }
  if (money && !sum) return plain(value, ctx, true)
  return fullFormat(value, ctx, money)
}
