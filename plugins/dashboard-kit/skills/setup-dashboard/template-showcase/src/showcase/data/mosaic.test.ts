import assert from "node:assert/strict"
import { test } from "node:test"

import { mosaicContrast, type MosaicScene } from "./mosaic.ts"

const cut = (...groups: number[][]): MosaicScene => ({ id: "x", kind: "field", view: { id: "x", form: "waffle", by: { field: "x" } }, buckets: groups.map((values, i) => ({ id: String(i), values })) })

test("the contrast of a cut is its columns' largest distance from the overall mix; tiny columns do not count", () => {
  assert.equal(mosaicContrast(cut([10, 30], [20, 60])), 0)
  assert.ok(Math.abs(mosaicContrast(cut([50, 0], [0, 50])) - 0.5) < 1e-9)
  assert.ok(mosaicContrast(cut([500, 500], [500, 500], [10, 0])) < 0.05)
  assert.equal(mosaicContrast(cut([0, 0])), 0)
})
