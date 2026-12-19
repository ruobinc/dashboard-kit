import assert from "node:assert/strict"
import { test } from "node:test"

import { createCsvSource } from "./csv.ts"
import {
  computeKpis,
  computeMetricSeries,
  computeRevenueSeries,
  getPeriods,
  leadingRegion,
  loadDashboard,
  type RegionRow,
} from "./dashboard.ts"

const fields = {
  date: "date",
  region: "region",
  revenue: "revenue",
  orders: "orders",
  customers: "customers",
  churnedCustomers: "churned",
}

/** Two regions; the current period ends 2026-12-30 (30 days back to 2026-12-01). */
const csv = [
  "date,region,revenue,orders,customers,churned",
  "2026-11-01,north,100,2,50,1", // previous period
  "2026-11-01,south,100,2,50,1",
  "2026-12-01,north,300,4,50,2", // current period
  "2026-12-01,south,100,2,50,1",
  "2026-12-30,north,100,1,50,1",
].join("\n")

const source = createCsvSource({ read: async () => csv, fields })

const silenceConsole = () => {
  const original = console.error
  console.error = () => {}
  return () => (console.error = original)
}

test("getPeriods ends the current period on the latest date", async () => {
  assert.deepEqual(await getPeriods(source), {
    current: { from: "2026-12-01", to: "2026-12-30" },
    previous: { from: "2026-11-01", to: "2026-11-30" },
  })
})

test("computeKpis adds regions up, or picks one region", async () => {
  const data = await loadDashboard(source)
  assert.equal(data.kpis.status, "ready")
  if (data.kpis.status !== "ready") return
  const all = Object.fromEntries(computeKpis(data.kpis.data, null).map((m) => [m.id, m]))
  assert.equal(all.revenue.value, 500)
  assert.equal(all.revenue.previous, 200)
  assert.equal(all.orders.value, 7)
  assert.equal(all.averageOrderValue.value, 500 / 7)
  assert.equal(all.churnRate.value, 4 / 150)
  const north = Object.fromEntries(computeKpis(data.kpis.data, "north").map((m) => [m.id, m]))
  assert.equal(north.revenue.value, 400)
  assert.equal(north.revenue.previous, 100)
})

test("daily series line up both periods and fill missing days with null", async () => {
  const data = await loadDashboard(source)
  assert.equal(data.daily.status, "ready")
  if (data.daily.status !== "ready") return
  const all = computeRevenueSeries(data.daily.data, null)
  assert.equal(all.length, 30)
  assert.deepEqual(all[0], { date: "2026-12-01", current: 400, previous: 200 })
  assert.deepEqual(all[1], { date: "2026-12-02", current: null, previous: null })
  assert.equal(computeRevenueSeries(data.daily.data, "south")[29].current, null)
  const aov = computeMetricSeries(data.daily.data, "averageOrderValue", "north")
  assert.equal(aov[0].value, 75)
  assert.equal(aov[29].value, 100)
})

test("leadingRegion is the largest absolute gain", () => {
  const rows: RegionRow[] = [
    { region: "small", revenue: 120, orders: 1, change: 0.2 }, // +20
    { region: "big", revenue: 1100, orders: 1, change: 0.1 }, // +100
    { region: "down", revenue: 50, orders: 1, change: -0.5 },
  ]
  assert.equal(leadingRegion(rows)?.region, "big")
  assert.equal(leadingRegion([rows[2]]), null)
})

test("loadDashboard: an unreachable source makes every section unavailable", async () => {
  const restore = silenceConsole()
  try {
    const data = await loadDashboard({ query: () => Promise.reject(new Error("offline")) })
    assert.equal(data.sourceError, true)
    assert.equal(data.kpis.status, "unavailable")
    assert.equal(data.daily.status, "unavailable")
    assert.equal(data.regionRevenue.status, "unavailable")
  } finally {
    restore()
  }
})

test("loadDashboard: one failing section leaves the others alone", async () => {
  const restore = silenceConsole()
  try {
    const data = await loadDashboard({
      async query(q) {
        if (q.name === "kpis") throw new Error("kpi query failed")
        return source.query(q)
      },
    })
    assert.equal(data.sourceError, false)
    assert.equal(data.kpis.status, "error")
    assert.equal(data.daily.status, "ready")
    assert.equal(data.regionRevenue.status, "ready")
  } finally {
    restore()
  }
})

test("loadDashboard: no data at all is empty, not an error", async () => {
  const data = await loadDashboard({ query: async () => [] })
  assert.equal(data.sourceError, false)
  assert.equal(data.kpis.status, "empty")
  assert.equal(data.daily.status, "empty")
})
