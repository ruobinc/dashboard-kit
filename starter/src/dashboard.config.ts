import type { LocaleCode } from "@/i18n/locales"

/**
 * Project-wide settings for this dashboard.
 * - locale: display language ("en" | "ja").
 * - currency: ISO 4217 code of the money values in the data. Independent of
 *   the display language, so a Japanese screen can show "USD".
 */
export const dashboardConfig = {
  locale: "en",
  currency: "USD",
} as const satisfies { locale: LocaleCode; currency: string }
