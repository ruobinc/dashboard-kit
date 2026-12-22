import { writeFileSync } from "node:fs"
let s = 77; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
const n = (v, j) => Math.max(0, Math.round(v * (1 - j / 2 + rnd() * j)))
// Music: daily plays per artist, country, device. Stories: Nova Lane surges after a release, weekends higher, Brazil grows.
const G = ["Pop", "Hip-hop", "Electronic", "Rock", "Jazz", "Classical"], C = { US: 9, Japan: 7, Brazil: 5, Germany: 4, UK: 4, India: 6, Mexico: 3 }, D = { Phone: 6, Desktop: 2, Speaker: 2 }
const A = ["Nova Lane","Kite Season","The Harbors","Mira Sol","Paper Tigers","Juno Vale","Low Tide","Echo Park Trio","Saint Aurel","Blue Meridian","Oskar Lind","Velvet Arcade","Tomo Hayashi","Red Canyon","Luma","Quiet Engine","Delta Row","Ivy Marsh","Northbound","Sable","Cinder & Co","Hana Mori","Wild Atlas","Fable","Orchid Room","Glass Coast","Marlowe","Tin Roof","Halcyon","Zuri"]
let out = ["play_date,artist,genre,country,device,plays,listeners,minutes"]
for (let d = 0; d < 90; d++) { const t = new Date(Date.UTC(2026, 8, 21 + d)), w = [1.25, .9, .9, .95, 1, 1.2, 1.35][t.getUTCDay()]
  A.forEach((a, i) => { for (const [c, cw] of Object.entries(C)) for (const [v, vw] of Object.entries(D)) {
    const p = n(3200 / (i + 3) * cw * vw / 20 * w * (a === "Nova Lane" && d >= 70 ? 1.9 : 1) * (c === "Brazil" ? .7 + d / 120 : 1) * (v === "Speaker" ? .8 + d / 200 : 1), .5)
    if (p) out.push([t.toISOString().slice(0, 10), a, G[(i * 5 + (i >> 2)) % 6], c, v, p, Math.ceil(p * .62), Math.round(p * 3.1)].join()) } }) }
writeFileSync("music/streams.csv", out.join("\n") + "\n")
// Clinics: monthly, 24 months; avg_wait_min is an average (must not be summed).
const K = ["中央","北町","南口","東雲","西ヶ丘","港","緑が丘","桜台","青葉","松原","川辺","若葉","駅前","みなみ野"], DEP = { 内科: 9, 小児科: 6, 整形外科: 5, 皮膚科: 4, 眼科: 3 }, P = { 初診: 3, 再診: 7 }, AGE = { "0-14歳": 3, "15-39歳": 4, "40-64歳": 5, "65歳以上": 7 }
out = ["年月,クリニック,診療科,区分,年齢層,受診数,平均待ち時間分"]
for (let m = 0; m < 24; m++) { const y = 2024 + ((11 + m) / 12 | 0), mo = (11 + m) % 12 + 1
  K.forEach((k, i) => { for (const [de, dw] of Object.entries(DEP)) for (const [p, pw] of Object.entries(P)) for (const [a, aw] of Object.entries(AGE)) {
    const v = n(260 / (i + 4) * dw * pw * aw / 60 * (de === "皮膚科" && mo >= 6 && mo <= 8 ? 1.5 : 1) * (de === "小児科" && (mo === 12 || mo <= 2) ? 1.4 : 1) * (k === "駅前" ? .6 + m / 16 : 1), .3)
    if (v) out.push([`${y}-${String(mo).padStart(2, "0")}`, k, de, p, a, v, 12 + Math.round(rnd() * 20)].join()) } }) }
writeFileSync("clinic/受診数.csv", out.join("\n") + "\n")
