import { currency, locale, locales, t } from "@/i18n"

import { NET, OTHER, type Bucket } from "./data/model"
import { recipe } from "./recipe"
import { axisFormat, columnFormat, fullFormat, kpiFormat, shortFormat, type NumberContext } from "./numbers"
import type { KpiSpec, ViewSpec } from "./recipe.types"

/** A data value's display name in the active locale; OTHER is "Other". Values not listed stay as they are. */
export function displayValue(value: string) {
  return value === OTHER ? t.showcase.other : (t.showcase.values[value] ?? value)
}

/** A series' display name. */
export const seriesName = displayValue

/** Fills {days} or {months} in a period text from the recipe. */
export const withPeriod = (text: string) =>
  text.replaceAll("{days}", String(recipe.data.periodDays ?? "")).replaceAll("{months}", String(recipe.data.periodMonths ?? ""))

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
  if ("date" in view.by) return view.by.date === "day" ? dayLabel(b.id) : view.by.date === "month" ? monthLabel(b.id) : weekdayLabel(b.id)
  return view.by.label === "hour" ? hourLabel(b.id) : displayValue(b.id)
}

/** A bucket's full name, in the tooltip: the short name and its detail. */
export function bucketTitle(view: ViewSpec, b: Bucket) {
  const name = "date" in view.by && view.by.date === "month" && b.id !== OTHER ? monthLabel(b.id, true) : bucketName(view, b)
  return b.detail ? `${name} · ${displayValue(b.detail)}` : name
}

/** A timeline step's name: a day ("Dec 2") or a month with its year ("Dec 2026"). */
export const stepLabel = (step: string | undefined) => (step === undefined ? "" : step.length === 7 ? monthLabel(step, true) : dayLabel(step))
