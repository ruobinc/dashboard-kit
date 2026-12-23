#!/usr/bin/env node
// Takes the sample images of every look on every layout with Playwright (looks/<name>.png
// for Stage, looks/<name>.<layout>.png for the others): the first view of the screen at
// 1440 × 900, en, on the data the dev server shows (the synthetic retail
// rows when there is no data/showcase.csv; that is how the kit's samples are made).
//
//   npm run dev            (in another terminal; leave data/showcase.csv out)
//   npm run look-images [-- --url http://localhost:3000] [--only <look>] [--layout <layout>]

import { createRequire } from "node:module"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"

import { drawGuess } from "./draw-guess.mjs"
import { LAYOUTS, readLooks, sampleImage } from "./deal-looks.mjs"

const root = fileURLToPath(new URL("..", import.meta.url))
// Playwright is not a dependency of the project (see shots.mjs).
const { chromium } = createRequire(import.meta.url)("playwright")

const PLAYED = ["zipper", "cards", "strings", "balloons", "droplets", "knockout", "balance", "water", "jackbox", "hops", "flow", "trail", "coil", "dice", "town", "curtain", "cloth"]

const { values } = parseArgs({
  options: {
    url: { type: "string", default: "http://localhost:3000" },
    only: { type: "string" },
    layout: { type: "string" },
  },
})

const browser = await chromium.launch()
for (const look of readLooks()) {
  if (values.only && values.only !== look.name) continue
  for (const { name: layout } of LAYOUTS) {
    if (values.layout && values.layout !== layout) continue
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: "en-US" })
    await page.goto(`${values.url}/?look=${look.name}&layout=${layout}&locale=en`)
    await page.waitForSelector({ particles: "canvas[data-dots]", faceoff: "svg[data-faceoff]", splitmap: "svg[data-splitmap]", drop: "canvas[data-drop]", magnets: "canvas[data-magnets]", guess: "svg[data-guess]", zipper: "canvas[data-zipper]", cards: "canvas[data-cards]", strings: "canvas[data-strings]", balloons: "canvas[data-balloons]", droplets: "canvas[data-droplets]", knockout: "canvas[data-knockout]", balance: "canvas[data-balance]", water: "canvas[data-water]", jackbox: "canvas[data-jackbox]", hops: "canvas[data-hops]", flow: "canvas[data-flow]", trail: "canvas[data-trail]", coil: "canvas[data-coil]", dice: "canvas[data-dice]", town: "canvas[data-town]", curtain: "canvas[data-curtain]", cloth: "canvas[data-cloth]" }[layout] ?? "svg rect[data-key]")
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(layout === "stage" ? 400 : ["particles", "faceoff", "deck", "mosaic", "splitmap", "guess"].includes(layout) ? 1800 : layout === "drop" ? 6500 : layout === "trail" ? 14500 : layout === "magnets" ? 3000 : layout === "knockout" ? 5600 : layout === "jackbox" || layout === "hops" || layout === "flow" || layout === "coil" || layout === "dice" || layout === "town" ? 7500 : PLAYED.includes(layout) ? 3000 : 1200)
    // The whole looks alike on any data; the second scene shows what the layout does.
    if (["particles", "mosaic", "splitmap"].includes(layout)) {
      await page.locator("footer button").nth(1).click()
      await page.waitForTimeout(1500)
    }
    // The magnets: the mix, where most of them stand.
    if (layout === "magnets") {
      await page.locator("footer button[aria-pressed]").last().click()
      await page.waitForTimeout(3000)
    }
    // The guess: drawn and answered.
    if (layout === "guess") await drawGuess(page)
    // The layouts that play with one thing: what their own button does, at rest again (the others do it by themselves).
    if (PLAYED.includes(layout) && !["zipper", "droplets", "knockout", "balance", "water", "jackbox", "hops", "flow", "trail", "coil", "dice", "town", "curtain", "cloth"].includes(layout)) {
      await page.locator("footer button:not([aria-pressed])").first().click()
      await page.waitForTimeout(3500)
    }
    await page.mouse.move(0, 0)
    const image = sampleImage(layout, look.name)
    await page.screenshot({ path: join(root, image) })
    console.log(`wrote ${image}`)
    await page.close()
  }
}
await browser.close()
