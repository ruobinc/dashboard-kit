import type { FieldMap } from "./types"

// The one place that knows what each logical field is called in each source.
// - csv:     column names in data/showcase.csv (dev server)
// - tableau: field captions in the Tableau data source named tableauDataSourceName
// The Tableau captions below are assumptions: confirm them before publishing.

export const tableauDataSourceName = "Hotel Bookings"

export const showcaseCsvFields = {
  date: "date",
  hotel: "hotel",
  region: "region",
  channel: "channel",
  roomType: "room_type",
  bookings: "bookings",
  roomNights: "room_nights",
  revenue: "revenue_jpy",
  cancellations: "cancellations",
} as const satisfies FieldMap

export const showcaseTableauFields = {
  date: "Date",
  hotel: "Hotel",
  region: "Region",
  channel: "Channel",
  roomType: "Room Type",
  bookings: "Bookings",
  roomNights: "Room Nights",
  revenue: "Revenue Jpy",
  cancellations: "Cancellations",
} as const satisfies Record<keyof typeof showcaseCsvFields, string>

export type ShowcaseField = keyof typeof showcaseCsvFields
