// The showcase looks. A look is the surface of the screen: its colors, panels, heading
// font, figure weight and backdrop live only in src/globals.css under
// [data-look="<name>"]; its motion character lives here. Code refers to a look by name
// and nothing else. Each look has a description (looks/<name>.md, read when dealing
// candidates) and a sample image (looks/<name>.png).
export const LOOKS = ["editorial-paper", "tactile-pop", "obsidian-stage", "precision-glass", "swiss-poster", "blueprint"] as const
export type LookName = (typeof LOOKS)[number]

/** How the main chart moves when the view changes: 600–900 ms, the look's own easing. */
export type LookMotion = { ms: number; ease: "calm" | "bouncy" | "heavy" | "crisp" | "snap" }

export const LOOK_MOTION: Record<LookName, LookMotion> = {
  // Settles quietly, like a page turning.
  "editorial-paper": { ms: 850, ease: "calm" },
  // A small overshoot, then rest: it feels pressed.
  "tactile-pop": { ms: 700, ease: "bouncy" },
  // Slow start and a long, smooth landing, for a dark room.
  "obsidian-stage": { ms: 900, ease: "heavy" },
  // Quick out, exact stop.
  "precision-glass": { ms: 650, ease: "crisp" },
  // Fast off the mark, a firm stop: a poster has no wobble.
  "swiss-poster": { ms: 600, ease: "snap" },
  // Even and unhurried, like a line drawn with a ruler.
  blueprint: { ms: 800, ease: "calm" },
}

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
