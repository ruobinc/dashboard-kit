import * as React from "react"

import type { Scale } from "./chart/views"
import type { Filter, RankItem, ShowcaseModel } from "./data/model"
import type { DeckRest, SceneFact } from "./data/deck"
import type { Drop } from "./data/drop"
import type { Guess } from "./data/guess"
import type { Magnets } from "./data/magnets"
import type { MosaicScene } from "./data/mosaic"
import type { ParticleScene } from "./data/particles"
import type { SplitMap } from "./data/splitMap"
import type { Versus } from "./data/versus"
import type { Adjust, Timeline } from "./data/timeline"
import type { LookName } from "./looks"
import type { Play } from "./plays"
import type { LayoutName, ViewKey } from "./recipe.types"
import type { Selection } from "./select"

export type LoadState = "loading" | "empty" | "error" | "ready"

/** A finished guess: the line (chart/stroke.ts) and who drew it, the viewer or the kit while it plays. */
export type GuessAnswer = { line: number[]; by: "viewer" | "kit" }

/** What the picture says right now, in the headline's place: a line, one figure or name in large type, and a line under it. */
export type Saying = { lead: string; value: string; note: string; /** What the note leaves out: it opens on touch. */ more?: string[] }

export type ShowcaseState = {
  status: LoadState
  model: ShowcaseModel | null
  filter: Filter
  view: ViewKey
  setFilterValue: (value: string | null) => void
  toggleSeries: (series: string) => void
  setView: (view: ViewKey) => void
  /** The screen's one selection (select.ts): what every part keeps bright. */
  selection: Selection | null
  /** Clicking: the same selection again clears it; null clears. */
  select: (next: Selection | null) => void
  /** A short-lived selection while the pointer is on a series row; null when it leaves. */
  peek: (series: string | null) => void
  /** Amounts or shares (views.ts); only bars and the dumbbell can show shares. */
  scale: Scale
  setScale: (scale: Scale) => void
  /** Every ranked thing under the current filter, in rank order (for "you are here"). */
  ranked: RankItem[]
  layout: LayoutName
  look: LookName
  /** The finished screen's switch (`recipe.switcher`): the same data in another layout. */
  setLayout: (layout: LayoutName) => void
  /** A filter tab the viewer set on another layout and this one cannot apply; null when there is none. */
  dropped: string | null
  /** The timeline layout's running sums for the current filter; null in the stage layout. */
  timeline: Timeline | null
  /** The timeline's two moments, as step indexes: compare from `from`, everything shows up to `to`. */
  span: { from: number; to: number }
  setSpan: (span: { from: number; to: number }) => void
  playing: boolean
  setPlaying: (playing: boolean) => void
  /** The particles layout: its scenes, the dots per series and the amount of one dot; null in other layouts. */
  particles: { scenes: ParticleScene[]; counts: number[]; unit: number } | null
  /** The face-off layout: its data and the two things shown, left and right; `touch` stops playing. Null in other layouts. */
  versus: { data: Versus; sides: [string, string]; setSide: (side: 0 | 1, id: string) => void; touch: () => void } | null
  /** The mosaic layout: its cuts; null in other layouts. */
  mosaic: { scenes: MosaicScene[] } | null
  /** The split map layout: its levels and things; null in other layouts. */
  split: SplitMap | null
  /** The drop layout: its balls and bins; null in other layouts. */
  drop: Drop | null
  /** The magnets layout: its things and their properties; null in other layouts. */
  magnets: Magnets | null
  /** The guess layout: its line and scenes, the shown scene's guess and whether the real line has run. Null in other layouts. */
  guess: { data: Guess; answer: GuessAnswer | null; open: boolean } | null
  /** The layouts that play with one thing (plays.ts): their data; null in other layouts. */
  play: Play | null
  /** What the chart of those layouts says now; null until it has said something. */
  saying: Saying | null
  /** The scene bar's own button: shakes the balls (drop), puts the magnets back (magnets), clears the drawing (guess), or what playAct says (plays.ts). */
  act: () => void
  /** The deck layout: the shown scene's view and its statement; null in other layouts. */
  deck: { view: ViewKey; fact: SceneFact | null; rest: DeckRest | null } | null
  /** Index of the shown scene (particles, deck, mosaic, drop, magnets, guess), level (split map) or breakdown (face-off). */
  scene: number
  setScene: (scene: number) => void
  /** Timeline (stop J): a ranked thing left out of every sum, or null. */
  without: string | null
  setWithout: (id: string | null) => void
  /** Timeline (stop J): the What-if assumption, a series and its change this period (0.1 = +10%), or null. */
  lift: { series: string; by: number } | null
  setLift: (lift: { series: string; by: number } | null) => void
  /** What the timeline's numbers are adjusted by: index, without and lift together (timeline.ts). */
  adjust: Adjust
}

export const ShowcaseContext = React.createContext<ShowcaseState | null>(null)

export function useShowcase() {
  const state = React.useContext(ShowcaseContext)
  if (!state) throw new Error("useShowcase must be used inside ShowcaseContext")
  return state
}
