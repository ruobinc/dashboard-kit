import { formatDelta, formatPercent, t } from "@/i18n"
import type { HeadlineParts } from "@/i18n/messages/en"

/** Known region keys get a translated label; anything else (real Tableau values) shows as-is. */
export function regionLabel(region: string) {
  return (t.regions as Record<string, string>)[region] ?? region
}

/**
 * The pieces a conclusion headline needs: direction and size of a relative
 * change, already formatted (DESIGN.md: Headlines and annotations).
 */
export function headlineParts(
  value: number | null,
  previous: number | null,
  scope: string | null,
  leader: string | null
): HeadlineParts | null {
  if (value == null || !previous) return null
  const change = (value - previous) / previous
  const { direction, text } = formatDelta(change)
  return {
    scope,
    direction,
    change: formatPercent(Math.abs(change)),
    // formatDelta gives "▲ +6.1%": keep only the signed number.
    signedChange: text.replace(/^[▲▼]\s*/, ""),
    leader,
  }
}
