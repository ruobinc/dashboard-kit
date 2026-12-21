import assert from "node:assert/strict"
import { test } from "node:test"

import { ParticleEngine } from "../chart/particleEngine.ts"
import { clusterRows, labelEvery, layoutParticles, nearestDot } from "../chart/particleLayout.ts"
import { LIMITS } from "../recipe.types.ts"
import { OTHER, sum, type Bucket } from "./model.ts"
import { dotAmount, foldTiny, splitDots, wholeParts } from "./particles.ts"

/** A small repeatable random source. */
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

test("a dot is a round amount that keeps the number of dots in range", () => {
  for (const total of [640, 1501, 9_999, 1_505_763, 98_765_432, 1.2e12]) {
    const unit = dotAmount(total)
    assert.match(String(unit).replace(/0+$/, ""), /^[125]$/)
    const dots = total / unit
    assert.ok(dots <= LIMITS.particles.dots && (unit === 1 || dots >= 640), `${total}: ${dots}`)
  }
})

test("whole parts add up and stay within one of their share", () => {
  assert.deepEqual(wholeParts([1, 1, 1], 10), [4, 3, 3])
  assert.deepEqual(wholeParts([0, 0], 5), [0, 0])
  const parts = wholeParts([5.5, 2.25, 0, 92.25], 1000)
  assert.equal(sum(parts), 1000)
  assert.equal(parts[2], 0)
})

test("every grouping keeps each color's dots, and no group is more than a dot off", () => {
  const next = random(7)
  for (let run = 0; run < 200; run++) {
    const groups = 2 + Math.floor(next() * 30)
    const series = 3 + Math.floor(next() * 4)
    const buckets: Bucket[] = Array.from({ length: groups }, (_, g) => ({ id: String(g), values: Array.from({ length: series }, () => (next() < 0.15 ? 0 : next() ** 3 * 1000)) }))
    const totals = Array.from({ length: series }, (_, s) => sum(buckets.map((b) => b.values[s])))
    const n = 600 + Math.floor(next() * 900)
    const counts = wholeParts(totals, n)
    const cells = splitDots(buckets, counts)
    counts.forEach((c, s) => assert.equal(sum(cells.map((row) => row[s])), totals[s] > 0 ? c : 0))
    buckets.forEach((b, g) => {
      const share = (sum(b.values) / sum(totals)) * n
      assert.ok(Math.abs(sum(cells[g]) - share) < 2, `run ${run}: group ${g} has ${sum(cells[g])} for ${share}`)
      b.values.forEach((v, s) => assert.ok(v > 0 || cells[g][s] === 0, "no dot of a series the group does not have"))
    })
  }
})

test("groups too small for a dot or two share Other; one alone keeps its name", () => {
  const b = (id: string, v: number): Bucket => ({ id, values: [v, 0] })
  assert.deepEqual(foldTiny([b("a", 1000), b("b", 1)]).map((x) => x.id), ["a", "b"])
  const folded = foldTiny([b("a", 1000), b("b", 1), b("c", 2)])
  assert.deepEqual(folded.map((x) => x.id), ["a", OTHER])
  assert.deepEqual(folded[1].values, [3, 0])
})

test("clusters and columns stay inside the plot, on wide, short and upright screens", () => {
  const cells = [
    [120, 60, 30],
    [80, 40, 20],
    [10, 5, 1],
    [200, 90, 44],
    [33, 21, 9],
  ]
  for (const plot of [
    { x: 0, y: 150, width: 1440, height: 660 },
    { x: 0, y: 70, width: 734, height: 210 },
    { x: 0, y: 200, width: 390, height: 420 },
  ])
    for (const columns of [false, true]) {
      const l = layoutParticles(cells, columns, plot)
      assert.equal(l.x.length, sum(cells.flat()))
      assert.ok(l.size > 0.5)
      for (let i = 0; i < l.x.length; i++) {
        assert.ok(l.x[i] >= plot.x && l.x[i] <= plot.x + plot.width)
        assert.ok(l.y[i] >= plot.y - 1 && l.y[i] <= plot.y + plot.height)
      }
      for (const label of l.labels) assert.ok(label.y + 16 <= plot.y + plot.height + 0.5)
      // The same dot has the same color in every scene: dots are in series order, whatever the groups.
      const first = nearestDot(l, l.x[0], l.y[0], 5)
      assert.equal(first, 0)
    }
})

test("an area of a cluster is its amount: radius grows with the square root", () => {
  const l = layoutParticles([[400], [100]], false, { x: 0, y: 0, width: 1000, height: 500 })
  assert.ok(Math.abs(l.boxes[0].width / l.boxes[1].width - 2) < 1e-6)
})

test("groups break into rows, and dates are named with room", () => {
  assert.equal(clusterRows(8, { x: 0, y: 0, width: 1400, height: 650 }).length, 2)
  assert.equal(clusterRows(3, { x: 0, y: 0, width: 1400, height: 650 }).length, 1)
  assert.equal(clusterRows(4, { x: 0, y: 0, width: 390, height: 450 }).length, 2)
  assert.equal(labelEvery(12, 50, 56), 2)
  assert.equal(labelEvery(28, 13, 56), 7)
})

test("a flight ends exactly in place, a push springs back to it, and both then rest", () => {
  const plot = { x: 0, y: 0, width: 800, height: 400 }
  const a = layoutParticles([[30, 20]], false, plot)
  const b = layoutParticles([[30, 0], [0, 20]], false, plot)
  const e = new ParticleEngine(a)
  e.fly(b, { ms: 1000, stagger: 0.35, arc: 0.16, ease: "bouncy" })
  let now = 0
  while (e.step(now).busy && now < 5000) now += 16
  assert.ok(now >= 1000 && now < 1100, String(now))
  assert.deepEqual([...e.x], [...b.x])
  e.push({ x: b.x[0] + 1, y: b.y[0], reach: 60 })
  for (let i = 0; i < 20; i++) e.step((now += 16))
  assert.ok(Math.abs(e.px(0) - b.x[0]) > 5)
  e.push(null)
  while (e.step((now += 16)).busy && now < 20000);
  assert.ok(now < 8000)
  assert.equal(e.px(0), b.x[0])
})
