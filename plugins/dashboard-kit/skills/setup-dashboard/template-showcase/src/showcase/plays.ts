import { t } from "@/i18n"

import { balanceData, type Balance } from "./data/balance"
import { balloonsData, type Balloons } from "./data/balloons"
import { causesData, type Causes } from "./data/causes"
import { coilData, type Coil } from "./data/coil"
import { diceData, type Dice } from "./data/dice"
import { cardsData, type Cards } from "./data/cards"
import { dropletsData, type Drops } from "./data/droplets"
import { flowData, type Flow } from "./data/flow"
import { gridData, type Grid, type GridLayout } from "./data/grid"
import { knockoutData, type Knockout } from "./data/knockout"
import type { ShowcaseModel } from "./data/model"
import { stringsData, type Strings } from "./data/strings"
import { trailData, type Trail } from "./data/trail"
import { waterData, type Water } from "./data/water"
import { zipperData, type Zipper } from "./data/zipper"
import { propertyName } from "./chart/properties"
import { displayValue, withPeriod } from "./format"
import { recipe } from "./recipe"
import { LIMITS, periodUnit, versusField, type LayoutName, type ViewKey } from "./recipe.types"

// The layouts that play with one thing on a table (zipper, hand of cards, strings, balloons, droplets, knock-out, balance, water, jack-in-the-box, stepping stones, flow, trails, coil, dice, town, bead curtain, tablecloth): what the shared parts of
// the screen (headline, key, scene bar) need to know of each.

export type Play = { layout: "zipper"; data: Zipper } | { layout: "cards"; data: Cards } | { layout: "strings"; data: Strings } | { layout: "balloons"; data: Balloons } | { layout: "droplets"; data: Drops } | { layout: "knockout"; data: Knockout } | { layout: "balance"; data: Balance } | { layout: "water"; data: Water } | { layout: "jackbox" | "hops"; data: Causes } | { layout: "flow"; data: Flow } | { layout: "trail"; data: Trail } | { layout: "coil"; data: Coil } | { layout: "dice"; data: Dice } | { layout: GridLayout; data: Grid }

/** The three that set the changes of many things side by side share their data. */
const isGrid = (play: Play): play is Extract<Play, { layout: GridLayout }> => play.layout === "town" || play.layout === "curtain" || play.layout === "cloth"

export function playOf(layout: LayoutName, model: ShowcaseModel): Play | null {
  const made = <L extends Play["layout"], D>(layout: L, data: D | null) => data && { layout, data }
  if (layout === "zipper") return made(layout, zipperData(model))
  if (layout === "cards") return made(layout, cardsData(model))
  if (layout === "strings") return made(layout, stringsData(model))
  if (layout === "balloons") return made(layout, balloonsData(model))
  if (layout === "droplets") return made(layout, dropletsData(model.data, model.recipe))
  if (layout === "knockout") return made(layout, knockoutData(model))
  if (layout === "balance") return made(layout, balanceData(model))
  if (layout === "water") return made(layout, waterData(model))
  if (layout === "jackbox" || layout === "hops") return made(layout, causesData(model))
  if (layout === "flow") return made(layout, flowData(model))
  if (layout === "trail") return made(layout, trailData(model))
  if (layout === "coil") return made(layout, coilData(model))
  if (layout === "dice") return made(layout, diceData(model))
  if (layout === "town" || layout === "curtain" || layout === "cloth") return made(layout, gridData(model, layout))
  return null
}

/** What the things of a field are called: the name of the view that shows them, else the ranking's title. */
function fieldName(field: string): string {
  const view = recipe.views.find((v) => "field" in v.by && v.by.field === field)
  return view ? t.showcase.views[view.id] : t.showcase.rankingTitle
}

/** What a field is called on the screen: the filter, the series or a view's. */
export const levelName = ({ id, kind }: { id: string; kind: "filter" | "series" | "field" | "whole" }) => (kind === "series" ? t.showcase.seriesTitle : kind === "filter" ? t.showcase.filterLabel : t.showcase.views[id as ViewKey])

/** The names in the scene bar. */
export function playScenes(play: Play): { id: string; name: string }[] {
  if (play.layout === "zipper") return play.data.pairs.map((p) => ({ id: p.id, name: p.names.map(displayValue).join(" × ") }))
  if (play.layout === "strings") return play.data.scenes.map((s) => ({ id: s.id, name: s.kind === "series" ? t.showcaseKit.sceneSeries : s.kind === "filter" ? t.showcase.filterLabel : fieldName(versusField(recipe)) }))
  if (play.layout === "droplets") return play.data.scenes.map(({ level }) => play.data.map.levels[level]).map((l) => ({ id: l.id, name: l.kind === "whole" ? t.showcaseKit.sceneWhole : l.kind === "series" ? t.showcaseKit.sceneSeries : l.kind === "filter" ? t.showcase.filterLabel : t.showcase.views[l.id as ViewKey] }))
  if (play.layout === "water") return play.data.scenes.map((s) => ({ id: s.id, name: s.kind === "day" ? t.showcaseKit.sceneDays : s.kind === "month" ? t.showcaseKit.sceneMonths : s.kind === "series" ? t.showcaseKit.sceneSeries : s.kind === "filter" ? t.showcase.filterLabel : t.showcase.views[s.id as ViewKey] }))
  if (play.layout === "balloons" || play.layout === "balance" || play.layout === "knockout" || play.layout === "jackbox" || play.layout === "hops" || play.layout === "flow" || play.layout === "trail" || isGrid(play)) return play.data.scenes.map((s) => ({ id: s.id, name: s.kind === "series" ? t.showcaseKit.sceneSeries : s.kind === "filter" ? t.showcase.filterLabel : t.showcase.views[s.id as ViewKey] }))
  if (play.layout === "coil") return play.data.turns.map((o) => ({ id: o.id, name: (play.data.unit === "month" ? t.showcaseKit.coilMonths : t.showcaseKit.coilDays).replace("{count}", o.id) }))
  if (play.layout === "dice") return play.data.sides.map((s) => ({ id: s.id, name: propertyName(s) }))
  return play.data.scenes.map((s) => ({ id: s.id, name: s.kind === "series" ? t.showcaseKit.sceneSeries : s.kind === "weekday" ? t.showcaseKit.weekday : t.showcase.views[s.id as ViewKey] }))
}

/** The names behind the colors, in color order; none when the picture names them itself. */
export function playColors(play: Play, scene: number): string[] {
  if (play.layout === "balloons" || play.layout === "balance") return play.data.scenes[scene].colors
  if (play.layout === "knockout") return play.data.parts
  if (play.layout === "water") return play.data.scenes[scene].colors.map((c) => (c === "weekday" ? t.showcaseKit.waterWeekdays : c === "weekend" ? t.showcaseKit.waterWeekends : c))
  if (play.layout === "droplets") return play.data.map.roots
  // Their parts are named where they stand.
  if (play.layout === "jackbox" || play.layout === "hops" || play.layout === "flow" || play.layout === "trail" || play.layout === "town") return []
  if (play.layout === "curtain") return play.data.scenes[scene].roots
  // The bars have the colors of the parts, named or not where they stand.
  if (play.layout === "cloth") return [...play.data.scenes[scene].parts].sort((a, b) => a.color - b.color).map((p) => p.id)
  if (play.layout === "dice") return play.data.roots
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
  // These two compare nothing with the period before.
  if (play.layout === "water" || play.layout === "flow") return last(recipe.data.periodDays ?? recipe.data.periodMonths ?? 0)
  if (play.layout === "knockout") return last(recipe.data.periodDays ?? recipe.data.periodMonths ?? 0) + some(Math.min(LIMITS.knockout.towers, play.data.scenes[scene].towers.length), play.data.scenes[scene].towers.length)
  if (play.layout === "coil") return last(play.data.steps.length)
  if (play.layout === "dice") return withPeriod(t.showcase.period) + (play.data.things.length < play.data.of ? ` · ${k.diceOf.replace("{count}", String(play.data.things.length)).replace("{all}", String(play.data.of))}` : "")
  if (play.layout === "trail") {
    const { span: count, unit, scenes } = play.data
    const each = (unit === "month" ? k.trailMonths : k.trailDays).replace("{count}", String(count))
    return `${each.replace("{earlier}", earlier(play.data))}${some(scenes[scene].things.length, scenes[scene].of)}`
  }
  if (play.layout === "jackbox" || play.layout === "hops") {
    const { things, of } = play.data.scenes[scene]
    return withPeriod(t.showcase.period) + (things.length < of ? ` · ${k.causesOf.replace("{count}", String(things.length)).replace("{all}", String(of))}` : "")
  }
  if (play.layout === "balance" || isGrid(play)) return withPeriod(t.showcase.period) + some(play.data.scenes[scene].things.length, play.data.scenes[scene].of)
  return withPeriod(t.showcase.period)
}

/** How far back the trails look: as many days or months as the period has. */
export function earlier({ unit, moments, span }: Trail): string {
  const k = t.showcaseKit
  return (unit === "month" ? k.trailBeforeMonths : k.trailBefore).replace("{count}", String(moments.length + span - 1))
}

/** What the scene bar's own button does. */
export function playAct(play: Play): string {
  return { zipper: t.showcaseKit.zipperAct, cards: t.showcaseKit.cardsAct, strings: t.showcaseKit.stringsAct, balloons: recipe.data.measure.good === "down" ? t.showcaseKit.balloonsActUnder : t.showcaseKit.balloonsAct, droplets: t.showcaseKit.dropletsAct, knockout: t.showcaseKit.knockoutAct, balance: t.showcaseKit.balanceAct, water: t.showcaseKit.waterAct, jackbox: t.showcaseKit.causesAct, hops: t.showcaseKit.causesAct, flow: t.showcaseKit.flowAct, trail: t.showcaseKit.trailAct, coil: t.showcaseKit.coilAct, dice: t.showcaseKit.diceAct, town: t.showcaseKit.townAct, curtain: t.showcaseKit.curtainAct, cloth: t.showcaseKit.clothAct }[play.layout]
}
