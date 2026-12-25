// Checks the Tableau build in dist/ before it goes into a Data App package.
// Run `npm run build` first. Exits with 1 if any check fails.
// Usage: node scripts/check-package.mjs [dir]   (default: dist/)
//
// A Data App page has a null origin and a strict CSP, so the build must:
//  1. contain no QA or samples page files (qa.html and samples.html are dev-server pages),
//  2. load as classic scripts from files: no inline <script>, no type="module", no crossorigin,
//     no ES module syntax,
//  3. use relative paths only,
//  4. never fetch() its own files (fails without CORS),
//  5. reach no external origin (blocked by the CSP),
//  6. carry no sample data, no break-ui worst-case data and no secrets,
//  7. bundle no font other than Geist (Latin) and Geist Serif (Latin headings of the Editorial Paper look),
//     and ship each one's license (OFL-1.1) next to it; the fonts travel inside assets/fonts.js, because
//     a font file or a data: URL would be blocked (vite.config.ts, fontsAsScript).
// It then prints the size of each file.
//
// The origin, fetch and secret patterns are adapted from package_twbx.py in
// tableau/tableau-plugin (Apache-2.0); see THIRD_PARTY.md.

import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { Script } from "node:vm"
import { gzipSync } from "node:zlib"

const DIST = process.argv[2]
  ? resolve(process.argv[2])
  : fileURLToPath(new URL("../dist/", import.meta.url))
// The bundled fonts and their licenses: Geist, and Geist Serif for Latin headings in the
// Editorial Paper look (owner's decision, 2026-12-20). Japanese uses the viewer's system fonts.
const ALLOWED_FONTS = {
  Geist: "licenses/geist-font.OFL.txt",
  "Geist Serif": "licenses/geist-serif.OFL.txt",
}
const FONTS_SCRIPT = "assets/fonts.js"
const ALLOWED_EXTENSIONS = /\.(html|js|css)$|^licenses\/[\w.-]+\.txt$/
const API_SCRIPT = "./src/tableau.extensions.1.latest.min.js"
/** public/boot-error.js: the localized message shown when the app fails to load. */
const BOOT_SCRIPT = "./boot-error.js"
/** The samples page title (src/samples/messages.ts): present only if a sample was bundled. */
const SAMPLES_MARKER = "Chart samples"
/** The header of data/sample.csv: present only if sample data was bundled. */
const SAMPLE_MARKER = "date,region,revenue,orders"
/** The showcase's synthetic data (src/showcase/data/synthetic.ts): dev and build:sample only. */
const SYNTHETIC_MARKER = "showcase-synthetic-data-v1"
/** The break-ui skill's toggle and fixtures ("Demo data / Worst case"): dev only. */
const WORST_CASE_MARKER = /worst[\s_-]?case/i

const ORIGIN_IN_CODE = /https?:\/\/[A-Za-z0-9.-]+(?::\d+)?/g
const NON_NETWORK_ORIGINS = new Set(["http://www.w3.org", "https://www.w3.org"])
const NETWORK_ORIGIN = new RegExp(
  String.raw`(?:fetch\(|new\s+(?:WebSocket|EventSource|Worker)\(|\.open\(\s*['"]\w+['"]\s*,|` +
    String.raw`\b(?:src|href|action|baseURL|baseUrl)\s*[:=]|url\(|@import|\bfrom|import\()\s*['"\x60]?` +
    String.raw`(https?://[A-Za-z0-9.-]+(?::\d+)?)`,
  "g"
)
const BARE_ORIGIN = /['"`](https?:\/\/[A-Za-z0-9.-]+(?::\d+)?)\/?['"`]/g
const RELATIVE_FETCH = /fetch\(\s*(?:['"](?![A-Za-z][A-Za-z0-9+.-]*:)|`(?!\$\{|[A-Za-z][A-Za-z0-9+.-]*:))/
const SECRET_KEY =
  /[\w-]*(?:secret|token|api[_-]?key|password|passwd|private[_-]?key)['"]?\s*[:=]\s*['"]([^'"\s]{8,})['"]/gi
const PLACEHOLDER =
  /placeholder|example|changeme|replace|dummy|sample|your[_-]|xxxx|\*\*\*\*|^<.*>$/i

const problems = []
const fail = (message) => problems.push(message)

function listFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? listFiles(path) : [path]
  })
}

let files
try {
  files = listFiles(DIST).map((path) => ({ path, rel: relative(DIST, path) }))
} catch {
  console.error("✗ dist/ not found. Run `npm run build` first.")
  process.exit(1)
}

const html = files.find((f) => f.rel === "index.html")
if (!html) {
  console.error("✗ dist/index.html not found. Run `npm run build` first.")
  process.exit(1)
}
const indexHtml = readFileSync(html.path, "utf8")
if (!indexHtml.includes(API_SCRIPT)) {
  console.error(
    "✗ dist/ is not a Tableau build (no Extensions API script). Run `npm run build`, " +
      "not `npm run build:sample`."
  )
  process.exit(1)
}

// 1. No QA or samples files; only expected file types.
for (const { rel } of files) {
  if (/(^|\/)qa[./-]/i.test(rel)) fail(`${rel}: QA page files must not be in the package`)
  if (/(^|\/)samples?[./-]/i.test(rel)) fail(`${rel}: samples page files must not be in the package`)
  if (/\.(woff2?|ttf|otf)$/.test(rel)) fail(`${rel}: a font file is blocked on a null origin; fonts travel in ${FONTS_SCRIPT}`)
  else if (!ALLOWED_EXTENSIONS.test(rel)) fail(`${rel}: unexpected file type`)
}

const fontsScript = files.find((f) => f.rel === FONTS_SCRIPT)
const families = fontsScript ? [...new Set([...readFileSync(fontsScript.path, "utf8").matchAll(/^add\("([^"]+)"/gm)].map((m) => m[1]))] : []
if (!families.includes("Geist")) fail(`${FONTS_SCRIPT}: Geist is missing, so the page would fall back to another font`)
for (const family of families) {
  const license = ALLOWED_FONTS[family]
  if (!license) fail(`${FONTS_SCRIPT}: "${family}" is bundled; only ${Object.keys(ALLOWED_FONTS).join(" and ")} are. Japanese uses the viewer's system fonts`)
  else if (!files.some((f) => f.rel === license)) fail(`${license} is missing: the OFL requires the license next to ${family}`)
}

// 2 & 3. index.html: classic scripts, relative paths, the API script before the app.
if (/type\s*=\s*["']?module/i.test(indexHtml)) fail('index.html: has type="module"')
if (/\scrossorigin\b/i.test(indexHtml)) fail("index.html: has a crossorigin attribute")
for (const [, attr, url] of indexHtml.matchAll(/\b(src|href)\s*=\s*["']([^"']+)["']/g)) {
  if (!url.startsWith("./")) fail(`index.html: ${attr}="${url}" is not a ./ relative path`)
}
const scripts = [...indexHtml.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1])
if (scripts[0] !== API_SCRIPT) fail(`index.html: ${API_SCRIPT} must be the first script`)
if (!scripts.includes(`./${FONTS_SCRIPT}`)) fail(`index.html: ./${FONTS_SCRIPT} is missing`)
if (!scripts.includes(BOOT_SCRIPT)) fail(`index.html: ${BOOT_SCRIPT} is missing`)
// The CSP blocks inline scripts: every <script> must load a file.
for (const [tag] of indexHtml.matchAll(/<script\b[^>]*>/gi)) {
  if (!/\ssrc\s*=/.test(tag)) fail(`index.html: inline ${tag} (the CSP blocks inline scripts)`)
}
if (!/<html[^>]*\sdata-boot-error="[^"]+"/.test(indexHtml)) {
  fail("index.html: no data-boot-error message on <html>")
}

for (const { path, rel } of files) {
  if (!/\.(html|js|css)$/.test(rel)) continue
  const text = readFileSync(path, "utf8")

  // 2. ES module syntax would not run as a classic script; import() would fetch with CORS.
  if (rel.endsWith(".js")) {
    try {
      new Script(text, { filename: rel })
    } catch (error) {
      fail(`${rel}: does not parse as a classic script (${error.message})`)
    }
    if (/\bimport\s*\(/.test(text)) fail(`${rel}: has a dynamic import()`)
  }
  if (rel.endsWith(".css") && /url\(\s*["']?\//.test(text)) {
    fail(`${rel}: url() with an absolute path`)
  }

  if (rel.endsWith(".css") && /@font-face/.test(text)) fail(`${rel}: has an @font-face, whose file is blocked on a null origin`)

  // 4. fetch() of a package-relative path.
  if (RELATIVE_FETCH.test(text)) fail(`${rel}: fetch() of a relative path fails on a null origin`)

  // 5. External origins.
  const bundled = rel.endsWith(".js") || text.split("\n").some((line) => line.length > 1000)
  const origins = bundled
    ? [...text.matchAll(NETWORK_ORIGIN), ...text.matchAll(BARE_ORIGIN)].map((m) => m[1])
    : [...text.matchAll(ORIGIN_IN_CODE)].map((m) => m[0])
  for (const origin of new Set(origins.map((o) => o.toLowerCase()))) {
    if (!NON_NETWORK_ORIGINS.has(origin)) fail(`${rel}: references ${origin} (blocked by the CSP)`)
  }

  // 6. Sample data and secrets.
  if (text.includes(SAMPLE_MARKER)) fail(`${rel}: contains the sample CSV`)
  if (text.includes(SYNTHETIC_MARKER)) fail(`${rel}: contains the showcase's synthetic data`)
  if (text.includes(SAMPLES_MARKER)) fail(`${rel}: contains the samples page`)
  if (WORST_CASE_MARKER.test(text)) fail(`${rel}: contains break-ui worst-case data or its toggle (dev only)`)
  for (const [match, value] of text.matchAll(SECRET_KEY)) {
    if (!PLACEHOLDER.test(value)) fail(`${rel}: secret-looking value: ${match.slice(0, 40)}…`)
  }
}

// Sizes.
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`
let total = 0
console.log("dist/ (Tableau build)")
for (const { path, rel } of files.sort((a, b) => a.rel.localeCompare(b.rel))) {
  const bytes = statSync(path).size
  total += bytes
  const gz = /\.(html|js|css)$/.test(rel) ? `  gzip ${kb(gzipSync(readFileSync(path)).length)}` : ""
  console.log(`  ${rel.padEnd(42)} ${kb(bytes).padStart(10)}${gz}`)
}
console.log(`  ${"total".padEnd(42)} ${kb(total).padStart(10)}`)
console.log(`  (plus ${API_SCRIPT.slice(2)} from the scaffolded package)`)

if (problems.length > 0) {
  console.error(`\n✗ ${problems.length} problem(s):`)
  for (const p of problems) console.error(`  - ${p}`)
  process.exit(1)
}
console.log("\n✓ dist/ is ready for a Data App package")
