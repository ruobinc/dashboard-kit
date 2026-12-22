// How well each layout fits this project's data, for the deal (deal-looks.mjs). Read-only.
//
// An error of check:showcase (amounts below zero, too few or too many things) leaves a layout out.
// Else a score from 0 to 1 says how much the layout's own picture would show: whether anybody
// changes places in the race, whether the second half of the period surprises, and so on. Under
// WEAK the picture would say little. The numbers were set on ten data sets
// (review/stop-x-gemini-and-deal/report.md); `why` says in a few words what was measured.

import { existsSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

import { dataFit } from "./check-showcase.mjs"

const root = fileURLToPath(new URL("..", import.meta.url))
/** A layout under this score steps back in the deal. */
export const WEAK = 0.25

const clamp = (v) => Math.min(1, Math.max(0, v))
const percent = (v) => `${Math.round(v * 100)}%`
/** The value at a share of the way through a sorted list. */
const at = (sorted, q) => sorted[Math.round(q * (sorted.length - 1))] ?? 0
const ascending = (list) => [...list].sort((a, b) => a - b)

/** The scores, from plain facts about the data: `measure` below reads them from the model. */
export const SCORES = {
  // The safe choice: it always works and never surprises.
  stage: () => ({ score: 0.5, why: "works with any data" }),
  timeline: ({ moved, top }) => ({ score: 0.2 + 0.8 * clamp(moved / top / 0.6), why: `${moved} of the top ${top} change places in the last two thirds of the period` }),
  particles: ({ told, asked }) => ({ score: told === 0 ? 0.1 : told > 1 ? 0.8 : 0.4, why: told === 0 ? "most of the total would stand under Other" : `${told} ${told === 1 ? "way" : "ways"} to group the total with a named group in front` }),
  faceoff: ({ breakdowns, contest }) => ({
    score: 0.3 + 0.35 * clamp((breakdowns - 1) / 2) + 0.35 * clamp((contest - 0.3) / 0.5) - (breakdowns < 2 ? 0.3 : 0),
    why: `the second has ${percent(contest)} of the first; ${breakdowns} ways to compare them`,
  }),
  deck: ({ forms }) => ({ score: forms < 3 ? 0.2 : 0.3 + 0.08 * forms, why: `${forms} kinds of charts in the views` }),
  splitmap: ({ middle, whole, sizes, nested }) => {
    const spread = 0.2 + 0.7 * Math.max(clamp(middle / 0.15), 0.7 * clamp(whole / 0.5))
    return {
      score: middle < 0.02 && whole < 0.1 ? 0.1 : spread * (nested ? 1 : 0.6) * (sizes < 1.5 ? 0.6 : 1),
      why: `the one that grew most and the one that grew least are ${Math.round(whole * 100)} points apart${nested ? "" : "; no groups to split"}`,
    }
  },
  drop: ({ things, sorted, ratio }) => ({ score: (sorted ? 0.7 : 0.4) - (things < 10 ? 0.2 : 0) - (ratio > 50 ? 0.3 : 0), why: `${things} things${sorted ? " that belong to groups" : ", no field groups them"}` }),
  magnets: ({ things, telling }) => ({ score: Math.min(0.9, 0.1 + 0.1 * telling) - (things < 10 ? 0.1 : 0), why: `${things} things differ clearly in ${telling} properties` }),
  // At most a middle score: it needs people who play along, so the user's words decide.
  guess: ({ surprise }) => ({ score: 0.2 + 0.35 * clamp((surprise - 0.05) / 0.2), why: `the second part is up to ${percent(surprise)} off the pace of the first` }),
  zipper: ({ swing, changes, names }) => ({ score: changes ? 0.45 + 0.4 * clamp(swing / 0.5) : 0.2, why: changes ? `the lead changes hands ${changes === 1 ? "once" : `${changes} times`} between ${names.join(" and ")}` : "in every pair one leads from start to end" }),
  cards: ({ apart }) => ({ score: 0.15 + 0.65 * clamp((apart - 0.04) / 0.3), why: `the two most different mixes are ${percent(apart)} apart` }),
  // Nothing moves alike in half of the data sets: then the strings have nothing to say.
  strings: ({ match, shifted }) => ({ score: match === null ? 0.05 : 0.4 + 0.4 * clamp((match - 0.5) / 0.45) + (shifted ? 0.1 : 0), why: match === null ? "no two lines move alike" : `two lines move alike (${match.toFixed(2)} of 1)${shifted ? ", some steps apart" : ""}` }),
  balloons: ({ races, asked }) => ({ score: 0.3 + 0.45 * clamp(races / Math.max(1, Math.min(asked, 6))), why: `${races} of ${asked} could pass the one above with 25% more or less` }),
  droplets: ({ things, levels }) => ({ score: 0.3 + 0.15 * clamp(levels - 1) + 0.15 * clamp(levels - 2) + 0.1 * clamp((things - 4) / 10), why: `${things} things to add up${levels > 1 ? `, in ${levels} levels to cut` : ", in no groups"}` }),
  knockout: ({ moved, shown }) => ({ score: moved === 0 ? 0.2 : 0.35 + 0.45 * clamp(moved / shown / 0.6), why: moved === 0 ? "nobody changes places, whatever part is taken out" : `with one part taken out, ${moved} of the ${shown} largest change places` }),
  // Something nearly always weighs the same, so the picture always works: the user's words decide.
  balance: ({ things, against, off }) => ({ score: 0.3 + (against > 1 && off < 0.05 ? 0.1 : 0) + 0.1 * clamp((things - 4) / 6), why: against > 1 ? `${things} things to weigh; ${against} others come within ${percent(off)} of the largest side` : `${things} things to weigh` }),
  water: ({ over, peaks, share, dated }) => ({ score: 0.2 + 0.45 * clamp((share - over / peaks) / 0.25), why: `${over} of ${peaks} ${dated ? "days or months" : "things"} lie above the average and make ${percent(share)} of the total` }),
}

/** The facts SCORES asks for, read from a model that was loaded for the layout. */
async function measure(layout, model, load) {
  const { OTHER, sum } = await load("src/showcase/data/model.ts")
  const { recipe } = model
  if (layout === "timeline") {
    const all = model.timeline({ value: null, series: new Set(model.series) })
    const plain = { index: false, without: null, lift: null }
    const early = all.ranks(Math.floor(all.last / 3), plain)
    const top = [...all.ranks(all.last, plain)].filter(([, rank]) => rank <= 10)
    return { moved: top.filter(([id, rank]) => early.get(id) !== rank).length, top: top.length }
  }
  if (layout === "particles") {
    const { particleScenes } = await load("src/showcase/data/particles.ts")
    const scenes = particleScenes(model).filter((s) => s.kind === "field" || s.kind === "filter")
    const led = (s) => {
      const other = sum(s.buckets.find((b) => b.id === OTHER)?.values ?? [])
      return s.buckets.some((b) => b.id !== OTHER && sum(b.values) >= other)
    }
    return { told: scenes.filter(led).length, asked: scenes.length }
  }
  if (layout === "faceoff") {
    const { versusData } = await load("src/showcase/data/versus.ts")
    const { things, breakdowns } = versusData(model)
    return { breakdowns: breakdowns.length, contest: things[1].total / things[0].total }
  }
  if (layout === "deck") return { forms: new Set(recipe.views.map((v) => v.form)).size }
  if (layout === "splitmap") {
    const { splitMap } = await load("src/showcase/data/splitMap.ts")
    const map = splitMap(model.data, recipe)
    const groups = map.levels.at(-1).groups.filter((g) => g.now > 0)
    const change = ascending(groups.filter((g) => g.was > 0).map((g) => g.now / g.was - 1))
    return { middle: at(change, 0.75) - at(change, 0.25), whole: at(change, 1) - at(change, 0), sizes: groups[0].now / groups.at(-1).now, nested: map.levels[0].kind !== "whole" }
  }
  if (layout === "drop") {
    const { dropData } = await load("src/showcase/data/drop.ts")
    const { balls, scenes } = dropData(model)
    return { things: balls.length, sorted: scenes.some((s) => s.kind === "filter" || s.kind === "field"), ratio: balls[0].now / balls.at(-1).now }
  }
  if (layout === "magnets") {
    const { magnetsData } = await load("src/showcase/data/magnets.ts")
    const { list, properties } = magnetsData(model)
    const tells = (p) => {
      const known = ascending(p.values.filter((v) => v !== null))
      const spread = at(known, 0.9) - at(known, 0.1)
      if (p.kind === "growth") return spread >= 0.1
      if (p.kind === "size") return known.at(-1) >= 2 * known[0]
      // All or nothing (a singer has one genre) is a group, not a degree.
      if (p.kind === "series" && known.filter((v) => v > 0.02 && v < 0.98).length < known.length / 2) return false
      return spread >= 0.2 * Math.max(1e-9, Math.abs(at(known, 0.5)))
    }
    return { things: list.length, telling: properties.filter(tells).length }
  }
  if (layout === "guess") {
    const { guessData, samePace, scoreOf } = await load("src/showcase/data/guess.ts")
    const guess = guessData(model)
    return { surprise: Math.max(...guess.scenes.map((s) => scoreOf(samePace(s.values, guess.known, guess.unit), s.values.slice(guess.known)).error)) }
  }
  if (layout === "zipper") {
    const { leadChanges, swing, zipperData } = await load("src/showcase/data/zipper.ts")
    const [best] = zipperData(model).pairs.map((p) => ({ swing: swing(p.gap), changes: leadChanges(p.gap).length, names: p.names })).sort((a, b) => b.swing - a.swing)
    return best
  }
  if (layout === "cards") {
    const { apartness, cardsData, openingCards } = await load("src/showcase/data/cards.ts")
    return { apart: Math.max(...cardsData(model).scenes.map((s) => apartness(s, ...openingCards(s)))) }
  }
  if (layout === "strings") {
    const { stringsData } = await load("src/showcase/data/strings.ts")
    const found = stringsData(model).scenes.flatMap((s) => (s.best ? [s.best] : []))
    return { match: found.length ? Math.max(...found.map((b) => b.match)) : null, shifted: found.some((b) => b.lag !== 0) }
  }
  if (layout === "balloons") {
    const { balloonsData } = await load("src/showcase/data/balloons.ts")
    const things = balloonsData(model).scenes[0].things.slice(0, 12)
    return { races: things.slice(1).filter((o, i) => things[i].now / o.now <= 1.25).length, asked: things.length - 1 }
  }
  if (layout === "droplets") {
    const { dropletsData } = await load("src/showcase/data/droplets.ts")
    const { all, scenes } = dropletsData(model.data, recipe)
    return { things: all.length, levels: scenes.length }
  }
  if (layout === "knockout") {
    const { knockoutData, nextPart, places } = await load("src/showcase/data/knockout.ts")
    const { LIMITS } = await load("src/showcase/recipe.types.ts")
    const knockout = knockoutData(model)
    const { towers } = knockout.scenes[0]
    const shown = Math.min(towers.length, LIMITS.knockout.towers)
    const at = places(towers, new Set([nextPart(knockout, towers, shown, new Set())]))
    return { shown, moved: at.filter((place, i) => i < shown && place !== i).length }
  }
  if (layout === "balance") {
    const { balanceData, heavier, openingPans } = await load("src/showcase/data/balance.ts")
    const { things } = balanceData(model).scenes[0]
    const { left, right } = openingPans(things)
    const amount = (list) => sum(list.map((i) => things[i].now))
    return { things: things.length, against: right.length, off: heavier(amount(left), amount(right)) }
  }
  if (layout === "water") {
    const { above, waterData } = await load("src/showcase/data/water.ts")
    const water = waterData(model)
    const facts = water.scenes.map((s) => {
      const over = above(s, s.mean)
      return { over: over.length, peaks: s.peaks.length, share: sum(over.map((i) => s.peaks[i].value)) / water.total, dated: s.kind === "day" || s.kind === "month" }
    })
    return facts.sort((a, b) => b.share - b.over / b.peaks - (a.share - a.over / a.peaks))[0]
  }
  return {}
}

/**
 * Layout name → `{ score, why }`, or `{ error }` when data/showcase.csv does not fit it. Problems
 * the stage has too are not the layout's. Empty without a CSV: the synthetic sample fits all.
 */
export async function layoutFits(names, dir = root) {
  if (!existsSync(join(dir, "data/showcase.csv"))) return {}
  const load = (p) => import(pathToFileURL(join(dir, p)).href)
  const { recipe } = await load("src/showcase/recipe.ts")
  const { showcaseCsvFields } = await load("src/lib/data/fields.ts")
  const own = new Set((await dataFit({ ...recipe, layout: "stage" }, showcaseCsvFields)).errors)
  const fits = {}
  for (const name of names) {
    const shown = {}
    const { errors } = await dataFit({ ...recipe, layout: name }, showcaseCsvFields, shown)
    const error = errors.find((e) => !own.has(e))
    // With a problem of the stage's own there may be no model to measure: the recipe comes first.
    if (error) fits[name] = { error }
    else if (shown.model && own.size === 0) fits[name] = SCORES[name](await measure(name, shown.model, load))
  }
  return fits
}
