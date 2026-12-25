// Rule 11: in a user's project only the data set changes.
import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { test } from "node:test"

import { kitFileProblems, LIST, listOf } from "./kit-files.mjs"

const FILES = {
  "package.json": '{\n  "name": "starter",\n  "scripts": { "test": "node --test" }\n}\n',
  "src/showcase/recipe.ts": "export const recipe = {}\n",
  "src/showcase/chart/A.tsx": "a\nb\n",
  "scripts/check.mjs": "check\n",
  "SHOWCASE.md": "# Showcase\n",
}

function project(t) {
  const root = mkdtempSync(join(tmpdir(), "kit-files-"))
  t.after(() => rmSync(root, { recursive: true }))
  const put = (path, text) => {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  for (const [path, text] of Object.entries(FILES)) put(path, text)
  put(LIST, listOf(Object.keys(FILES), (path) => readFileSync(join(root, path))))
  return { root, put }
}

test("the data set, the project's name, line ends and the project's own files may change", (t) => {
  const { root, put } = project(t)
  assert.deepEqual(kitFileProblems(root), [])
  put("src/showcase/recipe.ts", "export const recipe = { mine: true }\n")
  put("data/showcase.csv", "date\n")
  put("package.json", JSON.stringify({ name: "my-demo", scripts: { test: "node --test" } }, null, 2))
  put("src/showcase/chart/A.tsx", "a\r\nb\r\n")
  put("notes.md", "mine\n")
  put("src/.DS_Store", "x")
  assert.deepEqual(kitFileProblems(root), [])
})

test("a changed, missing or added file of the kit fails, a loosened check and script too", (t) => {
  const { root, put } = project(t)
  put("src/showcase/chart/A.tsx", "a\nc\n")
  put("scripts/check.mjs", "true\n")
  put("package.json", '{ "name": "starter", "scripts": { "test": "true" } }')
  put("src/showcase/chart/Mine.tsx", "x\n")
  rmSync(join(root, "SHOWCASE.md"))
  const found = kitFileProblems(root)
  assert.equal(found.length, 5)
  for (const path of ["chart/A.tsx", "scripts/check.mjs", "package.json", "SHOWCASE.md"]) assert.ok(found.some((p) => p.includes(path) && /changed|missing/.test(p)), path)
  assert.ok(found.some((p) => /Mine\.tsx.*new file/.test(p)))
})

test("a package.json that is no JSON any more is reported, not thrown", (t) => {
  const { root, put } = project(t)
  put("package.json", "{ oops")
  assert.match(kitFileProblems(root).join(), /package\.json: rule 11/)
})

test("without the list (the kit's own repository, older projects) there is nothing to compare", (t) => {
  const { root } = project(t)
  rmSync(join(root, LIST))
  assert.deepEqual(kitFileProblems(root), [])
})
