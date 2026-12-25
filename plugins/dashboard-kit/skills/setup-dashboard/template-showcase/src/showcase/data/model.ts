import type { Row } from "../../lib/data/types.ts"
import { LIMITS, NEEDS_POSITIVE, periodLength, periodUnit, summedFields, versusField, type KpiSpec, type Recipe, type ViewSpec } from "../recipe.types.ts"
import { groupKey, monthEnd, monthStart, shiftDays, type ShowcaseData } from "./queries.ts"
import { Timeline } from "./timeline.ts"

/** The longest run of days without rows at the start or the end of the data that still counts as whole. */
const QUIET_DAYS = 3
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000)

// Turns the query rows into what the screen shows, for one filter state, following
// the recipe. Filter tabs and series checkboxes are applied by summing rows, so
// linking is instant. Ratios are always sum / sum of the filtered rows.

export const OTHER = "__other__"
/** A bridge's last bucket: the net change of all the others (values and previous summed). */
export const NET = "__net__"

/** The unusual-day rule (stop L): fixed in the kit, see ShowcaseModel.unusualDays. */
export const UNUSUAL = { z: 3.5, peers: 4, gap: 0.25, minDays: 21, perWeek: 1 } as const

function median(values: number[]) {
  const v = [...values].sort((a, b) => a - b)
  const m = Math.floor(v.length / 2)
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2
}

/** `value`: the selected filter tab (null = all); `series`: the checked series. */
export type Filter = { value: string | null; series: ReadonlySet<string> }

/** Sums of the measure and KPI fields, by field name. */
export type Totals = Record<string, number>

/**
 * One bucket of a view: its id and the measure of each series, in series order.
 * `previous`: the same for the previous period (dumbbell views only).
 */
/**
 * `unusual` (day buckets only, stop L): the day's total is far from its usual weekday, "up" or
 * "down", with `usual` the median of its peers (model.unusualDays).
 */
export type Bucket = { id: string; values: number[]; detail?: string; previous?: number[]; unusual?: Unusual }

/** An unusual day: which way it went, and the usual total of that weekday. */
export type Unusual = { direction: "up" | "down"; usual: number }

export type Kpis = { current: Totals; previous: Totals }

export type SeriesItem = { series: string; value: number; share: number | null; selected: boolean }
/** A thing of the ranking field: `rank` is its place by the measure, from 1. */
export type RankItem = { id: string; detail: string; value: number; share: number; rank: number }

const num = (v: Row[string]) => (typeof v === "number" ? v : Number(v ?? 0) || 0)
const str = (v: Row[string]) => String(v ?? "")

/** A KPI's value from summed fields; null when a ratio has nothing to divide by. */
export function kpiValue(spec: KpiSpec, totals: Totals): number | null {
  if ("sum" in spec.formula) return totals[spec.formula.sum] ?? 0
  const [n, d] = spec.formula.divide
  return totals[d] ? (totals[n] ?? 0) / totals[d] : null
}

/** Monday first. Values are JavaScript getUTCDay() numbers. */
export const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0]

export function sum(values: number[]) {
  return values.reduce((a, b) => a + b, 0)
}

/** Values of a field ordered by the measure, largest first (ties by name). */
function bySize(rows: Row[], field: string, measure: string): string[] {
  const totals = new Map<string, number>()
  for (const row of rows) totals.set(str(row[field]), (totals.get(str(row[field])) ?? 0) + num(row[measure]))
  return [...totals.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([v]) => v)
}

export class ShowcaseModel {
  readonly recipe: Recipe
  readonly data: ShowcaseData
  /** Series in color order: by current measure across all filter values, largest first; past the limit, OTHER. */
  readonly series: string[]
  /**
   * The filter tabs, in alphabetical order. Up to 4 values as they are; past 4, the
   * 3 largest plus OTHER (last), which selects every other value.
   */
  readonly filterValues: string[]
  private readonly index: Map<string, number>
  /** The values that have their own tab; the OTHER tab selects the rest. */
  private readonly ownTabs: ReadonlySet<string>
  /** Detail fields that had more than one value for a bucket (see dataProblems). */
  private readonly mixedDetails = new Set<string>()

  constructor(data: ShowcaseData, recipe: Recipe) {
    this.data = data
    this.recipe = recipe
    const { series, filter, measure } = recipe.data
    const sorted = bySize(data.rows.base, series, measure.field)
    this.series = sorted.length <= LIMITS.series ? sorted : [...sorted.slice(0, LIMITS.series - 1), OTHER]
    this.index = new Map(this.series.map((s, i) => [s, i]))
    const values = filter ? bySize(data.rows.base, filter, measure.field) : []
    const order = recipe.data.filterOrder ?? []
    const rank = (v: string) => (order.includes(v) ? order.indexOf(v) : order.length)
    const own = (values.length <= LIMITS.filterValues ? values : values.slice(0, LIMITS.filterValues - 1)).sort(
      (a, b) => rank(a) - rank(b) || a.localeCompare(b)
    )
    this.ownTabs = new Set(own)
    this.filterValues = values.length <= LIMITS.filterValues ? own : [...own, OTHER]
  }

  /**
   * How the data fits the recipe, for check:showcase and the tests. `errors` would
   * mislead a viewer; `notes` are folds the screen handles but a person should know.
   */
  dataProblems(): { errors: string[]; notes: string[] } {
    const errors: string[] = []
    const notes: string[] = []
    const { data, views } = this.recipe
    const all: Filter = { value: null, series: new Set(this.series) }
    for (const v of views) this.buckets(v, all)
    this.ranking(all)
    for (const field of this.mixedDetails)
      errors.push(`detail "${field}" has more than one value for some buckets; pick a field with one value per bucket`)
    const unit = periodUnit(this.recipe)
    const n = periodLength(this.recipe)
    const span = `${n} ${unit === "month" ? "months" : "days"}`
    if (this.data.rows.previous.length === 0) errors.push(`no rows in the previous ${span}: the data needs twice the period`)
    const dates = this.dateProblems(unit, n, span)
    errors.push(...dates.errors)
    notes.push(...dates.notes)
    const { base, split, previousSplit, versus, groups } = this.data.rows
    // The views' groups count only where the layout draws them.
    const drawn = ["stage", "deck", "particles", "mosaic"].includes(this.recipe.layout ?? "stage") ? Object.values(groups) : []
    if ([base, split ?? [], previousSplit ?? [], versus ?? [], ...drawn].some((rows) => rows.some((r) => Number(r[data.measure.field] ?? 0) < 0))) {
      const layout = this.recipe.layout ?? "stage"
      if (NEEDS_POSITIVE.includes(layout)) errors.push(`layout "${layout}": "${data.measure.field}" has totals below zero, which it would show as nothing; use layout "stage" or "timeline", or a measure without returns`)
      else notes.push(`"${data.measure.field}" has totals below zero; most charts show them as nothing, so say so to the user or use a measure without returns`)
    }
    if (this.series.includes(OTHER)) notes.push(`series "${data.series}" has more than ${LIMITS.series} values: the smallest are shown as Other`)
    if (this.filterValues.includes(OTHER)) notes.push(`filter "${data.filter}" has more than ${LIMITS.filterValues} values: the smallest share an Other tab`)
    if (this.recipe.layout === "timeline") {
      const rows = this.data.rows.timeline ?? []
      const things = new Set(rows.map((r) => str(r[data.ranking.field]))).size
      if (things < LIMITS.timeline.things)
        errors.push(`layout "timeline": only ${things} values of "${data.ranking.field}" (${LIMITS.timeline.things} or more make a race); use layout "stage"`)
    }
    if (this.recipe.layout === "faceoff") {
      const field = versusField(this.recipe)
      const things = new Set((this.data.rows.versus ?? []).filter((r) => str(r[data.date]).slice(0, 10) >= this.data.periods.current.from).map((r) => str(r[field]))).size
      if (things < 2) errors.push(`layout "faceoff": "${field}" has fewer than 2 values in the current ${span}; there is nobody to compare`)
    }
    const uneven = this.unevenWeekdays()
    if (uneven) notes.push(uneven)
    for (const v of views) {
      const n = this.buckets(v, all).length
      if (v.form === "bars" && n > LIMITS.buckets.bars) notes.push(`view "${v.id}": ${n} bars (more than ${LIMITS.buckets.bars} draw thin)`)
      if (v.form === "beeswarm" && n > LIMITS.buckets.beeswarm)
        errors.push(`view "${v.id}": ${n} things in a beeswarm (at most ${LIMITS.buckets.beeswarm}); the dots would overlap. Use a treemap`)
      if (v.form === "beeswarm" && n < LIMITS.beeswarmMin)
        notes.push(`view "${v.id}": only ${n} things in a beeswarm (${LIMITS.beeswarmMin} or more show a spread); bubbles or a waffle fit better`)
      if (this.buckets(v, all).some((b) => b.id === OTHER)) notes.push(`view "${v.id}": the smallest buckets are shown as Other`)
    }
    return { errors, notes }
  }

  /**
   * Whether the dates fit the period: daily data for periodDays (else a 30-day window
   * catches one monthly date or two, and totals jump), every month present for
   * periodMonths, and a last month that is whole. (A weekday view needs periodDays in whole
   * weeks; recipeProblems checks that.)
   */
  private dateProblems(unit: "day" | "month", n: number, span: string): { errors: string[]; notes: string[] } {
    const errors: string[] = []
    const notes: string[] = []
    const dates = new Set(this.data.rows.base.map((r) => str(r[this.recipe.data.date]).slice(0, 10)))
    const months = new Set([...dates].map((d) => d.slice(0, 7)))
    if (unit === "day" && dates.size < Math.ceil(n / 2))
      errors.push(
        `only ${dates.size} date${dates.size === 1 ? "" : "s"} in the current ${span}: the data is not daily. For monthly dates use periodMonths and { date: "month" }; weekly or quarterly dates do not fit`
      )
    const { since } = this.data
    const { previous } = this.data.periods
    // Days without rows at an edge of the data are quiet days, not missing ones, when the data
    // has gaps as long as that inside too (a shop closed on New Year's Day).
    const sorted = [...dates].sort()
    const gap = Math.min(QUIET_DAYS, Math.max(0, ...sorted.slice(1).map((d, i) => daysBetween(sorted[i], d) - 1)))
    const quiet = (from: string, to: string) => daysBetween(from, to) <= gap
    if (since && since > previous.from && this.data.rows.previous.length > 0)
      if (quiet(previous.from, since)) notes.push(`the data starts on ${since}, not on ${previous.from}: read as days without rows, because the data has such gaps inside too`)
      else errors.push(
        `the data starts on ${since}, inside the previous ${span} (${previous.from} to ${previous.to}): the change would compare a whole period with a part. Shorten the period or add earlier data`
      )
    if (unit === "month") {
      if (months.size < n) errors.push(`only ${months.size} of the current ${span} have rows: every month needs data`)
      const asOf = this.data.asOf
      const lastMonthDates = asOf ? [...dates].filter((d) => d.slice(0, 7) === asOf.slice(0, 7)).length : 0
      if (asOf && lastMonthDates > 1 && asOf !== monthEnd(asOf))
        if (quiet(asOf, monthEnd(asOf))) notes.push(`the data ends on ${asOf}, not on ${monthEnd(asOf)}: read as days without rows, because the data has such gaps inside too`)
        else errors.push(`the data ends on ${asOf}, inside its month: the last month is partial and would be compared with whole months`)
    }
    return { errors, notes }
  }

  /**
   * With a weekday view, a note when the weekdays that have rows have different numbers of
   * dates in the period (dates missing from the data): those weekdays sum fewer days. Weekdays
   * with no rows at all (a business closed on weekends) are fine.
   */
  private unevenWeekdays(): string | null {
    if (!this.recipe.views.some((v) => "date" in v.by && v.by.date === "weekday")) return null
    const dates = new Set(this.data.rows.base.map((r) => str(r[this.recipe.data.date]).slice(0, 10)))
    const counts = new Map<number, number>()
    for (const d of dates) {
      const w = new Date(`${d}T00:00:00Z`).getUTCDay()
      counts.set(w, (counts.get(w) ?? 0) + 1)
    }
    const values = [...counts.values()]
    if (values.length === 0 || Math.min(...values) === Math.max(...values)) return null
    return `the weekday view sums ${Math.min(...values)} to ${Math.max(...values)} dates per weekday: some dates have no rows, so those weekdays look smaller`
  }

  private get measure() {
    return this.recipe.data.measure.field
  }

  /** Index of a row's series in `series` (OTHER collects the rest). */
  seriesIndex(row: Row): number {
    return this.index.get(str(row[this.recipe.data.series])) ?? this.index.get(OTHER) ?? -1
  }

  private inFilter(row: Row, filter: Filter) {
    const field = this.recipe.data.filter
    if (filter.value == null || field === undefined) return true
    const value = str(row[field])
    return filter.value === OTHER ? !this.ownTabs.has(value) : value === filter.value
  }

  private passes(row: Row, filter: Filter) {
    const i = this.seriesIndex(row)
    return i >= 0 && this.inFilter(row, filter) && filter.series.has(this.series[i])
  }

  private totals(rows: Row[], filter: Filter): Totals {
    const t: Totals = {}
    const fields = new Set([this.measure, ...this.recipe.kpis.flatMap((k) => ("sum" in k.formula ? [k.formula.sum] : k.formula.divide))])
    for (const f of fields) t[f] = 0
    for (const row of rows) if (this.passes(row, filter)) for (const f of fields) t[f] += num(row[f])
    return t
  }

  kpis(filter: Filter): Kpis {
    return { current: this.totals(this.data.rows.base, filter), previous: this.totals(this.data.rows.previous, filter) }
  }

  /** Every series' measure under the filter tab; share of the checked series' total. */
  /** Each series' total and share; `given`: totals from elsewhere (the timeline up to a step). */
  seriesItems(filter: Filter, given?: number[]): SeriesItem[] {
    const values = given ? [...given] : this.series.map(() => 0)
    if (!given)
      for (const row of this.data.rows.base) {
        if (!this.inFilter(row, filter)) continue
        const i = this.seriesIndex(row)
        if (i >= 0) values[i] += num(row[this.measure])
      }
    const selectedTotal = this.series.reduce((s, name, i) => s + (filter.series.has(name) ? values[i] : 0), 0)
    return this.series.map((series, i) => {
      const selected = filter.series.has(series)
      return { series, value: values[i], selected, share: selected && selectedTotal ? values[i] / selectedTotal : null }
    })
  }

  private timelines = new Map<string, Timeline>()

  /**
   * The timeline layout's running sums for one filter state (data/timeline.ts), from the
   * timeline query's rows. Steps are the days (periodDays) or months (periodMonths) of the
   * current period; the previous period is aligned step by step. Null without those rows.
   */
  timeline(filter: Filter): Timeline | null {
    const rows = this.data.rows.timeline
    if (!rows) return null
    const key = `${filter.value ?? ""}|${[...filter.series].sort().join(",")}`
    const cached = this.timelines.get(key)
    if (cached) return cached
    const unit = periodUnit(this.recipe)
    const { current, previous } = this.data.periods
    const steps: string[] = []
    if (unit === "day") for (let d = current.from; d <= current.to; d = shiftDays(d, 1)) steps.push(d)
    else for (let d = current.from; d <= current.to; d = monthStart(d, 1)) steps.push(d.slice(0, 7))
    const monthsBetween = (a: string, b: string) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7))
    const stepOf = (day: string, from: string) => (unit === "day" ? daysBetween(from, day) : monthsBetween(from, day))
    const field = this.recipe.data.ranking.field
    const fields = summedFields(this.recipe)
    const thingIndex = new Map<string, number>()
    const zeros = () => this.series.map(() => steps.map(() => 0))
    const cur: Record<string, number[][][]> = Object.fromEntries(fields.map((f) => [f, []]))
    const prev: Record<string, number[][][]> = Object.fromEntries(fields.map((f) => [f, []]))
    for (const row of rows) {
      if (!this.inFilter(row, filter)) continue
      const day = str(row[this.recipe.data.date]).slice(0, 10)
      const inCurrent = day >= current.from
      const step = stepOf(day, inCurrent ? current.from : previous.from)
      if (step < 0 || step >= steps.length) continue
      const i = this.seriesIndex(row)
      if (i < 0) continue
      const id = str(row[field])
      let t = thingIndex.get(id)
      if (t === undefined) {
        t = thingIndex.size
        thingIndex.set(id, t)
        for (const f of fields) {
          cur[f].push(zeros())
          prev[f].push(zeros())
        }
      }
      for (const f of fields) (inCurrent ? cur : prev)[f][t][i][step] += num(row[f])
    }
    const shown = this.series.map((name) => filter.series.has(name))
    const timeline = new Timeline({ steps, things: [...thingIndex.keys()], measure: this.measure, current: cur, previous: prev, shown })
    this.timelines.set(key, timeline)
    return timeline
  }

  ranking(filter: Filter, top = 8): RankItem[] {
    const { field, detail } = this.recipe.data.ranking
    const buckets = this.fieldBuckets(field, detail, "size", filter, Infinity)
    const total = sum(buckets.map((b) => sum(b.values)))
    return buckets.slice(0, top).map((b, i) => ({
      id: b.id,
      detail: b.detail ?? "",
      value: sum(b.values),
      share: total ? sum(b.values) / total : 0,
      rank: i + 1,
    }))
  }

  /** The buckets of a view, in display order. Unchecked series have value 0. */
  /** `most`: fewer buckets than the form's own limit, on a screen with little height. */
  buckets(view: ViewSpec, filter: Filter, most = Infinity): Bucket[] {
    if ("date" in view.by) return this.dateBuckets(view.by.date, filter)
    const order = view.by.order ?? (view.form === "bars" ? "name" : "size")
    // Bars keep every bucket: folding would break their order. A beeswarm keeps every
    // thing: an Other dot would look like an outlier (see LIMITS).
    const max = view.form === "bars" || view.form === "beeswarm" ? Infinity : Math.min(most, LIMITS.buckets[view.form])
    if (view.form === "bridge") return bridgeOrder(this.fieldBuckets(view.by.field, undefined, "size", filter, max, true, "change"))
    const previous = view.form === "dumbbell"
    return this.fieldBuckets(view.by.field, view.detail, order, filter, max, previous)
  }

  private emptyBucket(id: string): Bucket {
    return { id, values: this.series.map(() => 0) }
  }

  private dateBuckets(grain: "day" | "month" | "weekday", filter: Filter): Bucket[] {
    const map = new Map<string, Bucket>()
    const { from, to } = this.data.periods.current
    if (grain === "day") {
      // Every day of the current period, also days without rows.
      for (let d = from; d <= to; d = shiftDays(d, 1)) map.set(d, this.emptyBucket(d))
    } else if (grain === "month") {
      // Every month of the current period, as "YYYY-MM".
      for (let d = from; d <= to; d = monthStart(d, 1)) map.set(d.slice(0, 7), this.emptyBucket(d.slice(0, 7)))
    } else for (const w of WEEKDAY_ORDER) map.set(String(w), this.emptyBucket(String(w)))
    const dateField = this.recipe.data.date
    for (const row of this.data.rows.base) {
      if (!this.passes(row, filter)) continue
      const day = str(row[dateField]).slice(0, 10)
      const id = grain === "day" ? day : grain === "month" ? day.slice(0, 7) : String(new Date(`${day}T00:00:00Z`).getUTCDay())
      const b = map.get(id)
      if (b) b.values[this.seriesIndex(row)] += num(row[this.measure])
    }
    if (grain === "day") {
      const unusual = this.unusualDays(filter)
      for (const [day, u] of unusual) {
        const b = map.get(day)
        if (b) b.unusual = u
      }
    }
    return [...map.values()]
  }

  /**
   * Unusual days (stop L): current-period days whose total (under the tab and series checks)
   * is far from the same weekday's other days in both periods. Fixed rule, never written by a
   * recipe: modified z-score |0.6745 · (x − median) / MAD| ≥ UNUSUAL.z, from at least
   * UNUSUAL.peers peer days, and at least UNUSUAL.gap away from the median, so a very even
   * series never flags noise. Unusual must be rare: when more than UNUSUAL.perWeek days a week
   * qualify, the series is just uneven and no day lights up. Days before the data begins are
   * not peers (they are missing, not zero). Only daily recipes of UNUSUAL.minDays days or more.
   */
  unusualDays(filter: Filter): Map<string, Unusual> {
    const out = new Map<string, Unusual>()
    const days = this.recipe.data.periodDays
    if (periodUnit(this.recipe) !== "day" || days === undefined || days < UNUSUAL.minDays) return out
    const dateField = this.recipe.data.date
    const { current, previous } = this.data.periods
    const totals = new Map<string, number>()
    const since = this.data.since ?? previous.from
    for (let d = previous.from > since ? previous.from : since; d <= current.to; d = shiftDays(d, 1)) totals.set(d, 0)
    for (const row of [...this.data.rows.base, ...(this.data.rows.previousDays ?? [])]) {
      if (!this.passes(row, filter)) continue
      const day = str(row[dateField]).slice(0, 10)
      if (totals.has(day)) totals.set(day, totals.get(day)! + num(row[this.measure]))
    }
    const weekday = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay()
    for (const [day, x] of totals) {
      if (day < current.from) continue
      const peers = [...totals].filter(([d]) => d !== day && weekday(d) === weekday(day)).map(([, v]) => v)
      if (peers.length < UNUSUAL.peers) continue
      const med = median(peers)
      const mad = median(peers.map((v) => Math.abs(v - med)))
      if (!(mad > 0) || !(med > 0)) continue
      const z = (0.6745 * (x - med)) / mad
      if (Math.abs(z) >= UNUSUAL.z && Math.abs(x - med) >= UNUSUAL.gap * med) out.set(day, { direction: x > med ? "up" : "down", usual: med })
    }
    return out.size > Math.floor(days / 7) * UNUSUAL.perWeek ? new Map() : out
  }

  /**
   * Buckets of a field. A value with no rows under the filter tab is left out (a
   * store of another region); one whose series are all unchecked stays at 0.
   * Past `max` buckets, the smallest are combined as OTHER at the end. "Smallest"
   * is measured across all series under the tab, so checkboxes never change which
   * buckets are folded.
   */
  private fieldBuckets(
    field: string,
    detail: string | undefined,
    order: "size" | "number" | "name",
    filter: Filter,
    max: number,
    withPrevious = false,
    /** What "smallest" means when folding: the current total, or the size of the change (bridge). */
    foldBy: "size" | "change" = "size"
  ): Bucket[] {
    const rows = this.data.rows.groups[groupKey(field, detail)] ?? []
    const map = new Map<string, Bucket>()
    const size = new Map<Bucket, number>()
    for (const row of rows) {
      if (!this.inFilter(row, filter)) continue
      const id = str(row[field])
      let b = map.get(id)
      if (!b) {
        b = this.emptyBucket(id)
        if (detail) b.detail = str(row[detail])
        map.set(id, b)
      } else if (detail && b.detail !== undefined && b.detail !== str(row[detail])) {
        // More than one detail value for one bucket: no single line describes it.
        b.detail = undefined
        this.mixedDetails.add(detail)
      }
      size.set(b, (size.get(b) ?? 0) + num(row[this.measure]))
      if (this.passes(row, filter)) b.values[this.seriesIndex(row)] += num(row[this.measure])
    }
    const was = new Map<Bucket, number>()
    if (withPrevious) {
      // A thing with rows only in the previous period (a closed store) stays, at 0 now.
      for (const b of map.values()) b.previous = this.series.map(() => 0)
      for (const row of this.data.rows.previousGroups[groupKey(field, detail)] ?? []) {
        if (!this.inFilter(row, filter)) continue
        const id = str(row[field])
        let b = map.get(id)
        if (!b) {
          b = { ...this.emptyBucket(id), previous: this.series.map(() => 0) }
          if (detail) b.detail = str(row[detail])
          map.set(id, b)
          size.set(b, 0)
        }
        was.set(b, (was.get(b) ?? 0) + num(row[this.measure]))
        if (this.passes(row, filter)) b.previous![this.seriesIndex(row)] += num(row[this.measure])
      }
    }
    const total = (b: Bucket) => sum(b.values)
    let list = [...map.values()]
    if (list.length > max) {
      const fold = (b: Bucket) => (foldBy === "change" ? Math.abs((size.get(b) ?? 0) - (was.get(b) ?? 0)) : (size.get(b) ?? 0))
      const bySizeAll = [...list].sort((a, b) => fold(b) - fold(a) || a.id.localeCompare(b.id))
      const keep = new Set(bySizeAll.slice(0, max - 1))
      const other = this.emptyBucket(OTHER)
      if (withPrevious) other.previous = this.series.map(() => 0)
      for (const b of list) {
        if (keep.has(b)) continue
        b.values.forEach((v, i) => (other.values[i] += v))
        b.previous?.forEach((v, i) => (other.previous![i] += v))
      }
      list = [...list.filter((b) => keep.has(b)), other]
    }
    const tail = list.filter((b) => b.id === OTHER)
    const head = list.filter((b) => b.id !== OTHER)
    if (order === "size") head.sort((a, b) => total(b) - total(a) || a.id.localeCompare(b.id))
    else if (order === "number") head.sort((a, b) => Number(a.id) - Number(b.id))
    else head.sort((a, b) => a.id.localeCompare(b.id))
    return [...head, ...tail]
  }
}

/**
 * A bridge's order: the largest rise first, down to the largest fall, then OTHER, then NET
 * (the sum of all, so the steps end where the net bar ends).
 */
export function bridgeOrder(buckets: Bucket[]): Bucket[] {
  const change = (b: Bucket) => sum(b.values) - sum(b.previous ?? [])
  const head = buckets.filter((b) => b.id !== OTHER).sort((a, b) => change(b) - change(a) || a.id.localeCompare(b.id))
  const tail = buckets.filter((b) => b.id === OTHER)
  const net: Bucket = {
    id: NET,
    values: buckets[0]?.values.map((_, i) => sum(buckets.map((b) => b.values[i]))) ?? [],
    previous: buckets[0]?.values.map((_, i) => sum(buckets.map((b) => b.previous?.[i] ?? 0))) ?? [],
  }
  return [...head, ...tail, net]
}
