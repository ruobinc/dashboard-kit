import type { LocaleCode } from "@/i18n/locales"

/**
 * Project-wide settings for this dashboard.
 * Change `locale` to switch the display language ("en" | "ja").
 */
export const dashboardConfig = {
  locale: "en",
} as const satisfies { locale: LocaleCode }
