// The showcase looks. A look is the surface of the screen: its colors, panels, heading
// font, figure weight and backdrop live only in src/globals.css under
// [data-look="<name>"]; its motion character lives here. Code refers to a look by name
// and nothing else. Each look has a description (looks/<name>.md, read when dealing
// candidates) and a sample image (looks/<name>.png).
export const LOOKS = ["editorial-paper", "tactile-pop", "obsidian-stage", "precision-glass", "swiss-poster", "blueprint", "risograph", "aurora-night"] as const
export type LookName = (typeof LOOKS)[number]

/**
 * How the main chart moves: `ms` long with the look's own easing. A view switch is the slow
 * speed (600–900 ms, per look); a data update (a filter tab, a series checkbox) is the fast
 * speed, UI_MOTION (300 ms at most, the same for every look). `stagger`: the share of the
 * move over which marks start one after another, left to right (default STAGGER).
 */
export type LookMotion = { ms: number; ease: "calm" | "bouncy" | "heavy" | "crisp" | "snap" | "spring"; stagger?: number; /** The first part of `ms`: old marks join into common bands before new ones leave them (morph.ts). */ fold?: number }

/** Marks start over the first fifth of a view switch, left to right: a wave, not a jump. */
export const STAGGER = 0.2

/** The fast speed: data updates glide into place, all at once. */
export const UI_MOTION: LookMotion = { ms: 280, ease: "crisp", stagger: 0 }

/** Number roll of the KPI figures on a data update: the fast speed too. */
export const ROLL_MS = 280

/**
 * The particles layout's motion (stop M): a scene change takes the look's own time and easing
 * plus `extraMs`, because the dots start over a longer stagger and curve on their way (`arc`:
 * the bend, as a share of the distance). The entrance plays once.
 */
export const PARTICLE_MOTION = { extraMs: 200, stagger: 0.35, arc: 0.16, entrance: { ms: 1500, stagger: 0.45, arc: 0.25 } } as const

/**
 * The deck layout's motion (stop O): between scenes that cut the total differently, the old marks
 * first join into one band per series (`fold` ms), then the new ones leave the bands in the
 * look's own time. The entrance plays once: the first view rises from below.
 */
export const DECK_MOTION = { fold: 480, entrance: { ms: 1100, ease: "crisp", stagger: 0.45 } } as const satisfies { fold: number; entrance: LookMotion }

/**
 * The mosaic layout's motion (stop Q): the columns level out to the overall mix (`level` ms), are
 * cut anew unseen, and part again in the look's own time. The entrance plays once: they rise.
 */
export const MOSAIC_MOTION = { level: 420, stagger: 0.25, entrance: { ms: 1100, ease: "crisp", stagger: 0.45 } } as const satisfies { level: number; stagger: number; entrance: LookMotion }

/**
 * The split map's motion (stop R): the things fly out of their group (or back into it) in the look's
 * time plus `extraMs`, starting over `stagger`, on a slightly bent way. The entrance plays once.
 */
export const SPLIT_MOTION = { extraMs: 250, stagger: 0.3, arc: 0.1, entrance: { ms: 1100, ease: "spring", stagger: 0.35 } } as const satisfies { extraMs: number; stagger: number; arc: number; entrance: LookMotion }

/** Time per scene while a scene bar plays. */
export const SCENE_MS = 3200
/** The same for the drop layout: the balls fall and come to rest first. */
export const DROP_SCENE_MS = 5200
/** The guess layout: how long the real line takes to run over the drawing, and how long play waits, then draws a line of its own. */
export const GUESS_MOTION = { reveal: 1900, wait: 700, draw: 1300 } as const
/** The same for the guess layout: waiting, drawing, the real line, and time to read. */
export const GUESS_SCENE_MS = 7000
/** The zipper layout: how far it opens by itself (a share of the period), and how long play takes to open it, in ms. */
export const ZIPPER_MOTION = { open: 2600, play: 4600 } as const
/**
 * The strings layout: how much later a string answers for each step it moves later, in s, and how long play lets the plucked strings ring before it lays the best match over, in ms.
 */
export const STRINGS_MOTION = { echo: 0.16, wait: 2600 } as const
/** The balloons layout: when the closest race runs by itself, how long it is shown, and how long a press is before it fills, in ms. */
export const BALLOONS_MOTION = { wait: 1700, show: 4200, hold: 260 } as const
/** The droplets layout: when two drops run together by themselves, and how long their sum is shown, in ms. */
export const DROPLETS_MOTION = { wait: 2000, show: 4200 } as const
/** The knock-out layout: when a part flies out by itself, and how long the towers stand without it, in ms. */
export const KNOCKOUT_MOTION = { wait: 2200, show: 4600 } as const
/** The balance layout: when the pans are loaded by themselves, and the time from one weight to the next, in ms. */
export const BALANCE_MOTION = { wait: 900, each: 260 } as const
/** The water layout: when the water comes up to the average, in ms. */
export const WATER_MOTION = { wait: 1100 } as const
/** The jack-in-the-box and the stepping stones: when the first thing opens by itself, in ms. */
export const CAUSES_MOTION = { wait: 2400 } as const
/** Town, bead curtain and tablecloth while they play: how long the picture stands before it is turned, pulled out or uncovered, in ms. */
export const GRID_MOTION = { wait: 2300 } as const
/** The same for the layouts that play with one thing (plays.ts). */
export const PLAY_SCENE_MS = 7000
/** The trails take their time: one run, then a few seconds to read what it came to. */
export const TRAIL_SCENE_MS = 18000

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
  // A real spring: a little give at the end, like paper settling.
  risograph: { ms: 750, ease: "spring" },
  // Slow and weighty, like light drifting across the sky.
  "aurora-night": { ms: 850, ease: "heavy" },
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
