import assert from "node:assert/strict"
import test from "node:test"

import { en, type HeadlineParts } from "./en.ts"
import { ja } from "./ja.ts"

const up: HeadlineParts = { scope: null, direction: "up", change: "6.1%", signedChange: "+6.1%", leaders: [] }

test("headline names one leading region", () => {
  const parts = { ...up, leaders: ["West"] }
  assert.equal(en.chart.headline(parts), "Revenue is up 6.1% on the previous 30 days, led by West")
  assert.equal(ja.chart.headline({ ...parts, leaders: ["西部"] }), "売上は前の30日比 +6.1%、西部がけん引")
})

test("headline names both regions when they share the lead", () => {
  assert.equal(
    en.chart.headline({ ...up, leaders: ["West", "North"] }),
    "Revenue is up 6.1% on the previous 30 days, led by West and North"
  )
  assert.equal(
    ja.chart.headline({ ...up, leaders: ["西部", "北部"] }),
    "売上は前の30日比 +6.1%、西部と北部がけん引"
  )
})

test("headline names no leader for a filtered region, a fall or no grower", () => {
  assert.equal(
    en.chart.headline({ ...up, scope: "North", leaders: ["West"] }),
    "North revenue is up 6.1% on the previous 30 days"
  )
  assert.equal(
    en.chart.headline({ ...up, direction: "down", signedChange: "−2.0%", change: "2.0%", leaders: ["West"] }),
    "Revenue is down 2.0% on the previous 30 days"
  )
  assert.equal(ja.chart.headline(up), "売上は前の30日比 +6.1%")
})
