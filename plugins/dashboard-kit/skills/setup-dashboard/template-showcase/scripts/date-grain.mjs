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

/** The last month of the quarter that a month ("2026-01") lies in. */
export const quarterEnd = (month) => `${month.slice(0, 5)}${String(Math.ceil(Number(month.slice(5, 7)) / 3) * 3).padStart(2, "0")}`

/** The time that dates cover, in words: a quarter dated 2026-01-01 runs to March, so its data does not end in January. */
export function spanOf(days) {
  const dates = [...days].sort()
  const grain = grainOf(dates)
  if (grain.startsWith("quarterly")) return `${quarterEnd(dates[0]).slice(0, 5)}${String(Number(quarterEnd(dates[0]).slice(5)) - 2).padStart(2, "0")} to ${quarterEnd(dates.at(-1))} (by quarter)`
  if (grain.startsWith("monthly")) return `${dates[0].slice(0, 7)} to ${dates.at(-1).slice(0, 7)} (by month)`
  return `${dates[0]} to ${dates.at(-1)}`
}
