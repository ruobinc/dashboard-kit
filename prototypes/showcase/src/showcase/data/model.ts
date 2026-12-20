import type { Row } from "../../lib/data/types.ts"
import { shiftDays, type ShowcaseData } from "./queries.ts"

// Turns the query rows into what the screen shows, for one filter state.
// Region and product filters are applied by summing rows, so linking is instant.
// Ratios are always sum / sum of the filtered rows, never an average of ratios.

export const MAX_PRODUCTS = 6
export const OTHER = "__other__"

export type Filter = { region: string | null; products: ReadonlySet<string> }

export type Totals = { sales: number; transactions: number; units: number }

export type ViewId = "day" | "hour" | "weekday" | "store" | "payment"
export const VIEWS: ViewId[] = ["day", "hour", "weekday", "store", "payment"]

/** One bucket of a view: its id and the sales of each product, in product order. */
export type Bucket = { id: string; values: number[]; meta?: { country?: string } }

export type Kpis = {
  current: Totals
  previous: Totals
}

export type MixItem = { product: string; sales: number; share: number | null; selected: boolean }
export type RankItem = { store: string; country: string; sales: number; share: number }

const num = (v: Row[string]) => (typeof v === "number" ? v : Number(v ?? 0) || 0)
const str = (v: Row[string]) => String(v ?? "")

export function emptyTotals(): Totals {
  return { sales: 0, transactions: 0, units: 0 }
}

function add(t: Totals, row: Row) {
  t.sales += num(row.sales)
  t.transactions += num(row.transactions)
  t.units += num(row.units)
}

export function averageTicket(t: Totals) {
  return t.transactions ? t.sales / t.transactions : null
}
export function unitsPerSale(t: Totals) {
  return t.transactions ? t.units / t.transactions : null
}

/**
 * Product order: by current sales across all regions, largest first. Up to six;
 * from the sixth on, products are combined as OTHER.
 */
export function productOrder(data: ShowcaseData): string[] {
  const totals = new Map<string, number>()
  for (const row of data.rows.day) {
    const p = str(row.product)
    totals.set(p, (totals.get(p) ?? 0) + num(row.sales))
  }
  const sorted = [...totals.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([p]) => p)
  return sorted.length <= MAX_PRODUCTS ? sorted : [...sorted.slice(0, MAX_PRODUCTS - 1), OTHER]
}

export function regionsOf(data: ShowcaseData): string[] {
  const totals = new Map<string, number>()
  for (const row of data.rows.day) totals.set(str(row.region), (totals.get(str(row.region)) ?? 0) + num(row.sales))
  return [...totals.keys()].sort((a, b) => a.localeCompare(b))
}

export class ShowcaseModel {
  readonly products: string[]
  readonly regions: string[]
  private readonly index: Map<string, number>

  readonly data: ShowcaseData

  constructor(data: ShowcaseData) {
    this.data = data
    this.products = productOrder(data)
    this.regions = regionsOf(data)
    this.index = new Map(this.products.map((p, i) => [p, i]))
  }

  /** Index of a row's product in `products` (OTHER collects the rest). */
  productIndex(row: Row): number {
    return this.index.get(str(row.product)) ?? this.index.get(OTHER) ?? -1
  }

  private productKey(row: Row) {
    const i = this.productIndex(row)
    return i < 0 ? null : this.products[i]
  }

  private inRegion(row: Row, filter: Filter) {
    return filter.region == null || str(row.region) === filter.region
  }

  private passes(row: Row, filter: Filter) {
    const key = this.productKey(row)
    return key != null && this.inRegion(row, filter) && filter.products.has(key)
  }

  kpis(filter: Filter): Kpis {
    const current = emptyTotals()
    const previous = emptyTotals()
    for (const row of this.data.rows.day) if (this.passes(row, filter)) add(current, row)
    for (const row of this.data.rows.previous) if (this.passes(row, filter)) add(previous, row)
    return { current, previous }
  }

  /** Every product's sales in the region; share of the selected products' total. */
  mix(filter: Filter): MixItem[] {
    const sales = this.products.map(() => 0)
    for (const row of this.data.rows.day) {
      if (!this.inRegion(row, filter)) continue
      const i = this.productIndex(row)
      if (i >= 0) sales[i] += num(row.sales)
    }
    const selectedTotal = this.products.reduce((s, p, i) => s + (filter.products.has(p) ? sales[i] : 0), 0)
    return this.products.map((product, i) => {
      const selected = filter.products.has(product)
      return { product, sales: sales[i], selected, share: selected && selectedTotal ? sales[i] / selectedTotal : null }
    })
  }

  ranking(filter: Filter, top = 8): RankItem[] {
    const stores = this.buckets("store", filter)
    const total = stores.reduce((s, b) => s + sum(b.values), 0)
    return stores.slice(0, top).map((b) => ({
      store: b.id,
      country: b.meta?.country ?? "",
      sales: sum(b.values),
      share: total ? sum(b.values) / total : 0,
    }))
  }

  /** The buckets of a view, in display order. Filtered-out products have value 0. */
  buckets(view: ViewId, filter: Filter): Bucket[] {
    const map = new Map<string, Bucket>()
    const bucket = (id: string) => {
      let b = map.get(id)
      if (!b) {
        b = { id, values: this.products.map(() => 0) }
        map.set(id, b)
      }
      return b
    }
    const source =
      view === "day" || view === "weekday"
        ? this.data.rows.day
        : view === "hour"
          ? this.data.rows.hour
          : view === "store"
            ? this.data.rows.store
            : this.data.rows.payment

    if (view === "day") {
      // Every day of the current period, also days without rows.
      const { from, to } = this.data.periods.current
      for (let d = from; d <= to; d = shiftDays(d, 1)) bucket(d)
    }
    if (view === "weekday") for (const w of WEEKDAY_ORDER) bucket(String(w))

    for (const row of source) {
      const id =
        view === "day"
          ? str(row.date).slice(0, 10)
          : view === "weekday"
            ? String(new Date(`${str(row.date).slice(0, 10)}T00:00:00Z`).getUTCDay())
            : str(row[view])
      // Stores of other regions are left out; days, hours, weekdays and methods stay.
      if (view === "store" && !this.inRegion(row, filter)) continue
      const b = bucket(id)
      if (view === "store") b.meta = { country: str(row.country) }
      if (!this.passes(row, filter)) continue
      b.values[this.productIndex(row)] += num(row.sales)
    }

    const list = [...map.values()]
    if (view === "hour") list.sort((a, b) => Number(a.id) - Number(b.id))
    if (view === "store" || view === "payment") {
      list.sort((a, b) => sum(b.values) - sum(a.values) || a.id.localeCompare(b.id))
    }
    return list
  }
}

/** Monday first. Values are JavaScript getUTCDay() numbers. */
export const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0]

export function sum(values: number[]) {
  return values.reduce((a, b) => a + b, 0)
}
