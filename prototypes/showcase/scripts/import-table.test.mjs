import assert from "node:assert/strict"
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"

import { strToU8, zipSync } from "fflate"

import { Ask, importFile, toTable } from "./import-table.mjs"
import { dateOf, isTotal, numberOf, quarterOf, scaleOf } from "./import-values.mjs"
import { letters } from "./read-workbook.mjs"

const dir = mkdtempSync(join(tmpdir(), "import-"))
const sheet = (rows, more = {}) => ({ name: "Sheet1", hidden: false, rows, merges: [], hiddenRows: [], hiddenColumns: [], errors: [], ...more })
const day = (text) => new Date(`${text}T00:00:00Z`)
const notes = (t) => t.report.notes.join("\n")
const asks = (t) => t.report.asks.join("\n")
const column = (t, name) => t.rows.map((r) => r[t.columns.indexOf(name)])

/** A workbook as Excel writes it, in small: `sheets` are { name, state, rows, extra }; a string "=ERR" is an error cell. */
function workbook(sheets) {
  const escape = (v) => String(v).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  const cell = (v, r, c) => {
    const ref = `${letters(c)}${r + 1}`
    if (v === null) return ""
    if (v === "=ERR") return `<c r="${ref}" t="e"><f>1/0</f><v>#DIV/0!</v></c>`
    if (v instanceof Date) return `<c r="${ref}" s="1"><v>${v.getTime() / 86400000 + 25569}</v></c>`
    return typeof v === "number" ? `<c r="${ref}"><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"><is><t>${escape(v)}</t></is></c>`
  }
  const main = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"'
  const rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
  const files = {
    "[Content_Types].xml": `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/></Types>`,
    "_rels/.rels": `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<workbook ${main} xmlns:r="${rel}"><sheets>${sheets.map((s, i) => `<sheet name="${escape(s.name)}" sheetId="${i + 1}"${s.state ? ` state="${s.state}"` : ""} r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${rel}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId99" Type="${rel}/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": `<styleSheet ${main}><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14" applyNumberFormat="1"/></cellXfs></styleSheet>`,
  }
  sheets.forEach((s, i) => {
    const rows = s.rows.map((r, n) => `<row r="${n + 1}"${s.hiddenRows?.includes(n) ? ' hidden="1"' : ""}>${r.map((v, c) => cell(v, n, c)).join("")}</row>`).join("")
    files[`xl/worksheets/sheet${i + 1}.xml`] = `<worksheet ${main}>${s.cols ?? ""}<sheetData>${rows}</sheetData>${s.merges ? `<mergeCells>${s.merges.map((m) => `<mergeCell ref="${m}"/>`).join("")}</mergeCells>` : ""}</worksheet>`
  })
  return zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])))
}
const save = (name, bytes) => {
  const path = join(dir, name)
  writeFileSync(path, bytes)
  return path
}

test("dates as people write them; what can be read in two ways is no date", () => {
  for (const [from, to] of [["2024/1/5", "2024-01-05"], ["2024年1月5日(金)", "2024-01-05"], ["2024.01.05", "2024-01-05"], ["20240105", "2024-01-05"], ["２０２４／１／５", "2024-01-05"], ["令和7年4月1日", "2025-04-01"], ["R7.4.1", "2025-04-01"], ["令和元年5月1日", "2019-05-01"],
    ["2025年4月", "2025-04"], ["2025/4", "2025-04"], ["Apr 2025", "2025-04"], ["5 Jan 2024", "2024-01-05"], ["Jan 5, 2024", "2024-01-05"], ["2024/1/5 9:03", "2024-01-05 09:03"], ["2024-01-05T09:03:00Z", "2024-01-05 09:03"], ["2025-W01", "2024-12-30"], ["2025Q2", "2025-04"], ["2025年 第3四半期", "2025-07"], ["Q4 2025", "2025-10"]])
    assert.equal(dateOf(from), to, from)
  for (const v of ["2024/13/1", "2024/2/30", "4/5/2026", "2025年度 Q1", "FY2025 Q1", "合計", "1200", 20240105, true, null, "Q1"]) assert.equal(dateOf(v), null, String(v))
  assert.equal(dateOf("4/5/2026", { order: "dmy" }), "2026-05-04")
  assert.equal(dateOf("2025年度 第4四半期", { fiscalStart: 4 }), "2026-01")
  assert.deepEqual(quarterOf("1Q"), { quarter: 1, year: null, fiscal: false })
})

test("numbers with currency, commas, units and Japanese minus signs", () => {
  for (const [from, to] of [["1,200円", 1200], ["¥1,200", 1200], ["￥１，２００", 1200], ["▲300", -300], ["△1,000", -1000], ["(300)", -300], ["-¥5", -5], ["−5.5", -5.5], ["12.5%", 0.125], ["3万", 30000], ["1.1億円", 110000000], ["$1,234.50", 1234.5]]) assert.equal(numberOf(from), to, from)
  for (const v of ["1,20", "3個", "A12", "", "-", "1.234,56", "2024/1/5"]) assert.equal(numberOf(v), null, v)
  assert.deepEqual(["売上（千円）", "売上(百万円)", "Sales ($ thousands)", "売上"].map(scaleOf), [1e3, 1e6, 1e3, 1])
})

test("names of sums, and names that only look like one", () => {
  for (const v of ["合計", "合 計", "小計", "東日本 計", "東京合計", "Grand Total", "East Total", "総計"]) assert.ok(isTotal(v), v)
  for (const v of ["計測器", "Total Wine", "会計", "時計", "設計", "合計額の内訳"]) assert.ok(!isTotal(v), v)
})

test("a title above, a total below and subtotals between are not data, and the total is checked", () => {
  const rows = [["2025年度 売上明細", null, null], [null, null, null], ["日付", "地域", "売上"], ["2025/4/1", "東", "1,000円"], ["2025/4/2", "東", "2,000円"], [null, "東 計", 3000], ["2025/4/3", "西", 500], ["合計", null, 3500], ["※速報値", null, null]]
  const t = toTable(sheet(rows))
  assert.deepEqual(t.rows, [["2025-04-01", "東", "1000"], ["2025-04-02", "東", "2000"], ["2025-04-03", "西", "500"]])
  assert.match(t.report.read.join("\n"), /add up to the file's own total in row 8/)
  assert.match(t.report.left.join("\n"), /rows 6, 8: sums[\s\S]*row 9: a single cell/)
  rows[7] = ["合計", null, 9999]
  assert.match(notes(toTable(sheet(rows))), /the rows add up to 3500, but the file's own total in row 8 is 9999/)
})

test("merged cells are filled; gaps without a merge are asked about, not filled", () => {
  const rows = [["地域", "日付", "売上"], ["東", day("2025-04-01"), 1], [null, day("2025-04-02"), 2], ["西", day("2025-04-01"), 3], [null, day("2025-04-02"), 4]]
  const merged = toTable(sheet(rows, { merges: [{ top: 1, bottom: 2, left: 0, right: 0 }, { top: 3, bottom: 4, left: 0, right: 0 }] }))
  assert.deepEqual(column(merged, "地域"), ["東", "東", "西", "西"])
  assert.equal(asks(merged), "")
  const open = toTable(sheet(rows))
  assert.deepEqual(column(open, "地域"), ["東", "", "西", ""])
  assert.match(asks(open), /--fill "地域"/)
  assert.deepEqual(column(toTable(sheet(rows), { fill: ["地域"] }), "地域"), ["東", "東", "西", "西"])
})

test("months across the top become rows; the year is read from the title or asked for", () => {
  const rows = [["商品", "10月", "11月", "12月", "1月", "合計"], ["机", 1, 2, 3, 4, 10], ["椅子", 5, null, 7, 8, 20], ["合計", 6, 2, 10, 12, 30]]
  assert.throws(() => toTable(sheet(rows)), (e) => e instanceof Ask && /--year/.test(e.message))
  const t = toTable(sheet(rows), { year: 2024 })
  assert.deepEqual(t.columns, ["商品", "date", "value"])
  assert.deepEqual(t.rows.slice(0, 4).map((r) => r[1]), ["2024-10-01", "2024-11-01", "2024-12-01", "2025-01-01"])
  assert.equal(t.rows.length, 7)
  assert.match(t.report.left.join(), /"合計"/)
  const titled = toTable(sheet([["2025年度 売上（単位：千円）", null, null, null, null, null], ...rows]))
  assert.deepEqual(titled.rows[0], ["机", "2025-10-01", "1000"])
  assert.match(notes(titled), /2025 was read from/)
})

test("a heading over several months gives them their year", () => {
  const rows = [["商品", "2024年", null, "2025年", null], [null, "11月", "12月", "1月", "2月"], ["机", 1, 2, 3, 4], ["椅子", 5, 6, 7, 8]]
  const t = toTable(sheet(rows, { merges: [{ top: 0, bottom: 0, left: 1, right: 2 }, { top: 0, bottom: 0, left: 3, right: 4 }, { top: 0, bottom: 1, left: 0, right: 0 }] }))
  assert.deepEqual(t.columns, ["商品", "date", "value"])
  assert.deepEqual(t.rows.slice(0, 4), [["机", "2024-11-01", "1"], ["机", "2024-12-01", "2"], ["机", "2025-01-01", "3"], ["机", "2025-02-01", "4"]])
})

test("names merged down beside a heading in two rows are kept, and so the subtotals under them are seen", () => {
  const rows = [
    ["地域", "店舗", "2024年", null, null, "2025年", null, null, "合計"],
    [null, null, "1Q", "2Q", "3Q", "1Q", "2Q", "3Q", null],
    ["東京", "渋谷", 1, 2, 3, 4, 5, 6, 21],
    [null, "池袋", 1, 1, 1, 1, 1, 1, 6],
    ["東京 計", null, 2, 3, 4, 5, 6, 7, 27],
    ["総合計", null, 2, 3, 4, 5, 6, 7, 27],
  ]
  const across = [{ top: 0, bottom: 0, left: 2, right: 4 }, { top: 0, bottom: 0, left: 5, right: 7 }]
  const down = [0, 1, 8].map((c) => ({ top: 0, bottom: 1, left: c, right: c }))
  const region = { top: 2, bottom: 3, left: 0, right: 0 }
  for (const merges of [[...across, ...down, region], [...across, region]]) {
    const t = toTable(sheet(rows, { merges }))
    assert.deepEqual(t.columns, ["地域", "店舗", "date", "value"])
    assert.equal(t.rows.length, 12)
    assert.equal(column(t, "value").reduce((n, v) => n + Number(v), 0), 27)
    assert.match(t.report.read.join("\n"), /add up to the file's own total/)
    assert.match(t.report.left.join("\n"), /東京 計/)
  }
  const late = toTable(sheet(rows.map((r, i) => (i === 3 ? [null, "池袋", null, "－", 1, 1, 1, 1, 4] : i > 3 ? [...r.slice(0, 1), null, 1, 2, ...r.slice(4)] : r)), { merges: [...across, ...down, region] }))
  assert.match(notes(late), /1 of 2 rows have no number in some periods: 東京 池袋 \(2 of 6, 2024年 1Q to 2024年 2Q\)/)
  // Subtotals are found in a column without a name too.
  const bare = toTable(sheet([[null, "店舗", "2025年1月", "2025年2月", "2025年3月"], ["東京", "渋谷", 1, 2, 3], ["東京", "池袋", 1, 1, 1], ["東京 計", null, 2, 3, 4]]))
  assert.equal(bare.rows.length, 6)
})

test("quarters: calendar ones are read, business years are asked about", () => {
  const rows = (names) => [["Branch", ...names], ["A", 1, 2, 3, 4], ["B", 1, 2, 3, 4]]
  assert.deepEqual(toTable(sheet(rows(["2025Q1", "2025Q2", "2025Q3", "2025Q4"]))).rows[3], ["A", "2025-10-01", "4"])
  const fiscal = rows(["2025年度Q1", "2025年度Q2", "2025年度Q3", "2025年度Q4"])
  assert.throws(() => toTable(sheet(fiscal)), (e) => e instanceof Ask && /--fiscal-start/.test(e.message))
  assert.deepEqual(toTable(sheet(fiscal), { fiscalStart: 4 }).rows[3], ["A", "2026-01-01", "4"])
})

test("measures under one another and month-or-day-first dates are asked about", () => {
  const t = toTable(sheet([["項目", "2025/4", "2025/5", "2025/6"], ["売上", 1, 2, 3], ["利益", 1, 1, 1]]))
  assert.match(asks(t), /different measures/)
  assert.match(asks(toTable(sheet([["date", "sales"], ["4/5/2026", 1], ["4/6/2026", 2]]))), /--order mdy/)
  assert.equal(toTable(sheet([["date", "sales"], ["4/5/2026", 1], ["4/16/2026", 2]])).rows[0][0], "2026-04-05")
})

test("units in a name are worked in; a unit for the whole sheet is asked about", () => {
  const rows = [["日付", "商品", "売上（千円）"], ["2025/4/1", "机", 12], ["2025/4/2", "椅子", 3.4]]
  const t = toTable(sheet(rows))
  assert.deepEqual(column(t, t.columns[2]), ["12000", "3400"])
  assert.match(notes(t), /multiplied by 1000/)
  const said = toTable(sheet([["単位：千円", null, null], ["日付", "商品", "売上"], ["2025/4/1", "机", 12], ["2025/4/2", "椅子", 3]]))
  assert.match(asks(said), /--scale/)
  assert.deepEqual(column(said, "売上"), ["12", "3"])
})

test("codes keep their zeros, and what cannot be read is reported", () => {
  const rows = [["日付", "店番", "売上"], ...Array.from({ length: 10 }, (_, i) => [`2025/4/${i + 1}`, `00${i}`, i === 3 ? "確認中" : i])]
  const t = toTable(sheet(rows))
  assert.equal(column(t, "店番")[1], "001")
  assert.equal(column(t, "売上")[3], "")
  assert.match(notes(t), /1 cell could not be read and count as empty: C5 "確認中"/)
})

test("a workbook: the list of rows is chosen, hidden rows and errors are named, merged cells are filled", async () => {
  const list = [["受注日", "地域", "売上"], [day("2025-04-01"), "東", 10], [day("2025-04-02"), null, 20], [day("2025-04-03"), "西", "=ERR"], [day("2025-04-04"), "西 & 南", 40]]
  const path = save("book.xlsx", workbook([
    { name: "表紙", rows: [["売上報告"]] },
    { name: "月別", rows: [["地域", "2025年4月", "2025年5月", "2025年6月"], ["東", 1, 2, 3], ["西", 1, 2, 3]] },
    { name: "明細", rows: list, merges: ["B2:B3"], hiddenRows: [4] },
    { name: "旧", state: "hidden", rows: [list[0], ...Array.from({ length: 30 }, () => list[1])] },
  ]))
  const { table, lines } = await importFile(path)
  const said = lines.join("\n")
  assert.deepEqual(table.rows, [["2025-04-01", "東", "10"], ["2025-04-02", "東", "20"], ["2025-04-03", "西", ""], ["2025-04-04", "西 & 南", "40"]])
  assert.match(said, /sheet "明細"/)
  assert.match(said, /other sheets have a table too: "月別", "旧" \(hidden\)/)
  assert.match(said, /1 of the 4 rows are hidden/)
  assert.match(said, /C4 \(#DIV\/0!\)/)
  assert.equal((await importFile(path, { visibleOnly: true })).table.rows.length, 3)
  assert.equal((await importFile(path, { sheet: "月別" })).table.rows.length, 6)
  await assert.rejects(importFile(path, { sheet: "なし" }), /the sheets are "表紙"/)
})

test("text files: Shift_JIS, UTF-16 and tabs, and a plain file stays as it is", async () => {
  const sjis = Buffer.from([0x93, 0xfa, 0x95, 0x74, 0x2c, 0x94, 0x84, 0x8f, 0xe3, 0x0d, 0x0a, ...Buffer.from('2024/1/5,"1,200"\r\n2024/1/6,900\r\n')])
  const { table, lines } = await importFile(save("s.csv", sjis))
  assert.deepEqual([table.columns, ...table.rows], [["日付", "売上"], ["2024-01-05", "1200"], ["2024-01-06", "900"]])
  assert.match(lines[0], /Shift_JIS/)
  const tabs = await importFile(save("t.csv", Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from("date\tshop, name\tsales\n2024-01-05\tA\t1\n", "utf16le")])))
  assert.deepEqual(tabs.table.columns, ["date", "shop, name", "sales"])
  const plainRows = 'date,shop,sales\n2024-01-05,"A, B",1.50\n2024-01-06,007,2\n'
  assert.deepEqual((await importFile(save("p.csv", plainRows))).table.rows, [["2024-01-05", "A, B", "1.5"], ["2024-01-06", "007", "2"]])
  await assert.rejects(importFile(save("old.xls", Buffer.from("d0cf11e0a1b11ae1", "hex"))), /save it as \.xlsx/)
  await assert.rejects(importFile(save("none.csv", "a,b\nx,y\n")), /no sheet|no table|dates/)
})
