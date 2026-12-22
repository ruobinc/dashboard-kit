#!/usr/bin/env node
// Deals three look candidates for the user to pick from. Read-only.
//
//   npm run deal -- --purpose "<what the screen is for>" [--show "<what to show most>"] [--json]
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
//     cards) never meet in one deal. The Mosaic is never dealt.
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
]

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
export function deal(looks, { purpose = "", show = "", grain = "daily", count = 3, timeline = true, goal = false, fits = {} } = {}) {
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
  const [best, ...others] = [...layouts].sort((a, b) => first(b) - first(a) || (first(a) > 0 ? near(b) - near(a) : 0) || pull(b) - pull(a))
  const rest = others.sort((a, b) => first(b) - first(a) || near(b) - near(a) || fit(b) - fit(a))
  const order = [best]
  const seen = new Set([best.family])
  // Two answers to the same question, side by side, are no choice.
  const twice = (l) => ONCE.includes(l.family) && seen.has(l.family)
  for (const l of rest) if (order.length < count && !twice(l) && (first(l) > 0 || near(l) > 0 || !seen.has(l.family))) seen.add(order[order.push(l) - 1].family)
  for (const l of rest) if (order.length < count && !order.includes(l) && !twice(l)) order.push(l)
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
      layoutFit: fits[layout.name]?.why ?? "",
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

async function main() {
  const { values } = parseArgs({
    options: {
      purpose: { type: "string", default: "" },
      show: { type: "string", multiple: true, default: [] },
      grain: { type: "string", default: "daily" },
      json: { type: "boolean", default: false },
    },
  })
  const timeline = await timelineFits()
  const goal = timeline && (await hasGoal())
  const fits = await layoutFits(LAYOUTS.filter((l) => l.dealt !== false && (l.name !== "timeline" || timeline)).map((l) => l.name))
  const cards = deal(readLooks(), { ...values, show: values.show.join(". "), timeline, goal, fits })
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

if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
