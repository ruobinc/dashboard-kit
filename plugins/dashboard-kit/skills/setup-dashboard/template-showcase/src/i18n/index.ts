import { dashboardConfig } from "@/dashboard.config"
import { locales, type LocaleCode } from "./locales"

export { locales, type LocaleCode } from "./locales"

/**
 * Dev only: ?locale=<code> in the URL overrides the configured language, so the
 * QA page can show every language. Builds always use dashboard.config.ts.
 */
function localeFromUrl(): LocaleCode | null {
  if (!import.meta.env?.DEV || typeof window === "undefined") return null
  const value = new URLSearchParams(window.location.search).get("locale")
  return value && value in locales ? (value as LocaleCode) : null
}

/** The active display language, from dashboard.config.ts. */
export const locale: LocaleCode = localeFromUrl() ?? dashboardConfig.locale

/** The currency of money values, from dashboard.config.ts. */
export const currency: string = dashboardConfig.currency

/** UI strings for the active locale. */
export const t = locales[locale].messages

const MINUS = "\u2212" // "−", typographic minus

export function formatNumber(value: number, options?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat(locale, options).format(value)
}

export function formatCurrency(
  value: number,
  options?: Intl.NumberFormatOptions,
  currencyCode: string = currency
) {
  return formatNumber(value, { style: "currency", currency: currencyCode, ...options })
}

/** Whether this locale's compact units (K/M, 万/億) suit the currency. */
function canCompact(currencyCode: string) {
  const allowed: "all" | readonly string[] = locales[locale].compactCurrencies
  return allowed === "all" || allowed.includes(currencyCode)
}

/**
 * Short money labels for chart axes: "$60K" in English, "¥6万" for yen in
 * Japanese. When the locale's compact units don't suit the currency, K/M are
 * used instead ("$60K" in Japanese too), so labels never mix like "$6万".
 */
export function formatCurrencyAxis(value: number, currencyCode: string = currency, options?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat(canCompact(currencyCode) ? locale : "en", {
    style: "currency",
    currency: currencyCode,
    notation: "compact",
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
    ...options,
  }).format(value)
}

/** `ratio` is a fraction: 0.125 → "12.5%". */
export function formatPercent(ratio: number, options?: Intl.NumberFormatOptions) {
  return formatNumber(ratio, {
    style: "percent",
    maximumFractionDigits: 1,
    ...options,
  })
}

/**
 * Dates are formatted in UTC by default: the data's "YYYY-MM-DD" days are UTC
 * midnights, so this keeps them on the same day in every time zone. Pass
 * `timeZone` to override.
 */
export function formatDate(
  date: Date | string | number,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium" }
) {
  return new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options }).format(
    new Date(date)
  )
}

export type DeltaDirection = "up" | "down" | "flat"

/**
 * - "relative": relative change of an amount or count, as a fraction
 *   (0.126 → "▲ +12.6%").
 * - "points": difference between two rates, as a fraction
 *   (0.031 − 0.027 = 0.004 → "▲ +0.4pt").
 * - "number": plain difference (12 → "▲ +12").
 */
export type DeltaKind = "relative" | "points" | "number"

/** Formats a change with ▲/▼ and an explicit +/− sign, as DESIGN.md requires. */
export function formatDelta(
  value: number,
  { kind = "relative", ...options }: { kind?: DeltaKind } & Intl.NumberFormatOptions = {}
): { text: string; direction: DeltaDirection } {
  const rounded =
    kind === "points"
      ? Math.round(value * 1000) / 10
      : kind === "relative"
        ? Math.round(value * 1000) / 1000
        : value
  const direction: DeltaDirection = rounded > 0 ? "up" : rounded < 0 ? "down" : "flat"
  const abs = Math.abs(rounded)
  const magnitude =
    kind === "relative"
      ? formatPercent(abs, options)
      : kind === "points"
        ? `${formatNumber(abs, { minimumFractionDigits: 1, maximumFractionDigits: 1, ...options })}${t.units.points}`
        : formatNumber(abs, options)
  if (direction === "flat") return { text: `±${magnitude}`, direction }
  const arrow = direction === "up" ? "▲" : "▼"
  const sign = direction === "up" ? "+" : MINUS
  return { text: `${arrow} ${sign}${magnitude}`, direction }
}
