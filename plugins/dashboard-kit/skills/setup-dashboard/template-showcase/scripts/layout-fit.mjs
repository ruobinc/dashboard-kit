// How well each layout fits this project's data, for the deal (deal-looks.mjs). Read-only.
//
// An error of check:showcase (amounts below zero, too few or too many things) leaves a layout out.
// Else a score from 0 to 1 says how much the layout's own picture would show: whether anybody
// changes places in the race, whether the second half of the period surprises, and so on. Under
// WEAK the picture would say little. The numbers were set on ten data sets
// (review/stop-x-gemini-and-deal/report.md); `why` says in a few words what was measured.

import { join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

import { dataFit } from "./check-showcase.mjs"

const root = fileURLToPath(new URL("..", import.meta.url))
/** A layout under this score steps back in the deal. */
export const WEAK = 0.25

/** "3つある", "10個ある", "ない": 0 and 10 or more have no つ. */
const tsu = (n) => (n > 9 ? `${n}個` : `${n}つ`)
const none = (n) => (n === 0 ? "なし" : tsu(n))
const clamp = (v) => Math.min(1, Math.max(0, v))
const percent = (v) => `${Math.round(v * 100)}%`
/** The value at a share of the way through a sorted list. */
const at = (sorted, q) => sorted[Math.round(q * (sorted.length - 1))] ?? 0
const ascending = (list) => [...list].sort((a, b) => a - b)

/** The steps of the period, as Japanese counts them. */
const STEPS = { day: "日", week: "週", month: "か月", quarter: "四半期" }

/** The scores, from plain facts about the data: `measure` below reads them from the model. `why` in both languages, in plain words. */
export const SCORES = {
  // The safe choice: it always works and never surprises.
  stage: () => ({ score: 0.5, why: { en: "works with any data", ja: "どんなデータでも見やすい" } }),
  timeline: ({ moved, top }) => ({
    score: 0.2 + 0.8 * clamp(moved / top / 0.6),
    why: { en: `${moved} of the top ${top} change places in the last two thirds of the period`, ja: `上位${top}件のうち${moved}件が、期間の途中から順位を変える` },
  }),
  particles: ({ told, asked }) => ({
    score: told === 0 ? 0.1 : told > 1 ? 0.8 : 0.4,
    why:
      told === 0
        ? { en: "most of the total would stand under Other", ja: "ほとんどが「その他」に入ってしまう" }
        : { en: `${told} ${told === 1 ? "way" : "ways"} to group the total with a named group in front`, ja: `全体を分ける切り口が${tsu(told)}ある` },
  }),
  faceoff: ({ breakdowns, contest }) => ({
    score: 0.3 + 0.35 * clamp((breakdowns - 1) / 2) + 0.35 * clamp((contest - 0.3) / 0.5) - (breakdowns < 2 ? 0.3 : 0),
    why: { en: `the second has ${percent(contest)} of the first; ${breakdowns} ways to compare them`, ja: `2位は1位の${percent(contest)}で、比べる切り口が${tsu(breakdowns)}ある` },
  }),
  deck: ({ forms }) => ({ score: forms < 3 ? 0.2 : 0.3 + 0.08 * forms, why: { en: `${forms} kinds of charts in the views`, ja: `${forms}種類のグラフで順に話せる` } }),
  splitmap: ({ middle, whole, sizes, nested }) => {
    const spread = 0.2 + 0.7 * Math.max(clamp(middle / 0.15), 0.7 * clamp(whole / 0.5))
    const points = Math.round(whole * 100)
    return {
      score: middle < 0.02 && whole < 0.1 ? 0.1 : spread * (nested ? 1 : 0.6) * (sizes < 1.5 ? 0.6 : 1),
      why: { en: `the one that grew most and the one that grew least are ${points} points apart${nested ? "" : "; no groups to split"}`, ja: `伸び率は、いちばん上と下で${points}ポイント違う${nested ? "" : "（分ける上の段はない）"}` },
    }
  },
  drop: ({ things, sorted, ratio }) => ({
    score: (sorted ? 0.7 : 0.4) - (things < 10 ? 0.2 : 0) - (ratio > 50 ? 0.3 : 0),
    why: { en: `${things} things${sorted ? " that belong to groups" : ", no field groups them"}`, ja: sorted ? `${things}件を、グループの箱に分けられる` : `${things}件ある（分けるグループはない）` },
  }),
  magnets: ({ things, telling }) => ({ score: Math.min(0.9, 0.1 + 0.1 * telling) - (things < 10 ? 0.1 : 0), why: { en: `${things} things differ clearly in ${telling} properties`, ja: `${things}件は、${telling}つの性質ではっきり違う` } }),
  // At most a middle score: it needs people who play along, so the user's words decide.
  guess: ({ surprise }) => ({ score: 0.2 + 0.35 * clamp((surprise - 0.05) / 0.2), why: { en: `the second part is up to ${percent(surprise)} off the pace of the first`, ja: `後半は、前半のペースから最大${percent(surprise)}外れる` } }),
  zipper: ({ swing, changes, names }) => ({
    score: changes ? 0.45 + 0.4 * clamp(swing / 0.5) : 0.2,
    why: changes
      ? { en: `the lead changes hands ${changes === 1 ? "once" : `${changes} times`} between ${names.en.join(" and ")}`, ja: `${names.ja.join("と")}は、累計の先頭が${changes}回入れ替わる` }
      : { en: "in every pair one leads from start to end", ja: "どの2つも、最初から最後まで同じほうが先頭" },
  }),
  cards: ({ apart }) => ({ score: 0.15 + 0.65 * clamp((apart - 0.04) / 0.3), why: { en: `the two most different mixes are ${percent(apart)} apart`, ja: `いちばん違う2つは、中身が${percent(apart)}違う` } }),
  // Nothing moves alike in half of the data sets: then the strings have nothing to say.
  strings: ({ match, shifted }) => ({
    score: match === null ? 0.05 : 0.4 + 0.4 * clamp((match - 0.5) / 0.45) + (shifted ? 0.1 : 0),
    why: match === null ? { en: "no two lines move alike", ja: "動きの似た線がない" } : { en: `two lines move alike (${match.toFixed(2)} of 1)${shifted ? ", some steps apart" : ""}`, ja: `動きのよく似た2本がある（1を完全一致として${match.toFixed(2)}）${shifted ? "。ずれて動くものもある" : ""}` },
  }),
  balloons: ({ races, asked, by }) => ({
    score: 0.3 + 0.45 * clamp(races / Math.max(1, Math.min(asked, 6))),
    why: { en: `${by.en}: ${races} of ${asked} could pass the one above with 25% more or less`, ja: `${by.ja}では、${asked}件のうち${races}件が、25%以内の増減で1つ上を抜ける` },
  }),
  droplets: ({ things, levels }) => ({
    score: 0.3 + 0.15 * clamp(levels - 1) + 0.15 * clamp(levels - 2) + 0.1 * clamp((things - 4) / 10),
    why: { en: `${things} things to add up${levels > 1 ? `, in ${levels} levels to cut` : ", in no groups"}`, ja: `${things}件を足し合わせられる${levels > 1 ? `（${levels}段に切り分けられる）` : ""}` },
  }),
  knockout: ({ moved, shown, by }) => ({
    score: moved === 0 ? 0.2 : 0.35 + 0.45 * clamp(moved / shown / 0.6),
    why: moved === 0 ? { en: "nobody changes places, whatever part is taken out", ja: "どれを抜いても順位が変わらない" } : { en: `${by.en}: with one part taken out, ${moved} of the ${shown} largest change places`, ja: `${by.ja}では、内訳を1つ抜くと、上位${shown}件のうち${moved}件の順位が変わる` },
  }),
  // Something nearly always weighs the same, so the picture always works: the user's words decide.
  balance: ({ things, against, off, by }) => ({
    score: 0.3 + (against > 1 && off < 0.05 ? 0.1 : 0) + 0.1 * clamp((things - 4) / 6),
    why:
      against > 1
        ? { en: `${by.en}: ${things} things to weigh; ${against} others come within ${percent(off)} of the largest side`, ja: `${by.ja}では、${things}件を量れる。${against}件を足すと、大きい側と${percent(off)}差まで釣り合う` }
        : { en: `${by.en}: ${things} things to weigh`, ja: `${by.ja}の${things}件を量れる` },
  }),
  water: ({ over, peaks, share, unit }) => ({
    score: 0.2 + 0.45 * clamp((share - over / peaks) / 0.25),
    why: { en: `${over} of ${peaks} ${unit}s lie above the average and make ${percent(share)} of the total`, ja: ((n) => `${peaks}${n}のうち${over}${n}が平均を超え、全体の${percent(share)}を占める`)({ ...STEPS, thing: "件" }[unit]) },
  }),
  jackbox: (facts) => causes(facts, 0.05),
  hops: (facts) => causes(facts, 0),
  flow: ({ columns, off, from, to }) => ({
    score: 0.25 + (columns > 2 ? 0.1 : 0) + 0.45 * clamp(off / 0.25),
    why: off < 0.03 ? { en: `${to.en} are fed by all parts alike`, ja: `${to.ja}ごとの中身がほとんど同じ` } : { en: `from ${from.en} to ${to.en}: ${Math.round(off * 100)}% runs otherwise than if all were alike`, ja: `${from.ja}から${to.ja}へ。どれも同じ中身だった場合と${Math.round(off * 100)}%違う` },
  }),
  trail: ({ things, turned, by }) => ({
    score: 0.25 + 0.45 * clamp(turned / things / 0.5) + 0.05 * clamp((things - 3) / 5),
    why: turned === 0 ? { en: "nothing went from growing to shrinking or back", ja: "増減の向きが変わったものがない" } : { en: `${by.en}: ${turned} of ${things} went from growing to shrinking or back`, ja: `${by.ja}では、${things}件のうち${turned}件が、途中で増減の向きを変えた` },
  }),
  coil: ({ length, line, unit }) => ({
    score: 0.15 + 0.6 * clamp((line - 0.2) / 0.6),
    why: line < 0.5 ? { en: `nothing clearly comes back (${percent(line)} in line at best)`, ja: `はっきりしたくり返しがない（そろい方は最大${percent(line)}）` } : { en: `the peaks come back every ${length} ${unit}s (${percent(Math.min(line, 0.99))} in line)`, ja: `${length}${STEPS[unit]}ごとに山がくり返す（そろい方${percent(Math.min(line, 0.99))}）` },
  }),
  dice: ({ things, sides, clear }) => ({
    score: 0.2 + 0.4 * clamp(clear / 4) + 0.1 * clamp((things - 8) / 20),
    why: { en: `${things} things with ${sides} numbers each; ${clear} pairs of them go together clearly`, ja: `${things}件に${sides}つずつの数字があり、はっきり関係のある組${clear === 0 ? "はない" : `が${tsu(clear)}ある`}` },
  }),
  // The same data for three: the plane tells whether changes are shared, the curtain who carries them, the cloth who left the rest.
  town: ({ things, parts, shared, lone, by }) => ({
    score: 0.3 + 0.35 * clamp((shared + lone) / parts) + 0.1 * clamp((things - 3) / 5),
    why: { en: `${by.en}: of ${parts} parts, ${shared} moved the same way in nearly all ${things}, ${lone} by the work of one`, ja: `${by.ja}では、${tsu(parts)}の中身のうち、ほぼ全部で同じ向きに動いたものは${none(shared)}、1件がほとんどを動かしたものは${none(lone)}` },
  }),
  curtain: ({ things, most, by }) => ({
    score: 0.3 + 0.4 * clamp((most - 1 / things) / 0.4),
    why: { en: `${by.en}: one of ${things} alone makes ${percent(most)} of all the movement`, ja: `${by.ja}では、${things}件のうち1件だけで、動き全体の${percent(most)}を占める` },
  }),
  cloth: ({ things, own, by }) => ({
    score: 0.25 + 0.5 * clamp(own / 0.8),
    why: { en: `${by.en}: ${percent(own)} of the movement in ${things} is not common to all`, ja: `${by.ja}では、${things}件の動きのうち${percent(own)}が、全体に共通でない、それぞれだけの動き` },
  }),
}

/** The same data for two layouts: when hardly anything has a part that pulls the other way or a clear largest one, there is little to take apart. */
function causes({ things, split, against, by }, more) {
  return {
    score: 0.25 + more + 0.25 * clamp(split / things) + 0.25 * clamp(against / things / 0.6),
    why: { en: `${by.en}: in ${against} of ${things}, some parts grew while others shrank`, ja: `${by.ja}では、${things}件のうち${against}件で、増えた中身と減った中身が混ざっている` },
  }
}

/** The facts SCORES asks for, read from a model that was loaded for the layout. */
async function measure(layout, model, load) {
  const { OTHER, sum } = await load("src/showcase/data/model.ts")
  const { recipe } = model
  // The user asks about the ranked things (which museum, not which city): when a scene shows them, it is the one that is measured.
  const { showcaseText } = await load("src/i18n/messages/showcase.ts")
  const asked = (scenes) => scenes.find((s) => s.kind === "field" && recipe.views.find((v) => v.id === s.id)?.by.field === recipe.data.ranking.field) ?? scenes[0]
  const inBoth = (of) => Object.fromEntries(["en", "ja"].map((l) => [l, of(showcaseText[l], l)]))
  const by = (s) => inBoth((t, l) => (s.kind === "filter" ? t.filterLabel : s.kind === "series" ? { en: "Breakdown", ja: "内訳" }[l] : t.views[s.id]))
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
    return { ...best, names: inBoth((t) => best.names.map((n) => t.values[n] ?? n)) }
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
    const scene = asked(balloonsData(model).scenes)
    const things = scene.things.slice(0, 12)
    return { by: by(scene), races: things.slice(1).filter((o, i) => things[i].now / o.now <= 1.25).length, asked: things.length - 1 }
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
    const scene = asked(knockout.scenes)
    const { towers } = scene
    const shown = Math.min(towers.length, LIMITS.knockout.towers)
    const at = places(towers, new Set([nextPart(knockout, towers, shown, new Set())]))
    return { by: by(scene), shown, moved: at.filter((place, i) => i < shown && place !== i).length }
  }
  if (layout === "balance") {
    const { balanceData, heavier, openingPans } = await load("src/showcase/data/balance.ts")
    const scene = asked(balanceData(model).scenes)
    const { things } = scene
    const { left, right } = openingPans(things)
    const amount = (list) => sum(list.map((i) => things[i].now))
    return { by: by(scene), things: things.length, against: right.length, off: heavier(amount(left), amount(right)) }
  }
  if (layout === "water") {
    const { above, isDated, waterData } = await load("src/showcase/data/water.ts")
    const water = waterData(model)
    const facts = water.scenes.map((s) => {
      const over = above(s, s.mean)
      return { over: over.length, peaks: s.peaks.length, share: sum(over.map((i) => s.peaks[i].value)) / water.total, unit: isDated(s) ? s.kind : "thing" }
    })
    return facts.sort((a, b) => b.share - b.over / b.peaks - (a.share - a.over / a.peaks))[0]
  }
  if (layout === "jackbox" || layout === "hops") {
    const { causesData, mainParts } = await load("src/showcase/data/causes.ts")
    const scene = asked(causesData(model).scenes)
    const { things } = scene
    return { by: by(scene), things: things.length, split: things.filter((o) => o.parts.length > 1).length, against: things.filter((o) => o.parts.length > 1 && mainParts(o).against !== null).length }
  }
  if (layout === "flow") {
    const { flowData, uneven } = await load("src/showcase/data/flow.ts")
    const [scene] = flowData(model).scenes
    return { columns: scene.columns.length, off: uneven(scene), from: by(scene.columns[0]), to: by(scene.columns.at(-1)) }
  }
  if (layout === "trail") {
    const { growth, trailData } = await load("src/showcase/data/trail.ts")
    const scene = asked(trailData(model).scenes)
    const { things } = scene
    // Clearly on one side at one moment and on the other at another.
    const turned = things.filter((o) => {
      const all = o.now.map((_, i) => growth(o, i))
      return Math.min(...all) < -0.02 && Math.max(...all) > 0.02
    }).length
    return { by: by(scene), things: things.length, turned }
  }
  if (layout === "coil") {
    const { unit, turns } = (await load("src/showcase/data/coil.ts")).coilData(model)
    return { unit, length: turns[0].length, line: turns[0].aligned }
  }
  if (layout === "dice") {
    const { diceData, sameWhole } = await load("src/showcase/data/dice.ts")
    const { things, sides, pairs } = diceData(model)
    const clear = sum(pairs.map((row, i) => row.filter((p, j) => j > i && p.clear && !sameWhole(sides[i], sides[j])).length))
    return { things: things.length, sides: sides.length, clear }
  }
  if (layout === "town" || layout === "curtain" || layout === "cloth") {
    const { apart, gridData, verdict } = await load("src/showcase/data/grid.ts")
    const grid = gridData(model, layout)
    const scene = asked(grid.scenes)
    const { things, parts } = scene
    const says = parts.map((_, i) => verdict(things, i).says)
    const moved = things.map((o) => sum(o.cells.map((c) => Math.abs(c.change))))
    const [own, shared] = ["own", "shared"].map((key) => sum(things.flatMap((_, i) => parts.map((_, j) => Math.abs(apart(grid, scene, i, j)[key])))))
    return { by: by(scene), things: things.length, parts: parts.length, shared: says.filter((s) => s === "shared").length, lone: says.filter((s) => s === "one").length, most: Math.max(...moved) / sum(moved), own: own / (own + shared) }
  }
  return {}
}

/**
 * Layout name → `{ score, why }`, or `{ error }` when data/showcase.csv (or the synthetic sample that stands in for
 * it) does not fit it, or when a number it draws is not what the rows add up to (reconcile.mjs). Problems
 * the stage has too are not the layout's.
 */
export async function layoutFits(names, dir = root) {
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
