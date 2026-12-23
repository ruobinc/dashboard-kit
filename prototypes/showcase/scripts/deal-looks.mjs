#!/usr/bin/env node
// Deals three look candidates for the user to pick from. Read-only.
//
//   npm run deal -- --purpose "<what the screen is for>" [--ask <id>] [--show "<what to show most>"] [--json]
//     --ask, once or more, the first one first: what the user asks of the data (ASKS below); it beats all words.
//
// Rules (the plan in review/stop-e-entry-looks/report.md; layouts since stop I):
//   - Candidates are layout × look. A layout is left out when the data does not fit it: the
//     timeline needs a period of at least LIMITS.timeline.steps days or months and at least
//     LIMITS.timeline.things things in the ranking field (read from recipe.ts and, when it
//     exists, data/showcase.csv; without it, the synthetic sample, which fits). The other layouts
//     are tried on data/showcase.csv (layout-fit.mjs): one whose errors check:showcase would report
//     (amounts below zero, too few or too many things) is left out, and the rest get a score for
//     how much their picture would show of this data.
//   - The three candidates show different layouts. The words come first: a layout's `keywords`
//     (LAYOUTS below) count double, `place` once, and a layout whose picture would say little of
//     this data loses one. Between equals the data decides, by the score; without a CSV, the order below.
//   - The second and third answer another question than the ones before them (`family`), unless the
//     user's words ask for them. The layouts that set two things side by side (Face-off, Zipper, Hand of
//     cards, Balance) never meet in one deal. What has `dealt: false` below (Mosaic, Jack-in-the-box, Stepping stones, Coil) is never dealt.
//   - When the recipe has a goal (only the timeline shows it), the timeline comes first, and
//     the table is followed by a note that only the timeline shows the goal and the What-if.
//   - Three different looks, and always exactly one dark look, so the user can also pick
//     for a dark room without being asked where the demo takes place.
//   - Looks are ranked by how many of their keywords (looks/<name>.md front matter) appear
//     in the purpose and what to show; ties keep the order of looks.ts. The best-ranked
//     candidate is marked as recommended.
// The images are fixed samples: looks/<name>.png (Stage) and looks/<name>.<layout>.png
// for the other layouts. To see the user's own data, open the dev server with ?look=<name>&layout=<layout>.

import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"

import { lookFrontMatter } from "./check-showcase.mjs"
import { isMain } from "./is-main.mjs"
import { layoutFits, WEAK } from "./layout-fit.mjs"

const root = fileURLToPath(new URL("..", import.meta.url))

/**
 * The layouts, the date grains each one fits, and the words that put each one first: `keywords` say what is asked
 * of the data and count double, `place` where or how it is shown. `related`:
 * words that make it the second or third candidate, before the layouts that nothing speaks for.
 */
export const LAYOUTS = [
  { name: "stage", family: "views", title: "Stage", summary: "One large chart that morphs between the views; panels for KPIs, series and ranking", grains: ["daily", "monthly"], keywords: [] },
  {
    name: "timeline",
    family: "time",
    title: "Timeline",
    summary: "The ranking races through the period with a time scrubber",
    grains: ["daily", "monthly"],
    keywords: ["trend", "growth", "grow", "race", "ranking", "rank", "change", "momentum", "over time", "progress", "推移", "伸び", "成長", "順位", "変化", "追い上げ", "競争", "ランキング"],
  },
  {
    name: "particles",
    family: "parts",
    title: "Particles",
    summary: "The total as dots of one amount that fly into new groups",
    grains: ["daily", "monthly"],
    keywords: ["made of", "breakdown", "composition", "mix", "share", "split", "whole", "内訳", "構成", "割合", "全体"],
    place: ["touch", "event", "exhibition", "触", "展示会", "イベント"],
  },
  {
    name: "faceoff",
    family: "pair",
    title: "Face-off",
    summary: "Two things, one per half of the screen, bar against bar",
    grains: ["daily", "monthly"],
    keywords: ["compare", "comparison", "versus", "vs", "difference", "between", "head to head", "against", "比較", "比べ", "対決", "違い", "差"],
    place: ["workshop", "ワークショップ"],
  },
  {
    name: "deck",
    family: "views",
    title: "Scene deck",
    summary: "The views as full-screen scenes, one statement and one huge figure each",
    grains: ["daily", "monthly"],
    keywords: [],
    place: ["keynote", "presentation", "present", "presenting", "speech", "slides", "slide", "story", "big screen", "発表", "プレゼン", "登壇", "講演", "スライド", "大画面"],
  },
  {
    // Kept and checked, but never dealt: the owner did not like it (review/decisions.md, 2026-12-22).
    name: "mosaic",
    family: "parts",
    dealt: false,
    title: "Mosaic",
    summary: "The total as one surface, cut into columns again and again",
    grains: ["daily", "monthly"],
    keywords: ["proportion", "portfolio", "mix by", "cross", "segment", "customer base", "market share", "構成", "構成比", "比率", "シェア", "ポートフォリオ", "掛け合わせ", "偏り"],
    related: ["made of", "breakdown"],
  },
  {
    name: "splitmap",
    family: "things",
    title: "Split map",
    summary: "Circles by size and growth that split from group to thing",
    grains: ["daily", "monthly"],
    keywords: ["size and growth", "growth and size", "outlier", "stand out", "spread", "scatter", "positioning", "quadrant", "winners and losers", "underperform", "規模", "成長率", "伸び率", "ばらつき", "バラつき", "外れ", "位置づけ", "散らばり"],
    related: ["items lead"],
  },
  {
    name: "drop",
    family: "things",
    title: "Drop",
    summary: "Every thing a ball in the bin it belongs to; the scenes sort them anew, a thrown ball flies home (viewers do not sort by hand)",
    grains: ["daily", "monthly"],
    keywords: ["play", "playful", "hands-on", "try it", "sort", "sorting", "classify", "weight", "heavy", "kiosk", "体験", "遊", "仕分け", "分類", "重さ", "来場者"],
    related: ["touch", "event", "exhibition", "触", "展示会", "イベント"],
  },
  {
    name: "magnets",
    family: "things",
    title: "Magnets",
    summary: "Every thing drawn to magnets for its properties; viewers move the magnets and see what is alike",
    grains: ["daily", "monthly"],
    keywords: ["similar", "alike", "profile", "character", "characteristic", "traits", "cluster", "explore", "exploring", "find out", "似", "性格", "特徴", "傾向", "タイプ", "探", "分析"],
    related: ["workshop", "discover", "touch", "ワークショップ", "触"],
  },
  {
    name: "guess",
    family: "time",
    title: "Guess",
    summary: "Viewers draw the second half of the period, then the real line answers (totals and tabs, no single things)",
    grains: ["daily", "monthly"],
    // Not "forecast" or "予測": this layout asks people, it predicts nothing.
    keywords: ["guess", "guess first", "quiz", "surprise", "audience", "icebreaker", "予想して", "予想させ", "クイズ", "当てて", "答え合わせ", "意外"],
    place: ["workshop", "ワークショップ"],
    related: ["training", "touch", "event", "exhibition", "研修", "参加者", "触", "展示会", "イベント"],
  },
  {
    name: "zipper",
    family: "pair",
    title: "Zipper",
    summary: "Two things along the period: the zipper opens as wide as their totals have drifted apart",
    grains: ["daily", "monthly"],
    keywords: ["gap", "caught up", "caught up with", "widen", "widening", "narrow", "catch up", "catching up", "overtake", "lead changed", "when did", "差が開", "差の開", "差が縮", "逆転", "追いつ", "いつから"],
    related: ["over time", "推移"],
  },
  {
    name: "cards",
    family: "pair",
    title: "Hand of cards",
    summary: "Every thing a card with its mix; two laid on one another leave only what differs",
    grains: ["daily", "monthly"],
    keywords: ["what differs", "differ in", "differs from", "unlike", "typical", "product mix", "mix of each", "どこが違", "何が違", "中身の違い", "売れ筋の違い", "中身がどう違", "内訳がどう違", "どう違うか", "mix differ", "how the mix"],
    related: ["compare", "difference", "touch", "比較", "違い", "触"],
  },
  {
    name: "strings",
    family: "rhythm",
    title: "Strings",
    summary: "Every line over time a string; pluck one and those that move alike ring with it, also some days later",
    grains: ["daily", "monthly"],
    keywords: ["move alike", "move together", "in step", "correlation", "correlate", "related", "lag", "days later", "spread to", "rhythm", "連動", "相関", "遅れて", "波及", "同じ動き", "似た動き", "リズム"],
    related: ["touch", "触"],
  },
  {
    name: "balloons",
    family: "try",
    title: "Balloons",
    summary: "Every thing on a string as long as its value; pull one to see whom it would pass, and at what growth",
    grains: ["daily", "monthly"],
    keywords: ["what if", "if it grew", "what would it take", "how much more", "target", "reach first", "next rank", "もし", "あといくら", "あとどれ", "どれだけ伸び", "抜くには", "目標"],
    related: ["touch", "event", "exhibition", "触", "展示会", "イベント"],
  },
  {
    name: "droplets",
    family: "things",
    title: "Droplets",
    summary: "Every group a drop of water; run any of them together to add them up, cut one to see its parts",
    grains: ["daily", "monthly"],
    keywords: ["add up", "added up", "combine", "combined", "together make", "sum of", "merge", "subtotal", "合わせると", "足すと", "足し", "合計する", "組み合わせ", "まとめると"],
    related: ["made of", "touch", "event", "exhibition", "触", "展示会", "イベント"],
  },
  {
    name: "knockout",
    family: "try",
    title: "Knock-out",
    summary: "Every thing a tower of the same parts; swipe one part out of all of them and see who climbs without it",
    grains: ["daily", "monthly"],
    keywords: ["without", "depend on", "depends on", "dependence", "rely on", "take out", "leave out", "remove", "抜いた", "抜くと", "抜いたら", "除いた", "除くと", "なくなった", "がなければ", "依存", "頼って"],
    related: ["made of", "ranking", "touch", "event", "exhibition", "触", "展示会", "イベント"],
  },
  {
    name: "balance",
    family: "pair",
    title: "Balance",
    summary: "Things on two pans: the beam tips to the side that comes to more, any number against any number",
    grains: ["daily", "monthly"],
    keywords: ["outweigh", "weigh up", "make up for", "as much as", "equal to", "how many of", "balance", "釣り合", "匹敵", "いくつ分", "何店分", "何人分", "同じくらい", "足せば"],
    related: ["compare", "touch", "event", "exhibition", "比較", "触", "展示会", "イベント"],
  },
  {
    name: "water",
    family: "level",
    title: "Water",
    summary: "Days or things as peaks; move the water and count what stays above it",
    grains: ["daily", "monthly"],
    keywords: ["above", "below", "exceed", "exceeded", "threshold", "at least", "good days", "peak days", "busy days", "how many days", "超えた", "超える", "上回", "以上の", "基準", "何日", "忙しい日", "多い日"],
    related: ["touch", "event", "exhibition", "触", "展示会", "イベント"],
  },
  {
    // Set aside with the stepping stones: the content is right, the way of showing it does not help to analyse (review/decisions.md, 2026-12-23).
    name: "jackbox",
    family: "causes",
    dealt: false,
    title: "Jack-in-the-box",
    summary: "Open one thing: the parts of its change jump out on springs, up or down; push one back in to see the change without it",
    grains: ["daily", "monthly"],
    keywords: ["what made it grow", "what drove", "drivers", "why did", "behind the change", "contributed", "contribution", "何のせい", "なぜ増え", "なぜ減", "要因", "原因", "増減の内訳", "寄与", "理由"],
    related: ["grew", "growth", "touch", "event", "exhibition", "伸び", "増減", "触", "展示会", "イベント"],
  },
  {
    name: "hops",
    family: "causes",
    dealt: false,
    title: "Stepping stones",
    summary: "Open one thing: it hops from where it was to where it is, one hop for each part of its change; take a hop out to see where it would land",
    grains: ["daily", "monthly"],
    keywords: ["step by step", "bridge", "waterfall", "from before to now", "how it got", "ウォーターフォール", "積み上げ", "順にたど", "どうやって増え", "前から今"],
    related: ["what drove", "drivers", "why did", "grew", "growth", "touch", "何のせい", "要因", "原因", "増減", "伸び", "触"],
  },
  {
    name: "flow",
    family: "through",
    title: "Flow",
    summary: "The total as a river of balls from one field through the breakdown to another; close a bar and see what still runs and who loses most",
    grains: ["daily", "monthly"],
    keywords: ["flow", "flows", "stream", "from where to where", "where does it go", "where it goes", "path", "sankey", "through which", "流れ", "どこから", "どこへ", "経路", "サンキー", "つながり"],
    related: ["made of", "composition", "share", "breakdown", "depend", "touch", "event", "exhibition", "内訳", "構成", "依存", "触", "展示会", "イベント"],
  },
  {
    name: "trail",
    family: "time",
    title: "Trails",
    summary: "Every thing wanders by its amount and its growth; pull one along its way and time follows for all",
    grains: ["daily", "monthly"],
    keywords: ["how did it get", "came to where", "path over time", "trajectory", "momentum", "軌跡", "どうやってここまで", "道のり", "勢い", "動き方"],
    related: ["over time", "trend", "growth", "grew", "changed", "touch", "推移", "伸び", "時間", "変化", "触"],
  },
  {
    // Kept and checked, but never dealt: its meaning did not come across to the owner (review/decisions.md, 2026-12-23).
    name: "coil",
    family: "time",
    dealt: false,
    title: "Coil",
    summary: "The days as one tape, rolled up: with the right number of days to a turn the peaks fall into line; pull it and it rolls out",
    grains: ["daily", "monthly"],
    keywords: ["repeat", "repeats", "cycle", "cycles", "weekly rhythm", "seasonal", "season", "every week", "periodic", "habit", "ぜんまい", "くり返し", "繰り返し", "周期", "曜日", "季節", "毎週"],
    related: ["day", "weekday", "over time", "pattern", "touch", "event", "exhibition", "日", "推移", "パターン", "触", "展示会", "イベント"],
  },
  {
    name: "dice",
    family: "relation",
    title: "Dice",
    summary: "Every thing a dot in a box of its numbers; roll it and another number comes to the front, so two that go together show",
    grains: ["daily", "monthly"],
    keywords: ["related", "relation", "correlation", "correlate", "goes with", "go together", "depends on", "scatter", "サイコロ", "関係", "相関", "散布", "関連", "連動"],
    related: ["compare", "alike", "what else", "touch", "event", "exhibition", "比べ", "似", "触", "展示会", "イベント"],
  },
  {
    name: "town",
    family: "causes",
    title: "Turning town",
    summary: "The changes of every thing by every part as pillars on a plane; turn it and they fall together by part, or by thing: common to all, or the work of one",
    grains: ["daily", "monthly"],
    keywords: ["common to all", "everywhere or", "only in one", "across all", "side by side in 3d", "回す街", "どこでも", "全体に共通", "共通", "一部だけ", "3D", "立体"],
    related: ["what drove", "drivers", "why did", "grew", "growth", "compare", "touch", "event", "exhibition", "何のせい", "要因", "増減", "伸び", "比べ", "触", "展示会", "イベント"],
  },
  {
    name: "curtain",
    family: "causes",
    title: "Bead curtain",
    summary: "Every thing a string of beads across the parts, each bead where its change lies; pull one out and the totals say what is left without it",
    grains: ["daily", "monthly"],
    keywords: ["what each contributed", "contributed most", "without that one", "carried by", "driven by one", "玉すだれ", "だれのおかげ", "どこのおかげ", "けん引", "牽引", "頼って"],
    related: ["what drove", "drivers", "why did", "grew", "growth", "touch", "event", "exhibition", "何のせい", "要因", "寄与", "増減", "伸び", "触", "展示会", "イベント"],
  },
  {
    name: "cloth",
    family: "causes",
    title: "Tablecloth",
    summary: "The change of every part of every thing under a cloth as high as what all have in common; pull it away and only what is its own stays",
    grains: ["daily", "monthly"],
    keywords: ["more than the others", "beyond the trend", "above the trend", "against the trend", "outperform", "underperform", "stands out", "テーブルクロス", "全体の伸びを除", "それだけの", "実力", "全体より", "平均より伸び"],
    related: ["what drove", "drivers", "why did", "unusual", "grew", "growth", "touch", "event", "exhibition", "何のせい", "要因", "目立つ", "増減", "伸び", "触", "展示会", "イベント"],
  },
]

/**
 * What a user can ask of the data, and the layouts that answer it, best first. The skill picks the ids for the user's own
 * sentence, because words alone miss ("what it would take" is not "what would it take").
 */
export const ASKS = {
  change: { means: "how the total or the ranking moved through the period", layouts: ["timeline", "trail", "guess", "stage"] },
  parts: { means: "what the total is made of, where it comes from", layouts: ["particles", "droplets", "splitmap"] },
  through: { means: "where it comes from and where it goes: which of one field run into which of another", layouts: ["flow", "cards", "faceoff"] },
  repeats: { means: "whether something comes back, and how often: every week, every season", layouts: ["stage", "water", "strings"] },
  relate: { means: "which two numbers of the items go together: whether the large ones also grow", layouts: ["dice", "magnets", "splitmap"] },
  lead: { means: "which items are the largest", layouts: ["stage", "balloons", "timeline"] },
  grew: { means: "which items grew and which shrank, what stands out", layouts: ["splitmap", "timeline", "drop"] },
  drove: { means: "what made it grow or shrink: which parts added, which took away", layouts: ["town", "curtain", "cloth", "stage"] },
  common: { means: "whether a change is common to all items or the work of one, and who went against the rest", layouts: ["cloth", "town", "curtain"] },
  "what-if": { means: "what it would take: to pass someone, reach a target, bring something down", layouts: ["balloons", "timeline", "droplets"] },
  compare: { means: "how two of them compare", layouts: ["faceoff", "zipper", "cards"] },
  gap: { means: "when one caught up with or overtook another, how the gap moved", layouts: ["zipper", "faceoff", "timeline"] },
  differ: { means: "how the mix inside each item differs", layouts: ["cards", "magnets", "faceoff"] },
  alike: { means: "which items are alike, and in what", layouts: ["magnets", "strings", "splitmap"] },
  together: { means: "which move together, which follow days later", layouts: ["strings", "magnets", "timeline"] },
  add: { means: "what any of them come to together", layouts: ["droplets", "splitmap", "particles"] },
  without: { means: "what is left when one part is taken out, and who depends on it", layouts: ["knockout", "timeline", "cards"] },
  weigh: { means: "which of them together come to as much as another", layouts: ["balance", "droplets", "faceoff"] },
  above: { means: "how many days or items lie above a level, and which", layouts: ["water", "stage", "splitmap"] },
  sort: { means: "sorting or playing with the items by hand", layouts: ["drop", "magnets", "droplets"] },
  present: { means: "telling it scene by scene from a big screen", layouts: ["deck", "stage", "particles"] },
  guess: { means: "letting people guess before they see", layouts: ["guess", "timeline", "drop"] },
}

/** Families of which one candidate is enough, whatever the words say: each of them sets two things side by side. */
const ONCE = ["pair"]

/** A candidate's sample image: the look on the layout. */
export const sampleImage = (layout, look) => (layout === "stage" ? `looks/${look}.png` : `looks/${look}.${layout}.png`)

/**
 * Whether the timeline fits this project's data: a long enough period in recipe.ts and enough
 * things in the ranking field (counted on data/showcase.csv; the synthetic sample fits).
 */
export async function timelineFits(dir = root) {
  const { pathToFileURL } = await import("node:url")
  const load = (p) => import(pathToFileURL(join(dir, p)).href)
  const { recipe } = await load("src/showcase/recipe.ts")
  const { LIMITS, periodLength } = await load("src/showcase/recipe.types.ts")
  if (periodLength(recipe) < LIMITS.timeline.steps) return false
  const csv = join(dir, "data/showcase.csv")
  if (!existsSync(csv)) return true
  const { parseCsv, runQuery } = await load("src/lib/data/csv.ts")
  const { showcaseCsvFields } = await load("src/lib/data/fields.ts")
  const records = parseCsv(readFileSync(csv, "utf8"))
  const rows = runQuery(records, { name: "things", dimensions: [{ field: recipe.data.ranking.field }], measures: [{ field: recipe.data.measure.field, aggregation: "sum" }] }, showcaseCsvFields)
  return rows.length >= LIMITS.timeline.things
}

/** Whether recipe.ts has a goal (a number the user gave, or a goal column). */
export async function hasGoal(dir = root) {
  const { pathToFileURL } = await import("node:url")
  const { recipe } = await import(pathToFileURL(join(dir, "src/showcase/recipe.ts")).href)
  return recipe.data.goal != null
}

/** The looks, in looks.ts order, with their front matter. */
export function readLooks(dir = root) {
  const names = readFileSync(join(dir, "src/showcase/looks.ts"), "utf8")
    .match(/LOOKS = \[([^\]]*)\]/)[1]
    .match(/"([\w-]+)"/g)
    .map((s) => s.slice(1, -1))
  return names.map((name) => {
    const fm = lookFrontMatter(readFileSync(join(dir, "looks", `${name}.md`), "utf8")) ?? {}
    return {
      name,
      title: fm.title ?? name,
      tone: fm.tone,
      summary: fm.summary ?? "",
      keywords: [...new Set((fm.keywords ?? "").split(",").map((k) => k.trim().toLowerCase()).filter(Boolean))],
      image: `looks/${name}.png`,
    }
  })
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/**
 * Whether the text mentions a keyword. Latin keywords match whole words: a short one (three
 * letters or fewer, such as "web" or "it") only as a whole word, a longer one at the start of a word
 * ("store" also matches "stores", "web" never matches inside "cobweb"). Japanese keywords match
 * anywhere, as Japanese has no spaces between words.
 */
export function mentions(text, keyword) {
  const t = text.toLowerCase()
  if (!/^[\x20-\x7e]+$/.test(keyword)) return t.includes(keyword)
  const k = escapeRe(keyword)
  return new RegExp(keyword.length <= 3 ? `\\b${k}\\b` : `\\b${k}`).test(t)
}

/** How many of a look's keywords the text mentions. */
export function score(look, text) {
  return look.keywords.filter((k) => mentions(text, k)).length
}

/**
 * Three candidates: the best-scoring dark look and the two best-scoring light looks (ties
 * in looks.ts order), listed best first. Throws when the looks cannot make such a deal.
 */
export function deal(looks, { purpose = "", show = "", grain = "daily", count = 3, timeline = true, goal = false, fits = {}, asks = [] } = {}) {
  for (const a of asks) if (!ASKS[a]) throw new Error(`no ask "${a}"; known: ${Object.keys(ASKS).join(", ")}`)
  const layouts = LAYOUTS.filter((l) => l.dealt !== false && l.grains.includes(grain) && (l.name !== "timeline" || timeline) && !fits[l.name]?.error)
  if (layouts.length === 0) throw new Error(`no layout fits ${grain} data`)
  const text = `${purpose} ${show}`
  // The layouts in turn, best match first (ties in LAYOUTS order); the timeline first when the user
  // gave a goal (only the timeline shows it).
  const fit = (l) => fits[l.name]?.score ?? 0.5
  const first = (l) => (goal && l.name === "timeline" ? 100 : 0) + 2 * score(l, text) + score({ keywords: l.place ?? [] }, text) - (fit(l) < WEAK ? 1 : 0)
  const near = (l) => score({ keywords: l.related ?? [] }, text)
  // Without a word for a layout the data decides, and `related` words tip the balance when it is measured.
  const pull = (l) => (fits[l.name] ? fit(l) + 0.25 * Math.min(1, near(l)) : fit(l))
  const twice = (l, seen) => ONCE.includes(l.family) && seen.has(l.family)
  // Each ask in turn gets the first of its layouts that shows something of this data; then a second round.
  const asked = []
  for (let round = 0; round < count; round++)
    for (const a of asks) {
      const next = ASKS[a].layouts.map((n) => layouts.find((l) => l.name === n)).find((l) => l && !asked.includes(l) && fit(l) >= WEAK && !twice(l, new Set(asked.map((k) => k.family))))
      if (next) asked.push(next)
    }
  if (goal && timeline) asked.unshift(...layouts.filter((l) => l.name === "timeline"))
  const [best, ...others] = [...layouts].sort((a, b) => first(b) - first(a) || (first(a) > 0 ? near(b) - near(a) : 0) || pull(b) - pull(a))
  const rest = others.sort((a, b) => first(b) - first(a) || near(b) - near(a) || fit(b) - fit(a))
  const order = asked.length ? [...new Set(asked)].slice(0, count) : [best]
  const seen = new Set(order.map((l) => l.family))
  for (const l of rest) if (order.length < count && !order.includes(l) && !twice(l, seen) && (first(l) > 0 || near(l) > 0 || !seen.has(l.family))) seen.add(order[order.push(l) - 1].family)
  for (const l of rest) if (order.length < count && !order.includes(l) && !twice(l, seen)) order.push(l)
  const ranked = looks
    .map((look, order) => ({ ...look, order, score: score(look, text) }))
    .sort((a, b) => b.score - a.score || a.order - b.order)
  const dark = ranked.filter((l) => l.tone === "dark")
  const light = ranked.filter((l) => l.tone === "light")
  if (dark.length === 0 || light.length < count - 1) throw new Error("a deal needs at least one dark look and two light looks")
  const picked = [dark[0], ...light.slice(0, count - 1)].sort((a, b) => b.score - a.score || a.order - b.order)
  return picked.map((look, i) => {
    const layout = order[i % order.length]
    return {
      layout: layout.name,
      layoutTitle: layout.title,
      layoutSummary: layout.summary,
      layoutFit: fits[layout.name]?.why?.en ?? "",
      look: look.name,
      title: look.title,
      tone: look.tone,
      summary: look.summary,
      image: sampleImage(layout.name, look.name),
      score: look.score,
      recommended: i === 0,
    }
  })
}

/** From this score on a layout may stand among the first ones without the user's words. */
const GOOD = 0.5
const scoreOf = score

/** How many layouts the pick page shows before "show all". */
export const FIRST = 6

/**
 * Everything the pick page shows, decided here and never by the AI. `first`: the three of the deal, which follow what
 * the user asks (`recommended`), then those that show most of this data from families not there yet, so no two of them look alike.
 * `rest`: every other layout that fits, best first. `weak`: those that would say little of this data, `out`: those that cannot
 * show it. The looks stand apart: best match first, the first one light unless the user's words ask for a dark one.
 */
export function candidates(looks, options = {}) {
  const { fits = {}, timeline = true, grain = "daily", asks = [] } = options
  const cards = deal(looks, options)
  const all = LAYOUTS.filter((l) => l.dealt !== false && l.grains.includes(grain))
  const cannot = (l) => Boolean(fits[l.name]?.error) || (l.name === "timeline" && !timeline)
  const score = (l) => fits[l.name]?.score ?? 0.5
  const by = (a, b) => score(b) - score(a)
  const recommended = cards.map((c) => all.find((l) => l.name === c.layout))
  const open = all.filter((l) => !cannot(l) && !recommended.includes(l)).sort(by)
  const fit = open.filter((l) => score(l) >= WEAK)
  const first = [...recommended]
  // A deck of scenes and the stage draw the same charts: `family` keeps them apart.
  const seen = new Set(first.map((l) => l.family))
  for (const l of fit) if (first.length < FIRST && score(l) >= GOOD && !seen.has(l.family)) seen.add(first[first.push(l) - 1].family)
  const card = (l) => ({ layout: l.name, score: score(l), why: fits[l.name]?.why ?? null, recommended: recommended.includes(l) })
  // What answers the question best but has little to show here: the page says why it stands back.
  const missed = asks.flatMap((a) => ASKS[a].layouts.slice(0, 1)).filter((n) => !first.some((l) => l.name === n))
  const text = `${options.purpose ?? ""} ${options.show ?? ""}`
  const rankedLooks = looks.map((l, order) => ({ ...l, order, words: scoreOf(l, text) })).sort((a, b) => b.words - a.words || Number(a.tone === "dark") - Number(b.tone === "dark") || a.order - b.order)
  return {
    first: first.map(card),
    rest: fit.filter((l) => !first.includes(l)).map(card),
    weak: open.filter((l) => score(l) < WEAK).map((l) => ({ ...card(l), missed: missed.includes(l.name) })),
    out: all.filter(cannot).map((l) => ({ layout: l.name, error: fits[l.name]?.error ?? "the period or the ranking field is too short for a race", missed: missed.includes(l.name) })),
    looks: rankedLooks.map(({ name, title, tone, summary }) => ({ name, title, tone, summary })),
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      purpose: { type: "string", default: "" },
      show: { type: "string", multiple: true, default: [] },
      ask: { type: "string", multiple: true, default: [] },
      grain: { type: "string", default: "daily" },
      json: { type: "boolean", default: false },
    },
  })
  const timeline = await timelineFits()
  const goal = timeline && (await hasGoal())
  const fits = await layoutFits(LAYOUTS.filter((l) => l.dealt !== false && (l.name !== "timeline" || timeline)).map((l) => l.name))
  const cards = deal(readLooks(), { ...values, show: values.show.join(". "), timeline, goal, fits, asks: values.ask })
  for (const c of cards) if (!existsSync(join(root, c.image))) console.error(`warning: ${c.image} is missing`)
  if (values.json) {
    console.log(JSON.stringify(cards, null, 2))
    return
  }
  console.log("| # | Layout | What it does | In this data | Look | Tone | The look in one line | Sample image | Live preview (dev server) |")
  console.log("|---|---|---|---|---|---|---|---|---|")
  cards.forEach((c, i) =>
    console.log(
      `| ${i + 1} | ${c.layoutTitle} | ${c.layoutSummary} | ${c.layoutFit} | ${c.title}${c.recommended ? " (Recommended)" : ""} | ${c.tone} | ${c.summary} | \`${c.image}\` | http://localhost:3000/?look=${c.look}&layout=${c.layout} |`
    )
  )
  for (const { error } of Object.values(fits)) if (error) console.log(`\nLeft out: ${error}`)
  for (const c of cards) if (fits[c.layout]?.score < WEAK) console.log(`\nNote: the ${c.layoutTitle} would show little of this data (${c.layoutFit}). Say so to the user.`)
  if (goal && cards.some((c) => c.layout !== "timeline"))
    console.log("\nNote: only the Timeline shows the goal and the What-if. Tell the user before they pick another layout.")
}

if (isMain(import.meta.url)) await main()
