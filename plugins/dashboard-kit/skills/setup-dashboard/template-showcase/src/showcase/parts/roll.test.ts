import assert from "node:assert/strict"
import { test } from "node:test"

import { ROLL_MS, UI_MOTION } from "../looks.ts"
import { rollAt } from "./roll.ts"

test("a number roll starts at the old value, ends exactly at the new one, at the fast speed", () => {
  assert.equal(rollAt(100, 250, 0), 100)
  assert.equal(rollAt(100, 250, ROLL_MS), 250)
  assert.equal(rollAt(100, 250, ROLL_MS * 2), 250)
  const mid = rollAt(100, 250, ROLL_MS / 2)
  assert.ok(mid > 175 && mid < 250, "eases out: past half way at half time")
  assert.ok(ROLL_MS <= 300 && UI_MOTION.ms <= 300, "the fast speed stays at 300 ms or less")
})
