#!/usr/bin/env node
// Takes the review screenshots of the showcase with Playwright.
//
//   npm run shots -- --out review/stop-a-recipe [--url http://localhost:3000] [--look <name>] [--layout <name>]
//
// Start `npm run dev` first. Writes, at deviceScaleFactor 1:
//   <view>-1440.png            every view in the recipe, 1440 × 900, en (<view>-ja-1440.png in ja);
//                              the timeline layout has one, view-1 (the race at the end of the period)
//   <first view>-1280x720.png  the narrow band at its minimum size, en and ja
//   <view>-ja-1920.png         the wide band, ja, the first two views
//   filtered-1440.png          the second filter tab and the last series unchecked, en (filtered-ja-1440.png in ja)
//   hover-<view>-1440.png      the hover detail on a mark of each view, en (hover-<view>-ja-1440.png in ja)
//   morph-frames-1440.png      every switch at a quarter, half and three quarters of the look's
//                              motion length (looks.ts), e.g. 213, 425 and 638 ms of 850 (needs page.clock)
//                              (the particles layout: its scenes; also phone-<n>-ja.png, every scene on a phone held
//                              sideways, and phone-upright-ja.png; the faceoff layout: its breakdowns, then two
//                              changes of opponent; the same phone images)
//                              (the guess layout: filtered-*.png is a half-drawn guess and waiting-view-* the scene
//                              before drawing; the magnets layout: ratio-magnet-1440.png, a ratio KPI's magnet alone;
//                              the layouts in plays.ts: filtered-*.png is what their own button does, the zipper
//                              pulled back by a third)
//   play-frames-1440.png       timeline layout instead of morph frames: the race played from the start of the
//                              period, nine frames 500 ms apart (needs page.clock)
// Views come from the switcher's buttons, so the script fits any recipe. When the recipe has buttons to switch layouts,
// the other layouts get the same images, each in a folder of its own (<out>/<layout>/).

import { spawnSync } from "node:child_process"
import { mkdirSync } from "node:fs"
import { createRequire } from "node:module"
import { join, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { parseArgs } from "node:util"

import { drawGuess } from "./draw-guess.mjs"

// Playwright is not a dependency of the project: it is resolved like require()
// does (local node_modules, then NODE_PATH), so a machine-wide install works.
const { chromium } = createRequire(import.meta.url)("playwright")

const { values } = parseArgs({
  options: {
    out: { type: "string" },
    url: { type: "string", default: "http://localhost:3000" },
    // Shows another look than the recipe's (dev only), to compare looks on the same data.
    look: { type: "string" },
    // Shows another layout than the recipe's (dev only).
    layout: { type: "string" },
  },
})
if (!values.out) {
  console.error("Usage: npm run shots -- --out <folder> [--url <dev server>]")
  process.exit(1)
}
const out = resolve(values.out)
mkdirSync(out, { recursive: true })
const base = values.url

const load = (p) => import(pathToFileURL(resolve(import.meta.dirname, "..", p)).href)
const { recipe } = await load("src/showcase/recipe.ts")
const layout = values.layout ?? recipe.layout ?? "stage"
/** The dev-only overrides this run asked for, added to every page's query. */
const overrides = { ...(values.look && { look: values.look }), ...(values.layout && { layout: values.layout }) }

/** Something is drawn: marks, the particles' canvas or the face-off's halves. */
const READY = "svg rect[data-key], canvas[data-dots], svg[data-faceoff], svg[data-splitmap], canvas[data-drop], canvas[data-magnets], svg[data-guess], canvas[data-zipper], canvas[data-cards], canvas[data-strings], canvas[data-balloons], canvas[data-droplets], canvas[data-knockout], canvas[data-balance], canvas[data-water], canvas[data-jackbox], canvas[data-hops], canvas[data-flow], canvas[data-trail], canvas[data-coil], canvas[data-dice], canvas[data-town], canvas[data-curtain], canvas[data-cloth]"
/** The layouts that play with one thing (plays.ts): each moves by itself when it opens. */
const PLAYED = ["zipper", "cards", "strings", "balloons", "droplets", "knockout", "balance", "water", "jackbox", "hops", "flow", "trail", "coil", "dice", "town", "curtain", "cloth"]
/** The layouts that also fit a phone. */
const fitsPhone = ["particles", "faceoff", "deck", "mosaic", "splitmap", "drop", "magnets", "guess", ...PLAYED].includes(layout)

/** Until a view switch has ended and its names are back: the deck goes the longer way. */
/** What the drop and the magnets layout add to the look's time in the morph frames: the bodies move for about two seconds. */
const DROP_FALL_MS = 1200

/** Weight and pull take their own time to come to rest. */
const played = PLAYED.includes(layout)
const bodies = layout === "drop" || layout === "magnets"

const guess = layout === "guess"

const SETTLE = played ? 5000 : layout === "magnets" ? 3000 : bodies ? 6000 : layout === "deck" ? 1900 : 1300

const browser = await chromium.launch()

async function open(width, height, params = {}) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
  const query = new URLSearchParams({ ...params, ...overrides }).toString()
  await page.goto(`${base}/${query ? `?${query}` : ""}`)
  await page.waitForSelector(READY)
  await page.waitForTimeout(layout === "trail" ? 14500 : bodies ? 6000 : played ? 5000 : fitsPhone ? 1800 : 300)
  return page
}

async function switcher(page) {
  // The view switcher is the toggle group in the footer (the timeline layout has no views:
  // its footer holds the scrubber, so it counts as one view that is never clicked).
  if (layout === "timeline") return { count: async () => 1, nth: () => ({ click: async () => {} }) }
  // The face-off's breakdown switch stands in the header (at the bottom on an upright phone).
  if (layout === "faceoff") return page.locator('[role="group"] button[aria-pressed]:visible')
  // The buttons that swap the layout stand there, too: they are no scenes.
  return page.locator("footer [role='group']:not([data-layout-switch]) button[aria-pressed]")
}

const saved = []
async function shot(page, name) {
  await page.mouse.move(0, 0)
  await page.screenshot({ path: join(out, name) })
  saved.push(name)
}

// Every view at 1440, in both languages; hover on each.
for (const locale of ["en", "ja"]) {
  const suffix = locale === "en" ? "" : `-${locale}`
  const page = await open(1440, 900, { locale })
  const buttons = await switcher(page)
  const count = await buttons.count()
  for (let i = 0; i < count; i++) {
    await buttons.nth(i).click()
    await page.waitForTimeout(SETTLE)
    const name = `view-${i + 1}`
    // The guess: every scene waiting, then answered.
    if (guess) {
      await shot(page, `waiting-${name}${suffix}-1440.png`)
      await drawGuess(page)
    }
    await shot(page, `${name}${suffix}-1440.png`)
    // Hover the largest mark inside the plot.
    const box = await page.$$eval("svg rect[data-key], svg rect[data-row], svg circle[data-key]", (rects) => {
      let best = null
      for (const r of rects) {
        const b = r.getBoundingClientRect()
        if (!best || b.width * b.height > best.width * best.height) best = { x: b.x, y: b.y, width: b.width, height: b.height }
      }
      return best
    })
    if (layout === "particles" || bodies || guess || played) {
      // Hover a dot or a ball: the canvas has no marks to find, so try points across the plot until details show.
      const { width, height } = page.viewportSize()
      // (The guess: a day of the answered half, where both lines are.)
      find: for (const y of [0.55, 0.4, 0.75, 0.8, 0.65, 0.45]) for (const x of guess ? [0.8] : [0.5, 0.25, 0.75, 0.4, 0.45, 0.55]) {
        await page.mouse.move(width * x, height * y)
        await page.waitForTimeout(80)
        if (await page.locator('g[role="presentation"]').count()) break find
      }
      await page.screenshot({ path: join(out, `hover-${name}${suffix}-1440.png`) })
      saved.push(`hover-${name}${suffix}-1440.png`)
    } else if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await page.waitForTimeout(150)
      await page.screenshot({ path: join(out, `hover-${name}${suffix}-1440.png`) })
      saved.push(`hover-${name}${suffix}-1440.png`)
    }
  }
  await page.close()
}

// The magnets: the property nobody placed yet that the recipe chose (a ratio KPI), alone.
if (layout === "magnets") {
  const page = await open(1440, 900, { locale: "en" })
  const ratio = page.locator('[data-magnet^="kpi:"]').last()
  if (await ratio.count()) {
    for (const on of await page.locator('[data-magnet][aria-pressed="true"]').all()) await on.press("Enter")
    await ratio.press("Enter")
    await page.waitForTimeout(SETTLE)
    await shot(page, "ratio-magnet-1440.png")
  }
  await page.close()
}

// Narrow band at 1280 × 720, en and ja.
for (const locale of ["en", "ja"]) {
  const page = await open(1280, 720, { locale })
  await shot(page, `view-1-${locale}-1280x720.png`)
  await page.close()
}

// Wide band at 1920 × 1080, ja, first two views.
{
  const page = await open(1920, 1080, { locale: "ja" })
  const buttons = await switcher(page)
  for (let i = 0; i < Math.min(2, await buttons.count()); i++) {
    await buttons.nth(i).click()
    await page.waitForTimeout(SETTLE)
    await shot(page, `view-${i + 1}-ja-1920.png`)
  }
  await page.close()
}

// Particles, the face-off, the deck, the mosaic, the split map, the drop, the magnets and the guess layout also fit a phone: every scene held sideways, the first one upright.
if (fitsPhone) {
  const page = await open(844, 390, { locale: "ja" })
  const buttons = await switcher(page)
  for (let i = 0; i < (await buttons.count()); i++) {
    await buttons.nth(i).click()
    await page.waitForTimeout(SETTLE)
    if (guess && i > 0) await drawGuess(page)
    await shot(page, `phone-${i + 1}-ja.png`)
  }
  await page.close()
  const upright = await open(390, 844, { locale: "ja" })
  if (guess) await drawGuess(upright)
  await shot(upright, "phone-upright-ja.png")
  await upright.close()
}

// Linked filtering: second filter tab, last series unchecked, in both languages.
// (Particles, the mosaic, the split map, the drop and the magnets layout have no tabs or checkboxes: a series is lit instead. The guess has neither: a line half drawn. Those in plays.ts have neither. The face-off has neither: it meets the next opponent.)
for (const locale of ["en", "ja"]) {
  const page = await open(1440, 900, { locale })
  const tabs = page.locator("header button")
  // The split map: a lit group shows best among the circles of the last level.
  if (layout === "splitmap") {
    await (await switcher(page)).last().click()
    await page.waitForTimeout(SETTLE)
  }
  if (guess) await drawGuess(page, { settle: 0, share: 0.6 })
  // The zipper stands open: pulled back by a third, it shows an earlier day.
  else if (layout === "zipper") {
    const tape = page.locator("canvas[data-zipper]")
    const steps = Math.round(Number(await tape.getAttribute("aria-valuemax")) / 3)
    for (let i = 0; i < steps; i++) await tape.press("ArrowLeft")
  }
  // What the layout's own button does.
  else if (played) await page.locator("footer button:not([aria-pressed])").first().click()
  else if (layout === "faceoff") await page.keyboard.press("ArrowRight")
  else if ((await tabs.count()) > 1) await tabs.nth(layout === "particles" ? 0 : layout === "mosaic" ? 2 : layout === "splitmap" || bodies ? 0 : 1).click()
  const boxes = page.locator('[role="checkbox"]')
  const n = await boxes.count()
  if (n > 1) await boxes.nth(n - 1).click()
  await page.waitForTimeout(layout === "faceoff" ? 1300 : played ? 5000 : 500)
  await shot(page, locale === "en" ? "filtered-1440.png" : `filtered-${locale}-1440.png`)
  await page.close()
}

/** One row of three frames per entry, scaled to a third, each with its label above it. */
async function contactSheet(context, frames, name) {
  const sheet = await context.newPage()
  await sheet.setViewportSize({ width: 1440, height: 324 * Math.ceil(frames.length / 3) })
  const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;")
  await sheet.setContent(
    `<body style="margin:0;font:12px/24px sans-serif;display:grid;grid-template-columns:repeat(3,480px)">${frames
      .map(
        (f) =>
          `<figure style="margin:0"><figcaption style="height:24px;padding-left:8px;background:#fff">${escape(f.label)}</figcaption>` +
          `<img src="data:image/png;base64,${f.png.toString("base64")}" width="480" height="300" style="display:block"></figure>`
      )
      .join("")}</body>`
  )
  await sheet.screenshot({ path: join(out, name), fullPage: true })
  saved.push(name)
}

// Timeline: the race played from the start of the period, nine frames spread over the play.
if (layout === "timeline") {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  await page.clock.install()
  await page.goto(`${base}/?${new URLSearchParams({ locale: "en", ...overrides })}`)
  await page.clock.runFor(500)
  await page.waitForSelector(READY)
  // "Compare from" to the start, so the play runs the whole period (about 4 s) across the frames.
  await page.locator('footer input[type="range"]').first().focus()
  await page.keyboard.press("Home")
  await page.clock.runFor(500)
  await page.locator("footer button").first().click()
  const frames = []
  for (let i = 1; i <= 9; i++) {
    await page.clock.runFor(500)
    const png = await page.screenshot({ clip: { x: 0, y: 0, width: 1440, height: 900 } })
    frames.push({ png, label: `playing · ${i * 500} ms` })
  }
  await contactSheet(context, frames, "play-frames-1440.png")
  await context.close()
}

// Morph frames: every switch in order and back to the first, at 1/4, 1/2 and 3/4 of the
// shown look's motion length.
if (layout !== "timeline") {
  const { DECK_MOTION, GUESS_MOTION, LOOK_MOTION, MOSAIC_MOTION, PARTICLE_MOTION, SPLIT_MOTION } = await load("src/showcase/looks.ts")
  const look = values.look ?? recipe.look
  const motion = LOOK_MOTION[look]
  if (!motion) throw new Error(`unknown look "${look}"`)
  // The guess: its move is the real line running over a drawing, in every scene.
  const ms = guess ? GUESS_MOTION.reveal : motion.ms + (layout === "particles" ? PARTICLE_MOTION.extraMs : layout === "deck" ? DECK_MOTION.fold : layout === "mosaic" ? MOSAIC_MOTION.level : layout === "splitmap" ? SPLIT_MOTION.extraMs : bodies || played ? DROP_FALL_MS : 0)
  const times = [0.25, 0.5, 0.75].map((f) => Math.round(f * ms))
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  await page.clock.install()
  await page.goto(`${base}/?${new URLSearchParams({ locale: "en", ...overrides })}`)
  await page.clock.runFor(2000)
  await page.waitForSelector(READY)
  const buttons = await switcher(page)
  const count = await buttons.count()
  const names = await buttons.allTextContents()
  const order = [...Array.from({ length: count - 1 }, (_, i) => i + 1), 0]
  const frames = []
  let from = 0
  for (const target of order) {
    await buttons.nth(target).click()
    if (guess) {
      await page.clock.runFor(1500)
      await drawGuess(page, { settle: 0 })
    }
    let t = 0
    for (const at of times) {
      await page.clock.runFor(at - t)
      t = at
      const png = await page.screenshot({ clip: { x: 0, y: 0, width: 1440, height: 900 } })
      frames.push({ png, label: `${guess ? names[target] : `${names[from]} → ${names[target]}`} · ${at} ms of ${ms} (${look})` })
    }
    from = target
    await page.clock.runFor(ms + (bodies || played ? 4000 : 450) - t)
  }
  // The face-off's main move is another opponent, not another breakdown.
  // (On a focused button the arrow keys keep their usual meaning.)
  await page.evaluate(() => document.activeElement?.blur())
  for (let i = 0; layout === "faceoff" && i < 2; i++) {
    await page.keyboard.press("ArrowRight")
    let t = 0
    for (const at of times) {
      await page.clock.runFor(at - t)
      t = at
      frames.push({ png: await page.screenshot({ clip: { x: 0, y: 0, width: 1440, height: 900 } }), label: `next opponent · ${at} ms of ${ms} (${look})` })
    }
    await page.clock.runFor(ms + 450 - t)
  }
  await contactSheet(context, frames, "morph-frames-1440.png")
  await context.close()
}

await browser.close()
console.log(`shots: ${saved.length} images in ${out}`)
for (const name of saved) console.log(`  ${name}`)

// The other layouts that the finished screen can switch to.
if (!values.layout)
  for (const other of (recipe.switcher ?? []).filter((l) => l !== layout)) {
    const args = [import.meta.filename, "--out", join(out, other), "--url", base, "--layout", other, ...(values.look ? ["--look", values.look] : [])]
    if (spawnSync(process.execPath, args, { stdio: "inherit" }).status !== 0) process.exit(1)
  }
