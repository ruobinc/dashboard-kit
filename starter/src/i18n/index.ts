import { dashboardConfig } from "@/dashboard.config"
import { locales, type LocaleCode } from "./locales"

export { locales, type LocaleCode } from "./locales"

/** The active display language, from dashboard.config.ts. */
export const locale: LocaleCode = dashboardConfig.locale

/** UI strings for the active locale. */
export const t = locales[locale].messages

const MINUS = "\u2212" // "−", typographic minus

export function formatNumber(value: number, options?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat(locale, options).format(value)
}

export function formatCurrency(
  value: number,
  currency: string,
  options?: Intl.NumberFormatOptions
) {
  return formatNumber(value, { style: "currency", currency, ...options })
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
 * Dates are formatted in UTC by default so server and browser render the same
 * text. Pass `timeZone` to override.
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
 * Formats a change with ▲/▼ and an explicit +/− sign, as DESIGN.md requires.
 * Pass `kind: "percent"` with a fraction (0.125 → "▲ +12.5%").
 */
export function formatDelta(
  value: number,
  {
    kind = "percent",
    ...options
  }: { kind?: "percent" | "number" } & Intl.NumberFormatOptions = {}
): { text: string; direction: DeltaDirection } {
  const direction: DeltaDirection = value > 0 ? "up" : value < 0 ? "down" : "flat"
  const magnitude =
    kind === "percent"
      ? formatPercent(Math.abs(value), options)
      : formatNumber(Math.abs(value), options)
  if (direction === "flat") return { text: `±${magnitude}`, direction }
  const arrow = direction === "up" ? "▲" : "▼"
  const sign = direction === "up" ? "+" : MINUS
  return { text: `${arrow} ${sign}${magnitude}`, direction }
}
