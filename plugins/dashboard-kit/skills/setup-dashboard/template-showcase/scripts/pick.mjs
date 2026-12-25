#!/usr/bin/env node
// Prepares the pick page (pick/, http://localhost:3000/pick/) and writes what was picked into recipe.ts.
//
//   npm run pick -- --purpose "<what the screen is for>" [--ask <id>] [--show "<what to show most>"] [--grain daily|weekly|monthly|quarterly]
//        Works out the candidates (deal-looks.mjs) and prints them with the columns that were read. The user
//        picks on the page; the dev server keeps the choice in .pick/choice.json.
//   npm run pick -- --apply
//        Writes the choice into src/showcase/recipe.ts: layout, look and the switch buttons.
//   npm run pick -- --layout <name> [--look <name>] [--switch <layout>,<layout> | --switch none]
//        The same from words in the chat, now or after the screen is finished. What is not named stays.

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { parseArgs } from "node:util"

import { dataFit, lastStepNote, projectRecords } from "./check-showcase.mjs"
import { candidates, hasGoal, LAYOUTS, readLooks, timelineFits } from "./deal-looks.mjs"
import { layoutFits } from "./layout-fit.mjs"
import { quarterEnd } from "./date-grain.mjs"
import { isMain } from "./is-main.mjs"
import { csvSums } from "./reconcile.mjs"

const root = fileURLToPath(new URL("..", import.meta.url))
const load = (p) => import(pathToFileURL(join(root, p)).href)
const RECIPE = join(root, "src/showcase/recipe.ts")
const CANDIDATES = join(root, ".pick/candidates.json")
const CHOICE = join(root, ".pick/choice.json")

/** The columns behind the screen, so that the user can see at a glance whether they were read right. */
async function columnsRead() {
  const { recipe } = await load("src/showcase/recipe.ts")
  const { showcaseCsvFields: fields } = await load("src/lib/data/fields.ts")
  const { periodUnit } = await load("src/showcase/recipe.types.ts")
  const records = await projectRecords()
  const csv = csvSums(records, recipe, fields)
  const { data } = recipe
  const unit = periodUnit(recipe)
  const last = csv.stepName(csv.length - 1)
  return {
    columns: [
      { role: "measure", column: fields[data.measure.field] },
      { role: "ranking", column: fields[data.ranking.field] },
      { role: "series", column: fields[data.series] },
      ...(data.filter ? [{ role: "filter", column: fields[data.filter] }] : []),
      { role: "date", column: fields[data.date] },
    ],
    period: { unit, steps: csv.length, from: csv.stepName(0), to: unit === "quarter" ? quarterEnd(last) : last },
    total: csv.add(),
    rows: records.length,
    sample: !existsSync(join(root, "data/showcase.csv")),
    goal: data.goal != null,
    running: lastStepNote(records, fields[data.date], fields[data.measure.field], unit),
  }
}

/** `layout`, `look` and `switcher` in the text of a recipe.ts; `undefined` leaves one as it is, `null` takes it out. */
export function withChoice(source, { layout, look, switcher }) {
  // The recipe may have been formatted by hand: any indentation, a list over several lines, Windows line ends.
  const [, indent, end] = source.match(/^([ \t]+)look:[^\n]*?(\r?\n)/m) ?? []
  if (indent === undefined) throw new Error("recipe.ts has no line that starts with `look:`")
  const lineOf = (key) => new RegExp(`^${indent}${key}:(?:\\s*\\[[^\\]]*\\])?[^\\n]*\\n`, "m")
  const put = (text, key, value) => {
    if (value === undefined) return text
    if (value === null) return text.replace(lineOf(key), "")
    const next = `${indent}${key}: ${value},${end}`
    return lineOf(key).test(text) ? text.replace(lineOf(key), () => next) : text.replace(lineOf("look"), (l) => l + next)
  }
  const quoted = (v) => v && JSON.stringify(v)
  let text = put(source, "look", quoted(look))
  text = put(text, "switcher", switcher && `[${switcher.map(quoted).join(", ")}]`)
  if (switcher === null) text = put(text, "switcher", null)
  return put(text, "layout", quoted(layout))
}

/** The buttons for a choice: the layout itself first, then the others; null for none. */
export const buttons = (layout, others = []) => {
  const all = [...new Set([layout, ...others])]
  return all.length > 1 ? all : null
}

async function write(choice) {
  const looks = readLooks().map((l) => l.name)
  const layouts = LAYOUTS.map((l) => l.name)
  for (const l of [choice.layout, ...(choice.switcher ?? [])]) if (l !== undefined && !layouts.includes(l)) throw new Error(`no layout "${l}"; known: ${layouts.join(", ")}`)
  if (choice.look !== undefined && !looks.includes(choice.look)) throw new Error(`no look "${choice.look}"; known: ${looks.join(", ")}`)
  writeFileSync(RECIPE, withChoice(readFileSync(RECIPE, "utf8"), choice))
  console.log(`recipe.ts: layout ${choice.layout ?? "as it was"}, look ${choice.look ?? "as it was"}, buttons ${choice.switcher === undefined ? "as they were" : (choice.switcher?.join(", ") ?? "none")}.`)
  const chosen = [...new Set([choice.layout, ...(choice.switcher ?? [])])].filter(Boolean)
  console.log(`Now read ${[...chosen.map((l) => `layouts/${l}.md`), ...(choice.look ? [`looks/${choice.look}.md`] : [])].join(", ")}: what each needs, and what to tell the user.`)
  console.log("Then run npm run check:showcase: it compares the numbers of every layout named here with the CSV.")
}

async function main() {
  const { values } = parseArgs({
    options: {
      purpose: { type: "string", default: "" },
      show: { type: "string", multiple: true, default: [] },
      ask: { type: "string", multiple: true, default: [] },
      grain: { type: "string", default: "daily" },
      apply: { type: "boolean", default: false },
      layout: { type: "string" },
      look: { type: "string" },
      switch: { type: "string" },
    },
  })
  if (values.apply) {
    if (!existsSync(CHOICE)) {
      console.error("Nothing was picked on the page yet (.pick/choice.json is missing).")
      process.exit(1)
    }
    return write(JSON.parse(readFileSync(CHOICE, "utf8")))
  }
  if (values.switch !== undefined && !/[^\s,]/.test(values.switch)) throw new Error("--switch names layouts (--switch drop,magnets), or none")
  if (values.layout !== undefined || values.look !== undefined || values.switch !== undefined) {
    const { recipe } = await load("src/showcase/recipe.ts")
    const layout = values.layout ?? recipe.layout ?? "stage"
    const named = values.switch === undefined ? recipe.switcher : values.switch === "none" ? [] : values.switch.split(",").map((s) => s.trim()).filter(Boolean)
    // Buttons that were there stay with a new layout, as long as they have room for it.
    const others = (named ?? []).filter((l) => l !== layout).slice(0, 2)
    return write({ layout, look: values.look, switcher: named === undefined ? undefined : buttons(layout, others) })
  }

  // Scores of data that does not fit the recipe would say nothing: say what is wrong first.
  const { recipe: written } = await load("src/showcase/recipe.ts")
  const { showcaseCsvFields } = await load("src/lib/data/fields.ts")
  const { errors } = await dataFit({ ...written, layout: "stage" }, showcaseCsvFields)
  if (errors.length > 0) {
    console.error(`The data does not fit the recipe yet, so no layout can be scored:\n${errors.map((e) => `- ${e}`).join("\n")}`)
    process.exit(1)
  }

  const timeline = await timelineFits()
  const goal = timeline && (await hasGoal())
  const fits = await layoutFits(LAYOUTS.filter((l) => l.dealt !== false && (l.name !== "timeline" || timeline)).map((l) => l.name))
  const found = candidates(readLooks(), { ...values, show: values.show.join(". "), timeline, goal, fits, asks: values.ask })
  const read = { ...(await columnsRead()), drove: values.ask.includes("drove") }
  mkdirSync(join(root, ".pick"), { recursive: true })
  rmSync(CHOICE, { force: true })
  writeFileSync(CANDIDATES, JSON.stringify({ ...found, read }, null, 2))

  const names = Object.fromEntries(LAYOUTS.map((l) => [l.name, l.title]))
  console.log(`Read: ${read.columns.map((c) => `${c.role} = ${c.column}`).join(", ")}; ${read.period.from} to ${read.period.to}; ${read.rows} rows; total ${Math.round(read.total * 100) / 100}${read.sample ? " (sample data)" : ""}`)
  console.log("\n| | Layout | Score | In this data | 日本語 |\n|---|---|---|---|---|")
  for (const [group, list] of [["first", found.first], ["on request", found.rest], ["says little", found.weak]])
    for (const c of list) console.log(`| ${c.recommended ? "recommended" : group} | ${names[c.layout]} (${c.layout}) | ${c.score.toFixed(2)} | ${c.why?.en ?? ""} | ${c.why?.ja ?? ""} |`)
  for (const o of found.out) console.log(`Left out: ${names[o.layout]}: ${o.error}`)
  for (const m of [...found.weak, ...found.out]) if (m.missed) console.log(`Note: the ${names[m.layout]} would answer the user's question, but this data gives it little to show. The page says so; say it too.`)
  if (read.running) console.log(`Note: ${read.running}.`)
  const { recipe } = await load("src/showcase/recipe.ts")
  if (read.drove) console.log(`Note: ${recipe.views.some((v) => v.form === "bridge" && "field" in v.by && v.by.field === recipe.data.series) ? "what made every single item grow or shrink stands in the Turning town, the Bead curtain and the Tablecloth; the Stage and the Scene deck show it for the whole and each tab only (the bridge view)." : "what made every single item grow or shrink stands in the Turning town, the Bead curtain and the Tablecloth; no view shows it for the whole: add a bridge by the series field to the views, then run this again."}`)
  if (goal) console.log("Note: only the Timeline shows the goal and the What-if.")
  console.log(`\nLooks, best match first: ${found.looks.map((l) => l.name).join(", ")}`)
  console.log("Pick page: /pick/ at the address that npm run dev printed (http://localhost:3000/pick/ unless it was started with another port)")
}

if (isMain(import.meta.url)) await main()
