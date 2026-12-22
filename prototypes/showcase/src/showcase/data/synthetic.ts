// Seeded synthetic retail data for the showcase (dev server and `build:sample` only;
// the Tableau build never imports this file). Same output on every run.
//
// Grain: a few rows per store × day × hour, each with one product and one payment
// method. Each synthetic transaction holds one product, so transactions add up
// exactly across products.

export const SYNTHETIC_MARKER = "showcase-synthetic-data-v1"

/** The synthetic rows' columns, as a field map (logical name = column name). */
export const RETAIL_FIELDS = {
  date: "date",
  hour: "hour",
  store: "store",
  country: "country",
  region: "region",
  product: "product",
  payment: "payment",
  sales: "sales",
  transactions: "transactions",
  units: "units",
}

export const PRODUCTS = ["Coffee", "Bakery", "Sandwiches", "Salads", "Juices", "Snacks"] as const
export const PAYMENTS = ["Card", "Mobile", "Cash", "Gift card", "Voucher"] as const
export const REGIONS = ["Americas", "Europe", "Asia"] as const

const COUNTRIES: Record<(typeof REGIONS)[number], string[]> = {
  Americas: ["United States", "Canada", "Mexico", "Brazil"],
  Europe: ["United Kingdom", "Germany", "France", "Spain"],
  Asia: ["Japan", "Singapore", "India", "South Korea"],
}

const CITIES: Record<string, string[]> = {
  "United States": ["Seattle", "Austin", "Boston", "Denver", "Chicago", "Portland"],
  Canada: ["Toronto", "Vancouver", "Montreal", "Calgary"],
  Mexico: ["Monterrey", "Guadalajara", "Puebla"],
  Brazil: ["Curitiba", "Recife", "Campinas"],
  "United Kingdom": ["Leeds", "Bristol", "Glasgow", "Manchester"],
  Germany: ["Hamburg", "Leipzig", "Cologne", "Munich"],
  France: ["Lyon", "Nantes", "Lille", "Marseille"],
  Spain: ["Valencia", "Bilbao", "Seville"],
  Japan: ["Osaka", "Fukuoka", "Sapporo", "Nagoya", "Sendai", "Kobe"],
  Singapore: ["Tampines", "Jurong"],
  India: ["Pune", "Chennai", "Kochi"],
  "South Korea": ["Busan", "Incheon", "Daegu"],
}

const SUFFIXES = ["Central", "Station", "Harbor", "Market", "Park", "Square"]

/** Average price per unit by product. */
const PRICE = [4.6, 3.9, 8.4, 9.8, 5.2, 2.8]
/** Units per transaction by product. */
const UNITS = [1.4, 1.9, 1.1, 1.0, 1.2, 2.3]

/** Product mix by region (weights). */
const MIX: Record<(typeof REGIONS)[number], number[]> = {
  Americas: [34, 18, 20, 9, 8, 11],
  Europe: [30, 26, 16, 12, 7, 9],
  Asia: [26, 15, 14, 16, 17, 12],
}
/** Payment mix by region (weights). */
const PAY_MIX: Record<(typeof REGIONS)[number], number[]> = {
  Americas: [52, 24, 12, 7, 5],
  Europe: [44, 22, 22, 6, 6],
  Asia: [28, 46, 14, 7, 5],
}

const HOURS = Array.from({ length: 14 }, (_, i) => 8 + i) // 8:00–21:00
/** Traffic by hour: morning, lunch and evening peaks. */
const HOUR_CURVE = [0.9, 1.1, 0.8, 0.9, 1.6, 1.5, 0.9, 0.7, 0.7, 0.9, 1.2, 1.3, 0.9, 0.5]
/** Traffic by weekday, Sunday first. */
const WEEKDAY_CURVE = [1.25, 0.85, 0.88, 0.92, 0.98, 1.12, 1.35]

export const DAYS = 60
export const LAST_DAY = "2026-12-14"

function mulberry32(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick(random: () => number, weights: number[]) {
  const total = weights.reduce((a, b) => a + b, 0)
  let r = random() * total
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i]
    if (r < 0) return i
  }
  return weights.length - 1
}

export type Store = { name: string; country: string; region: string; size: number }

export function buildStores(random = mulberry32(7)): Store[] {
  const stores: Store[] = []
  for (const region of REGIONS) {
    for (const country of COUNTRIES[region]) {
      for (const city of CITIES[country]) {
        const suffix = SUFFIXES[Math.floor(random() * SUFFIXES.length)]
        stores.push({ name: `${city} ${suffix}`, country, region, size: 0.45 + random() ** 2 * 1.6 })
      }
    }
  }
  return stores
}

function dayString(offset: number) {
  const d = new Date(`${LAST_DAY}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() - offset)
  return d.toISOString().slice(0, 10)
}

/** Columns of the synthetic table (see showcaseCsvFields). */
export type SyntheticRecord = {
  date: string
  hour: string
  store: string
  country: string
  region: string
  product: string
  payment: string
  sales: string
  transactions: string
  units: string
}

/**
 * Daily growth by country, so the change between periods differs (a dumbbell view shows
 * it): most grow, two shrink. Average about +0.2% a day, as before.
 */
const COUNTRY_TREND: Record<string, number> = {
  "United States": 0.0022,
  Canada: 0.0012,
  Mexico: 0.0045,
  Brazil: 0.006,
  "United Kingdom": -0.0015,
  Germany: 0.0008,
  France: 0.0018,
  Spain: 0.0035,
  Japan: 0.0016,
  Singapore: 0.0052,
  India: 0.0058,
  "South Korea": -0.0025,
}

/**
 * Weather, for the strings layout's sample only (the others keep their rows): a front that keeps people
 * at home crosses the countries one after another, so they move alike some days apart.
 * Country → its front and the days until the front arrives.
 */
const FRONTS: Record<string, [front: number, days: number]> = {
  "United Kingdom": [0, 0],
  France: [0, 1],
  Germany: [0, 2],
  "South Korea": [0, 3],
  Japan: [0, 4],
  "United States": [1, 0],
  Canada: [1, 0],
}
function weather(country: string, day: number) {
  const front = FRONTS[country]
  if (!front) return 1
  const swell = (i: number, salt: number) => Math.sin(i * (0.7 + 0.16 * salt) + salt * 2.1) * Math.sin(i * 0.37 + salt) + 0.6 * Math.sin(i * (2.1 - 0.23 * salt) + salt * 5)
  return 1 + 0.24 * swell(day - front[1], front[0] + 1)
}

/** Rows per store × day × hour. */
const ROWS_PER_HOUR = 2

export function buildSyntheticRecords(seed = 20261214, withWeather = false): SyntheticRecord[] {
  const random = mulberry32(seed)
  const stores = buildStores()
  const records: SyntheticRecord[] = []
  for (let offset = DAYS - 1; offset >= 0; offset--) {
    const date = dayString(offset)
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay()
    for (const store of stores) {
      // Slow growth into the current period, so the KPI deltas are mostly positive.
      const trend = 1 + (DAYS - offset) * (COUNTRY_TREND[store.country] ?? 0.002)
      const region = store.region as (typeof REGIONS)[number]
      HOURS.forEach((hour, h) => {
        const expected = (withWeather ? weather(store.country, DAYS - offset) : 1) * 9 * store.size * HOUR_CURVE[h] * WEEKDAY_CURVE[weekday] * trend
        for (let k = 0; k < ROWS_PER_HOUR; k++) {
          const transactions = Math.max(1, Math.round((expected / ROWS_PER_HOUR) * (0.6 + random() * 0.8)))
          const product = pick(random, MIX[region])
          const payment = pick(random, PAY_MIX[region])
          const units = Math.max(transactions, Math.round(transactions * UNITS[product] * (0.85 + random() * 0.3)))
          const sales = Math.round(units * PRICE[product] * (0.9 + random() * 0.2) * 100) / 100
          records.push({
            date,
            hour: String(hour).padStart(2, "0"),
            store: store.name,
            country: store.country,
            region: store.region,
            product: PRODUCTS[product],
            payment: PAYMENTS[payment],
            sales: String(sales),
            transactions: String(transactions),
            units: String(units),
          })
        }
      })
    }
  }
  return records
}
