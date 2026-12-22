// Runs every worked example in examples/ through the engine: its recipe is valid
// for its fields, its text names every view and KPI in both locales, and the
// numbers agree (KPI total = every view = series panel = ranking) under every tab.

import assert from "node:assert/strict"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"
import { fileURLToPath, pathToFileURL } from "node:url"

const root = fileURLToPath(new URL("..", import.meta.url))
const load = (path) => import(pathToFileURL(join(root, path)).href)
const { parseCsv, runQuery } = await load("src/lib/data/csv.ts")
const { recipeProblems, summingNotes, periodUnit } = await load("src/showcase/recipe.types.ts")
const { periodTextProblems } = await load("scripts/check-showcase.mjs")
const { ShowcaseModel, NET, sum } = await load("src/showcase/data/model.ts")
const { particleScenes, dotAmount, wholeParts, splitDots } = await load("src/showcase/data/particles.ts")
const { mosaicScenes } = await load("src/showcase/data/mosaic.ts")
const { splitMap } = await load("src/showcase/data/splitMap.ts")
const { dropData } = await load("src/showcase/data/drop.ts")
const { magnetsData } = await load("src/showcase/data/magnets.ts")
const { guessData, samePace, scoreOf } = await load("src/showcase/data/guess.ts")
const { zipperData } = await load("src/showcase/data/zipper.ts")
const { cardsData } = await load("src/showcase/data/cards.ts")
const { stringsData } = await load("src/showcase/data/strings.ts")
const { balanceData } = await load("src/showcase/data/balance.ts")
const { knockoutData, left } = await load("src/showcase/data/knockout.ts")
const { above, waterData } = await load("src/showcase/data/water.ts")
const { balloonsData } = await load("src/showcase/data/balloons.ts")
const { amountOf, dropletsData } = await load("src/showcase/data/droplets.ts")
const { versusData, openingPair, winsBetween } = await load("src/showcase/data/versus.ts")
const { LIMITS } = await load("src/showcase/recipe.types.ts")
const { loadShowcase } = await load("src/showcase/data/queries.ts")
const { buildSyntheticRecords } = await load("src/showcase/data/synthetic.ts")

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`)

const names = readdirSync(join(root, "examples"), { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name)

for (const name of names) {
  test(`example ${name}: valid recipe, complete text, numbers agree`, async () => {
    const dir = `examples/${name}`
    const { recipe } = await load(`${dir}/recipe.ts`)
    const { showcaseCsvFields, showcaseTableauFields } = await load(`${dir}/fields.ts`)
    const { showcaseText } = await load(`${dir}/showcase.ts`)
    assert.deepEqual(recipeProblems(recipe, Object.keys(showcaseCsvFields)), [])
    assert.deepEqual(Object.keys(showcaseTableauFields), Object.keys(showcaseCsvFields))
    assert.deepEqual(summingNotes(recipe), [])
    assert.deepEqual(periodTextProblems(showcaseText, periodUnit(recipe)), [])
    for (const locale of ["en", "ja"]) {
      for (const v of recipe.views) assert.ok(showcaseText[locale].views[v.id], `${locale}: views.${v.id}`)
      for (const k of recipe.kpis) assert.ok(showcaseText[locale].kpis[k.id], `${locale}: kpis.${k.id}`)
    }

    const csv = join(root, dir, "data.csv")
    const records = existsSync(csv) ? parseCsv(readFileSync(csv, "utf8")) : buildSyntheticRecords()
    const source = { query: async (q) => runQuery(records, q, showcaseCsvFields) }
    const data = await loadShowcase(source, recipe)
    assert.ok(data, "no data")
    const model = new ShowcaseModel(data, recipe)
    assert.deepEqual(model.dataProblems().errors, [])
    const field = recipe.data.measure.field
    for (const value of [null, ...model.filterValues]) {
      for (const series of [new Set(model.series), new Set(model.series.slice(1))]) {
        const filter = { value, series }
        const total = model.kpis(filter).current[field]
        assert.ok(value !== null || total > 0, "the current period has no rows")
        for (const view of recipe.views) {
          const buckets = model.buckets(view, filter)
          // A bridge ends in its net bar (NET), the sum of the steps above it.
          const steps = buckets.filter((b) => b.id !== NET)
          close(sum(steps.map((b) => sum(b.values))), total)
          if (view.form === "bridge") close(sum(buckets.at(-1).values), total)
        }
        close(sum(model.seriesItems(filter).filter((s) => s.selected).map((s) => s.value)), total)
        if (total > 0) close(sum(model.ranking(filter, 1000).map((r) => r.share)), 1)
      }
    }

    // The particles layout needs nothing from the recipe: every scene holds the same dots.
    const total = model.kpis({ value: null, series: new Set(model.series) }).current[field]
    const scenes = particleScenes(model)
    assert.ok(scenes.length >= 3 && scenes.length <= LIMITS.particles.scenes, `${scenes.length} scenes`)
    const counts = wholeParts(scenes[0].buckets[0].values, Math.round(total / dotAmount(total)))
    for (const scene of scenes) {
      close(sum(scene.buckets.map((b) => sum(b.values))), total)
      assert.ok(scene.kind === "date" || scene.buckets.length <= LIMITS.particles.groups, scene.id)
      const cells = splitDots(scene.buckets, counts)
      counts.forEach((n, s) => assert.equal(sum(cells.map((row) => row[s])), n))
    }

    // A view with a detail line is asked for under another key; its scene must not get lost.
    const detailed = { ...recipe, views: recipe.views.map((v) => ("field" in v.by ? { ...v, detail: recipe.data.series } : v)) }
    const detailedScenes = particleScenes(new ShowcaseModel(await loadShowcase(source, detailed), detailed))
    assert.deepEqual(detailedScenes.map((s) => [s.id, s.buckets.length]), scenes.map((s) => [s.id, s.buckets.length]))

    // The mosaic: at least two cuts of the same total, with the same amount of every color.
    const cuts = mosaicScenes(model)
    assert.ok(cuts.length >= 2 && cuts.length <= LIMITS.mosaic.scenes, `${cuts.length} cuts`)
    for (const cut of cuts) scenes[0].buckets[0].values.forEach((v, s) => close(sum(cut.buckets.map((b) => b.values[s])), v))

    // The split map: every level adds up to the same total, now and before; no thing is lost.
    const asSplit = { ...recipe, layout: "splitmap" }
    assert.deepEqual(recipeProblems(asSplit, Object.keys(showcaseCsvFields)), [])
    const split = splitMap(await loadShowcase(source, asSplit), asSplit)
    assert.ok(split, "nothing to split")
    assert.ok(split.levels.length >= 2 && split.levels.length <= LIMITS.splitmap.levels, `${split.levels.length} levels`)
    assert.ok(split.leaves.length <= LIMITS.splitmap.things, `${split.leaves.length} things`)
    for (const level of split.levels) {
      close(sum(level.groups.map((g) => g.now)), total)
      close(sum(level.groups.map((g) => g.was)), sum(split.levels[0].groups.map((g) => g.was)))
    }

    // The drop layout: every scene holds every ball once and adds up to the same total, now and before.
    const asDrop = { ...recipe, layout: "drop" }
    const dropModel = new ShowcaseModel(await loadShowcase(source, asDrop), asDrop)
    for (const most of [LIMITS.drop.bins, LIMITS.drop.narrowBins]) {
      const drop = dropData(dropModel, most)
      assert.ok(drop && drop.balls.length <= LIMITS.drop.things, "nothing to drop")
      assert.ok(drop.scenes.length >= 2 && drop.scenes.length <= LIMITS.drop.scenes, `${drop.scenes.length} scenes`)
      for (const scene of drop.scenes) {
        assert.ok(scene.bins.length <= most, scene.id)
        assert.deepEqual(scene.bins.flatMap((b) => b.balls).sort((a, b) => a - b), drop.balls.map((_, i) => i))
        close(sum(scene.bins.map((b) => b.now)), total)
        for (const b of scene.bins) close(sum(b.balls.map((i) => drop.balls[i].was)), b.was)
      }
    }

    // The magnets: every thing once, the same total, and enough properties to play with.
    const asMagnets = { ...recipe, layout: "magnets" }
    const magnets = magnetsData(new ShowcaseModel(await loadShowcase(source, asMagnets), asMagnets))
    assert.ok(magnets && magnets.list.length <= LIMITS.magnets.things, "nothing to pull")
    close(sum(magnets.list.map((x) => x.now)), total)
    assert.ok(magnets.properties.length >= 4 && magnets.scenes.length >= 2, `${magnets.properties.length} properties`)
    for (const p of magnets.properties) assert.ok(Math.min(...p.pull) === 0 && Math.max(...p.pull) === 1, p.id)
    for (const s of magnets.scenes) for (const id of s.on) assert.ok(magnets.properties.some((p) => p.id === id))

    // The guess: the whole first, every step once, and an answer that is not zero in any scene.
    const asGuess = { ...recipe, layout: "guess" }
    const guess = guessData(new ShowcaseModel(await loadShowcase(source, asGuess), asGuess))
    assert.ok(guess && guess.scenes.length >= 2 && guess.scenes.length <= LIMITS.guess.scenes, "nothing to guess")
    close(sum(guess.scenes[0].values), total)
    for (const s of guess.scenes) {
      assert.equal(s.values.length, guess.steps.length)
      const pace = samePace(s.values, guess.known, guess.unit)
      assert.equal(pace.length, guess.steps.length - guess.known)
      assert.ok(Number.isFinite(scoreOf(pace, s.values.slice(guess.known)).error), s.id)
    }

    // The layouts that play with one thing: whatever they show adds up to the same total.
    const modelOf = async (layout) => {
      const own = { ...recipe, layout }
      assert.deepEqual(recipeProblems(own, Object.keys(showcaseCsvFields)), [])
      return new ShowcaseModel(await loadShowcase(source, own), own)
    }
    const zipper = zipperData(await modelOf("zipper"))
    assert.ok(zipper && zipper.pairs.length > 0 && zipper.pairs.length <= LIMITS.zipper.pairs, "no pair")
    for (const p of zipper.pairs) close(p.gap.at(-1), sum(p.values[0]) - sum(p.values[1]))
    const cards = cardsData(await modelOf("cards"))
    assert.ok(cards && cards.scenes.length > 0 && cards.cards.length <= LIMITS.cards.things, "no cards")
    for (const s of cards.scenes) for (const shares of s.shares) close(sum(shares), 1)
    const strings = stringsData(await modelOf("strings"))
    assert.ok(strings, "no strings")
    for (const s of strings.scenes) for (const l of s.lines) close(sum(l.shape.map((v) => v * v)) / l.shape.length, 1)
    const balloons = balloonsData(await modelOf("balloons"))
    assert.ok(balloons && balloons.scenes.length <= LIMITS.balloons.scenes, "no balloons")
    close(balloons.total, total)
    for (const s of balloons.scenes) close(sum(s.things.map((o) => o.now)), total)
    const dropletsModel = await modelOf("droplets")
    const droplets = dropletsData(dropletsModel.data, dropletsModel.recipe)
    assert.ok(droplets && droplets.scenes.length > 0, "no droplets")
    for (const s of droplets.scenes) close(sum(s.sets.map((set) => amountOf(droplets.now, set))), total)

    const knockout = knockoutData(await modelOf("knockout"))
    if (knockout) for (const s of knockout.scenes) {
      close(sum(s.towers.map((o) => o.total)), total)
      for (const p of knockout.parts.keys()) close(sum(s.towers.map((o) => left(o, new Set([p])))), total - knockout.sums[p])
    }
    const balance = balanceData(await modelOf("balance"))
    assert.ok(balance && balance.scenes.every((s) => s.things.length <= LIMITS.balance.things), "nothing to weigh")
    const water = waterData(await modelOf("water"))
    assert.ok(water, "no water")
    for (const s of water.scenes) {
      close(sum(s.peaks.map((p) => p.value)), total)
      assert.ok(above(s, s.mean).length > 0 && above(s, s.mean).length < s.peaks.length, s.id)
    }

    // The face-off: every breakdown and the days add up to each thing's total.
    const faceoff = { ...recipe, layout: "faceoff" }
    assert.deepEqual(recipeProblems(faceoff, Object.keys(showcaseCsvFields)), [])
    const versusModel = new ShowcaseModel(await loadShowcase(source, faceoff), faceoff)
    assert.deepEqual(versusModel.dataProblems().errors, [])
    const versus = versusData(versusModel)
    assert.ok(versus, "no two things")
    close(sum(versus.things.map((x) => x.total)), total)
    assert.ok(versus.breakdowns.length <= LIMITS.faceoff.breakdowns)
    for (const thing of versus.things) {
      for (const b of versus.breakdowns) close(sum(b.values.get(thing.id)), thing.total)
      close(sum(versus.bySteps.get(thing.id)), thing.total)
    }
    const [a, b] = openingPair(versus, recipe.data.measure.good)
    assert.ok(a !== b && winsBetween(versus, a, b).length <= versus.steps.length)
  })
}
