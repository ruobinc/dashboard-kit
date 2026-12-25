// What a cell of a business table means: a date, a number or a text. Pure functions for import-table.mjs.
// A value that can be read in two ways is never guessed: it comes back as `null` with the reason in `ask`.

const pad = (n) => String(n).padStart(2, "0")
/** Full-width digits and signs as plain ones, one kind of space. */
export const plain = (v) => String(v).normalize("NFKC").replace(/\s+/g, " ").trim()

const ERAS = { 令和: 2018, R: 2018, 平成: 1988, H: 1988, 昭和: 1925, S: 1925 }
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]
const monthNumber = (name) => MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1
const real = (y, m, d) => {
  const at = new Date(Date.UTC(y, m - 1, d))
  return y >= 1900 && y < 2200 && at.getUTCMonth() === m - 1 && at.getUTCDate() === d ? `${y}-${pad(m)}-${pad(d)}` : null
}
const month = (y, m) => (y >= 1900 && y < 2200 && m >= 1 && m <= 12 ? `${y}-${pad(m)}` : null)
/** The Monday of an ISO week. */
const isoWeek = (y, w) => {
  const jan4 = Date.UTC(y, 0, 4)
  const at = new Date(jan4 + ((w - 1) * 7 - ((new Date(jan4).getUTCDay() + 6) % 7)) * 86400000)
  return w >= 1 && w <= 53 ? at.toISOString().slice(0, 10) : null
}

const TIME = String.raw`(?:[ T]+(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?`
const DAY_NAME = String.raw`(?: ?\(?(?:[月火水木金土日](?:曜日?)?|(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*)\)?)?`
const YMD = new RegExp(String.raw`^(\d{4})[-/.年] ?(\d{1,2})[-/.月] ?(\d{1,2})日?${DAY_NAME}${TIME}$`, "i")
const ERA = /^(令和|平成|昭和|R|H|S) ?(\d{1,2}|元)[./年-] ?(\d{1,2})(?:[./月-] ?(\d{1,2})日?|月)$/
const FISCAL = /年度|^FY|\bFY/i

/**
 * A cell as "YYYY-MM-DD", "YYYY-MM-DD HH:MM" or "YYYY-MM"; a quarter as its first month. `null` when it is no date.
 * `order`: how "4/5/2026" is meant ("mdy" or "dmy"). `fiscalStart`: the first month of the business year, for "2025年度 Q1".
 */
export function dateOf(value, { order, fiscalStart } = {}) {
  if (value === null || typeof value === "boolean" || typeof value === "number") return null
  if (value instanceof Date) {
    const text = value.toISOString()
    return text.slice(11, 16) === "00:00" ? text.slice(0, 10) : `${text.slice(0, 10)} ${text.slice(11, 16)}`
  }
  const v = plain(value)
  let m
  if ((m = v.match(YMD))) {
    const day = real(Number(m[1]), Number(m[2]), Number(m[3]))
    return day && m[4] !== undefined ? `${day} ${pad(m[4])}:${m[5]}` : day
  }
  if ((m = v.match(/^(\d{4})(\d{2})(\d{2})$/))) return real(Number(m[1]), Number(m[2]), Number(m[3]))
  if ((m = v.match(/^(\d{4})(?:[-/.]|年) ?(\d{1,2})月?(?:分|度)?$/))) return month(Number(m[1]), Number(m[2]))
  if ((m = v.match(ERA))) {
    const y = ERAS[m[1]] + (m[2] === "元" ? 1 : Number(m[2]))
    return m[4] ? real(y, Number(m[3]), Number(m[4])) : month(y, Number(m[3]))
  }
  if ((m = v.match(/^([a-z]{3,9})\.?[ -]+(\d{4})$/i)) && monthNumber(m[1])) return month(Number(m[2]), monthNumber(m[1]))
  if ((m = v.match(/^([a-z]{3,9})\.? (\d{1,2}),? (\d{4})$/i)) && monthNumber(m[1])) return real(Number(m[3]), monthNumber(m[1]), Number(m[2]))
  if ((m = v.match(/^(\d{1,2})[ -]([a-z]{3,9})\.?[ -](\d{4})$/i)) && monthNumber(m[2])) return real(Number(m[3]), monthNumber(m[2]), Number(m[1]))
  if ((m = v.match(new RegExp(String.raw`^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})${TIME}$`)))) {
    const [a, b, y] = [Number(m[1]), Number(m[2]), Number(m[3])]
    const day = order === "mdy" ? real(y, a, b) : order === "dmy" ? real(y, b, a) : null
    return day && m[4] !== undefined ? `${day} ${pad(m[4])}:${m[5]}` : day
  }
  if ((m = v.match(/^(\d{4})[- ]?W(\d{1,2})$/i))) return isoWeek(Number(m[1]), Number(m[2]))
  const q = quarterOf(v)
  if (q?.year) {
    if (FISCAL.test(v) && !fiscalStart) return null
    const from = (q.fiscal ? fiscalStart : 1) - 1 + (q.quarter - 1) * 3
    return month(q.year + Math.floor(from / 12), (from % 12) + 1)
  }
  return null
}

/** "2025Q1", "2025年度 第1四半期", "Q1 FY2025", "1Q": the quarter, the year when it is there, and whether it is a business year's. */
export function quarterOf(value) {
  const v = plain(value)
  const quarter = v.match(/Q ?([1-4])(?!\d)|(?<!\d)([1-4]) ?Q|第? ?([1-4]) ?四半期/i)
  if (!quarter) return null
  const rest = v.replace(quarter[0], " ").replace(/年度|年|FY|[-/'()]/gi, " ").trim()
  if (!/^(\d{4})?$/.test(rest)) return null
  return { quarter: Number(quarter[1] ?? quarter[2] ?? quarter[3]), year: rest ? Number(rest) : null, fiscal: FISCAL.test(v) }
}

/** A month without its year, as columns of a table often have it: "4月", "Apr". */
export function monthOnly(value) {
  if (value === null || value instanceof Date || typeof value !== "string") return null
  const v = plain(value)
  const m = v.match(/^(\d{1,2})月(?:分|度)?$/)
  if (m) return Number(m[1]) >= 1 && Number(m[1]) <= 12 ? Number(m[1]) : null
  return /^(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sept?(ember)?|oct(ober)?|nov(ember)?|dec(ember)?)\.?$/i.test(v) ? monthNumber(v) : null
}

/** Whether "4/5/2026" in these cells is month first or day first; null when no cell tells. */
export function dayOrder(values) {
  const pairs = values.flatMap((v) => (typeof v === "string" ? [plain(v).match(/^(\d{1,2})[/.-](\d{1,2})[/.-]\d{4}/)] : [])).filter(Boolean)
  if (pairs.length === 0) return { used: false, order: null }
  const [first, second] = [pairs.some((m) => Number(m[1]) > 12), pairs.some((m) => Number(m[2]) > 12)]
  return { used: true, order: first === second ? null : first ? "dmy" : "mdy" }
}

const SCALES = { 千: 1e3, 万: 1e4, 百万: 1e6, 億: 1e8 }
const DASH = /^[-‐‑–—―ー*]+$|^n\/?a$|^null$|^なし$/i

/** Whether a cell says "nothing here" in words. */
export const isDash = (v) => typeof v === "string" && DASH.test(plain(v))

/** A cell as a number: "1,200円", "¥1,200", "▲300", "(300)", "12.5%", "3万". `null` when it is none. */
export function numberOf(value) {
  if (typeof value === "number") return value
  if (typeof value !== "string") return null
  let v = plain(value).replace(/^\+/, "")
  let sign = 1
  const negative = v.match(/^(?:[▲△−-] ?(.+)|\((.+)\))$/)
  if (negative) {
    sign = -1
    v = (negative[1] ?? negative[2]).trim()
  }
  v = v.replace(/^(?:[¥\\$€£]|JPY|USD|EUR) ?/i, "").replace(/^[−-]/, () => ((sign = -sign), "")).replace(/ ?(?:円|JPY|USD|EUR|€)$/i, "")
  const percent = /%$/.test(v)
  if (percent) v = v.slice(0, -1).trim()
  const unit = v.match(/(百万|千|万|億)$/)?.[1]
  if (unit) v = v.slice(0, -unit.length).trim()
  if (!/^(\d{1,3}(,\d{3})+|\d+)(\.\d+)?$|^\.\d+$|^\d+(\.\d+)?e[+-]?\d+$/i.test(v)) return null
  const n = Number(v.replaceAll(",", ""))
  const exact = (x) => Number(x.toPrecision(15))
  return exact(sign * (percent ? n / 100 : unit ? n * SCALES[unit] : n))
}

/** "売上（千円）", "Sales (thousands)": what the numbers of this column have to be multiplied by. */
export function scaleOf(text) {
  const v = plain(text)
  const m = v.match(/(百万|千|万|億) ?円/) ?? v.match(/[(（[] ?(百万|千|万|億) ?[)）\]]/)
  if (m) return SCALES[m[1]]
  if (/[(\[][^)\]]*\b(thousands?|'000s?|000s)\b/i.test(v)) return 1e3
  if (/[(\[][^)\]]*\b(millions?|mn)\b/i.test(v)) return 1e6
  return 1
}

const TOTAL = /^(?:総?合計|総計|小計|中計|計|累計|平均|(?:grand |sub-? ?)?totals?|average|sum)$/i
const TOTAL_END = /^.+(?: |の)(?:総?合計|総計|小計|計|集計|平均|(?:grand |sub-? ?)?totals?|average)$|^.+(?:合計|小計|総計)$/i
/** Whether a cell names a sum of other rows or columns: "合計", "東日本 計", "East Total". */
export const isTotal = (v) => typeof v === "string" && (TOTAL.test(plain(v).replace(/ /g, "")) || TOTAL.test(plain(v)) || TOTAL_END.test(plain(v)))
export const isGrandTotal = (v) => typeof v === "string" && /^(?:総?合計|総計|(?:grand )?totals?)$/i.test(plain(v).replace(/^(\S) (\S)$/, "$1$2"))
