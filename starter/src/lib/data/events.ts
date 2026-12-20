// Dated events to mark on time-series charts (DESIGN.md: annotations).
// The label is a key under `annotation.events` in the locale messages.
// Replace these with your own (campaigns, releases, outages). Events outside
// the period on screen are simply not drawn.

export type ChartEvent = { date: string; label: "campaign" }

export const chartEvents: ChartEvent[] = [{ date: "2026-12-04", label: "campaign" }]
