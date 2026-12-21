// Synthetic hotel-chain booking data: one row per stay date x hotel x channel x room type.
// Deterministic (seeded) so the trial can be reproduced.
import { writeFileSync } from "node:fs";
let s = 20261221;
const rnd = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
const hotels = [
  ["Sapporo Odori", "Hokkaido", 1.0], ["Sendai Station", "Tohoku", 0.7], ["Tokyo Ginza", "Kanto", 2.2],
  ["Tokyo Shinjuku", "Kanto", 2.0], ["Yokohama Bay", "Kanto", 1.3], ["Kanazawa Castle", "Chubu", 0.9],
  ["Nagoya Sakae", "Chubu", 1.1], ["Kyoto Gion", "Kansai", 1.9], ["Osaka Umeda", "Kansai", 1.7],
  ["Kobe Harbor", "Kansai", 0.8], ["Hiroshima Peace", "Chugoku", 0.75], ["Fukuoka Hakata", "Kyushu", 1.2],
  ["Okinawa Naha", "Okinawa", 1.15],
];
const channels = [["Direct web", 0.30, 1.05], ["OTA", 0.38, 0.95], ["Corporate", 0.2, 0.9], ["Travel agency", 0.12, 1.0]];
const rooms = [["Standard", 0.55, 14000], ["Deluxe", 0.33, 22000], ["Suite", 0.12, 48000]];
const rows = ["date,hotel,region,channel,room_type,bookings,room_nights,revenue_jpy,cancellations"];
const start = new Date(Date.UTC(2026, 0, 1)), end = new Date(Date.UTC(2026, 11, 20));
for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
  const m = d.getUTCMonth(), wd = d.getUTCDay(), day = d.toISOString().slice(0, 10);
  const season = 1 + 0.25 * Math.sin(((m - 2) / 12) * 2 * Math.PI) + (m === 7 ? 0.3 : 0) + (m === 3 ? 0.15 : 0);
  const week = wd === 5 || wd === 6 ? 1.35 : wd === 0 ? 0.95 : 0.85;
  for (const [hotel, region, size] of hotels) {
    // story: Okinawa grows strongly through the year, Kyoto inbound surge in autumn, Sendai declines
    const t = (d - start) / (end - start);
    let trend = 1;
    if (hotel === "Okinawa Naha") trend = 0.8 + 0.7 * t;
    if (hotel === "Kyoto Gion" && (m === 9 || m === 10)) trend = 1.45;
    if (hotel === "Sendai Station") trend = 1.1 - 0.35 * t;
    if (hotel === "Tokyo Shinjuku" && m >= 9) trend = 1.2;
    for (const [channel, share, priceK] of channels) {
      // story: direct web grows (new booking site), OTA shrinks a little
      const chTrend = channel === "Direct web" ? 0.8 + 0.5 * t : channel === "OTA" ? 1.1 - 0.2 * t : 1;
      const corp = channel === "Corporate" ? (wd >= 1 && wd <= 4 ? 1.6 : 0.4) : 1;
      for (const [room, rshare, price] of rooms) {
        const mean = 9 * size * season * week * trend * share * chTrend * corp * rshare;
        const bookings = Math.max(0, Math.round(mean * (0.7 + 0.6 * rnd())));
        if (bookings === 0) continue;
        const nights = Math.round(bookings * (1.3 + rnd() * (room === "Suite" ? 1.8 : 1.0)));
        const rate = price * priceK * (wd === 5 || wd === 6 ? 1.2 : 1) * (0.9 + 0.2 * rnd());
        const revenue = Math.round(nights * rate / 100) * 100;
        const cancels = Math.round(bookings * (channel === "OTA" ? 0.12 : 0.05) * rnd() * 2);
        rows.push([day, hotel, region, channel, room, bookings, nights, revenue, cancels].join(","));
      }
    }
  }
}
writeFileSync(process.argv[2], rows.join("\n") + "\n");
console.log(rows.length - 1, "rows");
