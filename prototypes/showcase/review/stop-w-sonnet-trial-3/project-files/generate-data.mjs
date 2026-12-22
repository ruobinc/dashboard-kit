// Seeded test data with known stories: bike rides (daily, English) and farm shipments (monthly, Japanese).
import { writeFileSync } from "node:fs"
let s = 4242; const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648), nz = (a) => 1 + (rnd() - 0.5) * a
// 1. Bike rides, 9 weeks. Stories: three days of rain in the last week but one (rides fall to a third), a festival at the Harbor on the last weekend
// (Pier 4 and Lighthouse triple); Stadium lost a third; Campus stations are students' stations; Station Square is by far the largest.
const districts = { Center: { "Station Square": 11, "City Hall": 6, "Old Market": 5, Library: 3.2, Theater: 2.4, "Law Courts": 1.6 }, Harbor: { "Pier 4": 4.4, "Fish Market": 3.1, Lighthouse: 1.7, "Ferry Terminal": 3.8, Shipyard: 1.2 }, Campus: { "Main Gate": 4.6, "Science Park": 3, Dormitory: 2.7, "Sports Hall": 1.5 }, Hills: { Stadium: 3.4, "Rose Garden": 1.3, Observatory: 0.8, "Upper Village": 1, "Lake View": 1.9 } }
const riders = { Member: 0.5, Student: 0.2, "Day pass": 0.22, Tourist: 0.08 }, bikes = { Classic: 0.62, Electric: 0.38 }
const lean = { Campus: { Student: 3, Tourist: 0.3 }, Harbor: { Tourist: 2.6, "Day pass": 1.5 }, Center: { Member: 1.3 }, Hills: { "Day pass": 1.6 } }
let out = "date,district,station,rider_type,bike_type,rides,minutes,late_returns\n"
const end = Date.UTC(2026, 10, 29)
for (let d = 62; d >= 0; d--) { const day = new Date(end - d * 864e5), wd = day.getUTCDay(), wk = wd === 0 || wd === 6, recent = d < 28
  const rain = [9, 10, 11].includes(d) ? 0.34 : 1
  for (const [z, ds] of Object.entries(districts)) for (const [st, size] of Object.entries(ds)) for (const [r, rs] of Object.entries(riders)) for (const [b, bs] of Object.entries(bikes)) {
    let n = size * 46 * rs * bs * (lean[z]?.[r] ?? 1) * (wk ? (r === "Member" || r === "Student" ? 0.55 : 1.7) : 1) * rain * (z === "Hills" && b === "Electric" ? 2.2 : 1) * nz(0.3)
    if (recent) n *= st === "Stadium" ? 0.66 : st === "Science Park" ? 1.4 : 1.04
    if (d < 2 && (st === "Pier 4" || st === "Lighthouse")) n *= 3
    n = Math.round(n); if (!n) continue
    out += `${day.toISOString().slice(0, 10)},${z},${st},${r},${b},${n},${Math.round(n * (r === "Tourist" ? 41 : r === "Day pass" ? 28 : 13) * nz(0.2))},${Math.round(n * (st === "Lake View" ? 0.11 : 0.03) * nz(1))}\n` } }
writeFileSync("rides/rides.csv", out)
// 2. Farm shipments, 24 months to 2026-10. Stories: strawberries only in winter and spring; a typhoon in 2026-08 (island farms fall to 40%, no recovery until 10);
// 風の丘 doubled; 山田 loses a lot of weight in sorting; 青葉 is new since 2026-02.
const areas = { 平野: { 山田農園: 6, みどり農場: 5, 佐藤ファーム: 3.4, 青葉農園: 2 }, 高原: { 風の丘: 2.6, 星野牧場: 3.8, 白樺農場: 2.2, 雲海ファーム: 1.4 }, 島: { みなと農園: 3, 夕日農場: 2.1, 潮風ファーム: 1.6 }, 里山: { 竹林農園: 1.8, 清流ファーム: 2.4, 栗の木農場: 1.1 } }
const crop = { 葉物: 0.3, 根菜: 0.22, 果物: 0.2, いちご: 0.16, 花: 0.12 }, buyer = { スーパー: 0.52, 飲食店: 0.23, 直売所: 0.15, 通販: 0.1 }
const fav = { 平野: { 葉物: 1.6, いちご: 1.4 }, 高原: { 葉物: 1.5, 花: 2, いちご: 0.5 }, 島: { 果物: 3, 根菜: 0.4 }, 里山: { 根菜: 2.2, 果物: 0.6 } }
const season = { 葉物: [0.8, 0.8, 0.9, 1.1, 1.2, 1.1, 0.8, 0.7, 0.9, 1.2, 1.2, 1], 根菜: [1.2, 1.1, 1, 0.8, 0.7, 0.8, 0.8, 0.9, 1, 1.2, 1.3, 1.3], 果物: [0.7, 0.6, 0.6, 0.7, 0.8, 1, 1.4, 1.6, 1.5, 1.2, 1, 0.8], いちご: [2.2, 2.4, 2.4, 1.6, 0.7, 0, 0, 0, 0, 0, 0.6, 1.8], 花: [0.8, 0.9, 1.6, 1.1, 1.5, 0.9, 0.8, 1.1, 1.2, 0.8, 0.8, 1.2] }
out = "年月,地域,農園,品目,出荷先,出荷額,出荷量kg,規格外kg\n"
for (let m = 0; m < 24; m++) { const i = 10 + m, y = 2024 + Math.floor(i / 12), mo = i % 12, now = m >= 12
  for (const [a, fs] of Object.entries(areas)) for (const [f, size] of Object.entries(fs)) for (const [c, cs] of Object.entries(crop)) for (const [b, bs] of Object.entries(buyer)) {
    if (f === "青葉農園" && !(y === 2026 && mo >= 1)) continue
    let kg = size * 5200 * cs * bs * (fav[a][c] ?? 1) * season[c][mo] * (f === "星野牧場" && b === "飲食店" ? 2.2 : 1) * nz(0.16)
    if (now) kg *= f === "風の丘" ? 2 : f === "夕日農場" ? 0.85 : 1.03
    if (y === 2026 && a === "島" && mo >= 7) kg *= [0.4, 0.55, 0.8][mo - 7] ?? 1
    kg = Math.round(kg); if (!kg) continue
    out += `${y}-${String(mo + 1).padStart(2, "0")},${a},${f},${c},${b},${Math.round(kg * { 葉物: 310, 根菜: 190, 果物: 520, いちご: 1450, 花: 980 }[c] * (b === "通販" ? 1.25 : 1) * nz(0.1))},${kg},${Math.round(kg * (f === "山田農園" ? 0.16 : 0.06) * nz(0.6))}\n` } }
writeFileSync("farms/出荷.csv", out)
