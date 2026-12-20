#!/usr/bin/env node
// Takes the sample image of every look (looks/<name>.png) with Playwright: the first view
// of the screen at 1440 × 900, en, on the data the dev server shows (the synthetic retail
// rows when there is no data/showcase.csv; that is how the kit's samples are made).
//
//   npm run dev            (in another terminal; leave data/showcase.csv out)
//   npm run look-images [-- --url http://localhost:3000] [--only <look>]

import { createRequire } from "node:module"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"

import { readLooks } from "./deal-looks.mjs"

const root = fileURLToPath(new URL("..", import.meta.url))
// Playwright is not a dependency of the project (see shots.mjs).
const { chromium } = createRequire(import.meta.url)("playwright")

const { values } = parseArgs({
  options: { url: { type: "string", default: "http://localhost:3000" }, only: { type: "string" } },
})

const browser = await chromium.launch()
for (const look of readLooks()) {
  if (values.only && values.only !== look.name) continue
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: "en-US" })
  await page.goto(`${values.url}/?look=${look.name}&locale=en`)
  await page.waitForSelector("svg rect[data-key]")
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(400)
  await page.mouse.move(0, 0)
  const file = join(root, look.image)
  await page.screenshot({ path: file })
  console.log(`wrote ${look.image}`)
  await page.close()
}
await browser.close()
