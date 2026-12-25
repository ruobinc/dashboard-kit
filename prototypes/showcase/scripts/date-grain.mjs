// How often a date column has a date, and the period key of the recipe that goes with it (SHOWCASE.md section 3).

const DAY = 86400000

/** `days`: dates as "2026-12-31". A sentence for the profile. */
export function grainOf(days) {
  const dates = [...new Set(days)].sort()
  const months = new Set(dates.map((d) => d.slice(0, 7))).size
  const gaps = dates.slice(1).map((d, i) => Math.round((Date.parse(d) - Date.parse(dates[i])) / DAY))
  const mostly = (fits) => gaps.length >= 2 && gaps.filter(fits).length > gaps.length / 2
  if (gaps.every((g) => g % 7 === 0) && mostly((g) => g === 7)) return `weekly (one date a week, ${dates.length} weeks): use periodWeeks`
  if (dates.length > months) return `${dates.length} dates over ${months} months: daily, use periodDays (or periodMonths, periodQuarters for whole months, quarters)`
  // Month starts or month ends three months apart.
  if (gaps.every((g) => g >= 88) && mostly((g) => g <= 93)) return `quarterly (one date a quarter, ${dates.length} quarters): use periodQuarters`
  return `monthly (one date per month, ${months} months): use periodMonths, or periodQuarters for whole quarters`
}
