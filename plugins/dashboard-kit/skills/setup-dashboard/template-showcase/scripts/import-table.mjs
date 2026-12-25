#!/usr/bin/env node
// Makes data/showcase.csv from the user's own file: an Excel workbook, or a CSV from any program.
//
//   npm run import -- "<file>" [--sheet <name>] [--header <row>] [--year <year>] [--fiscal-start <month>]
//                     [--order mdy|dmy] [--fill <column>] [--scale "<column>=<factor>"] [--visible-only]
//
// The user's file is only read. What was done to the table is printed, because each step could make a total wrong
// without anybody seeing it: "Read" and "Left out" are for the user, "ASK" is a question that only the user can
// answer, and "Note" is something to tell them. Nothing is guessed: where the file does not say it, this script stops.

import { mkdirSync, writeFileSync } from "node:fs"
import { basename, dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"

import { spanOf } from "./date-grain.mjs"
import { dateOf, dayOrder, isDash, isGrandTotal, isTotal, monthOnly, numberOf, plain, quarterOf, scaleOf } from "./import-values.mjs"
import { isMain } from "./is-main.mjs"
import { letters, readFile } from "./read-workbook.mjs"

const OUT = join(fileURLToPath(new URL("..", import.meta.url)), "data/showcase.csv")
/** From this share of its filled cells on, a column is one of dates or of numbers; the rest is reported. */
const MOST = 0.8
/** This many columns named after periods are a table with time across the top. */
const ACROSS = 3
const HEADER_WITHIN = 40

const filled = (v) => v !== null && v !== undefined && v !== ""
const some = (list, n = 3) => `${list.slice(0, n).join(", ")}${list.length > n ? ", …" : ""}`
const rowsText = (indexes) => `row${indexes.length === 1 ? "" : "s"} ${some(indexes.map((i) => i + 1), 5)}`
const round = (n) => Math.round(n * 100) / 100

/** A question for the user, not a fault of the file. */
export class Ask extends Error {}

/** A month as its first day: the screen compares dates as texts. */
const whole = (date) => (/^\d{4}-\d{2}$/.test(date) ? `${date}-01` : date)

const isPeriod = (v) => filled(v) && (dateOf(v) !== null || monthOnly(v) !== null || quarterOf(v) !== null)
const isValue = (v) => typeof v === "number" || v instanceof Date || (typeof v === "string" && (dateOf(v, { order: "mdy" }) !== null || dateOf(v, { order: "dmy" }) !== null || numberOf(v) !== null))

/** The row with the column names: the first wide one whose cells are names, over a row that holds values. */
export function findHeader(rows) {
  const widths = rows.map((r) => r.filter(filled).length)
  const usual = [...widths].filter((w) => w > 1).sort((a, b) => a - b)
  const wide = Math.max(2, Math.ceil((usual[Math.floor(usual.length / 2)] ?? 2) * 0.6))
  for (let i = 0; i < Math.min(rows.length - 1, HEADER_WITHIN); i++) {
    if (widths[i] < wide) continue
    const cells = rows[i].filter(filled)
    const names = cells.filter((v) => !isValue(v) || isPeriod(v)).length
    const texts = cells.filter((v) => typeof v === "string" && !isValue(v)).length
    if (names < cells.length || texts === 0) continue
    if (rows.slice(i + 1, i + 4).some((r) => r.some(isValue))) return i
  }
  return -1
}

/** The names of the columns, from one row or from two when a heading spans several columns ("2025年" over "4月", "5月"). */
function columnNames(sheet, header) {
  const { rows, merges } = sheet
  const width = Math.max(...rows.slice(header).map((r) => r.length))
  const spans = (i) => merges.filter((m) => m.top <= i && m.bottom >= i && m.right > m.left && filled(rows[m.top]?.[m.left]))
  // The heading that spans stands above the row that was found, or is that row itself.
  const next = rows[header + 1] ?? []
  const own = spans(header)
  const second = own.length > 0 && next.some(filled) && next.filter(filled).every((v) => !isValue(v) || isPeriod(v))
  const last = second ? header + 1 : header
  const above = second ? own : header > 0 ? spans(header - 1).filter((m) => !(m.left === 0 && m.right >= width - 1) && rows[header - 1].filter(filled).length > 1) : []
  const text = (v) => (v instanceof Date ? dateOf(v) : plain(v))
  const seen = new Map()
  const names = Array.from({ length: width }, (_, c) => {
    const parent = above.find((m) => m.left <= c && m.right >= c)
    // Beside "2025年" over "1Q", "2Q", a name such as "店舗" stands in the upper row only, often merged downwards.
    const tall = merges.find((m) => m.left <= c && m.right >= c && m.top < last && m.bottom >= last)
    const child = filled(rows[last][c]) ? rows[last][c] : tall ? rows[tall.top]?.[tall.left] : !second && !parent && above.length > 0 ? rows[header - 1][c] : null
    const parts = [parent && rows[parent.top][parent.left], filled(child) ? child : second && !parent ? rows[header][c] : null].filter(filled).map(text)
    const name = parts.join(" ")
    if (name === "") return ""
    const times = (seen.get(name) ?? 0) + 1
    seen.set(name, times)
    return times > 1 ? `${name} ${times}` : name
  })
  return { names, first: last + 1 }
}

/** Fills the cells under a merged cell, which Excel leaves empty; `fill`: columns whose gaps repeat the value above. */
function filledDown(sheet, names, first, fill) {
  const body = sheet.rows.map((r) => [...r])
  let cells = 0
  for (const m of sheet.merges) {
    if (m.bottom < first || m.bottom === m.top) continue
    const value = body[m.top]?.[m.left]
    if (!filled(value) || m.top < first) continue
    for (let r = m.top + 1; r <= m.bottom && r < body.length; r++) {
      body[r][m.left] = value
      cells++
    }
  }
  for (const name of fill) {
    const c = names.indexOf(name)
    if (c < 0) throw new Error(`--fill: there is no column "${name}"; the columns are ${names.filter(Boolean).join(", ")}`)
    for (let r = first + 1; r < body.length; r++)
      if (!filled(body[r][c]) && body[r].some(filled) && !body[r].some((v) => isTotal(v))) {
        body[r][c] = body[r - 1][c] ?? null
        cells++
      }
  }
  return { body, cells }
}

/** The first month of the first year of month columns without one; the years go on from there. */
function withYears(names, columns, before, options) {
  const asked = options.year
  const months = columns.map((c) => monthOnly(names[c]))
  const quarters = columns.map((c) => (months[c] ? null : quarterOf(names[c])))
  // The title of the table often names the year: "2025年度 売上", "FY2025 Sales".
  const title = before.map(plain).join(" ")
  const found = [...new Set([...title.matchAll(/(?<!\d)(20\d{2})(?!\d)/g)].map((m) => Number(m[1])))]
  const year = asked ?? (found.length === 1 ? found[0] : undefined)
  if (year === undefined) throw new Ask(`the columns ${some(columns.map((c) => names[c]))} have no year. Ask the user which year the first of them is in, and run again with --year <year>`)
  if (quarters.some(Boolean)) {
    const start = options.fiscalStart
    if (!start) throw new Ask(`the columns ${some(columns.map((c) => names[c]))} are quarters. Ask the user in which month the year begins (April and January are common), and run again with --fiscal-start <month>`)
    return { dates: columns.map((_, i) => dateOf(`FY${year}Q${quarters[i].quarter}`, { fiscalStart: start })), year, from: asked ? null : title }
  }
  let now = year
  return { dates: months.map((m, i) => (i > 0 && m <= months[i - 1] && now++, `${now}-${String(m).padStart(2, "0")}`)), year, from: asked ? null : title }
}

/**
 * One sheet as a plain table: `columns` (names) and `rows` (texts, dates as 2026-12-31, numbers bare), with what was
 * done on the way. Null when the sheet holds no table with dates and numbers.
 */
export function toTable(sheet, options = {}) {
  const report = { read: [], left: [], notes: [], asks: [] }
  const header = options.header !== undefined ? options.header - 1 : findHeader(sheet.rows)
  if (header < 0 || header >= sheet.rows.length) return null
  const { names, first } = columnNames(sheet, header)
  const { body, cells } = filledDown(sheet, names, first, options.fill ?? [])
  const where = (c) => names[c] || `column ${letters(c)}`

  // Rows that are no data: empty ones, notes, and sums of other rows.
  const hidden = new Set(sheet.hiddenRows)
  const width = names.filter(Boolean).length
  // A column without a name counts too, but not a remark to the right of the table.
  const lastNamed = names.findLastIndex((n) => n !== "")
  const kept = []
  const [sums, texts, unseen, repeated] = [[], [], [], []]
  for (let r = first; r < body.length; r++) {
    const row = body[r]
    const count = row.filter(filled).length
    if (count === 0) continue
    if (options.visibleOnly && hidden.has(r)) unseen.push(r)
    // A sum is named in a cell that is no number, and leaves other names of its row empty or repeats the word.
    else if (row.some((v, c) => c <= lastNamed && isTotal(v))) sums.push(r)
    else if (width > 2 && count === 1) texts.push(r)
    else if (row.filter(filled).length > 2 && names.every((n, c) => !n || !filled(row[c]) || (typeof row[c] === "string" && plain(row[c]) === n))) repeated.push(r)
    else kept.push(r)
  }
  if (kept.length === 0) return null

  const used = names.map((_, c) => c).filter((c) => kept.some((r) => filled(body[r][c])))
  const nameless = used.filter((c) => names[c] === "")
  for (const c of nameless) names[c] = `column ${letters(c)}`

  // Columns named after periods: time runs across the top, and one row per item and period is needed.
  const periods = used.filter((c) => isPeriod(names[c]))
  const across = periods.length >= ACROSS
  const totalColumns = across ? used.filter((c) => isTotal(names[c]) || /(?:合計|小計|total)$/i.test(names[c])) : []
  const cellsOf = (c) => kept.map((r) => body[r][c] ?? null).filter(filled)

  // What every column holds.
  const kinds = new Map()
  const orders = new Map()
  const bad = []
  for (const c of used) {
    const values = cellsOf(c).filter((v) => !isDash(v))
    const { used: slashed, order } = dayOrder(values)
    const by = options.order ?? order ?? undefined
    const asDate = values.filter((v) => dateOf(v, { order: by ?? "mdy", fiscalStart: options.fiscalStart ?? 1 }) !== null).length
    const dated = values.length > 0 && asDate >= MOST * values.length && (values.some((v) => typeof v !== "string" || !/^\d{8}$/.test(plain(v))) || /日|date|day/i.test(names[c]))
    const asNumber = values.filter((v) => numberOf(v) !== null).length
    // "00123" is a code, not an amount.
    const code = values.some((v) => typeof v === "string" && /^0\d+$/.test(plain(v)))
    if (dated && !periods.includes(c)) {
      if (slashed && !by) report.asks.push(`"${names[c]}" holds dates like ${plain(values.find((v) => typeof v === "string"))}. Ask the user whether the month or the day comes first, and run again with --order mdy or --order dmy`)
      if (!options.fiscalStart && values.some((v) => typeof v === "string" && quarterOf(v)?.fiscal)) report.asks.push(`"${names[c]}" holds quarters of a business year. Ask the user in which month it begins (April is common in Japan), and run again with --fiscal-start <month>`)
      if (!options.fiscalStart && values.some((v) => typeof v === "string" && quarterOf(v) && !quarterOf(v).fiscal)) report.notes.push(`"${names[c]}" holds quarters, read as calendar quarters (Q1 is January to March); if the year begins in another month, run again with --fiscal-start <month>`)
      kinds.set(c, "date")
      orders.set(c, by)
    } else kinds.set(c, asNumber >= MOST * values.length && values.length > 0 && !code ? "number" : "text")
  }
  // "20250401" as a number is a date where the column says so.
  for (const c of used)
    if (kinds.get(c) === "number" && /日付|年月日|date|日$/i.test(names[c])) {
      const values = cellsOf(c)
      if (values.every((v) => dateOf(String(v)) !== null)) kinds.set(c, "date")
    }

  const scales = new Map()
  for (const c of used) {
    if (kinds.get(c) !== "number" || periods.includes(c)) continue
    const given = options.scale?.get(names[c])
    const factor = given ?? scaleOf(names[c])
    if (factor !== 1) scales.set(c, factor)
  }
  for (const name of options.scale?.keys() ?? []) if (!names.includes(name) && !(across && name === "value")) throw new Error(`--scale: there is no column "${name}"; the columns are ${names.filter(Boolean).join(", ")}`)
  const before = [sheet.name, ...sheet.rows.slice(0, header).flat().filter((v) => typeof v === "string")]
  const said = before.map((v) => plain(v)).find((v) => /単位|\((?:in )?(?:thousands|millions)/i.test(v) && scaleOf(v) !== 1)
  let acrossScale = options.scale?.get("value") ?? 1
  if (said && across && !options.scale?.has("value")) acrossScale = scaleOf(said)
  else if (said && scales.size === 0 && !options.scale) report.asks.push(`the sheet says "${said}". Ask the user which columns that is true for, and run again with --scale "<column>=${scaleOf(said)}" for each (--scale "<column>=1" when for none)`)

  /** A cell as text for the CSV. What cannot be read is left empty and reported. */
  const text = (r, c, kind, factor = 1) => {
    const v = body[r][c]
    if (!filled(v)) return ""
    if (kind === "text") return v instanceof Date ? dateOf(v) : plain(v) === String(v).trim() ? plain(v) : String(v).normalize("NFKC").replace(/\s+/g, " ").trim()
    if (isDash(v)) return ""
    const read = kind === "date" ? dateOf(typeof v === "number" ? String(v) : v, { order: orders.get(c), fiscalStart: options.fiscalStart }) : numberOf(v)
    if (read === null) {
      bad.push({ r, c, v: v instanceof Date ? dateOf(v) : String(v) })
      return ""
    }
    if (kind === "date") return whole(read)
    return String(factor === 1 ? read : Number((read * factor).toPrecision(15)))
  }

  let columns
  let rows
  if (across) {
    const own = used.filter((c) => !periods.includes(c) && !totalColumns.includes(c))
    const items = own.filter((c) => kinds.get(c) !== "number")
    const dropped = own.filter((c) => kinds.get(c) === "number")
    const full = periods.map((c) => dateOf(names[c], { fiscalStart: options.fiscalStart }))
    let dates = full
    if (full.some((d) => d === null)) {
      if (full.some((d) => d !== null) || periods.some((c) => quarterOf(names[c])?.year)) throw new Ask(`the columns ${some(periods.filter((_, i) => full[i] === null).map((c) => names[c]))} do not say which months they are. Ask the user in which month the business year begins, and run again with --fiscal-start <month>`)
      const years = withYears(names, periods, before, options)
      dates = years.dates
      if (years.from !== null) report.notes.push(`the columns have no year; ${years.year} was read from "${years.from}", so ${names[periods[0]]} is ${dates[0]}. If that is wrong, run again with --year <year>`)
    }
    if (new Set(dates).size !== dates.length) throw new Error(`two columns stand for the same period (${some(dates.filter((d, i) => dates.indexOf(d) !== i))}); this table holds more than one measure side by side. Take one of them out, or save each as a table of its own`)
    if (items.length === 0) return null
    const value = options.scale?.has("value") || said ? acrossScale : 1
    const named = plain(sheet.name)
    columns = [...items.map((c) => names[c]), "date", "value"]
    rows = kept.flatMap((r) => {
      const place = items.map((c) => text(r, c, kinds.get(c)))
      return periods.map((c, i) => [...place, whole(dates[i]), text(r, c, "number", value)])
    }).filter((row) => row.at(-1) !== "")
    // Something that starts late or stops early makes what it belongs to look as if it grew or shrank.
    const gaps = kept.map((r) => ({ r, missing: periods.filter((c) => !filled(body[r][c]) || isDash(body[r][c])) })).filter(({ missing }) => missing.length > 0)
    if (gaps.length)
      report.notes.push(`${gaps.length} of ${kept.length} rows have no number in some periods: ${some(gaps.map(({ r, missing }) => `${items.map((c) => plain(body[r][c] ?? "")).filter(Boolean).join(" ")} (${missing.length} of ${periods.length}, ${names[missing[0]]} to ${names[missing.at(-1)]})`))}. What starts late or stops early changes the growth of what it belongs to: tell the user`)
    if (value !== 1) report.notes.push(`"value" was multiplied by ${value}${said ? `, because the sheet says "${said}"` : ""}`)
    report.read.push(`${periods.length} columns of periods (${names[periods[0]]} to ${names[periods.at(-1)]}) turned into rows: "date" and "value"${named ? ` ("value" is what the sheet "${named}" counts: name it so on the screen)` : ""}`)
    if (totalColumns.length) report.left.push(`the column${totalColumns.length > 1 ? "s" : ""} ${totalColumns.map((c) => `"${names[c]}"`).join(", ")}: sums of the others`)
    if (dropped.length) report.left.push(`the columns ${dropped.map((c) => `"${names[c]}"`).join(", ")}: numbers that belong to no period`)
    // Sales, units and cost under one another must not be added up.
    const mixed = items.find((c) => {
      const values = [...new Set(kept.map((r) => plain(body[r][c] ?? "")))]
      return values.length > 1 && values.length <= 12 && values.filter((v) => /売上|売り上げ|数量|個数|件数|利益|粗利|原価|費用|予算|実績|計画|客数|単価|率|^(sales|revenue|units?|quantity|profit|cost|budget|actual|plan|orders)$/i.test(v)).length >= Math.max(2, values.length / 2)
    })
    if (mixed !== undefined) report.asks.push(`"${names[mixed]}" seems to name different measures (${some([...new Set(kept.map((r) => plain(body[r][mixed] ?? "")))])}), which must not be added up. Ask the user which one the screen is about, and keep only its rows in data/showcase.csv`)
  } else {
    columns = used.map((c) => names[c])
    rows = kept.map((r) => used.map((c) => text(r, c, kinds.get(c), scales.get(c))))
    for (const [c, factor] of scales) report.notes.push(`"${names[c]}" was multiplied by ${factor}${options.scale?.has(names[c]) ? "" : ", because its name gives that unit"}`)
    if (![...kinds.values()].includes("date") || ![...kinds.values()].includes("number")) return null
  }

  // Sums that were taken out are a check on what is left.
  const numeric = across ? periods : used.filter((c) => kinds.get(c) === "number")
  const grand = sums.filter((r) => body[r].some(isGrandTotal))
  if (sums.length) report.left.push(`${rowsText(sums)}: sums of other rows (${some([...new Set(sums.flatMap((r) => body[r].filter(isTotal).slice(0, 1).map(plain)))])})`)
  if (grand.length > 0) {
    const r = grand.at(-1)
    const checked = numeric.filter((c) => numberOf(body[r][c]) !== null).map((c) => ({ c, stated: numberOf(body[r][c]), found: kept.reduce((n, k) => n + (numberOf(body[k][c]) ?? 0), 0) }))
    const off = checked.filter(({ stated, found }) => Math.abs(stated - found) > Math.max(1, Math.abs(stated) * 1e-6))
    // A rate or an average is no sum; at least one column has to agree for the row to be a sum at all.
    if (off.length === 0 && checked.length > 0) report.read.push(`the rows add up to the file's own total in row ${r + 1} (${some(checked.map(({ c, stated }) => `${names[c]} ${round(stated)}`))})`)
    else for (const { c, stated, found } of off) report.notes.push(`"${names[c]}": the rows add up to ${round(found)}, but the file's own total in row ${r + 1} is ${round(stated)}. Find out why before going on (hidden or missing rows, a sum of only a part, a rate)`)
  }

  if (texts.length) report.left.push(`${rowsText(texts)}: a single cell, read as a remark ("${some(texts.map((r) => plain(body[r].find(filled) instanceof Date ? dateOf(body[r].find(filled)) : body[r].find(filled))), 2)}")`)
  if (repeated.length) report.left.push(`${rowsText(repeated)}: the column names again`)
  if (unseen.length) report.left.push(`${unseen.length} hidden rows (--visible-only)`)
  const hiddenIn = kept.filter((r) => hidden.has(r))
  if (hiddenIn.length) report.notes.push(`${hiddenIn.length} of the ${kept.length} rows are hidden in Excel (a filter, perhaps) and are IN the data. To leave them out, run again with --visible-only`)
  const hiddenColumns = used.filter((c) => sheet.hiddenColumns.includes(c))
  if (hiddenColumns.length) report.notes.push(`hidden in Excel, but read: the column${hiddenColumns.length > 1 ? "s" : ""} ${hiddenColumns.map((c) => `"${where(c)}"`).join(", ")}`)
  if (cells) report.read.push(`${cells} cells filled in under merged cells${options.fill?.length ? " and in the --fill columns" : ""}`)
  if (nameless.length) report.notes.push(`${nameless.length === 1 ? "a column has" : `${nameless.length} columns have`} no name in the file: ${nameless.map((c) => `"${names[c]}"`).join(", ")}`)
  const inKept = new Set(kept)
  const errors = sheet.errors.filter((e) => inKept.has(e.row) && used.includes(e.column))
  if (errors.length) report.notes.push(`${errors.length} cell${errors.length > 1 ? "s hold" : " holds"} an error instead of a value and count as empty: ${some(errors.map((e) => `${letters(e.column)}${e.row + 1} (${e.text})`))}`)
  if (bad.length) report.notes.push(`${bad.length} cell${bad.length > 1 ? "s" : ""} could not be read and count as empty: ${some(bad.map((b) => `${letters(b.c)}${b.r + 1} "${b.v}"`))}. Tell the user`)
  for (const c of used) {
    if (totalColumns.includes(c) || (across && periods.includes(c)) || kinds.get(c) === "number") continue
    const empty = kept.filter((r) => !filled(body[r][c]))
    if (empty.length === 0) continue
    if (kinds.get(c) === "date") report.notes.push(`${empty.length} rows have no "${names[c]}" (${rowsText(empty)}); the screen leaves rows without a date out`)
    // One name at the top of each group and nothing under it, without a merged cell.
    else if (filled(body[kept[0]][c]) && empty.length >= kept.length * 0.3) report.asks.push(`"${names[c]}" is empty in ${empty.length} of ${kept.length} rows (${rowsText(empty)}). Ask the user whether an empty cell means the same as the one above it. If so, run again with --fill "${names[c]}"; if not, go on: they are rows without a name`)
    else report.notes.push(`"${names[c]}" is empty in ${empty.length} of ${kept.length} rows (${rowsText(empty)}); they are rows without a name`)
  }
  const day = across ? columns.length - 2 : columns.findIndex((_, i) => kinds.get(used[i]) === "date")
  const dates = rows.map((row) => row[day]).filter(Boolean).sort()
  report.read.push(`${rows.length} rows, ${dates.length ? spanOf(dates.map((d) => d.slice(0, 10))) : "no dates"}`)
  return { columns, rows, report, across, dates: new Set(dates).size }
}

const quote = (v) => (/[",\n\r]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v)
export const toCsv = ({ columns, rows }) => [columns, ...rows].map((r) => r.map(quote).join(",")).join("\n") + "\n"

/** The sheet the screen is about: a visible list of rows before a table with time across the top, the longest first. */
export function chooseSheet(sheets, options = {}) {
  if (options.sheet !== undefined) {
    const sheet = sheets.find((s) => s.name === options.sheet) ?? sheets.find((s) => plain(s.name) === plain(options.sheet))
    if (!sheet) throw new Error(`there is no sheet "${options.sheet}"; the sheets are ${sheets.map((s) => `"${s.name}"`).join(", ")}`)
    const table = toTable(sheet, options)
    if (!table) throw new Error(`the sheet "${sheet.name}" has no table with a date and a number. When its column names are not in the first rows, name their row with --header <row>`)
    return { sheet, table, others: [] }
  }
  const asks = []
  const tables = sheets.flatMap((sheet) => {
    try {
      const table = toTable(sheet, sheets.length > 1 ? { ...options, fill: [] , scale: undefined } : options)
      return table ? [{ sheet, table }] : []
    } catch (error) {
      if (!(error instanceof Ask)) {
        if (sheets.length === 1) throw error
        return []
      }
      asks.push({ sheet, error })
      return []
    }
  })
  tables.sort((a, b) => Number(a.sheet.hidden) - Number(b.sheet.hidden) || Number(a.table.across) - Number(b.table.across) || b.table.rows.length - a.table.rows.length)
  if (tables.length === 0) {
    if (asks.length > 0) throw new Ask(`${asks[0].sheet.name ? `in the sheet "${asks[0].sheet.name}", ` : ""}${asks[0].error.message}`)
    throw new Error("no sheet has a table with a column of dates and a column of numbers. When the column names are not in the first rows, name the sheet and their row with --sheet <name> --header <row>")
  }
  const [first, ...rest] = tables
  // Options that name columns are for the chosen sheet only.
  const table = sheets.length > 1 && (options.fill?.length || options.scale) ? toTable(first.sheet, options) : first.table
  return { sheet: first.sheet, table, others: [...rest.map((t) => t.sheet), ...asks.map((a) => a.sheet)] }
}

export async function importFile(path, options = {}) {
  const { sheets, encoding } = await readFile(path)
  const { sheet, table, others } = chooseSheet(sheets, options)
  const { read, left, notes, asks } = table.report
  const lines = [
    `Read: ${basename(path)}${sheet.name ? `, sheet "${sheet.name}"` : ""}${encoding && encoding !== "UTF-8" ? ` (${encoding})` : ""}: ${read.at(-1)}`,
    ...read.slice(0, -1).map((l) => `Read: ${l}`),
    ...left.map((l) => `Left out: ${l}`),
    ...(sheet.hidden ? [`Note: the sheet "${sheet.name}" is hidden in Excel.`] : []),
    ...(others.length ? [`Note: ${others.length === 1 ? "another sheet has" : "other sheets have"} a table too: ${others.map((s) => `"${s.name}"${s.hidden ? " (hidden)" : ""}`).join(", ")}. To read ${others.length === 1 ? "it" : "one of them"} instead: --sheet "<name>".`] : []),
    ...notes.map((l) => `Note: ${l}.`),
    ...asks.map((l) => `ASK: ${l}.`),
  ]
  return { table, lines }
}

const wholeNumber = (name, value, from, to) => {
  if (value === undefined) return undefined
  const n = Number(value)
  if (!Number.isInteger(n) || n < from || n > to) throw new Error(`--${name} is a whole number from ${from} to ${to}`)
  return n
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      sheet: { type: "string" }, header: { type: "string" }, year: { type: "string" }, "fiscal-start": { type: "string" }, order: { type: "string" },
      fill: { type: "string", multiple: true }, scale: { type: "string", multiple: true }, "visible-only": { type: "boolean", default: false },
    },
  })
  if (positionals.length !== 1) throw new Error('Usage: npm run import -- "<file.xlsx or file.csv>"')
  if (values.order !== undefined && !["mdy", "dmy"].includes(values.order)) throw new Error("--order is mdy (month first) or dmy (day first)")
  const scale = values.scale && new Map(values.scale.map((s) => {
    const cut = s.lastIndexOf("=")
    const factor = Number(s.slice(cut + 1))
    if (cut < 1 || !(factor > 0)) throw new Error('--scale is written "<column>=<factor>"')
    return [s.slice(0, cut), factor]
  }))
  const { table, lines } = await importFile(positionals[0], {
    sheet: values.sheet, header: wholeNumber("header", values.header, 1, 1e6), year: wholeNumber("year", values.year, 1900, 2199), fiscalStart: wholeNumber("fiscal-start", values["fiscal-start"], 1, 12),
    order: values.order, fill: values.fill, scale, visibleOnly: values["visible-only"],
  })
  mkdirSync(dirname(OUT), { recursive: true })
  writeFileSync(OUT, toCsv(table))
  console.log(lines.join("\n"))
  console.log(`Wrote data/showcase.csv: ${table.columns.join(", ")}`)
  console.log("Next: npm run profile -- data/showcase.csv")
}

if (isMain(import.meta.url))
  await main().catch((error) => {
    console.error(error instanceof Ask ? `ASK: ${error.message}.` : `Problem: ${error.message}.`)
    process.exit(1)
  })
