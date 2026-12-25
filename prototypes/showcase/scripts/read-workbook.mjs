// Reads an Excel workbook or a delimited text file into sheets of plain cells, for import-table.mjs.
//
// read-excel-file gives the values (dates as Date objects). It says nothing about merged cells, hidden rows and
// error values, and each of those can make a total silently wrong, so they are read here from the sheet's own XML.

import { readFileSync } from "node:fs"
import { extname } from "node:path"

import { strFromU8, unzipSync } from "fflate"
import readWorkbook from "read-excel-file/node"

import { parseGrid } from "../src/lib/data/csv.ts"

/**
 * @typedef {string | number | boolean | Date | null} Cell
 * @typedef {{ name: string, hidden: boolean, rows: Cell[][], merges: { top: number, left: number, bottom: number, right: number }[],
 *   hiddenRows: number[], hiddenColumns: number[], errors: { row: number, column: number, text: string }[] }} Sheet
 */

const attribute = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]
const unescape = (text) =>
  text.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&apos;", "'").replaceAll("&amp;", "&")

/** "AB12" → { row: 11, column: 27 }, both from 0. */
export function place(ref) {
  const [, letters, digits] = ref.match(/^\$?([A-Z]+)\$?(\d+)$/)
  return { row: Number(digits) - 1, column: [...letters].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1 }
}

/** 0 → "A", 27 → "AB". */
export function letters(column) {
  let out = ""
  for (let n = column + 1; n > 0; n = Math.floor((n - 1) / 26)) out = String.fromCharCode(65 + ((n - 1) % 26)) + out
  return out
}

/** What the sheet's XML says beside the values. */
export function sheetFacts(xml) {
  const merges = [...xml.matchAll(/<(?:\w+:)?mergeCell\s[^>]*?ref="([^":]+):([^"]+)"/g)].map(([, a, b]) => {
    const [from, to] = [place(a), place(b)]
    return { top: from.row, left: from.column, bottom: to.row, right: to.column }
  })
  const isHidden = (tag) => ["1", "true"].includes(attribute(tag, "hidden"))
  const hiddenRows = [...xml.matchAll(/<(?:\w+:)?row\s[^>]*>/g)].filter(([tag]) => isHidden(tag)).map(([tag]) => Number(attribute(tag, "r")) - 1)
  const hiddenColumns = [...xml.matchAll(/<(?:\w+:)?col\s[^>]*>/g)].filter(([tag]) => isHidden(tag)).flatMap(([tag]) => {
    const [min, max] = [Number(attribute(tag, "min")), Number(attribute(tag, "max"))]
    // "All columns to the right" is written as one range up to the last column of Excel.
    return Array.from({ length: Math.min(max, min + 200) - min + 1 }, (_, i) => min - 1 + i)
  })
  const errors = []
  for (const [, tag, body] of xml.matchAll(/<(?:\w+:)?c(\s[^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)) {
    const ref = attribute(tag, "r")
    if (!ref || body === undefined) continue
    const value = body.match(/<(?:\w+:)?v[^>]*>([\s\S]*?)<\//)?.[1] ?? ""
    if (attribute(tag, "t") === "e") errors.push({ ...place(ref), text: unescape(value) || "an error" })
    // A formula that the program which wrote the file never worked out.
    else if (/<(?:\w+:)?f[\s>/]/.test(body) && value === "" && attribute(tag, "t") !== "str") errors.push({ ...place(ref), text: "a formula without a result" })
  }
  return { merges, hiddenRows, hiddenColumns, errors }
}

async function readXlsx(bytes) {
  // Old .xls files and files with a password are both this container, not a zip archive.
  if (bytes.subarray(0, 4).toString("hex") === "d0cf11e0") throw new Error("this is an old Excel file (.xls) or has a password. Open it in Excel, take the password off, and save it as .xlsx")
  if (bytes.subarray(0, 2).toString() !== "PK") throw new Error("this is no .xlsx file, whatever its name says. Open it in Excel and save it as .xlsx")
  const files = unzipSync(bytes, { filter: (f) => /^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|worksheets\/[^/]+\.xml)$/.test(f.name) })
  const text = (name) => (files[name] ? strFromU8(files[name]) : "")
  const targets = new Map([...text("xl/_rels/workbook.xml.rels").matchAll(/<Relationship\s[^>]*>/g)].map(([tag]) => [attribute(tag, "Id"), attribute(tag, "Target")]))
  const known = new Map([...text("xl/workbook.xml").matchAll(/<(?:\w+:)?sheet\s[^>]*>/g)].map(([tag]) => {
    const target = targets.get(tag.match(/\s\w+:id="([^"]*)"/)?.[1]) ?? ""
    return [unescape(attribute(tag, "name") ?? ""), { hidden: /hidden/i.test(attribute(tag, "state") ?? ""), xml: text(target.startsWith("/") ? target.slice(1) : `xl/${target}`) }]
  }))
  return (await readWorkbook(bytes)).map(({ sheet: name, data: rows }) => {
    const { hidden = false, xml = "" } = known.get(name) ?? {}
    if (rows.length > 0 && xml === "") throw new Error(`the sheet "${name}" could not be checked for merged and hidden cells. Save the file again in Excel as .xlsx`)
    return { name, hidden, rows, ...sheetFacts(xml) }
  })
}

/** Text of a file from any program: UTF-8, UTF-16 with a mark, or the Shift_JIS that Excel writes in Japan. */
export function decodeText(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return { text: new TextDecoder("utf-16le").decode(bytes), encoding: "UTF-16" }
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return { text: new TextDecoder("utf-16be").decode(bytes), encoding: "UTF-16" }
  try {
    return { text: new TextDecoder("utf-8", { fatal: true }).decode(bytes), encoding: "UTF-8" }
  } catch {
    // Not UTF-8: Shift_JIS, unless it has bytes that Shift_JIS does not know either.
  }
  try {
    return { text: new TextDecoder("shift_jis", { fatal: true }).decode(bytes), encoding: "Shift_JIS" }
  } catch {
    throw new Error("the text is neither UTF-8 nor Shift_JIS. Save the file as CSV UTF-8")
  }
}

/** Comma, tab or semicolon: whichever the first lines hold most evenly. */
function delimiterOf(text) {
  const lines = text.split(/\r\n|\r|\n/).filter((l) => l.trim() !== "").slice(0, 20)
  const width = (d) => {
    const counts = lines.map((l) => parseGrid(l, d)[0]?.length ?? 1).sort((a, b) => a - b)
    return counts[Math.floor(counts.length / 2)] ?? 1
  }
  return [",", "\t", ";"].reduce((best, d) => (width(d) > width(best) ? d : best))
}

/** @returns {Promise<{ sheets: Sheet[], encoding: string | null }>} */
export async function readFile(path) {
  const bytes = readFileSync(path)
  const kind = extname(path).toLowerCase()
  if (/^\.(xls[xmb]?|ods|numbers)$/.test(kind) || bytes.subarray(0, 2).toString() === "PK") {
    if (/^\.(xlsb|ods|numbers)$/.test(kind)) throw new Error(`${kind} files cannot be read. Save it as .xlsx or CSV`)
    return { sheets: await readXlsx(bytes), encoding: null }
  }
  const { text, encoding } = decodeText(bytes)
  const rows = parseGrid(text.replace(/^\uFEFF/, ""), delimiterOf(text)).map((r) => r.map((v) => (v.trim() === "" ? null : v.trim())))
  return { sheets: [{ name: "", hidden: false, rows, merges: [], hiddenRows: [], hiddenColumns: [], errors: [] }], encoding }
}
