import type { LocaleCode } from "@/i18n/locales"

/**
 * Project-wide settings for this dashboard.
 * - locale: display language ("en" | "ja").
 * - currency: ISO 4217 code of the money values in the data. Independent of
 *   the display language, so a Japanese screen can show "USD".
 * - mode: "standard" for everyday use (only small responses to the viewer's
 *   own actions), "demo" for presentations (one showpiece per screen).
 *   See DESIGN.md, Motion & Micro-interaction.
 */
export const dashboardConfig = {
  locale: "en",
  currency: "USD",
  mode: "standard",
} as const satisfies { locale: LocaleCode; currency: string; mode: "standard" | "demo" }
