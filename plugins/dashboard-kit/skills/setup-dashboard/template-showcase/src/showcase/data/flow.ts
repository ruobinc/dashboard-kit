import type { Row } from "../../lib/data/types.ts"
import { LIMITS } from "../recipe.types.ts"
import { OTHER, sum, type ShowcaseModel } from "./model.ts"
import { nests, splitFields, type SplitLevel } from "./splitMap.ts"

// The flow layout's data: the total as it runs from one field through the series to another. The recipe adds
// nothing: the filter (or the field with the fewest values) stands on the left, the series in the middle, and
// every other field makes a scene on the right. A field that belongs to the left one (a country to its region) is
// no place to arrive at: it gets a river of its own, from it straight to the series.

export type FlowNode = { id: string; value: number; /** Position in the series colors; null beside the series. */ color: number | null }
export type FlowColumn = { id: string; kind: SplitLevel["kind"]; nodes: FlowNode[] }
/** What takes one way through all columns: `at` holds its node in each. */
export type FlowCell = { at: number[]; value: number }
export type FlowScene = { id: string; kind: SplitLevel["kind"]; columns: FlowColumn[]; cells: FlowCell[]; /** Which column is the series. */ series: number }
export type Flow = { total: number; scenes: FlowScene[] }
/** A node by its column and place. */
export type Gate = { column: number; node: number }

export const sameGate = (a: Gate, b: Gate) => a.column === b.column && a.node === b.node
/** Whether a way runs through one of the gates. */
export const stopped = (cell: FlowCell, gates: readonly Gate[]) => gates.some((g) => cell.at[g.column] === g.node)
/** What still runs from end to end with the gates closed; through one node only when it is given. */
export const passing = (scene: FlowScene, gates: readonly Gate[], node?: Gate) =>
  sum(scene.cells.filter((c) => !stopped(c, gates) && (!node || c.at[node.column] === node.node)).map((c) => c.value))

/** The node that loses the largest share of its own when the gates close, in a column without a gate; null when none does. */
export function hardest(scene: FlowScene, gates: readonly Gate[]): (Gate & { share: number }) | null {
  let most: (Gate & { share: number }) | null = null
  scene.columns.forEach((c, column) => {
    if (gates.some((g) => g.column === column)) return
    c.nodes.forEach((n, node) => {
      if (n.id === OTHER || n.value <= 0) return
      const share = 1 - passing(scene, gates, { column, node }) / n.value
      // What is gone altogether belongs to the closed one (a store to its region): no news.
      if (share > 1e-9 && share < 1 - 1e-9 && (!most || share > most.share)) most = { column, node, share }
    })
  })
  return most
}

/** The widest stream between two columns that stand side by side; Other is no name to give, so it counts only with `anyName`. */
export function widest(scene: FlowScene, anyName = false): { from: Gate; to: Gate; value: number } {
  const all = new Map<string, { from: Gate; to: Gate; value: number }>()
  for (const c of scene.cells)
    for (let j = 0; j + 1 < c.at.length; j++) {
      const one = all.get(`${j} ${c.at[j]} ${c.at[j + 1]}`) ?? { from: { column: j, node: c.at[j] }, to: { column: j + 1, node: c.at[j + 1] }, value: 0 }
      one.value += c.value
      all.set(`${j} ${c.at[j]} ${c.at[j + 1]}`, one)
    }
  const other = (g: Gate) => scene.columns[g.column].nodes[g.node].id === OTHER
  const list = [...all.values()]
  const named = list.filter((l) => !other(l.from) && !other(l.to))
  return (named.length && !anyName ? named : list).reduce((a, b) => (b.value > a.value ? b : a))
}

/** How far the mix of the ends is from the mix of the whole, 0–1: at 0 every end is fed alike and the streams say little. */
export function uneven(scene: FlowScene): number {
  const last = scene.columns.length - 1
  const other = last === scene.series ? 0 : last
  const all = sum(scene.cells.map((c) => c.value))
  const shares = scene.columns[scene.series].nodes.map((n) => n.value / all)
  const off = scene.columns[other].nodes.map((n, node) => {
    const own = shares.map((share, s) => Math.abs(sum(scene.cells.filter((c) => c.at[other] === node && c.at[scene.series] === s).map((c) => c.value)) / Math.max(1e-9, n.value) - share))
    return (sum(own) / 2) * (n.value / all)
  })
  return sum(off)
}

/** A round amount for one ball, so that at most `most` of them stand for `value`; one at least, however narrow the screen. */
export function ballOf(value: number, most: number): number {
  const least = value / Math.max(1, most)
  const ten = 10 ** Math.floor(Math.log10(least))
  return [1, 2, 5, 10].map((k) => k * ten).find((v) => v >= least * (1 - 1e-9))!
}

/**
 * The balls of one stream, in the order they run: together exactly its amount, so the last one may be a `part` of a
 * ball. `of`: whose each is, of the ways that share the stream, mixed evenly.
 */
export function ballsOf(values: readonly number[], ball: number): { of: number; part: number }[] {
  const exact = sum([...values]) / ball
  const count = Math.max(1, Math.ceil(exact - 1e-9))
  const due = values.map((v) => (v / ball / exact) * count)
  const given = values.map(() => 0)
  return Array.from({ length: count }, (_, i) => {
    // The one that is furthest behind its share by now.
    const behind = due.map((d, k) => (d * (i + 1)) / count - given[k])
    const of = behind.indexOf(Math.max(...behind))
    given[of]++
    return { of, part: i < count - 1 ? 1 : exact - (count - 1) }
  })
}

/** Null without the split rows (another layout), or without a second field to run to. */
export function flowData(model: ShowcaseModel): Flow | null {
  const { recipe, data } = model
  const rows = data.rows.split
  if (!rows) return null
  const amount = (row: Row) => Number(row[recipe.data.measure.field] ?? 0) || 0
  const total = sum(rows.map(amount))
  if (total <= 0) return null
  const { nodes: most, scenes: count } = LIMITS.flow
  const column = (kind: SplitLevel["kind"], id: string, key: (row: Row) => string) => {
    const sums = new Map<string, number>()
    for (const row of rows) sums.set(key(row), (sums.get(key(row)) ?? 0) + amount(row))
    const own = kind === "series" ? model.series : [...sums.keys()].sort((a, b) => sums.get(b)! - sums.get(a)! || a.localeCompare(b))
    const there = own.filter((v) => (sums.get(v) ?? 0) > 0)
    const named = there.length > most ? there.filter((v) => v !== OTHER).slice(0, most - 1) : there
    const place = new Map(named.map((v, i) => [v, i]))
    const rest = total - sum(named.map((v) => sums.get(v)!))
    const nodes: FlowNode[] = named.map((v) => ({ id: v, value: sums.get(v)!, color: kind === "series" ? model.series.indexOf(v) : null }))
    if (there.length > named.length) nodes.push({ id: OTHER, value: rest, color: null })
    return { column: { id, kind, nodes }, of: (row: Row) => place.get(key(row)) ?? nodes.length - 1 }
  }
  type Side = ReturnType<typeof column>
  const middle = column("series", "series", (row) => model.series[model.seriesIndex(row)] ?? OTHER)
  if (middle.column.nodes.length < 2) return null
  const sides = splitFields(recipe)
    .filter((f) => f.kind !== "series")
    .map((f) => ({ field: f.field, ...column(f.kind, f.id, (row) => String(row[f.field] ?? "")) }))
    .filter((s) => s.column.nodes.length > 1)
  if (sides.length === 0) return null
  const left = sides.find((s) => s.column.kind === "filter") ?? [...sides].sort((a, b) => a.column.nodes.length - b.column.nodes.length)[0]
  const scene = (all: Side[], named: Side): FlowScene => {
    const cells = new Map<string, FlowCell>()
    for (const row of rows) {
      const at = all.map((s) => s.of(row))
      const cell = cells.get(at.join()) ?? { at, value: 0 }
      cell.value += amount(row)
      cells.set(at.join(), cell)
    }
    // In the order of the picture, so that streams side by side stay side by side.
    const list = [...cells.values()].filter((c) => c.value > 0).sort((a, b) => a.at.map((v, i) => v - b.at[i]).find((d) => d !== 0) ?? 0)
    return { id: named.column.id, kind: named.column.kind, columns: all.map((s) => s.column), cells: list, series: 1 }
  }
  // Where most of the total is Other there is nowhere to see it go; such an end stays only when there is no better one.
  const rest = (s: (typeof sides)[number]) => sum(s.column.nodes.filter((n) => n.id === OTHER).map((n) => n.value)) / total
  const others = sides.filter((s) => s !== left)
  const rights = others.some((s) => rest(s) <= 0.5) ? others.filter((s) => rest(s) <= 0.5) : others.slice(0, 1)
  const ranked = (s: (typeof sides)[number]) => Number(s.field === recipe.data.ranking.field && s.column.nodes.every((n) => n.id !== OTHER))
  rights.sort((a, b) => ranked(b) - ranked(a))
  const within = (s: (typeof sides)[number]) => nests(rows, s.field, left.field) !== null || nests(rows, left.field, s.field) !== null
  const ends = rights.filter((s) => !within(s))
  const scenes = [...(ends.length > 0 ? ends.map((r) => scene([left, middle, r], r)) : [scene([left, middle], left)]), ...rights.filter(within).map((s) => scene([s, middle], s))]
  return { total, scenes: scenes.slice(0, count) }
}
