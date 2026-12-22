import { t } from "@/i18n"

import { balloonsData, type Balloons } from "./data/balloons"
import { cardsData, type Cards } from "./data/cards"
import { dropletsData, type Drops } from "./data/droplets"
import type { ShowcaseModel } from "./data/model"
import { stringsData, type Strings } from "./data/strings"
import { zipperData, type Zipper } from "./data/zipper"
import { displayValue, withPeriod } from "./format"
import { recipe } from "./recipe"
import { periodUnit, versusField, type LayoutName, type ViewKey } from "./recipe.types"

// The layouts that play with one thing on a table (zipper, hand of cards, strings, balloons, droplets): what the shared parts of
// the screen (headline, key, scene bar) need to know of each.

export type Play = { layout: "zipper"; data: Zipper } | { layout: "cards"; data: Cards } | { layout: "strings"; data: Strings } | { layout: "balloons"; data: Balloons } | { layout: "droplets"; data: Drops }

export function playOf(layout: LayoutName, model: ShowcaseModel): Play | null {
  const made = <L extends Play["layout"], D>(layout: L, data: D | null) => data && { layout, data }
  if (layout === "zipper") return made(layout, zipperData(model))
  if (layout === "cards") return made(layout, cardsData(model))
  if (layout === "strings") return made(layout, stringsData(model))
  if (layout === "balloons") return made(layout, balloonsData(model))
  if (layout === "droplets") return made(layout, dropletsData(model.data, model.recipe))
  return null
}

/** What the things of a field are called: the name of the view that shows them, else the ranking's title. */
function fieldName(field: string): string {
  const view = recipe.views.find((v) => "field" in v.by && v.by.field === field)
  return view ? t.showcase.views[view.id] : t.showcase.rankingTitle
}

/** The names in the scene bar. */
export function playScenes(play: Play): { id: string; name: string }[] {
  if (play.layout === "zipper") return play.data.pairs.map((p) => ({ id: p.id, name: p.names.map(displayValue).join(" × ") }))
  if (play.layout === "strings") return play.data.scenes.map((s) => ({ id: s.id, name: s.kind === "series" ? t.showcaseKit.sceneSeries : s.kind === "filter" ? t.showcase.filterLabel : fieldName(versusField(recipe)) }))
  if (play.layout === "droplets") return play.data.scenes.map(({ level }) => play.data.map.levels[level]).map((l) => ({ id: l.id, name: l.kind === "whole" ? t.showcaseKit.sceneWhole : l.kind === "series" ? t.showcaseKit.sceneSeries : l.kind === "filter" ? t.showcase.filterLabel : t.showcase.views[l.id as ViewKey] }))
  if (play.layout === "balloons") return play.data.scenes.map((s) => ({ id: s.id, name: s.kind === "series" ? t.showcaseKit.sceneSeries : s.kind === "filter" ? t.showcase.filterLabel : t.showcase.views[s.id as ViewKey] }))
  return play.data.scenes.map((s) => ({ id: s.id, name: s.kind === "series" ? t.showcaseKit.sceneSeries : s.kind === "weekday" ? t.showcaseKit.weekday : t.showcase.views[s.id as ViewKey] }))
}

/** The names behind the colors, in color order; none when the picture names them itself. */
export function playColors(play: Play, scene: number): string[] {
  if (play.layout === "balloons") return play.data.scenes[scene].colors
  if (play.layout === "droplets") return play.data.map.roots
  return play.layout === "zipper" ? play.data.pairs[scene].names : []
}

/** What is measured, the period on the screen, and how many of the things are, when some are left out. */
export function playPeriod(play: Play, scene: number): string {
  return `${t.showcase.measureTitle} · ${span(play, scene)}`
}
function span(play: Play, scene: number): string {
  const k = t.showcaseKit
  const last = (steps: number) => (periodUnit(recipe) === "month" ? k.lastMonths : k.lastDays).replace("{count}", String(steps))
  const some = (shown: number, all: number) => (shown < all ? ` · ${k.largestOf.replace("{count}", String(shown)).replace("{all}", String(all))}` : "")
  if (play.layout === "zipper") return last(play.data.steps.length)
  if (play.layout === "cards") return last(recipe.data.periodDays ?? recipe.data.periodMonths ?? 0) + some(play.data.cards.length, play.data.cards.length + play.data.more)
  if (play.layout === "strings") return last(play.data.steps.length) + some(play.data.scenes[scene].lines.length, play.data.scenes[scene].of)
  return withPeriod(t.showcase.period)
}

/** What the scene bar's own button does. */
export function playAct(play: Play): string {
  return { zipper: t.showcaseKit.zipperAct, cards: t.showcaseKit.cardsAct, strings: t.showcaseKit.stringsAct, balloons: recipe.data.measure.good === "down" ? t.showcaseKit.balloonsActUnder : t.showcaseKit.balloonsAct, droplets: t.showcaseKit.dropletsAct }[play.layout]
}
