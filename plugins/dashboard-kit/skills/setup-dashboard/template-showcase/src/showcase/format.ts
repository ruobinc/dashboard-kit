import { formatCurrency, formatCurrencyAxis, formatNumber, formatPercent, locale, t } from "@/i18n"

import { OTHER, type Bucket } from "./data/model"
import { recipe } from "./recipe"
import type { Format, ViewSpec } from "./recipe.types"

/** A data value's display name in the active locale; OTHER is "Other". Values not listed stay as they are. */
export function displayValue(value: string) {
  return value === OTHER ? t.showcase.other : (t.showcase.values[value] ?? value)
}

/** A series' display name. */
export const seriesName = displayValue

/** Fills {days} or {months} in a period text from the recipe. */
export const withPeriod = (text: string) =>
  text.replaceAll("{days}", String(recipe.data.periodDays ?? "")).replaceAll("{months}", String(recipe.data.periodMonths ?? ""))

const money = (v: number) => formatCurrency(v, { maximumFractionDigits: 0 })
const moneyExact = (v: number) => formatCurrency(v, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const count = (v: number) => formatNumber(v, { maximumFractionDigits: 0 })
/**
 * A short count: compact when the locale abbreviates it ("12K", "1.9万"), else the
 * whole number with grouping ("9,927"), never "9927.0".
 */
function countShort(v: number, figure = false) {
  const options = { notation: "compact", maximumFractionDigits: 1, minimumFractionDigits: figure ? 1 : 0 } as const
  const compact = new Intl.NumberFormat(locale, options)
  return compact.formatToParts(v).some((p) => p.type === "compact") ? compact.format(v) : count(v)
}

/**
 * The main measure's formats: `full` for the headline, `figure` for panel and
 * tooltip columns (compact figures always have one decimal, so columns line up), `axis` for chart ticks.
 */
export const measure =
  recipe.data.measure.format === "currency"
    ? { full: money, figure: (v: number) => formatCurrencyAxis(v, undefined, { minimumFractionDigits: 1 }), axis: (v: number) => formatCurrencyAxis(v) }
    : { full: count, figure: (v: number) => countShort(v, true), axis: (v: number) => countShort(v) }

/** A KPI value in its format. */
export function formatKpi(value: number | null, format: Format) {
  if (value == null) return "–"
  if (format === "currency") return moneyExact(value)
  if (format === "count") return count(value)
  if (format === "percent") return formatPercent(value, { minimumFractionDigits: 1 })
  return formatNumber(value, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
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

/** `weekday` is a getUTCDay() number as text. 2026-01-04 was a Sunday. */
export const weekdayLabel = (weekday: string) =>
  new Intl.DateTimeFormat(locale, { timeZone: "UTC", weekday: "short" }).format(
    new Date(Date.UTC(2026, 0, 4 + Number(weekday)))
  )

/** A bucket's short name, on the chart. */
export function bucketName(view: ViewSpec, b: Bucket) {
  if (b.id === OTHER) return t.showcase.other
  if ("date" in view.by) return view.by.date === "day" ? dayLabel(b.id) : view.by.date === "month" ? monthLabel(b.id) : weekdayLabel(b.id)
  return view.by.label === "hour" ? hourLabel(b.id) : displayValue(b.id)
}

/** A bucket's full name, in the tooltip: the short name and its detail. */
export function bucketTitle(view: ViewSpec, b: Bucket) {
  const name = "date" in view.by && view.by.date === "month" && b.id !== OTHER ? monthLabel(b.id, true) : bucketName(view, b)
  return b.detail ? `${name} · ${displayValue(b.detail)}` : name
}
