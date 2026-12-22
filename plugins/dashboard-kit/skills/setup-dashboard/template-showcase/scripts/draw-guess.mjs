// The guess layout for look-images.mjs and shots.mjs: draws the second half with the mouse as a person
// would, a flattened copy of what is already there, and waits until the real line has run over it.

export async function drawGuess(page, { settle = 2600, share = 1 } = {}) {
  const box = await page.locator("[data-guess-frame]").boundingBox()
  // The shown line's points, on the screen: what the hand imitates.
  const seen = await page.locator("svg[data-guess] path[data-guess-line]").evaluate((el) => {
    const { x, y } = el.ownerSVGElement.getBoundingClientRect()
    return el.getAttribute("d").match(/[-\d.]+ [-\d.]+/g).map((p) => p.split(" ").map(Number)).map(([a, b]) => [a + x, b + y])
  })
  const mean = seen.reduce((a, p) => a + p[1], 0) / seen.length
  const shift = box.x - seen[0][0] + (seen[1][0] - seen[0][0])
  const points = seen.map(([x, y]) => [x + shift, mean + (y - mean) * 0.6 - box.height * 0.03])
  const edge = box.x + box.width - 2
  const end = box.x + share * box.width
  await page.mouse.move(box.x + 4, seen.at(-1)[1])
  await page.mouse.down()
  for (const [x, y] of points) if (x < end) await page.mouse.move(Math.min(edge, x), y, { steps: 4 })
  if (share === 1) await page.mouse.move(edge, points.filter(([x]) => x < edge).at(-1)[1], { steps: 4 })
  await page.mouse.up()
  if (settle) await page.waitForTimeout(settle)
}
