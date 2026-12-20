import { formatCurrency, formatCurrencyAxis, formatNumber, locale, t } from "@/i18n"

import { OTHER } from "./data/model"

/** A product's display name; OTHER collects the products past the sixth. */
export function productName(product: string) {
  return product === OTHER ? t.showcase.other : displayValue(product)
}

/** A data value's display name in the active locale (values not listed stay as they are). */
export function displayValue(value: string) {
  return t.showcase.values[value] ?? value
}

export const money = (v: number) => formatCurrency(v, { maximumFractionDigits: 0 })
export const moneyExact = (v: number) => formatCurrency(v, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const moneyShort = (v: number) => formatCurrencyAxis(v)
/** Short money with one decimal always ("$310.0K"), so figures in a column line up. */
export const moneyFigure = (v: number) => formatCurrencyAxis(v, undefined, { minimumFractionDigits: 1 })
export const count = (v: number) => formatNumber(v, { maximumFractionDigits: 0 })
export const decimal = (v: number) => formatNumber(v, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const utc = (day: string) => new Date(`${day}T00:00:00Z`)

export const dayLabel = (day: string) =>
  new Intl.DateTimeFormat(locale, { timeZone: "UTC", month: "short", day: "numeric" }).format(utc(day))

export const hourLabel = (hour: string) =>
  new Intl.DateTimeFormat(locale, { timeZone: "UTC", hour: "numeric" }).format(
    new Date(Date.UTC(2026, 0, 1, Number(hour)))
  )

/** `weekday` is a getUTCDay() number as text. 2026-01-04 was a Sunday. */
export const weekdayLabel = (weekday: string) =>
  new Intl.DateTimeFormat(locale, { timeZone: "UTC", weekday: "short" }).format(
    new Date(Date.UTC(2026, 0, 4 + Number(weekday)))
  )
