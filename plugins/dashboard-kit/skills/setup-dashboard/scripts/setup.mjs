// Copies a dashboard-kit template into a project folder: the standard starter (../template) or the
// showcase (../template-showcase).
//
// Usage:
//   node setup.mjs --target <folder>                         plan only: list what would be copied and the conflicts
//   node setup.mjs --target <folder> --apply                 copy; refuses if any file would be overwritten
//   node setup.mjs --target <folder> --apply --on-conflict=overwrite|skip
//   add --template=showcase for the showcase template (default: --template=standard)
//
// A conflict is a file that already exists in the target with different content. Identical files are left alone.
// The package name in package.json and package-lock.json is set from the target folder's name.
// Exit codes: 0 done (or plan printed), 1 error, 2 conflicts need a decision.

import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs"
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const MIN_NODE = [22, 18]
const TEMPLATES = {
  standard: resolve(dirname(fileURLToPath(import.meta.url)), "../template"),
  showcase: resolve(dirname(fileURLToPath(import.meta.url)), "../template-showcase"),
}

function fail(message, code = 1) {
  console.error(`✗ ${message}`)
  process.exit(code)
}

function parseArgs(argv) {
  const args = { target: null, apply: false, onConflict: null, template: "standard" }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--apply") args.apply = true
    else if (arg === "--target") args.target = argv[++i]
    else if (arg.startsWith("--target=")) args.target = arg.slice("--target=".length)
    else if (arg.startsWith("--on-conflict=")) args.onConflict = arg.slice("--on-conflict=".length)
    else if (arg.startsWith("--template=")) args.template = arg.slice("--template=".length)
    else fail(`unknown argument: ${arg}`)
  }
  if (!args.target) fail("give the project folder with --target <folder>")
  if (args.onConflict && !["overwrite", "skip"].includes(args.onConflict)) {
    fail("--on-conflict must be overwrite or skip")
  }
  if (!(args.template in TEMPLATES)) fail("--template must be standard or showcase")
  return args
}

/** npm package name from a folder name; "dashboard" when nothing usable is left (e.g. a Japanese name). */
function packageName(folder) {
  const slug = folder
    .toLowerCase()
    .replace(/[^a-z0-9._~-]+/g, "-")
    .replace(/^[._-]+|[._-]+$/g, "")
    .slice(0, 214)
  return slug || "dashboard"
}

function listFiles(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)))
    .sort()
}

/** The template's package files with the project's name. Other files are copied byte for byte. */
function templateContent(path, name) {
  const bytes = readFileSync(join(TEMPLATE, path))
  if (path !== "package.json" && path !== "package-lock.json") return bytes
  const json = JSON.parse(bytes.toString())
  json.name = name
  if (json.packages?.[""]) json.packages[""].name = name
  return Buffer.from(`${JSON.stringify(json, null, 2)}\n`)
}

const args = parseArgs(process.argv.slice(2))
const TEMPLATE = TEMPLATES[args.template]

const [major, minor] = process.versions.node.split(".").map(Number)
if (major < MIN_NODE[0] || (major === MIN_NODE[0] && minor < MIN_NODE[1])) {
  fail(`Node.js ${MIN_NODE.join(".")} or later is required (this is ${process.versions.node})`)
}
if (!existsSync(join(TEMPLATE, "package.json"))) {
  fail(`the template is missing at ${TEMPLATE}. In the dashboard-kit repository, run: node scripts/sync-template.mjs`)
}

const target = resolve(args.target)
if (existsSync(target) && !statSync(target).isDirectory()) fail(`${target} is not a folder`)
// On Windows, relative() returns an absolute path when the target is on another drive: that is outside too.
const fromTemplate = relative(TEMPLATE, target)
if (fromTemplate === "" || (!fromTemplate.startsWith("..") && !isAbsolute(fromTemplate))) {
  fail("the target must be outside the plugin's template folder")
}

const name = packageName(basename(target))
const files = listFiles(TEMPLATE)
const plan = { create: [], same: [], conflict: [] }
for (const path of files) {
  const destination = join(target, path)
  if (!existsSync(destination)) plan.create.push(path)
  else if (readFileSync(destination).equals(templateContent(path, name))) plan.same.push(path)
  else plan.conflict.push(path)
}

console.log(`Target:       ${target}${existsSync(target) ? "" : " (will be created)"}`)
console.log(`Package name: ${name}`)
console.log(`Template:     ${args.template}, ${files.length} files`)
console.log(`  new:        ${plan.create.length}`)
console.log(`  identical:  ${plan.same.length} (left as they are)`)
console.log(`  conflicts:  ${plan.conflict.length}${plan.conflict.length ? " (exist with different content)" : ""}`)
for (const path of plan.conflict) console.log(`    ${path}`)

if (!args.apply) {
  console.log("\nPlan only; nothing was copied. Add --apply to copy.")
  process.exit(0)
}
if (plan.conflict.length > 0 && !args.onConflict) {
  fail("conflicts need a decision: add --on-conflict=overwrite or --on-conflict=skip", 2)
}

const write = [...plan.create, ...(args.onConflict === "overwrite" ? plan.conflict : [])]
for (const path of write) {
  const destination = join(target, path)
  mkdirSync(dirname(destination), { recursive: true })
  writeFileSync(destination, templateContent(path, name))
}
// The showcase reads its rows from data/showcase.csv: make the folder, so the CSV can be copied in.
if (args.template === "showcase") mkdirSync(join(target, "data"), { recursive: true })
const skipped = args.onConflict === "skip" ? plan.conflict.length : 0
const overwritten = args.onConflict === "overwrite" ? plan.conflict.length : 0
console.log(`\n✓ copied ${write.length} files (${overwritten} overwritten, ${skipped} conflicts skipped)`)
