// Seeded test data with known stories: parcels (daily, English) and library loans (monthly, Japanese).
import { writeFileSync } from "node:fs"
let s = 77; const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648), nz = (a) => 1 + (rnd() - 0.5) * a
// 1. Parcels. Stories: Leeds +45%, Porto −30%, Express grows everywhere; Nordics mostly business, Iberia mostly home.
const zones = { "UK & Ireland": ["London", "Leeds", "Bristol", "Glasgow", "Dublin", "Belfast"], Iberia: ["Madrid", "Barcelona", "Porto", "Lisbon", "Seville"], Nordics: ["Oslo", "Stockholm", "Malmo", "Helsinki", "Aarhus"], Benelux: ["Antwerp", "Rotterdam", "Utrecht", "Ghent"] }
const size = { London: 9, Madrid: 7.5, Barcelona: 6, Rotterdam: 6.2, Stockholm: 5, Antwerp: 4.4, Lisbon: 3.8, Leeds: 3.4, Dublin: 3.6, Oslo: 3.1, Porto: 3, Glasgow: 2.6, Utrecht: 2.4, Helsinki: 2.7, Bristol: 2.1, Seville: 1.8, Malmo: 1.5, Ghent: 1.3, Aarhus: 1.1, Belfast: 0.9 }
const svc = { Standard: 0.6, Express: 0.25, "Same day": 0.1, Freight: 0.05 }, cust = { Home: 0.6, Business: 0.3, Locker: 0.1 }
const mix = { Nordics: { Home: 0.5, Business: 2 }, Iberia: { Home: 1.3, Business: 0.4 } }
let out = "ship_date,zone,depot,service,customer_type,parcels,late_parcels,weight_kg\n"
const end = Date.UTC(2026, 10, 30)
for (let d = 69; d >= 0; d--) { const day = new Date(end - d * 864e5), wd = day.getUTCDay(), recent = d < 28
  for (const [z, ds] of Object.entries(zones)) for (const dep of ds) for (const [v, vs] of Object.entries(svc)) for (const [c, cs] of Object.entries(cust)) {
    let n = size[dep] * 120 * vs * cs * (mix[z]?.[c] ?? 1) * (wd === 0 ? 0.35 : wd === 6 ? 0.6 : 1) * nz(0.3)
    if (recent) n *= (dep === "Leeds" ? 1.45 : dep === "Porto" ? 0.7 : 1.02) * (v === "Express" ? 1.18 : 1)
    n = Math.round(n); if (!n) continue
    out += `${day.toISOString().slice(0, 10)},${z},${dep},${v},${c},${n},${Math.round(n * (dep === "Porto" ? 0.09 : 0.04) * nz(1))},${Math.round(n * (v === "Freight" ? 48 : 3.2) * nz(0.2))}\n` } }
writeFileSync("parcels/parcels.csv", out)
// 2. Library loans. Stories: 港南 branch opened in 2025-12 (nothing in the year before); children's books carry 北区; 中央 is huge.
const wards = { 中央区: [["中央", 9], ["京橋", 3], ["月島", 2.4]], 北区: [["赤羽", 3.2], ["王子", 2.7], ["滝野川", 1.6], ["田端", 1.2]], 港区: [["三田", 2.8], ["麻布", 2.1], ["赤坂", 1.7], ["港南", 1.4]], 江東区: [["深川", 3.4], ["豊洲", 3], ["東陽", 2.2], ["亀戸", 1.5]] }
const genre = { 文学: 0.3, 児童書: 0.24, 実用: 0.18, 社会: 0.12, 自然科学: 0.09, 芸術: 0.07 }, age = { "12歳以下": 0.22, "13〜22歳": 0.13, "23〜64歳": 0.4, "65歳以上": 0.25 }
out = "年月,区,図書館,分類,年代,貸出冊数,利用者数\n"
for (let m = 0; m < 24; m++) { const y = 2024 + Math.floor((11 + m) / 12), mo = ((11 + m) % 12) + 1, now = m >= 12
  for (const [w, ls] of Object.entries(wards)) for (const [l, z] of ls) for (const [g, gs] of Object.entries(genre)) for (const [a, as] of Object.entries(age)) {
    if (l === "港南" && !now) continue
    let n = z * 900 * gs * as * (g === "児童書" ? (a === "12歳以下" ? 3 : 0.45) : a === "12歳以下" ? 0.4 : 1) * (w === "北区" && g === "児童書" ? 2.1 : 1) * (mo === 8 ? 1.25 : mo === 2 ? 0.88 : 1) * nz(0.16)
    if (now) n *= l === "豊洲" ? 1.32 : l === "京橋" ? 0.82 : 1.01
    n = Math.round(n); if (!n) continue
    out += `${y}-${String(mo).padStart(2, "0")},${w},${l},${g},${a},${n},${Math.max(1, Math.round((n / 3.1) * nz(0.2)))}\n` } }
writeFileSync("library/貸出.csv", out)
