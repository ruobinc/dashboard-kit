import type { Format } from "./recipe.types.ts"

// Number texts of the showcase, as pure functions of a locale and a currency, so the
// screen (format.ts) and check:showcase (rule 10 notes) format the same way.
//
// - Columns (ranking, series panel, tooltip, axis ticks) use one unit for every value
//   of the column, chosen from its largest value: "1.2万" and "0.9万", never "1.2万"
//   next to "9,913"; "12.0K" and "0.8K", never "12K" next to "812".
// - Money is never shown with cents in a total: a sum has no decimals, and a currency's
//   minor digits (2 for USD, 0 for JPY) appear only in per-thing averages.
// - KPI values of a million or more, and headline totals of 100 million (1億) or more in
//   every language, are shortened to three figures ("¥12.7M", "¥125M", "¥1.25億",
//   "¥1,268万"), so they fit their panel and a change in the third figure still shows.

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
  const text = new Intl.NumberFormat(locale, money ? { style: "currency", currency: ctx.currency, ...options } : options).format(value)
  // Japanese writes the full-width sign, which comes from another font than the digits and leaves a hole before a large figure.
  return text.replace("￥", "¥")
}

/**
 * Decimals for values in `unit` when the largest is `max`: one, or none from 100 units ("¥1,268万", "$127M"). Below 10億 it
 * is two: 億 is ten thousand times the unit before it, and with one decimal 1.13億 and 1.07億 would read the same.
 */
const digitsFor = (max: number, unit: Unit) => (Math.abs(max / unit.div) >= 100 ? 0 : (unit.suffix === "億" || unit.suffix === "兆") && Math.abs(max / unit.div) < 10 ? 2 : 1)

/**
 * A value in a unit, with `digits` decimals ("1.2万", "$12.7M", "¥1,268万"); "<0.1万" (or
 * ">−0.1万") for a value that would round to zero. Without a unit, the whole number with
 * grouping ("9,913", "$812").
 */
export function inUnit(value: number, unit: Unit | null, ctx: NumberContext, money: boolean, digits = 1) {
  if (!unit) return plain(value, ctx, money, { maximumFractionDigits: 0, minimumFractionDigits: 0 })
  const scaled = value / unit.div
  const fixed = { minimumFractionDigits: digits, maximumFractionDigits: digits }
  if (value !== 0 && Math.round(scaled * 10 ** digits) === 0) {
    const step = 10 ** -digits
    return value > 0 ? `<${plain(step, ctx, money, fixed)}${unit.suffix}` : `>${plain(-step, ctx, money, fixed)}${unit.suffix}`
  }
  return `${plain(scaled, ctx, money, fixed)}${unit.suffix}`
}

/**
 * A column formatter: every value in the unit of the column's largest value, with the
 * same decimals (digitsFor), so a column reads "¥1,268万", "¥430万".
 */
export function columnFormat(max: number, ctx: NumberContext, money: boolean) {
  const unit = unitFor(max, ctx, money)
  const digits = unit ? digitsFor(max, unit) : 0
  return (value: number) => inUnit(value, unit, ctx, money, digits)
}

/**
 * Axis ticks: like a column, but a whole unit stays whole ("10K", "1万", "0.5万") and a
 * quarter step keeps both decimals ("0.25万", "0.75万"); zero is "0".
 */
export function axisFormat(max: number, ctx: NumberContext, money: boolean) {
  const unit = unitFor(max, ctx, money)
  return (value: number) => {
    if (!unit || value === 0) return plain(value, ctx, money, { maximumFractionDigits: 0, minimumFractionDigits: 0 })
    return `${plain(value / unit.div, ctx, money, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}${unit.suffix}`
  }
}

/**
 * A total in three figures: "$1.27M", "$12.7M", "$127M", "¥1.25億"; four in a ja 万 total
 * ("¥1,268万"), which has no decimals from 100 units.
 */
function short(value: number, ctx: NumberContext, money: boolean) {
  const unit = unitFor(value, ctx, money)!
  const scaled = Math.abs(value / unit.div)
  return inUnit(value, unit, ctx, money, scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2)
}

/** From here the headline is shortened, in every language (1億 = 100 million). */
const HEADLINE_SHORT = 1e8

/**
 * The headline total: the whole number, no decimals ("$1,234,567", "¥12,684,064"). From
 * 100 million (1億) it is shortened to three figures in every language ("$125M",
 * "¥1.25億", "$1.27B"), so it always fits its panel and en and ja read alike.
 */
export function fullFormat(value: number, ctx: NumberContext, money: boolean) {
  if (Math.abs(value) >= HEADLINE_SHORT) return short(value, ctx, money)
  return plain(value, ctx, money, { maximumFractionDigits: 0, minimumFractionDigits: 0 })
}

/** A single figure outside a column (the goal): whole below a million, else like a KPI total. */
export function shortFormat(value: number, ctx: NumberContext, money: boolean) {
  if (Math.abs(value) >= LONG) return short(value, ctx, money)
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
  if (Math.abs(value) >= LONG) return short(value, ctx, money)
  if (money && !sum) return plain(value, ctx, true)
  return fullFormat(value, ctx, money)
}
