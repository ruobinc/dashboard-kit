#!/usr/bin/env node
// Deals three look candidates for the user to pick from. Read-only.
//
//   npm run deal -- --purpose "<what the screen is for>" [--show "<what to show most>"] [--json]
//
// Rules (the plan in review/stop-e-entry-looks/report.md):
//   - Candidates are layout × look. Today there is one layout, the Stage, which fits daily
//     and monthly data; later layouts are left out here when the data does not fit them.
//   - Three different looks, and always exactly one dark look, so the user can also pick
//     for a dark room without being asked where the demo takes place.
//   - Looks are ranked by how many of their keywords (looks/<name>.md front matter) appear
//     in the purpose and what to show; ties keep the order of looks.ts. The best-ranked
//     candidate is marked as recommended.
// The images are fixed samples (looks/<name>.png). To see the user's own data in each
// look, open the dev server with ?look=<name>.

import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"

import { lookFrontMatter } from "./check-showcase.mjs"

const root = fileURLToPath(new URL("..", import.meta.url))

/** The layouts and the date grains each one fits. */
export const LAYOUTS = [{ name: "stage", title: "Stage", grains: ["daily", "monthly"] }]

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
export function deal(looks, { purpose = "", show = "", grain = "daily", count = 3 } = {}) {
  const layouts = LAYOUTS.filter((l) => l.grains.includes(grain))
  if (layouts.length === 0) throw new Error(`no layout fits ${grain} data`)
  const text = `${purpose} ${show}`
  const ranked = looks
    .map((look, order) => ({ ...look, order, score: score(look, text) }))
    .sort((a, b) => b.score - a.score || a.order - b.order)
  const dark = ranked.filter((l) => l.tone === "dark")
  const light = ranked.filter((l) => l.tone === "light")
  if (dark.length === 0 || light.length < count - 1) throw new Error("a deal needs at least one dark look and two light looks")
  const picked = [dark[0], ...light.slice(0, count - 1)].sort((a, b) => b.score - a.score || a.order - b.order)
  // One layout today: every candidate uses it. With more, the candidates spread over the layouts.
  return picked.map((look, i) => ({ layout: layouts[i % layouts.length].name, look: look.name, title: look.title, tone: look.tone, summary: look.summary, image: look.image, score: look.score, recommended: i === 0 }))
}

async function main() {
  const { values } = parseArgs({
    options: {
      purpose: { type: "string", default: "" },
      show: { type: "string", default: "" },
      grain: { type: "string", default: "daily" },
      json: { type: "boolean", default: false },
    },
  })
  const cards = deal(readLooks(), values)
  for (const c of cards) if (!existsSync(join(root, c.image))) console.error(`warning: ${c.image} is missing`)
  if (values.json) {
    console.log(JSON.stringify(cards, null, 2))
    return
  }
  console.log("| # | Look | Tone | In one line | Sample image | Live preview (dev server) |")
  console.log("|---|---|---|---|---|---|")
  cards.forEach((c, i) =>
    console.log(`| ${i + 1} | ${c.title}${c.recommended ? " (Recommended)" : ""} | ${c.tone} | ${c.summary} | \`${c.image}\` | http://localhost:3000/?look=${c.look} |`)
  )
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
