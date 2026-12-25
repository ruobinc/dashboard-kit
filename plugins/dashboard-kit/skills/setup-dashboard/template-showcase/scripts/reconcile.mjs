// Adds up the CSV again, apart from the kit's own queries, and compares every number a layout draws with it. Read-only.
//
// A layout has one entry in CLAIMS: a list of [where on the screen, the number it draws, the number the rows
// add up to]. `add` below is the only arithmetic on the CSV side; it reads the parsed rows and shares no code
// with src/showcase/data. The deal (layout-fit.mjs) leaves out a layout whose numbers do not agree, and
// check:showcase fails on one. A layout without an entry fails scripts/reconcile.test.mjs.

import { join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const root = fileURLToPath(new URL("..", import.meta.url))
const DAY = 86400000
const iso = (ms) => new Date(ms).toISOString().slice(0, 10)
const monthOf = (day) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1

/**
 * The rows of both periods, and `add(where, { when, step, until, weekday, field })`: the sum of `field` (the measure)
 * over the rows whose fields are as `where` says (a value, `{ not: [...] }` or `{ in: [...] }`). `when`: "now" or
 * "was"; `step`: that day, week, month or quarter of the period, from 0; `until`: all steps up to that one.
 */
export function csvSums(records, recipe, fields) {
  const { date, periodDays, periodWeeks, periodMonths, periodQuarters, measure } = recipe.data
  const days = records.map((r) => String(r[fields[date]] ?? "").slice(0, 10))
  const last = days.reduce((a, b) => (b > a ? b : a), "")
  const length = periodDays ?? periodWeeks ?? periodMonths ?? periodQuarters
  // Weeks are seven days each, back from the last date; months and quarters are the calendar's.
  const inDays = periodDays ? 1 : periodWeeks ? 7 : 0
  const inMonths = periodQuarters ? 3 : 1
  const rows = records.flatMap((r, i) => {
    if (!days[i]) return []
    const back = inDays ? Math.floor(Math.round((Date.parse(last) - Date.parse(days[i])) / DAY) / inDays) : Math.floor(monthOf(last) / inMonths) - Math.floor(monthOf(days[i]) / inMonths)
    if (back < 0 || back >= 2 * length) return []
    const when = back < length ? "now" : "was"
    return [{ r, when, step: length - 1 - (back % length), weekday: new Date(`${days[i]}T00:00:00Z`).getUTCDay() }]
  })
  const fits = (value, want) => (typeof want === "object" ? (want.not ? !want.not.includes(value) : want.in.includes(value)) : value === want)
  // Rows by the value of a column, so that a sum reads only its own rows.
  const byColumn = new Map()
  const rowsOf = (column, want) => {
    if (!byColumn.has(column)) byColumn.set(column, Map.groupBy(rows, (x) => x.r[column]))
    const values = byColumn.get(column)
    return typeof want === "object" ? [...values].filter(([v]) => fits(v, want)).flatMap(([, list]) => list) : (values.get(want) ?? [])
  }
  const add = (where = {}, { when = "now", step, until, weekday, field = measure.field } = {}) => {
    const asked = Object.entries(where).map(([f, want]) => [fields[f], want])
    const smallest = asked.map(([column, want]) => rowsOf(column, want)).sort((a, b) => a.length - b.length)[0]
    let total = 0
    for (const x of smallest ?? rows) {
      if (x.when !== when || (step !== undefined && x.step !== step) || (until !== undefined && x.step > until) || (weekday !== undefined && x.weekday !== weekday)) continue
      if (asked.every(([column, want]) => fits(x.r[column], want))) total += Number(x.r[fields[field]] || 0)
    }
    return total
  }
  /** The name of a step as the screen writes it: "2026-12-01" (a week by its last day) or "2026-12" (a quarter by its first month). */
  const stepName = (step) => {
    if (inDays) return iso(Date.parse(last) - (length - 1 - step) * inDays * DAY)
    const m = (Math.floor(monthOf(last) / inMonths) - (length - 1 - step)) * inMonths
    return `${Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, "0")}`
  }
  /** Every value a field has in the file. */
  const known = new Map()
  const values = (field) => known.get(field) ?? known.set(field, [...new Set(records.map((r) => r[fields[field]]))]).get(field)
  /** What the things of a field add up to in the period, largest first; the ones without an amount are not shown. */
  const amounts = (field) => values(field).map((v) => add({ [field]: v })).filter((v) => v > 0).sort((a, b) => b - a)
  /** How many steps of the period have rows. */
  const dated = new Set(rows.filter((x) => x.when === "now").map((x) => x.step)).size
  return { add, length, stepName, values, amounts, dated }
}

/** What a name on the screen stands for: itself, or for Other all that have no name of their own. */
const named = (names, other) => (id) => (id === other ? { not: names.filter((n) => n !== other) } : id)

/** The field behind a scene, as the split map names its levels. */
const levelField = (recipe, level) => (level.kind === "filter" ? recipe.data.filter : level.kind === "series" ? recipe.data.series : recipe.views.find((v) => v.id === level.id)?.by.field)
const groupClaims = (at, groups, field, add) =>
  groups.flatMap((g) => [
    [`${at}, ${g.id}, now`, g.now, add(field ? { [field]: g.id } : {})],
    ...(g.was === undefined ? [] : [[`${at}, ${g.id}, was`, g.was, add(field ? { [field]: g.id } : {}, { when: "was" })]]),
  ])

/** That no thing is missing on the screen: how many there are, and what the shown ones (the largest) add up to. */
const wholeClaims = (at, shown, field, csv, of = shown.length) => {
  const amounts = csv.amounts(field)
  return [
    [`${at}, how many`, of, amounts.length],
    [`${at}, all that are shown`, total(shown), total(amounts.slice(0, shown.length))],
  ]
}

/** The field whose values are these things: the ranking field when they are, else the field of a view. */
function fieldOf(ids, { recipe, csv }) {
  const candidates = [recipe.data.ranking.field, ...recipe.views.flatMap((v) => ("field" in v.by ? [v.by.field] : []))]
  return candidates.find((f) => {
    const values = new Set(csv.values(f))
    return ids.every((id) => values.has(id))
  })
}

/** The buckets of a view, per series, under one filter. */
function* bucketClaims(at, view, buckets, c, where = {}, hidden = new Set()) {
  const { model, recipe, OTHER, NET } = c
  const series = recipe.data.series
  const one = named(model.series, OTHER)
  const own = "field" in view.by ? named(buckets.map((b) => b.id).filter((id) => id !== NET), OTHER) : null
  for (const b of buckets) {
    if (b.id === NET) continue
    const place = own ? { [view.by.field]: own(b.id) } : {}
    const on = own ? {} : view.by.date === "weekday" ? { weekday: Number(b.id) } : { step: c.steps.indexOf(b.id) }
    for (const [key, when] of [["values", "now"], ["previous", "was"]])
      for (const [s, value] of (b[key] ?? []).entries())
        yield [`${at}, ${b.id}, ${model.series[s]}, ${when}`, value, hidden.has(model.series[s]) ? 0 : both(c, [where, place, { [series]: one(model.series[s]) }], { when, ...on })]
  }
}

/** Adds under several conditions, of which two may name the same field (a filter tab and a bucket of that field). */
function both({ csv }, conditions, options) {
  const where = {}
  for (const condition of conditions)
    for (const [field, want] of Object.entries(condition)) {
      if (!(field in where)) where[field] = want
      else {
        const fits = (w) => (v) => (typeof w === "object" ? (w.not ? !w.not.includes(v) : w.in.includes(v)) : v === w)
        where[field] = { in: csv.values(field).filter(fits(where[field])).filter(fits(want)) }
      }
    }
  return csv.add(where, options)
}

/** Every filter tab, with all series and with one switched off. */
function tabs({ model, recipe, OTHER }) {
  const tab = named(model.filterValues, OTHER)
  return [null, ...model.filterValues].flatMap((value) =>
    [new Set(), ...(model.series.length > 1 ? [new Set([model.series.at(-1)])] : [])].map((hidden) => ({
      name: `${value ?? "all"}${hidden.size ? ` without ${[...hidden]}` : ""}`,
      filter: { value, series: new Set(model.series.filter((s) => !hidden.has(s))) },
      hidden,
      where: value === null ? {} : { [recipe.data.filter]: tab(value) },
    }))
  )
}

/** The KPIs, the series panel, the ranking and the views under every tab. */
function* panels(c) {
  const { model, recipe, csv, kpiValue } = c
  const { series, ranking, measure } = recipe.data
  const one = named(model.series, c.OTHER)
  for (const { name, filter, hidden, where } of tabs(c)) {
    // The last series may be Other: what is switched off is then everything without a name.
    const off = one([...hidden][0])
    const checked = hidden.size ? { [series]: typeof off === "string" ? { not: [off] } : { in: off.not } } : {}
    const kpis = model.kpis(filter)
    for (const [key, when] of [["current", "now"], ["previous", "was"]]) {
      for (const [field, value] of Object.entries(kpis[key])) yield [`${name}: ${field}, ${when}`, value, both(c, [where, checked], { when, field })]
      for (const k of recipe.kpis) {
        const part = (field) => both(c, [where, checked], { when, field })
        const [n, d] = "sum" in k.formula ? [part(k.formula.sum), 1] : k.formula.divide.map(part)
        yield [`${name}: KPI ${k.id}, ${when}`, kpiValue(k, kpis[key]) ?? 0, d ? n / d : 0]
      }
    }
    for (const s of model.seriesItems(filter)) yield [`${name}: series ${s.series}`, s.value, both(c, [where, { [series]: one(s.series) }])]
    for (const r of model.ranking(filter, Infinity)) yield [`${name}: ranking ${r.id}`, r.value, both(c, [where, checked, { [ranking.field]: r.id }])]
    for (const v of recipe.views) yield* bucketClaims(`${name}: view ${v.id}`, v, model.buckets(v, filter), c, where, hidden)
  }
  yield ["the total", model.kpis({ value: null, series: new Set(model.series) }).current[measure.field], csv.add()]
}

/** Every thing with its own numbers (drop, magnets), and that none is lost. */
function* thingClaims(list, c) {
  const field = fieldOf(list.map((x) => x.id), c)
  yield* groupClaims(field, list, field, c.csv.add)
  yield ["all things", total(list.map((x) => x.now)), c.csv.add()]
}

const total = (values) => values.reduce((a, b) => a + b, 0)
const ratio = (n, d) => (d ? n / d : 0)

/** Layout → what it draws. `c`: the model loaded for that layout, the recipe, the CSV's own sums and the kit's data modules. */
export const CLAIMS = {
  stage: panels,
  *deck(c) {
    yield* panels(c)
    const { model, recipe, csv, sceneFact } = c
    const all = { value: null, series: new Set(model.series) }
    const [now, was] = [csv.add(), csv.add({}, { when: "was" })]
    for (const [i, v] of recipe.views.entries()) {
      const fact = sceneFact(v, i === 0, model.buckets(v, all), { now: model.kpis(all).current[recipe.data.measure.field], was: model.kpis(all).previous[recipe.data.measure.field] })
      const at = `scene ${v.id}`
      if (fact?.kind === "total" || fact?.kind === "change") yield* [[`${at}, now`, fact.now, now], [`${at}, was`, fact.was, was]]
      if (fact?.kind === "net") yield [`${at}, net`, fact.net, now - was]
      if (fact?.kind === "mover") yield* groupClaims(at, [fact], v.by.field, csv.add)
      if (fact?.kind === "top") {
        const on = fact.of === "weekday" ? { weekday: Number(fact.id) } : { step: c.steps.indexOf(fact.id) }
        const own = "field" in v.by ? csv.add({ [v.by.field]: fact.id }) : csv.add({}, on)
        yield* [[`${at}, ${fact.id}`, fact.value, own], [`${at}, ${fact.id}, share`, fact.share, ratio(own, now)]]
      }
    }
  },
  *timeline(c) {
    yield* panels(c)
    const { model, recipe, csv } = c
    const field = recipe.data.ranking.field
    for (const { name, filter, hidden, where } of tabs(c)) {
      const race = model.timeline(filter)
      for (const until of new Set([0, Math.floor(race.last / 2), race.last]))
        yield* bucketRunning(`${name}: race to step ${until}`, race.race(until, Infinity), { field, until, where, hidden }, c)
      const seen = model.series.filter((x) => !hidden.has(x)).map(named(model.series, c.OTHER))
      for (const until of new Set([0, Math.floor(race.last / 2), race.last])) {
        const totals = race.kpis(until)
        for (const [key, when] of [["current", "now"], ["previous", "was"]])
          for (const [f, value] of Object.entries(totals[key])) yield [`${name}: ${f} to step ${until}, ${when}`, value, total(seen.map((x) => both(c, [where, { [recipe.data.series]: x }], { when, until, field: f })))]
      }
    }
    yield ["all things", total(model.timeline({ value: null, series: new Set(model.series) }).race(c.steps.length - 1, Infinity).flatMap((b) => b.values)), csv.add()]
  },
  *particles(c) {
    const { model, recipe, particleScenes, OTHER } = c
    const one = named(model.series, OTHER)
    for (const s of particleScenes(model)) {
      const at = `scene ${s.id}`
      if (s.kind === "field" || s.kind === "date") yield* bucketClaims(at, s.view, s.buckets, c)
      const field = s.kind === "filter" ? recipe.data.filter : s.kind === "series" ? recipe.data.series : null
      const own = named(s.buckets.map((b) => b.id), OTHER)
      if (s.kind !== "field" && s.kind !== "date")
        for (const b of s.buckets) for (const [i, value] of b.values.entries()) yield [`${at}, ${b.id}, ${model.series[i]}`, value, both(c, [field ? { [field]: own(b.id) } : {}, { [recipe.data.series]: one(model.series[i]) }])]
    }
  },
  *faceoff(c) {
    const { model, recipe, csv, versusData, versusField } = c
    const { things, breakdowns, bySteps } = versusData(model)
    const field = versusField(recipe)
    for (const x of things) {
      yield* groupClaims("total", [{ id: x.id, now: x.total, was: x.previous }], field, csv.add)
      for (const b of breakdowns) for (const [i, value] of b.values.get(x.id).entries()) yield [`${x.id} by ${b.id}, ${b.rows[i]}`, value, breakdownSum(b, i, { [field]: x.id }, c)]
      for (const [step, value] of bySteps.get(x.id).entries()) yield [`${x.id}, ${c.steps[step]}`, value, csv.add({ [field]: x.id }, { step })]
    }
    yield ["all things", total(things.map((x) => x.total)), csv.add()]
  },
  *cards(c) {
    const { model, recipe, csv, cardsData, versusField } = c
    const { cards, scenes } = cardsData(model)
    const field = versusField(recipe)
    for (const [i, card] of cards.entries()) {
      const where = { [field]: card.id }
      yield [`card ${card.id}`, card.total, csv.add(where)]
      for (const s of scenes) for (const [r, share] of s.shares[i].entries()) yield [`card ${card.id} by ${s.id}, ${s.rows[r]}, share`, share, ratio(breakdownSum(s, r, where, c), csv.add(where))]
    }
  },
  *zipper(c) {
    const { model, recipe, csv, zipperData, versusField, OTHER } = c
    for (const p of zipperData(model).pairs) {
      const field = { filter: recipe.data.filter, series: recipe.data.series, thing: versusField(recipe) }[p.kind]
      const own = named(p.kind === "filter" ? model.filterValues : p.kind === "series" ? model.series : [], OTHER)
      const [a, b] = p.names.map((n) => (options) => csv.add({ [field]: own(n) }, options))
      for (const [step, name] of c.steps.entries()) {
        yield [`${p.names[0]}, ${name}`, p.values[0][step], a({ step })]
        yield [`${p.names[1]}, ${name}`, p.values[1][step], b({ step })]
        yield [`gap of ${p.names.join(" and ")}, ${name}`, p.gap[step + 1], a({ until: step }) - b({ until: step })]
      }
    }
  },
  *guess(c) {
    const { model, recipe, csv, guessData } = c
    for (const s of guessData(model).scenes) {
      const where = s.kind === "whole" ? {} : { [s.kind === "filter" ? recipe.data.filter : recipe.data.series]: s.id }
      for (const [step, value] of s.values.entries()) yield [`${s.id}, ${c.steps[step]}`, value, csv.add(where, { step })]
    }
  },
  *splitmap(c) {
    const { model, recipe, csv, splitMap } = c
    for (const level of splitMap(model.data, recipe).levels) {
      yield* groupClaims(level.id, level.groups, levelField(recipe, level), csv.add)
      yield [`all of ${level.id}`, total(level.groups.map((g) => g.now)), csv.add()]
    }
  },
  *drop(c) {
    const { model, recipe, csv, dropData } = c
    const { balls, scenes } = dropData(model)
    yield* thingClaims(balls, c)
    const field = fieldOf(balls.map((b) => b.id), c)
    for (const s of scenes)
      for (const bin of s.bins) {
        const things = { [field]: { in: bin.balls.map((i) => balls[i].id) } }
        yield* [[`bin ${bin.id} of ${s.id}, now`, bin.now, csv.add(things)], [`bin ${bin.id} of ${s.id}, was`, bin.was, csv.add(things, { when: "was" })]]
        // A bin of a field holds the things that have that value, and no others.
        if ((s.kind === "filter" || s.kind === "field") && bin.id !== c.OTHER) yield [`bin ${bin.id} of ${s.id}, by its field`, bin.now, csv.add({ [levelField(recipe, s)]: bin.id })]
      }
  },
  *magnets(c) {
    const { model, recipe, csv, magnetsData } = c
    const { list, properties } = magnetsData(model)
    yield* thingClaims(list, c)
    const field = fieldOf(list.map((x) => x.id), c)
    for (const p of properties)
      for (const [i, value] of p.values.entries()) {
        if (value === null) continue
        const where = { [field]: list[i].id }
        const [now, was] = [csv.add(where), csv.add(where, { when: "was" })]
        const kpi = recipe.kpis.find((k) => p.kind === "kpi" && k.id === p.key)
        const truth = p.kind === "growth" ? now / was - 1 : p.kind === "size" ? now : kpi ? ratio(...kpi.formula.divide.map((f) => csv.add(where, { field: f }))) : ratio(both(c, [where, { [recipe.data.series]: p.key }]), now)
        yield [`${list[i].id}, ${p.id}`, value, truth]
      }
  },
  *strings(c) {
    const { model, recipe, csv, stringsData, versusField } = c
    const { scenes, steps } = stringsData(model)
    for (const s of scenes) {
      const field = { field: versusField(recipe), series: recipe.data.series, filter: recipe.data.filter }[s.kind]
      for (const line of s.lines)
        for (const [i, value] of line.values.entries()) yield [`${line.id}, ${steps[i]}`, value, csv.add({ [field]: line.id }, { when: i < csv.length ? "was" : "now", step: i % csv.length })]
    }
  },
  *balloons(c) {
    const { model, recipe, csv, balloonsData } = c
    const { total: all, scenes } = balloonsData(model)
    yield ["the total", all, csv.add()]
    for (const s of scenes) {
      yield* groupClaims(s.id, s.things, levelField(recipe, s), csv.add)
      yield* wholeClaims(s.id, s.things.map((o) => o.now), levelField(recipe, s), csv)
    }
  },
  *droplets(c) {
    const { model, recipe, csv, dropletsData, amountOf } = c
    const drops = dropletsData(model.data, recipe)
    yield ["the total", drops.total, csv.add()]
    for (const { level, sets } of drops.scenes) {
      const { id, kind, groups } = drops.map.levels[level]
      for (const set of sets) {
        const group = groups[drops.map.leaves[set[0]].group[level]]
        yield* groupClaims(id, [{ id: group.id, now: amountOf(drops.now, set) }], levelField(recipe, { id, kind }), csv.add)
      }
    }
  },
  *knockout(c) {
    const { model, recipe, csv, knockoutData, OTHER } = c
    const { parts, sums, total: all, scenes } = knockoutData(model)
    const one = named(parts, OTHER)
    yield ["the total", all, csv.add()]
    for (const [i, part] of parts.entries()) yield [`part ${part}`, sums[i], csv.add({ [recipe.data.series]: one(part) })]
    for (const s of scenes) {
      const field = levelField(recipe, s)
      yield* wholeClaims(s.id, s.towers.map((o) => o.total), field, csv)
      for (const tower of s.towers) {
        yield [`tower ${tower.id}`, tower.total, csv.add({ [field]: tower.id })]
        for (const [i, part] of parts.entries()) yield [`tower ${tower.id}, ${part}`, tower.values[i], both(c, [{ [field]: tower.id }, { [recipe.data.series]: one(part) }])]
      }
    }
  },
  *balance(c) {
    const { model, recipe, csv, balanceData } = c
    const { total: all, scenes } = balanceData(model)
    yield ["the total", all, csv.add()]
    for (const s of scenes) {
      yield* groupClaims(s.id, s.things, levelField(recipe, s), csv.add)
      yield* wholeClaims(s.id, s.things.map((o) => o.now), levelField(recipe, s), csv, s.of)
    }
  },
  *water(c) {
    const { model, recipe, csv, waterData, above } = c
    const { total: all, scenes } = waterData(model)
    yield ["the total", all, csv.add()]
    for (const s of scenes) {
      const dated = ["day", "week", "month", "quarter"].includes(s.kind)
      for (const p of s.peaks) yield [`${s.id}, ${p.id}`, p.value, dated ? csv.add({}, { step: c.steps.indexOf(p.id) }) : csv.add({ [levelField(recipe, s)]: p.id })]
      if (!dated) yield* wholeClaims(s.id, s.peaks.map((p) => p.value), levelField(recipe, s), csv)
      const mean = csv.add() / (dated ? csv.dated : csv.amounts(levelField(recipe, s)).length)
      yield [`${s.id}, the average`, s.mean, mean]
      const truth = s.peaks.map((p) => (dated ? csv.add({}, { step: c.steps.indexOf(p.id) }) : csv.add({ [levelField(recipe, s)]: p.id })))
      yield [`${s.id}, how many above the average`, above(s, mean).length, truth.filter((v) => v > mean).length]
      if (s.kind === "day") yield [`${s.id}, how many weekend days`, s.peaks.filter((p) => s.colors[p.color] === "weekend").length, c.steps.filter((d) => /^S/.test(new Date(`${d}T00:00:00Z`).toUTCString())).length]
    }
  },
  jackbox: causeClaims,
  hops: causeClaims,
  *flow(c) {
    const { model, recipe, csv, flowData, passing, widest, hardest, OTHER } = c
    const { total: all, scenes } = flowData(model)
    yield ["the total", all, csv.add()]
    for (const s of scenes) {
      const fields = s.columns.map((column) => levelField(recipe, column))
      const ofs = s.columns.map((column) => named(column.kind === "series" ? model.series : column.nodes.map((n) => n.id), OTHER))
      const where = (column, node) => ({ [fields[column]]: ofs[column](s.columns[column].nodes[node].id) })
      for (const [j, column] of s.columns.entries()) {
        for (const [i, n] of column.nodes.entries()) yield [`${s.id}, ${n.id}`, n.value, csv.add(where(j, i))]
        yield [`${s.id}, column ${j + 1}, all of it`, total(column.nodes.map((n) => n.value)), csv.add()]
        const alone = column.nodes.filter((n) => n.id !== OTHER).length
        if (column.kind !== "series") yield [`${s.id}, column ${j + 1}, all that are named`, total(column.nodes.filter((n) => n.id !== OTHER).map((n) => n.value)), total(csv.amounts(fields[j]).slice(0, alone))]
      }
      // The headline names the widest stream of all.
      const wide = widest(s)
      const streams = s.columns.slice(1).flatMap((column, j) => s.columns[j].nodes.flatMap((a, i) => column.nodes.flatMap((b, k) => (a.id === OTHER || b.id === OTHER ? [] : [both(c, [where(j, i), where(j + 1, k)])]))))
      yield [`${s.id}, the widest`, wide.value, both(c, [where(wide.from.column, wide.from.node), where(wide.to.column, wide.to.node)])]
      if (streams.length) yield [`${s.id}, none is wider`, wide.value, Math.max(...streams)]
      for (const cell of s.cells) yield [`${s.id}, ${cell.at.map((n, j) => s.columns[j].nodes[n].id).join(" > ")}`, cell.value, both(c, cell.at.map((n, j) => where(j, n)))]
      for (const [i, n] of s.columns[s.series].nodes.entries()) yield [`${s.id}, without ${n.id}`, passing(s, [{ column: s.series, node: i }]), csv.add() - csv.add(where(s.series, i))]
      // With one bar closed the headline names the bar elsewhere that loses the largest share of its own.
      const side = s.series === 0 ? 1 : 0
      for (const [i, n] of s.columns[s.series].nodes.entries()) {
        const losses = s.columns.flatMap((column, j) => (j === s.series ? [] : column.nodes.flatMap((o, k) => (o.id === OTHER ? [] : [both(c, [where(j, k), where(s.series, i)]) / csv.add(where(j, k))])))).filter((v) => v > 1e-9 && v < 1 - 1e-9)
        const hit = hardest(s, [{ column: s.series, node: i }])
        yield [`${s.id}, without ${n.id}, the largest loss`, hit?.share ?? 0, Math.max(0, ...losses)]
        if (hit) yield [`${s.id}, without ${n.id}, whose`, hit.share, both(c, [where(hit.column, hit.node), where(s.series, i)]) / csv.add(where(hit.column, hit.node))]
        yield [`${s.id}, without ${n.id} and ${s.columns[side].nodes[0].id}`, passing(s, [{ column: s.series, node: i }, { column: side, node: 0 }]), csv.add() - csv.add(where(s.series, i)) - csv.add(where(side, 0)) + both(c, [where(side, 0), where(s.series, i)])]
      }
    }
  },
  *trail(c) {
    const { model, recipe, csv, trailData, growth, wanderer, turnOf, LIMITS, OTHER } = c
    const { span, moments, now, was, scenes } = trailData(model)
    const window = (where, when, i) => csv.add(where, { when, until: i + span - 1 }) - (i > 0 ? csv.add(where, { when, until: i - 1 }) : 0)
    for (const [i, m] of moments.entries()) {
      yield [`${m.to}, all`, now[i], window({}, "now", i)]
      yield [`${m.to}, all, was`, was[i], window({}, "was", i)]
      yield [`moment ${i + 1} ends on ${m.to}`, Number(m.to.replaceAll("-", "")), Number(c.steps[i + span - 1].replaceAll("-", ""))]
      yield [`moment ${i + 1} starts on ${m.from}`, Number(m.from.replaceAll("-", "")), Number(c.steps[i].replaceAll("-", ""))]
    }
    for (const s of scenes) {
      const field = levelField(recipe, s)
      const of = named(s.kind === "series" ? model.series : [], OTHER)
      for (const o of s.things)
        for (const i of moments.keys()) {
          yield [`${s.id}, ${o.id}, ${moments[i].to}`, o.now[i], window({ [field]: of(o.id) }, "now", i)]
          yield [`${s.id}, ${o.id}, ${moments[i].to}, was`, o.was[i], window({ [field]: of(o.id) }, "was", i)]
        }
      // The headline: whose growth turned most, and what became of it in one word.
      const ends = s.things.map((o) => [0, moments.length - 1].map((i) => window({ [field]: of(o.id) }, "now", i) / window({ [field]: of(o.id) }, "was", i)))
      for (const [i, o] of s.things.entries()) {
        const [from, to] = ends[i].map((v) => v - 1)
        yield [`${s.id}, ${o.id}, its growth at the end`, growth(o, moments.length - 1), to]
        const word = Math.abs(to - from) < 0.01 ? "same" : from < 0 && to > 0 ? "toGrowth" : from > 0 && to < 0 ? "toLoss" : from + to > 0 ? (to > from ? "faster" : "slower") : to < from ? "worse" : "better"
        // At the very edge of a word the last digit decides.
        if (Math.min(Math.abs(Math.abs(to - from) - 0.01), Math.abs(from), Math.abs(to)) > 1e-9) yield [`${s.id}, ${o.id}, "${word}"`, Number(turnOf(o) === word), 1]
      }
      const turned = ends.map(([from, to]) => Math.abs(Math.log(to / from)))
      yield [`${s.id}, the one that turned most`, turned[wanderer(s.things)], Math.max(...turned)]
      const ids = (s.kind === "series" ? model.series : csv.values(field)).map((v) => ({ [field]: of(v) }))
      const there = ids.filter((w) => csv.add(w) + csv.add(w, { when: "was" }) > 0)
      yield [`${s.id}, how many`, s.of, there.length]
      // Float dust of a difference is no amount.
      const always = there.filter((w) => [...moments.keys()].every((i) => window(w, "now", i) > 1e-6 && window(w, "was", i) > 1e-6))
      yield [`${s.id}, how many are shown`, s.things.length, Math.min(LIMITS.trail.things, always.length)]
    }
  },
  *coil(c) {
    const { model, csv, coilData, placeOf, steps } = c
    const { steps: tape, total: all, turns } = coilData(model)
    const one = (when, i) => csv.add({}, { when, until: i }) - (i > 0 ? csv.add({}, { when, until: i - 1 }) : 0)
    // The tape ends on the last step of this period and reaches back through the one before.
    const truth = tape.map((_, i) => {
      const back = tape.length - 1 - i
      return back < steps.length ? one("now", steps.length - 1 - back) : one("was", 2 * steps.length - 1 - back)
    })
    for (const [i, s] of tape.entries()) yield [s.id, s.value, truth[i]]
    yield ["the last step", Number(tape.at(-1).id.replaceAll("-", "")), Number(steps.at(-1).replaceAll("-", ""))]
    yield ["all of it", all, total(truth)]
    for (const o of turns)
      for (const [place, mean] of o.means.entries()) {
        const own = truth.filter((_, i) => placeOf(i, truth.length, o.length) === place)
        yield [`a turn of ${o.length}, place ${place}`, mean, total(own) / own.length]
      }
  },
  *dice(c) {
    const { model, recipe, csv, diceData, partner } = c
    const { things, sides, pairs, of, roots } = diceData(model)
    const field = fieldOf(things.map((x) => x.id), c)
    const amounts = csv.values(field).map((v) => ({ [field]: v })).filter((w) => csv.add(w) > 0)
    yield ["how many", of, amounts.length]
    // Only what every side can say something about is a dot.
    const divided = recipe.kpis.filter((k) => sides.some((s) => s.kind === "kpi" && s.key === k.id))
    yield ["how many are shown", things.length, amounts.filter((w) => csv.add(w, { when: "was" }) > 0 && divided.every((k) => csv.add(w, { field: k.formula.divide[1] }) !== 0)).length]
    const truth = sides.map((s) =>
      things.map((x) => {
        const where = { [field]: x.id }
        const now = csv.add(where)
        if (s.kind === "size") return now
        if (s.kind === "growth") return now / csv.add(where, { when: "was" }) - 1
        if (s.kind === "series") return ratio(both(c, [where, { [recipe.data.series]: s.key }]), now)
        return ratio(...recipe.kpis.find((k) => k.id === s.key).formula.divide.map((f) => csv.add(where, { field: f })))
      })
    )
    for (const [j, s] of sides.entries()) for (const [i, x] of things.entries()) yield [`${x.id}, ${s.id}`, s.values[i], truth[j][i]]
    // The upper half: more others lie below than above.
    const upper = truth.map((v) => v.map((a) => v.filter((b) => b < a).length > v.filter((b) => b > a).length))
    for (const [i, a] of sides.entries())
      for (const [j, b] of sides.entries()) {
        yield [`${a.id} by ${b.id}, upper half`, pairs[i][j].upper, upper[i].filter(Boolean).length]
        yield [`${a.id} by ${b.id}, in both`, pairs[i][j].both, upper[i].filter((u, k) => u && upper[j][k]).length]
      }
    // Whether two go together, by the order of the things: how far each stands above or below the others.
    const place = truth.map((v) => v.map((a) => (v.filter((b) => b < a).length - v.filter((b) => b > a).length) / 2))
    const alike = (a, b) => {
      const all = Math.sqrt(total(a.map((v) => v * v)) * total(b.map((v) => v * v)))
      return all > 1e-9 ? total(a.map((v, k) => v * b[k])) / all : 0
    }
    // The same with the middle of every color at one place.
    const own = place.map((v) => v.map((a, i) => {
      const group = v.filter((_, k) => things[k].root === things[i].root)
      return a - (roots.length ? total(group) / group.length : 0)
    }))
    const clear = Math.max(0.3, 2 / Math.sqrt(things.length))
    const strength = sides.map((a, i) => sides.map((b, j) => Math.abs(alike(place[i], place[j])) - (a.kind === "series" && b.kind === "series" ? 2 : 0)))
    for (const [i, a] of sides.entries()) {
      yield [`${a.id}, the low end`, a.low, Math.min(...truth[i])]
      yield [`${a.id}, the high end`, a.high, Math.max(...truth[i])]
      yield [`${a.id}, what goes with it best`, strength[i][partner({ sides, pairs }, i)], Math.max(...strength[i].filter((_, j) => j !== i))]
      for (const [j, b] of sides.entries()) {
        const at = `${a.id} by ${b.id}`
        const match = alike(place[i], place[j])
        yield [`${at}, how alike the orders are`, pairs[i][j].match, match]
        yield [`${at}, whether that is clear`, Number(pairs[i][j].clear), Number(Math.abs(match) >= clear)]
        yield [`${at}, whether within one color too`, Number(pairs[i][j].within), Number(alike(own[i], own[j]) * Math.sign(match) >= clear)]
      }
    }
  },
}

/** What a change is made of: every thing now and before, and every part of it. */
function* causeClaims(c) {
  const { model, recipe, csv, causesData, OTHER } = c
  const all = causesData(model)
  const periods = [["now", "now"], ["was", "was"]]
  for (const [key, when] of periods) yield [`the total, ${when}`, all[key], csv.add({}, { when })]
  yield ["the total change", all.change, csv.add() - csv.add({}, { when: "was" })]
  for (const s of all.scenes) {
    const field = levelField(recipe, s)
    const alive = csv.values(field).map((v) => ["now", "was"].map((when) => csv.add({ [field]: v }, { when })))
    const present = alive.filter(([a, b]) => a !== 0 || b !== 0)
    yield [`${s.id}, how many`, s.of, present.length]
    yield [`${s.id}, how many rose`, s.rose, present.filter(([a, b]) => a - b > 1e-6 * Math.max(1, a, b)).length]
    const largest = present.map(([a, b]) => Math.abs(a - b)).sort((a, b) => b - a).slice(0, s.things.length)
    yield [`${s.id}, all that are shown`, total(s.things.map((o) => Math.abs(o.change))), total(largest)]
    for (const o of s.things) {
      const where = { [field]: o.id }
      for (const [key, when] of periods) yield [`${s.id}, ${o.id}, ${when}`, o[key], csv.add(where, { when })]
      yield [`${s.id}, ${o.id}, the parts together`, total(o.parts.map((p) => p.change)), csv.add(where) - csv.add(where, { when: "was" })]
      yield [`${s.id}, ${o.id}, the parts as written`, total(o.parts.map((p) => p.written)), o.written]
      // What is folded into Other is not named, so only the parts with a name are looked up; the sum above holds the rest.
      for (const p of o.parts) {
        if (p.id === OTHER) continue
        for (const [key, when] of periods) yield [`${s.id}, ${o.id}, ${p.id}, ${when}`, p[key], both(c, [where, { [s.by]: p.id }], { when })]
        yield [`${s.id}, ${o.id}, ${p.id}, as written`, Math.min(1, Math.abs(p.written - p.change)), Math.abs(p.written - p.change)]
      }
    }
  }
}

/** One row of a face-off's breakdown (also a card's) on the CSV side. */
function breakdownSum(b, i, where, c) {
  if (b.kind === "weekday") return c.csv.add(where, { weekday: Number(b.rows[i]) })
  const field = b.kind === "series" ? c.recipe.data.series : c.recipe.views.find((v) => v.id === b.id).by.field
  return both(c, [where, { [field]: named(b.rows, c.OTHER)(b.rows[i]) }])
}

/** The race's running totals up to a step, per thing and series. */
function* bucketRunning(at, buckets, { field, until, where, hidden }, c) {
  const { model, recipe, OTHER } = c
  const one = named(model.series, OTHER)
  for (const b of buckets)
    for (const [key, when] of [["values", "now"], ["previous", "was"]])
      for (const [s, value] of b[key].entries())
        yield [`${at}, ${b.id}, ${model.series[s]}, ${when}`, value, hidden.has(model.series[s]) ? 0 : both(c, [where, { [field]: b.id }, { [recipe.data.series]: one(model.series[s]) }], { when, until })]
}

/** The three that set the changes of many things side by side: the same numbers, cut at different limits. */
function* grid(layout, { model, recipe, csv, gridData, verdict, leading, standouts, apart, LIMITS, OTHER }) {
  const { series } = recipe.data
  const g = gridData(model, layout)
  const of = named(model.series, OTHER)
  const change = (where) => csv.add(where) - csv.add(where, { when: "was" })
  yield ["all of it", g.now, csv.add()]
  yield ["all of it, was", g.was, csv.add({}, { when: "was" })]
  yield ["all of it, change", g.change, change({})]
  for (const s of g.scenes) {
    const field = levelField(recipe, s)
    const there = csv.values(field).filter((v) => csv.add({ [field]: v }) > 0 || csv.add({ [field]: v }, { when: "was" }) > 0)
    yield [`${s.id}, how many`, s.of, there.length]
    yield [`${s.id}, how many are shown`, s.things.length, Math.min(LIMITS[layout].things, there.length)]
    const shown = { [field]: { in: s.things.map((o) => o.id) } }
    const [moves, own] = [[], []]
    for (const [j, p] of s.parts.entries()) {
      const part = { [series]: of(p.id) }
      const at = `${s.id}, ${p.id}`
      yield [at, p.now, csv.add({ ...shown, ...part })]
      yield [`${at}, was`, p.was, csv.add({ ...shown, ...part }, { when: "was" })]
      const changes = s.things.map((o) => change({ [field]: o.id, ...part }))
      const all = total(changes)
      yield [`${at}, change`, p.change, all]
      moves.push(p.id === OTHER ? -1 : Math.abs(all))
      const before = csv.add(part, { when: "was" })
      const pace = before > 0 ? csv.add(part) / before - 1 : 0
      yield [`${at}, its pace everywhere`, g.pace.get(p.id), pace]
      // The words, worked out again from the rows: which way, how many, who most, and whether that is common.
      const v = verdict(s.things, j)
      const way = Math.abs(all) < 1e-6 ? 0 : Math.sign(all)
      const along = changes.map((x) => x * way).filter((x) => x > 1e-6).sort((x, y) => y - x)
      const [went, first, second] = [total(along), along[0] ?? 0, along[1] ?? 0]
      const common = along.length >= 0.75 * changes.length && went - Math.abs(all) < went / 2
      const says = way === 0 ? "mixed" : first > (common ? 0.5 : 0.4) * went && first >= 1.5 * second ? "one" : common ? "shared" : "mixed"
      yield [`${at}, which way it went`, v.way, way]
      yield [`${at}, how many went its way`, v.count, along.length]
      if (way !== 0) yield [`${at}, the one that went furthest`, changes[v.top] * way, first]
      yield [`${at}, "${says}"`, Number(v.says === says), 1]
      for (const [i, o] of s.things.entries()) {
        const where = { [field]: o.id, ...part }
        const was = csv.add(where, { when: "was" })
        yield [`${s.id}, ${o.id}, ${p.id}`, o.cells[j].now, csv.add(where)]
        yield [`${s.id}, ${o.id}, ${p.id}, was`, o.cells[j].was, was]
        yield [`${s.id}, ${o.id}, ${p.id}, change`, o.cells[j].change, changes[i]]
        const a = apart(g, s, i, j)
        yield [`${s.id}, ${o.id}, ${p.id}, common to all`, a.shared, was * pace]
        yield [`${s.id}, ${o.id}, ${p.id}, its own`, a.own, changes[i] - was * pace]
        if (p.id !== OTHER) own.push(Math.abs(changes[i] - was * pace))
      }
    }
    yield [`${s.id}, the part that moved most`, moves[leading(s.parts)], Math.max(...moves)]
    // The three that are named beside the cloth.
    const far = own.sort((x, y) => y - x)
    for (const [i, o] of standouts(g, s, 3).entries()) yield [`${s.id}, stands out as number ${i + 1}`, Math.abs(o.own), far[i]]
    for (const o of s.things) {
      const where = { [field]: o.id }
      yield [`${s.id}, ${o.id}`, o.now, csv.add(where)]
      yield [`${s.id}, ${o.id}, was`, o.was, csv.add(where, { when: "was" })]
      yield [`${s.id}, ${o.id}, change`, o.change, change(where)]
    }
  }
}
for (const name of ["town", "curtain", "cloth"]) CLAIMS[name] = (c) => grid(name, c)

const MODULES = ["model", "deck", "particles", "versus", "cards", "zipper", "guess", "splitMap", "drop", "magnets", "strings", "balloons", "droplets", "knockout", "balance", "water", "causes", "flow", "trail", "coil", "dice", "grid"]

/**
 * Compares one layout with the rows. `model`: a ShowcaseModel that was loaded for the layout.
 * `change`: for the tests, to break the kit's own numbers.
 * Returns how many numbers were compared and the ones that differ, as sentences.
 */
export async function reconcile(layout, { model, records, fields }, dir = root, change = (kit) => kit) {
  const load = (p) => import(pathToFileURL(join(dir, p)).href)
  const kit = Object.assign({}, ...(await Promise.all(MODULES.map((m) => load(`src/showcase/data/${m}.ts`)))))
  const { versusField, LIMITS } = await load("src/showcase/recipe.types.ts")
  const { recipe } = model
  const csv = csvSums(records, recipe, fields)
  const steps = Array.from({ length: csv.length }, (_, i) => csv.stepName(i))
  let compared = 0
  const wrong = []
  for (const [at, shown, truth] of CLAIMS[layout]({ ...change(kit), versusField, LIMITS, model, recipe, csv, steps })) {
    compared++
    if (!(Math.abs(shown - truth) <= 1e-6 * Math.max(1, Math.abs(truth)))) wrong.push(`${layout}: ${at}: the screen has ${shown}, the rows add up to ${truth}`)
  }
  return { compared, wrong }
}
