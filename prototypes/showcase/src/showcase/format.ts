import { currency, locale, locales, t } from "@/i18n"

import { NET, OTHER, type Bucket } from "./data/model"
import { recipe } from "./recipe"
import { axisFormat, columnFormat, fullFormat, kpiFormat, shortFormat, type NumberContext } from "./numbers"
import { PERIOD_KEYS, periodLength, periodUnit, type KpiSpec, type PeriodUnit, type ViewSpec } from "./recipe.types"

/** A data value's display name in the active locale; OTHER is "Other". Values not listed stay as they are. */
export function displayValue(value: string) {
  return value === OTHER ? t.showcase.other : (t.showcase.values[value] ?? value)
}

/** A series' display name. */
export const seriesName = displayValue

/** The unit of the recipe's period: every date on the screen is one of its steps. */
export const unit = periodUnit(recipe)

/** Fills {days}, {weeks}, {months} or {quarters} in a period text from the recipe. */
export const withPeriod = (text: string) =>
  (Object.keys(PERIOD_KEYS) as PeriodUnit[]).reduce((s, u) => s.replaceAll(`{${u}s}`, u === unit ? String(periodLength(recipe)) : ""), text)

const SUFFIX = { day: "Days", week: "Weeks", month: "Months", quarter: "Quarters" } as const
type Kit = typeof t.showcaseKit
/** The names of the kit texts that exist for every unit, without their ending. */
type UnitStem = { [K in keyof Kit]: K extends `${infer S}Quarters` ? S : never }[keyof Kit]
/** The kit text for the period's unit: unitText("coilTurn") is "A turn of {count} weeks" for a recipe with weeks. */
export const unitText = (stem: UnitStem): string => t.showcaseKit[`${stem}${SUFFIX[unit]}`]

const ctx: NumberContext = {
  locale,
  currency,
  compactMoney: locales[locale].compactCurrencies === "all" || (locales[locale].compactCurrencies as readonly string[]).includes(currency),
}
const money = recipe.data.measure.format === "currency"

/**
 * The main measure's formats (numbers.ts): `full` for the headline; `short` for a lone figure such as the goal; `figure` for panel and
 * tooltip columns, in one unit chosen from the column's largest value (`max`), so a
 * column never mixes "1.2万" and "9,913"; `axis` for chart ticks, from the top tick.
 */
export const measure = {
  full: (v: number) => fullFormat(v, ctx, money),
  /** One figure outside a column (the goal): three figures from a million. */
  short: (v: number) => shortFormat(v, ctx, money),
  figure: (v: number, max: number = v) => columnFormat(max, ctx, money)(v),
  axis: (v: number, max: number = v) => axisFormat(max, ctx, money)(v),
}

/** A change with its sign: "+$12,300", "−$4,100", "±0". `text`: the amount without one. */
export const signed = (v: number, text: string) => `${v > 0 ? "+" : v < 0 ? "−" : "±"}${text}`

/** A KPI value in its format: totals without decimals, averages with the currency's own digits. */
export function formatKpi(value: number | null, kpi: KpiSpec) {
  return kpiFormat(value, kpi.format, "sum" in kpi.formula, ctx)
}

const utc = (day: string) => new Date(`${day}T00:00:00Z`)

export const dayLabel = (day: string) =>
  new Intl.DateTimeFormat(locale, { timeZone: "UTC", month: "short", day: "numeric" }).format(utc(day))

export const hourLabel = (hour: string) =>
  new Intl.DateTimeFormat(locale, { timeZone: "UTC", hour: "numeric" }).format(
    new Date(Date.UTC(2026, 0, 1, Number(hour)))
  )

/** `month` is "YYYY-MM". Short on the axis ("Jan", "1月"); with the year in the tooltip. */
export const monthLabel = (month: string, withYear = false) =>
  new Intl.DateTimeFormat(locale, { timeZone: "UTC", month: "short", ...(withYear ? { year: "numeric" } : {}) }).format(utc(`${month}-01`))

/** `quarter` is its first month, "2026-10": "Oct – Dec 2026", "2026年10月～12月". Its months, not "Q4": business years start in different months. */
export const quarterLabel = (quarter: string, year: "full" | "short" | "none" = "full") => {
  const from = utc(`${quarter}-01`)
  const to = new Date(from)
  to.setUTCMonth(to.getUTCMonth() + 2)
  const months = new Intl.DateTimeFormat(locale, { timeZone: "UTC", month: "short" }).formatRange(from, to)
  // Not Intl's own range with a year: in Japanese that is "2026/10～2026/12".
  if (year === "none") return months
  const [text, digits] = year === "full" ? [t.showcaseKit.quarterOf, quarter.slice(0, 4)] : [t.showcaseKit.quarterShort, quarter.slice(2, 4)]
  return text.replace("{months}", months).replace("{year}", digits)
}

/** `weekday` is a getUTCDay() number as text. 2026-01-04 was a Sunday. */
export const weekdayLabel = (weekday: string) =>
  new Intl.DateTimeFormat(locale, { timeZone: "UTC", weekday: "short" }).format(
    new Date(Date.UTC(2026, 0, 4 + Number(weekday)))
  )

/** A weekday's full name from its getUTCDay() number ("Monday", "月曜日"). */
export const weekdayLong = (weekday: number) =>
  new Intl.DateTimeFormat(locale, { timeZone: "UTC", weekday: "long" }).format(new Date(Date.UTC(2026, 0, 4 + weekday)))

/** A bucket's short name, on the chart. */
export function bucketName(view: ViewSpec, b: Bucket) {
  if (b.id === OTHER) return t.showcase.other
  if (b.id === NET) return t.showcaseKit.netChange
  if ("date" in view.by) return view.by.date === "weekday" ? weekdayLabel(b.id) : stepShort(b.id)
  return view.by.label === "hour" ? hourLabel(b.id) : displayValue(b.id)
}

/** A bucket's full name, in the tooltip: the short name and its detail. */
export function bucketTitle(view: ViewSpec, b: Bucket) {
  const name = "date" in view.by && view.by.date !== "weekday" && b.id !== OTHER ? stepLabel(b.id) : bucketName(view, b)
  return b.detail ? `${name} · ${displayValue(b.detail)}` : name
}

/** A step's name (data/steps.ts): "Dec 2", "week of Dec 2", or with its year "Dec 2026", "Oct – Dec 2026". */
export const stepLabel = (step: string | undefined) => {
  if (step === undefined) return ""
  if (unit === "week") return t.showcaseKit.weekOf.replace("{day}", dayLabel(step))
  return unit === "quarter" ? quarterLabel(step) : unit === "month" ? monthLabel(step, true) : dayLabel(step)
}

/** A step's name where many stand side by side: a week by its day; months and quarters without the year, as long as each comes once. */
export const stepShort = (step: string) => (unit === "quarter" ? quarterLabel(step, periodLength(recipe) > 4 ? "short" : "none") : unit === "month" ? monthLabel(step) : dayLabel(step))

/** The same with the year of months and quarters, for an axis that may cross one. */
export const stepAxis = (step: string) => (unit === "week" ? dayLabel(step) : stepLabel(step))
