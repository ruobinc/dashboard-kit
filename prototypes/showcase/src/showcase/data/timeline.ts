import type { Bucket, Kpis, Totals } from "./model.ts"

// The timeline layout's numbers (stops I and J): every value is summed from the start of its
// period up to a step (a day or a month), so the bars grow as time runs and the ranks change.
// The previous period is aligned step by step (its day 5 against this period's day 5), so its
// running total at the same step is the "last period's pace" shadow. Only summed measures run
// like this, which is why the measure is always a summable amount (SHOWCASE.md section 2).
//
// Stop J adds three ways to look again at the same numbers, all fixed arithmetic here, never
// in the recipe (`Adjust`):
//   - index: each thing against itself, 100 = its own total at the same point last period;
//   - without: one thing left out of every sum, rank and KPI;
//   - lift (What-if): one series' current-period values times (1 + by), together with the
//     fields the recipe declares move with the measure (`recipe.whatIf.with`); every other
//     field stays as it is, and the previous period never changes.

export type TimelineInput = {
  /** Step ids of the current period, in order ("YYYY-MM-DD" or "YYYY-MM"). */
  steps: string[]
  /** The ranked things (the ranking field's values). */
  things: string[]
  /** The measure's field: the one the race, the ranks and the series panel use. */
  measure: string
  /** Per summed field (the measure, the KPI fields, a goal field), per thing, per series, per step: the value in that step. */
  current: Record<string, number[][][]>
  previous: Record<string, number[][][]>
  /** Per series: whether it is checked. Unchecked series race at 0 and leave the KPIs, but keep their own totals (series panel). */
  shown: boolean[]
}

/** How to look at the numbers (stop J). The default looks at them as they are. */
export type Adjust = {
  /** Rank and draw each thing as its total over its own total at the same point last period. */
  index?: boolean
  /** A thing left out of every sum, rank and KPI. */
  without?: string | null
  /** What-if: one series' current-period values times (1 + by), with the fields that move with it. */
  lift?: { series: number; by: number; fields: readonly string[] } | null
}

/** Running sums: out[i] = values[0] + … + values[i]. */
export function runningSum(values: readonly number[]): number[] {
  let total = 0
  return values.map((v) => (total += v))
}

export type Mover = { id: string; rank: number; was: number; change: number }

const adjustKey = (a: Adjust) => `${a.index ? 1 : 0}|${a.without ?? ""}|${a.lift ? `${a.lift.series}:${a.lift.by}:${a.lift.fields.join(",")}` : ""}`

export class Timeline {
  readonly steps: string[]
  readonly things: string[]
  private readonly measure: string
  private readonly cur: Record<string, number[][][]>
  private readonly prev: Record<string, number[][][]>
  private readonly shown: boolean[]
  private readonly rankCache = new Map<string, Map<string, number>>()

  constructor(input: TimelineInput) {
    this.steps = input.steps
    this.shown = input.shown
    this.things = input.things
    this.measure = input.measure
    const run = (fields: Record<string, number[][][]>) =>
      Object.fromEntries(Object.entries(fields).map(([f, byThing]) => [f, byThing.map((bySeries) => bySeries.map(runningSum))]))
    this.cur = run(input.current)
    this.prev = run(input.previous)
  }

  get last() {
    return this.steps.length - 1
  }

  private clamp(step: number) {
    return Math.max(0, Math.min(this.last, Math.round(step)))
  }

  /** The What-if factor of `field` in series `i`: only the current period, only the lifted series and the fields that move with it. */
  private factor(field: string, i: number, which: "cur" | "prev", a: Adjust) {
    const lift = a.lift
    if (which === "prev" || !lift || lift.series !== i || lift.by === 0) return 1
    return field === this.measure || lift.fields.includes(field) ? 1 + lift.by : 1
  }

  /** Thing `t`'s running `field` at `step` over the checked series (or every series with `all`). */
  private sumAt(field: string, t: number, step: number, which: "cur" | "prev", a: Adjust, all = false) {
    const bySeries = (which === "cur" ? this.cur : this.prev)[field]?.[t]
    if (!bySeries) return 0
    return bySeries.reduce((sum, v, i) => sum + (all || this.shown[i] ? (v[step] ?? 0) * this.factor(field, i, which, a) : 0), 0)
  }

  private totalAt(t: number, step: number, which: "cur" | "prev", a: Adjust) {
    return this.sumAt(this.measure, t, step, which, a)
  }

  /** The things that count: every thing but the one left out. */
  private counted(a: Adjust) {
    return this.things.map((_, t) => t).filter((t) => this.things[t] !== a.without)
  }

  /** A thing's place in the order: its total, or its index (null when it had nothing at this point last period). */
  private score(t: number, step: number, a: Adjust): number | null {
    const now = this.totalAt(t, step, "cur", a)
    if (!a.index) return now
    const was = this.totalAt(t, step, "prev", a)
    return was > 0 ? (now / was) * 100 : null
  }

  /** Thing indexes, best first (ties by name); things without a score (index mode) come last. */
  private order(step: number, a: Adjust) {
    const score = new Map(this.counted(a).map((t) => [t, this.score(t, step, a)]))
    return [...score.keys()].sort((x, y) => {
      const sx = score.get(x) ?? null
      const sy = score.get(y) ?? null
      if (sx === null || sy === null) return (sx === null ? 1 : 0) - (sy === null ? 1 : 0) || this.things[x].localeCompare(this.things[y])
      return sy - sx || this.things[x].localeCompare(this.things[y])
    })
  }

  /** Every counted thing's rank at `step`, from 1. */
  ranks(step: number, a: Adjust = {}): Map<string, number> {
    const s = this.clamp(step)
    const key = `${s}|${adjustKey(a)}`
    let ranks = this.rankCache.get(key)
    if (!ranks) {
      ranks = new Map(this.order(s, a).map((t, i) => [this.things[t], i + 1]))
      this.rankCache.set(key, ranks)
    }
    return ranks
  }

  /**
   * The top `top` things at `step`: running totals per series now (lifted), and the previous
   * period's at the same step. In index mode, only things that had something at this point
   * last period (an index needs a base); the chart turns the amounts into the index.
   */
  race(step: number, top: number, a: Adjust = {}): Bucket[] {
    const s = this.clamp(step)
    const m = this.measure
    return this.order(s, a)
      .filter((t) => !a.index || this.score(t, s, a) !== null)
      .slice(0, top)
      .map((t) => ({
        id: this.things[t],
        values: this.cur[m][t].map((v, i) => (this.shown[i] ? (v[s] ?? 0) * this.factor(m, i, "cur", a) : 0)),
        previous: this.prev[m][t].map((v, i) => (this.shown[i] ? (v[s] ?? 0) : 0)),
      }))
  }

  /**
   * The race's fixed scale: the largest running total any thing reaches by the end, in either
   * period (with the What-if lift). None in index mode: the index axis fits each step.
   */
  max(a: Adjust = {}): number | undefined {
    if (a.index) return undefined
    let max = 0
    for (const t of this.counted(a)) max = Math.max(max, this.totalAt(t, this.last, "cur", a), this.totalAt(t, this.last, "prev", a))
    return max
  }

  /** Each counted thing's running `field` at `step` in this period, over the checked series (a goal column per row). */
  fieldTotals(field: string, step: number, a: Adjust = {}): Map<string, number> {
    const s = this.clamp(step)
    return new Map(this.counted(a).map((t) => [this.things[t], this.sumAt(field, t, s, "cur", a)]))
  }

  /** KPI sums up to `step` in this period (lifted) and up to the same step in the previous one, over the counted things and checked series. */
  kpis(step: number, a: Adjust = {}): Kpis {
    const s = this.clamp(step)
    const things = this.counted(a)
    const pick = (which: "cur" | "prev"): Totals =>
      Object.fromEntries(Object.keys(this.cur).map((f) => [f, things.reduce((sum, t) => sum + this.sumAt(f, t, s, which, a), 0)]))
    return { current: pick("cur"), previous: pick("prev") }
  }

  /** Each series' running total at `step` (lifted), summed over the counted things, checked or not (series panel). */
  seriesValues(step: number, a: Adjust = {}): number[] {
    const s = this.clamp(step)
    const m = this.measure
    const n = this.cur[m]?.[0]?.length ?? 0
    const things = this.counted(a)
    return Array.from({ length: n }, (_, i) => things.reduce((sum, t) => sum + (this.cur[m][t][i][s] ?? 0), 0) * this.factor(m, i, "cur", a))
  }

  /**
   * The things whose rank moved most between steps `from` and `to`: up to `top` climbers and
   * `top` fallers, biggest moves first. A thing with nothing yet at `from` (in index mode: no
   * index at `from` or `to`) does not count.
   */
  movers(from: number, to: number, top = 4, a: Adjust = {}): { up: Mover[]; down: Mover[] } {
    const fa = this.clamp(from)
    const ta = this.clamp(to)
    const before = this.ranks(fa, a)
    const after = this.ranks(ta, a)
    const moves: Mover[] = this.counted(a)
      .filter((t) => this.totalAt(t, fa, "cur", a) > 0 && (!a.index || (this.score(t, fa, a) !== null && this.score(t, ta, a) !== null)))
      .map((t) => {
        const id = this.things[t]
        const rank = after.get(id)!
        const was = before.get(id)!
        return { id, rank, was, change: was - rank }
      })
      .filter((m) => m.change !== 0)
    const by = (x: Mover, y: Mover) => Math.abs(y.change) - Math.abs(x.change) || x.rank - y.rank
    return {
      up: moves.filter((m) => m.change > 0).sort(by).slice(0, top),
      down: moves.filter((m) => m.change < 0).sort(by).slice(0, top),
    }
  }
}
