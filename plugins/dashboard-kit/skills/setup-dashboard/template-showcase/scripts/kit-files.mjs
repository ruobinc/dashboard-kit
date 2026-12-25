// The kit's own files, as they came. A data set is four files (SHOWCASE.md section 1); when anything else changes, the
// screen is no longer the one that was tested. The list with a print of every file (kit-files.json) is written into the
// template by the kit's sync-template.mjs. The kit's own repository has none, so there the check has nothing to say.

import { createHash } from "node:crypto"
import { existsSync, readFileSync, readdirSync } from "node:fs"
import { join, relative } from "node:path"

export const LIST = "kit-files.json"

/** What a project may change: the four files, the settings, and what belongs to the project itself. */
const OWN = [
  "src/lib/data/fields.ts",
  "src/showcase/recipe.ts",
  "src/i18n/messages/showcase.ts",
  "src/dashboard.config.ts",
  "README.md",
  "CLAUDE.md",
  ".gitignore",
  "package-lock.json",
  LIST,
]
/** Folders that hold the kit's code: nothing is added there either. */
const CODE = ["src", "scripts", "pick"]

export const isKitFile = (path) => !OWN.includes(path) && !path.startsWith(".claude/")

/** The print of a file. Windows line ends count as the same; a project's name in package.json is its own. */
export function printOf(path, bytes) {
  let content = Buffer.from(bytes.toString("latin1").replaceAll("\r\n", "\n"), "latin1")
  if (path === "package.json") {
    try {
      const json = JSON.parse(bytes.toString())
      delete json.name
      content = Buffer.from(JSON.stringify(json))
    } catch {
      // Not JSON any more: its bytes differ from the kit's, and it is reported as changed.
    }
  }
  return createHash("sha256").update(content).digest("hex").slice(0, 16)
}

/** The content of kit-files.json for these files. */
export const listOf = (paths, read) => `${JSON.stringify(Object.fromEntries(paths.filter(isKitFile).map((p) => [p, printOf(p, read(p))])), null, 1)}\n`

const filesIn = (root, dir) =>
  existsSync(join(root, dir))
    ? readdirSync(join(root, dir), { recursive: true, withFileTypes: true })
        .filter((e) => e.isFile())
        .map((e) => relative(root, join(e.parentPath, e.name)).split("\\").join("/"))
    : []

export function kitFileProblems(root) {
  if (!existsSync(join(root, LIST))) return []
  const list = JSON.parse(readFileSync(join(root, LIST), "utf8"))
  const back = `put the kit's file back (the showcase skill says how) and change the four files instead; never edit or delete ${LIST}`
  const problems = []
  for (const [path, print] of Object.entries(list)) {
    if (!existsSync(join(root, path))) problems.push(`${path}: rule 11: a file of the kit is missing; ${back}`)
    else if (printOf(path, readFileSync(join(root, path))) !== print) problems.push(`${path}: rule 11: a file of the kit was changed; ${back}`)
  }
  for (const path of CODE.flatMap((dir) => filesIn(root, dir)))
    if (!(path in list) && isKitFile(path) && !/(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini)$/.test(path)) problems.push(`${path}: rule 11: a new file in the kit's code; take it out, a data set needs none`)
  return problems
}
