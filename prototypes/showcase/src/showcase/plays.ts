import { t } from "@/i18n"

import { cardsData, type Cards } from "./data/cards"
import type { ShowcaseModel } from "./data/model"
import { zipperData, type Zipper } from "./data/zipper"
import { displayValue } from "./format"
import type { LayoutName, ViewKey } from "./recipe.types"

// The layouts that play with one thing on a table (zipper, hand of cards): what the shared parts of
// the screen (headline, key, scene bar) need to know of each.

export type Play = { layout: "zipper"; data: Zipper } | { layout: "cards"; data: Cards }

export function playOf(layout: LayoutName, model: ShowcaseModel): Play | null {
  const made = <L extends Play["layout"], D>(layout: L, data: D | null) => data && { layout, data }
  if (layout === "zipper") return made(layout, zipperData(model))
  if (layout === "cards") return made(layout, cardsData(model))
  return null
}

/** The names in the scene bar. */
export function playScenes(play: Play): { id: string; name: string }[] {
  if (play.layout === "zipper") return play.data.pairs.map((p) => ({ id: p.id, name: p.names.map(displayValue).join(" × ") }))
  return play.data.scenes.map((s) => ({ id: s.id, name: s.kind === "series" ? t.showcaseKit.sceneSeries : s.kind === "weekday" ? t.showcaseKit.weekday : t.showcase.views[s.id as ViewKey] }))
}

/** The names behind the colors, in color order; none when the picture names them itself. */
export function playColors(play: Play, scene: number): string[] {
  return play.layout === "zipper" ? play.data.pairs[scene].names : []
}

/** What the scene bar's own button does. */
export function playAct(play: Play): string {
  return { zipper: t.showcaseKit.zipperAct, cards: t.showcaseKit.cardsAct }[play.layout]
}
