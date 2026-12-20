// The showcase palettes. Their colors live only in src/globals.css under
// [data-palette="<name>"]; code refers to a palette by name and nothing else.
export const PALETTES = ["harbor", "coast", "dusk"] as const
export type PaletteName = (typeof PALETTES)[number]

/** Tailwind classes per product position, written out so Tailwind finds them. */
export const SERIES_FILL = ["fill-series-1", "fill-series-2", "fill-series-3", "fill-series-4", "fill-series-5", "fill-series-6"]
export const SERIES_BG = ["bg-series-1", "bg-series-2", "bg-series-3", "bg-series-4", "bg-series-5", "bg-series-6"]
export const ON_SERIES_TEXT = [
  "text-on-series-1",
  "text-on-series-2",
  "text-on-series-3",
  "text-on-series-4",
  "text-on-series-5",
  "text-on-series-6",
]
export const ON_SERIES_FILL = [
  "fill-on-series-1",
  "fill-on-series-2",
  "fill-on-series-3",
  "fill-on-series-4",
  "fill-on-series-5",
  "fill-on-series-6",
]
