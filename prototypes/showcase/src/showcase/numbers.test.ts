import assert from "node:assert/strict"
import { test } from "node:test"

import { axisFormat, columnFormat, fullFormat, kpiFormat, shortFormat, type NumberContext } from "./numbers.ts"

const en: NumberContext = { locale: "en", currency: "USD", compactMoney: true }
const enYen: NumberContext = { locale: "en", currency: "JPY", compactMoney: true }
const jaYen: NumberContext = { locale: "ja", currency: "JPY", compactMoney: true }
const jaDollar: NumberContext = { locale: "ja", currency: "USD", compactMoney: false }

test("money totals never show cents; averages keep the currency's own digits", () => {
  assert.equal(kpiFormat(12684064, "currency", true, enYen), "¥12.7M")
  assert.equal(kpiFormat(12684064, "currency", true, jaYen), "¥1,268万")
  assert.equal(kpiFormat(12684064, "currency", true, jaDollar), "$12.7M")
  assert.equal(kpiFormat(412345.67, "currency", true, en), "$412,346")
  assert.equal(kpiFormat(662.14, "currency", false, jaYen), "¥662")
  assert.equal(kpiFormat(8.416, "currency", false, en), "$8.42")
  assert.equal(kpiFormat(127_400_000, "currency", true, en), "$127M")
  assert.equal(fullFormat(12684064.4, enYen, true), "¥12,684,064")
  // From 100 million (1億) the headline is shortened to three figures, in every language.
  assert.equal(fullFormat(1_268_406_400, jaYen, true), "¥12.7億")
  assert.equal(fullFormat(1_268_406_400, en, true), "$1.27B")
  assert.equal(fullFormat(99_999_999, jaYen, true), "¥99,999,999")
  // The hotel trial: ja showed "¥1.2億" and en "¥124,550,600"; a What-if of +0.5% vanished in ja.
  assert.equal(fullFormat(124_550_600, jaYen, true), "¥1.25億")
  assert.equal(fullFormat(124_550_600, enYen, true), "¥125M")
  assert.equal(fullFormat(140_657_870, jaYen, true), "¥1.41億")
  assert.equal(kpiFormat(1_549_000, "currency", true, en), "$1.55M")
})

test("other KPI formats", () => {
  assert.equal(kpiFormat(19156, "count", true, jaYen), "19,156")
  assert.equal(kpiFormat(1234567, "count", true, en), "1.23M")
  assert.equal(kpiFormat(0.1234, "percent", false, en), "12.3%")
  assert.equal(kpiFormat(29.9, "decimal", false, en), "29.90")
  assert.equal(kpiFormat(null, "count", true, en), "–")
})

test("a column uses one unit, from its largest value", () => {
  const ja = columnFormat(13450, jaYen, false)
  assert.deepEqual([13450, 9913, 5020].map(ja), ["1.3万", "1.0万", "0.5万"])
  const e = columnFormat(13450, en, false)
  assert.deepEqual([13450, 812].map(e), ["13.5K", "0.8K"])
  assert.equal(columnFormat(980, en, false)(812), "812")
  assert.equal(columnFormat(13450, jaYen, false)(40), "<0.1万")
  // From 100 units, a column drops its decimal, like a KPI total.
  assert.deepEqual([25_000_000, 4_300_000].map(columnFormat(25_000_000, jaYen, true)), ["¥2,500万", "¥430万"])
  // An amount and the one before it, 5% apart, must not read the same.
  assert.deepEqual([112_900_000, 107_300_000, 8_000_000].map(columnFormat(112_900_000, jaYen, true)), ["¥1.13億", "¥1.07億", "¥0.08億"])
  assert.equal(columnFormat(1_268_000_000, jaYen, true)(1_268_000_000), "¥12.7億")
  assert.equal(columnFormat(13450, jaYen, false)(-40), ">-0.1万")
})

test("axis ticks share the top tick's unit; zero is plain", () => {
  assert.deepEqual([0, 5000, 10000, 15000].map((v) => axisFormat(15000, jaYen, false)(v)), ["0", "0.5万", "1万", "1.5万"])
  // Quarter steps (niceStep 2.5) keep both decimals, so even gridlines read evenly.
  assert.deepEqual([0, 2500, 5000, 7500, 10000].map((v) => axisFormat(10000, jaYen, false)(v)), ["0", "0.25万", "0.5万", "0.75万", "1万"])
  assert.deepEqual([0, 2500, 5000].map((v) => axisFormat(5000, en, true)(v)), ["$0", "$2.5K", "$5K"])
  assert.deepEqual([0, 400, 800].map((v) => axisFormat(800, en, false)(v)), ["0", "400", "800"])
})

test("a single figure (the goal) is whole below a million, else three figures", () => {
  assert.equal(shortFormat(180_000_000, enYen, true), "¥180M")
  assert.equal(shortFormat(180_000_000, jaYen, true), "¥1.80億")
  assert.equal(shortFormat(1_550_000, en, true), "$1.55M")
  assert.equal(shortFormat(812_000, en, true), "$812,000")
})
