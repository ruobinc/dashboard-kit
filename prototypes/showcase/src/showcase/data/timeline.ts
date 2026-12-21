import type { Bucket, Kpis, Totals } from "./model.ts"

// The timeline layout's numbers (stop I): every value is summed from the start of its period
// up to a step (a day or a month), so the bars grow as time runs and the ranks change. The
// previous period is aligned step by step (its day 5 against this period's day 5), so its
// running total at the same step is the "last period's pace" shadow. Only summed measures
// run like this, which is why the measure is always a summable amount (SHOWCASE.md section 2).

export type TimelineInput = {
  /** Step ids of the current period, in order ("YYYY-MM-DD" or "YYYY-MM"). */
  steps: string[]
  /** The ranked things (the ranking field's values). */
  things: string[]
  /** Per thing, per series, per step: the measure in that step (current and previous period). */
  current: number[][][]
  previous: number[][][]
  /** Per series: whether it is checked. Unchecked series race at 0 but keep their own totals (series panel). */
  shown: boolean[]
  /** Per summed field, per step: the total of the shown rows (KPIs). */
  fieldsCurrent: Record<string, number[]>
  fieldsPrevious: Record<string, number[]>
}

/** Running sums: out[i] = values[0] + … + values[i]. */
export function runningSum(values: readonly number[]): number[] {
  let total = 0
  return values.map((v) => (total += v))
}

export type Mover = { id: string; rank: number; was: number; change: number }

export class Timeline {
  readonly steps: string[]
  readonly things: string[]
  private readonly cur: number[][][]
  private readonly prev: number[][][]
  private readonly fieldsCur: Record<string, number[]>
  private readonly fieldsPrev: Record<string, number[]>
  private readonly shown: boolean[]
  private readonly rankCache = new Map<number, Map<string, number>>()

  constructor(input: TimelineInput) {
    this.steps = input.steps
    this.shown = input.shown
    this.things = input.things
    this.cur = input.current.map((byThing) => byThing.map(runningSum))
    this.prev = input.previous.map((byThing) => byThing.map(runningSum))
    this.fieldsCur = Object.fromEntries(Object.entries(input.fieldsCurrent).map(([f, v]) => [f, runningSum(v)]))
    this.fieldsPrev = Object.fromEntries(Object.entries(input.fieldsPrevious).map(([f, v]) => [f, runningSum(v)]))
  }

  get last() {
    return this.steps.length - 1
  }

  private clamp(step: number) {
    return Math.max(0, Math.min(this.last, Math.round(step)))
  }

  private totalAt(t: number, step: number, which: "cur" | "prev" = "cur") {
    const series = which === "cur" ? this.cur[t] : this.prev[t]
    return series.reduce((a, s, i) => a + (this.shown[i] ? (s[step] ?? 0) : 0), 0)
  }

  /** Thing indexes by running total at `step`, largest first (ties by name). */
  private order(step: number) {
    return this.things.map((_, t) => t).sort((a, b) => this.totalAt(b, step) - this.totalAt(a, step) || this.things[a].localeCompare(this.things[b]))
  }

  /** Every thing's rank at `step`, from 1. */
  ranks(step: number): Map<string, number> {
    const s = this.clamp(step)
    let ranks = this.rankCache.get(s)
    if (!ranks) {
      ranks = new Map(this.order(s).map((t, i) => [this.things[t], i + 1]))
      this.rankCache.set(s, ranks)
    }
    return ranks
  }

  /** The top `top` things at `step`: running totals per series now, and the previous period's at the same step. */
  race(step: number, top: number): Bucket[] {
    const s = this.clamp(step)
    return this.order(s)
      .slice(0, top)
      .map((t) => ({
        id: this.things[t],
        values: this.cur[t].map((v, i) => (this.shown[i] ? (v[s] ?? 0) : 0)),
        previous: this.prev[t].map((v, i) => (this.shown[i] ? (v[s] ?? 0) : 0)),
      }))
  }

  /** The largest running total any thing reaches by the end, in either period: the race's fixed scale. */
  get max(): number {
    let max = 0
    for (let t = 0; t < this.things.length; t++) max = Math.max(max, this.totalAt(t, this.last), this.totalAt(t, this.last, "prev"))
    return max
  }

  /** KPI sums up to `step` in this period and up to the same step in the previous one. */
  kpis(step: number): Kpis {
    const s = this.clamp(step)
    const pick = (fields: Record<string, number[]>): Totals => Object.fromEntries(Object.entries(fields).map(([f, v]) => [f, v[s] ?? 0]))
    return { current: pick(this.fieldsCur), previous: pick(this.fieldsPrev) }
  }

  /** Each series' running total at `step`, summed over every thing, checked or not (series panel). */
  seriesValues(step: number): number[] {
    const s = this.clamp(step)
    const n = this.cur[0]?.length ?? 0
    return Array.from({ length: n }, (_, i) => this.cur.reduce((a, byThing) => a + (byThing[i][s] ?? 0), 0))
  }

  /**
   * The things whose rank moved most between steps `from` and `to`: up to `top` climbers and
   * `top` fallers, biggest moves first. A thing with nothing yet at `from` does not count as a
   * climber from last place.
   */
  movers(from: number, to: number, top = 4): { up: Mover[]; down: Mover[] } {
    const a = this.ranks(from)
    const b = this.ranks(to)
    const fa = this.clamp(from)
    const moves: Mover[] = this.things
      .map((id, t) => ({ id, t, rank: b.get(id)!, was: a.get(id)!, change: a.get(id)! - b.get(id)! }))
      .filter((m) => m.change !== 0 && this.totalAt(m.t, fa) > 0)
      .map(({ id, rank, was, change }) => ({ id, rank, was, change }))
    const by = (x: Mover, y: Mover) => Math.abs(y.change) - Math.abs(x.change) || x.rank - y.rank
    return {
      up: moves.filter((m) => m.change > 0).sort(by).slice(0, top),
      down: moves.filter((m) => m.change < 0).sort(by).slice(0, top),
    }
  }
}
