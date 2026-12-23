import assert from "node:assert/strict"
import { test } from "node:test"

import { ASKS, deal, LAYOUTS, mentions, readLooks } from "./deal-looks.mjs"
import { SCORES, WEAK } from "./layout-fit.mjs"

const looks = readLooks()

test("a deal has three different looks and exactly one dark look", () => {
  for (const purpose of ["", "customer demo", "役員向けの月次報告", "keynote at a conference", "workshop for store managers"]) {
    const cards = deal(looks, { purpose })
    assert.equal(cards.length, 3)
    assert.equal(new Set(cards.map((c) => c.look)).size, 3)
    assert.equal(cards.filter((c) => c.tone === "dark").length, 1, purpose)
    assert.equal(cards.filter((c) => c.recommended).length, 1)
    assert.ok(cards[0].recommended)
  }
})

test("the purpose decides the order and the recommendation", () => {
  assert.equal(deal(looks, { purpose: "役員向けの月次報告" })[0].look, "editorial-paper")
  assert.equal(deal(looks, { purpose: "keynote at a conference with a projector" })[0].look, "obsidian-stage")
  assert.equal(deal(looks, { purpose: "workshop", show: "store sales" })[0].look, "tactile-pop")
  assert.equal(deal(looks, { purpose: "SaaS product demo for engineers" })[0].look, "precision-glass")
})

test("the same input always deals the same cards", () => {
  assert.deepEqual(deal(looks, { purpose: "demo" }), deal(looks, { purpose: "demo" }))
})

test("data no layout fits is refused", () => {
  assert.throws(() => deal(looks, { grain: "weekly" }), /no layout fits/)
})

test("a deal needs a dark look", () => {
  assert.throws(() => deal(looks.filter((l) => l.tone !== "dark")), /dark look/)
})

test("keywords match whole Latin words, Japanese anywhere, and count once", () => {
  assert.equal(mentions("which items lead", "it"), false)
  assert.equal(mentions("an exhibition booth", "it"), false)
  assert.equal(mentions("for IT staff", "it"), true)
  assert.equal(mentions("our stores", "store"), true)
  assert.equal(mentions("a cobweb", "web"), false)
  assert.equal(mentions("役員向けの報告", "役員"), true)
  for (const look of looks) assert.equal(new Set(look.keywords).size, look.keywords.length, look.name)
  // The skill's own option text must not tip the deal.
  assert.equal(deal(looks, { purpose: "Customer demo for executives", show: "Which items lead" })[0].look, "editorial-paper")
  assert.equal(deal(looks, { purpose: "exhibition booth" })[0].look, "obsidian-stage")
})

test("a goal puts the timeline first, whatever the words", () => {
  assert.equal(deal(looks, { purpose: "Customer demo for executives", show: "Which items lead" })[0].layout, "stage")
  assert.equal(deal(looks, { purpose: "Customer demo for executives", show: "Which items lead", goal: true })[0].layout, "timeline")
  // No timeline (too little data): the goal changes nothing.
  assert.ok(deal(looks, { purpose: "x", goal: true, timeline: false }).every((c) => c.layout !== "timeline"))
})

test("a deal shows three different layouts, the one the purpose asks for first", () => {
  assert.deepEqual(deal(looks, { purpose: "Customer demo for executives" }).map((c) => c.layout), ["stage", "timeline", "particles"])
  assert.equal(deal(looks, { purpose: "Customer demo for executives", show: "What the total is made of" })[0].layout, "particles")
  assert.equal(deal(looks, { purpose: "Customer demo for executives", show: "Change over time" })[0].layout, "timeline")
  assert.deepEqual(deal(looks, { purpose: "x", timeline: false }).map((c) => c.layout), ["stage", "particles", "faceoff"])
  assert.equal(deal(looks, { purpose: "Customer demo for executives", show: "How two of them compare" })[0].layout, "faceoff")
  assert.equal(deal(looks, { purpose: "2つの国の比較" })[0].layout, "faceoff")
  assert.equal(deal(looks, { purpose: "社内発表" })[0].layout, "deck")
  assert.ok(deal(looks, { purpose: "Event or keynote" }).slice(0, 2).some((c) => c.layout === "deck"))
  // The mosaic is set aside: no words bring it.
  for (const purpose of ["商品の構成比と偏り", "market share by segment", "mosaic"]) assert.ok(deal(looks, { purpose }).every((c) => c.layout !== "mosaic"), purpose)
  assert.equal(deal(looks, { purpose: "店舗の規模と伸び率" })[0].layout, "splitmap")
  assert.equal(deal(looks, { purpose: "Sales meeting", show: "outliers among the stores" })[0].layout, "splitmap")
  // The skill's own options bring the split map too, next to the closest layout.
  assert.deepEqual(deal(looks, { purpose: "Customer demo for executives", show: "What the total is made of" }).map((c) => c.layout), ["particles", "droplets", "knockout"])
  assert.deepEqual(deal(looks, { purpose: "Customer demo for executives", show: "Which items lead" }).map((c) => c.layout), ["stage", "splitmap", "timeline"])
  // Something to play with: the drop layout; a fair keeps the particles first and brings it beside them.
  assert.equal(deal(looks, { purpose: "来場者が店舗を仕分けて遊べる画面" })[0].layout, "drop")
  assert.deepEqual(deal(looks, { purpose: "展示会で触ってもらう" }).slice(0, 2).map((c) => c.layout), ["particles", "drop"])
  assert.equal(deal(looks, { purpose: "似た店舗を探したい" })[0].layout, "magnets")
  assert.equal(deal(looks, { purpose: "Which depots are alike and in what" })[0].layout, "magnets")
  // What is asked of the data counts more than where it is shown.
  assert.equal(deal(looks, { purpose: "Event or keynote", show: "産地の展示会で来場者に触ってもらう画面にしたい。似た農園どうしがどう集まるか、農園ごとの性格の違いを見せたい" })[0].layout, "magnets")
  assert.equal(deal(looks, { purpose: "Workshop or training", show: "Change over time. I want them to guess first how the rides went on, then see it. After that they should play with the stations by hand and sort them." })[0].layout, "guess")
  for (const l of LAYOUTS) assert.ok(l.summary, l.name)
  assert.equal(deal(looks, { purpose: "研修の参加者に売上を予想してもらう" })[0].layout, "guess")
  assert.equal(deal(looks, { purpose: "A quiz that surprises the audience" })[0].layout, "guess")
  // The user's own words count beside the option.
  assert.equal(deal(looks, { purpose: "区の図書館会議", show: "What the total is made of. 区や図書館ごとの構成比の違いを見せたい" })[0].layout, "particles")
  assert.equal(deal(looks, { purpose: "Network meeting", show: "Which items lead. which depots stand out: how big they are and how much they grew" })[0].layout, "splitmap")
  // A workshop leans to the face-off, but what to show decides.
  assert.equal(deal(looks, { purpose: "Workshop or training", show: "Change over time" })[0].layout, "timeline")
  assert.equal(deal(looks, { purpose: "Workshop or training", show: "What the total is made of" })[0].layout, "particles")
})

test("the layouts to play with come by their own words, and only one of them sets two things side by side", () => {
  const first = (purpose) => deal(looks, { purpose })[0].layout
  assert.equal(first("いつから2つの国の差が開いたか"), "zipper")
  assert.equal(first("When did Canada catch up"), "zipper")
  assert.equal(first("売れ筋の違いを店舗ごとに見たい"), "cards")
  assert.equal(first("地域どうしの連動と、遅れて出る動き"), "strings")
  assert.equal(first("What if Osaka grew: whom would it pass"), "balloons")
  assert.equal(first("この店とあの店を合わせるといくらか"), "droplets")
  assert.equal(first("コーヒーを抜いたら順位はどうなるか"), "knockout")
  assert.equal(first("Which stores depend on coffee"), "knockout")
  assert.equal(first("何店分で東京に匹敵するか"), "balance")
  assert.equal(first("How many days were above 50K"), "water")
  assert.equal(first("基準を超えた日が何日あったか"), "water")
  const pairs = ["faceoff", "zipper", "cards"]
  for (const purpose of ["compare the gap between two and what differs", "2つの比較で、差が開いた時期と、どこが違うか", ""])
    assert.ok(deal(looks, { purpose }).filter((c) => pairs.includes(c.layout)).length <= 1, purpose)
})

test("a layout the data does not fit is never dealt, and one that would say little steps back", () => {
  const all = Object.fromEntries(["particles", "faceoff", "splitmap", "drop", "magnets", "guess", "zipper", "cards", "strings", "balloons", "droplets", "knockout", "balance", "water", "jackbox", "hops", "flow", "trail", "coil", "dice", "town", "curtain", "cloth"].map((n) => [n, { error: "below zero" }]))
  assert.deepEqual(deal(looks, { purpose: "guess", fits: all }).map((c) => c.layout), ["stage", "timeline", "deck"])
  // The user's own word still beats a weak score; the place alone does not.
  assert.equal(deal(looks, { purpose: "Workshop with a quiz", fits: { guess: { score: 0.1, why: "" } } })[0].layout, "guess")
  assert.notEqual(deal(looks, { purpose: "keynote", fits: { deck: { score: 0.1, why: "" }, stage: { score: 0.5, why: "" } } })[0].layout, "deck")
})

test("without words for a layout the data decides, with three kinds of questions", () => {
  const score = (s) => ({ score: s, why: "" })
  const fits = { stage: score(0.5), timeline: score(0.2), particles: score(0.4), faceoff: score(0.75), deck: score(0.6), splitmap: score(0.9), drop: score(0.7), magnets: score(0.8), guess: score(0.5) }
  assert.deepEqual(deal(looks, { purpose: "Customer demo", fits }).map((c) => c.layout), ["splitmap", "faceoff", "deck"])
  // Words still come first.
  assert.equal(deal(looks, { purpose: "Customer demo", show: "Change over time", fits })[0].layout, "timeline")
})

test("the scores follow what was measured", () => {
  assert.ok(SCORES.timeline({ moved: 9, top: 10 }).score > 0.9 && SCORES.timeline({ moved: 0, top: 10 }).score < WEAK)
  assert.ok(SCORES.guess({ surprise: 0.03 }).score < WEAK && SCORES.guess({ surprise: 0.5 }).score > 0.5)
  assert.ok(SCORES.splitmap({ middle: 0.01, whole: 0.05, sizes: 5, nested: true }).score < WEAK)
  assert.ok(SCORES.splitmap({ middle: 0.01, whole: 0.77, sizes: 10, nested: true }).score > 0.6)
  assert.ok(SCORES.magnets({ things: 14, telling: 1 }).score < WEAK && SCORES.magnets({ things: 20, telling: 7 }).score > 0.7)
  assert.ok(SCORES.zipper({ swing: 0, changes: 0, names: { en: ["A", "B"], ja: ["A", "B"] } }).score < WEAK && SCORES.zipper({ swing: 0.6, changes: 2, names: { en: ["A", "B"], ja: ["A", "B"] } }).score > 0.7)
  assert.ok(SCORES.strings({ match: null, shifted: false }).score < WEAK && SCORES.strings({ match: 0.9, shifted: true }).score > 0.7)
  assert.ok(SCORES.cards({ apart: 0.02 }).score < WEAK && SCORES.cards({ apart: 0.4 }).score > 0.7)
  assert.ok(SCORES.particles({ told: 0, asked: 2 }).score < WEAK)
})

test("what the user asks for beats all words, each ask gets a candidate, and weak ones step back", () => {
  const of = (options) => deal(looks, options).map((c) => c.layout)
  // Two sentences from trials: words alone had missed both.
  assert.equal(of({ purpose: "どの番組が伸びて、どの番組が落ちているか", asks: ["grew"] })[0], "splitmap")
  assert.deepEqual(of({ purpose: "where our energy bill comes from and what it would take to bring it down", asks: ["parts", "what-if"] }).slice(0, 2), ["particles", "balloons"])
  assert.deepEqual(of({ asks: ["grew"], fits: { splitmap: { score: 0.1, why: "" }, drop: { error: "x" } } }).includes("splitmap"), false)
  for (const a of Object.keys(ASKS)) {
    const dealt = of({ asks: [a] })
    assert.equal(new Set(dealt).size, 3, a)
    assert.ok(dealt.filter((l) => ["faceoff", "zipper", "cards"].includes(l)).length <= 1, a)
    for (const l of ASKS[a].layouts) assert.ok(LAYOUTS.some((k) => k.name === l && k.dealt !== false), l)
  }
  assert.throws(() => of({ asks: ["nothing"] }), /known: change/)
})
