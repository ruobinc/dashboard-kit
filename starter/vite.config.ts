import { fileURLToPath, URL } from "node:url"

import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react-swc"
import { defineConfig, type Plugin } from "vite"

import { dashboardConfig } from "./src/dashboard.config.ts"
import { locales } from "./src/i18n/locales.ts"

// Two kinds of build:
// - `npm run build` (mode "tableau"): the Data App. Copy dist/ into the
//   package's content/ folder (see docs/publish-trial.md). Data comes from Tableau.
// - `npm run build:sample`: the same app on the sample CSV, to preview dist/ locally.
//
// A Data App page has a null origin, so the output must work without CORS:
// relative paths, one classic (non-module) script, no crossorigin attributes,
// and no fetch() of its own files. `npm run check:package` verifies dist/.

const src = (path: string) => fileURLToPath(new URL(`./src/${path}`, import.meta.url))

const escapeAttr = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

/** Rewrites index.html for a null-origin page. */
function dataAppHtml(mode: string): Plugin {
  const { locale } = dashboardConfig
  return {
    name: "data-app-html",
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        // Language, title and the boot-failure message (public/boot-error.js) from
        // dashboard.config.ts, so they are right before any script runs.
        const { title, loadFailed } = locales[locale].messages.app
        html = html
          .replace(/<html lang="[^"]*"/, `<html lang="${locale}" data-boot-error="${escapeAttr(loadFailed)}"`)
          .replace(/<title>[^<]*<\/title>/, `<title>${escapeAttr(title)}</title>`)
        if (!ctx.bundle) return html // dev server: leave module scripts as they are
        html = html
          // A classic deferred script runs after the page is parsed, like a module would,
          // but is fetched without CORS.
          .replace(/<script type="module" crossorigin/g, "<script defer")
          .replace(/ crossorigin(?=[\s>])/g, "")
        const api =
          mode === "tableau"
            ? // Provided by the scaffolded package (content/src/). Must load before the app.
              '<script defer src="./src/tableau.extensions.1.latest.min.js"></script>\n    <script defer src="./assets/fonts.js"></script>'
            : ""
        return html.replace("<!-- %TABLEAU_EXTENSIONS_API% -->", api)
      },
    },
  }
}

/**
 * The Tableau build only: the bundled fonts as a classic script. A Data App page has a null
 * origin, so the browser fetches the font files of an @font-face with CORS and Tableau's host
 * refuses them; the CSP blocks fonts in data: URLs too. A FontFace made from bytes needs no
 * request. Every @font-face of the built stylesheet moves into assets/fonts.js, and its file goes.
 */
function fontsAsScript(mode: string): Plugin {
  return {
    name: "fonts-as-script",
    apply: (_config, { command }) => command === "build" && mode === "tableau",
    generateBundle: {
      order: "post",
      handler(_options, bundle) {
        const faces: { family: string; file: string; weight: string; style: string; unicodeRange: string }[] = []
        for (const sheet of Object.values(bundle)) {
          if (sheet.type !== "asset" || !sheet.fileName.endsWith(".css")) continue
          sheet.source = String(sheet.source).replace(/@font-face\s*\{([^}]*)\}/g, (_, body: string) => {
            const of = (name: string) => body.match(new RegExp(`(?:^|;)\\s*${name}\\s*:\\s*([^;]+)`))?.[1].trim()
            const file = of("src")?.match(/url\(["']?(?:\.\/)?([^"')]+\.woff2)["']?\)/)?.[1]
            const family = of("font-family")?.replace(/["']/g, "")
            if (!file || !family) this.error(`cannot read this @font-face: ${body}`)
            faces.push({ family, file, weight: of("font-weight") ?? "400", style: of("font-style") ?? "normal", unicodeRange: of("unicode-range") ?? "U+0-10FFFF" })
            return ""
          })
        }
        const calls = faces.map(({ family, file, ...rest }) => {
          const name = Object.keys(bundle).find((f) => f.endsWith(`/${file.split("/").at(-1)}`))
          const font = name && bundle[name]
          if (!font || font.type !== "asset") return this.error(`no font file for ${family}: ${file}`)
          const bytes = Buffer.from(font.source as Uint8Array).toString("base64")
          delete bundle[name]
          return `add(${JSON.stringify(family)},${JSON.stringify(rest)},"${bytes}")`
        })
        this.emitFile({
          type: "asset",
          fileName: "assets/fonts.js",
          source: `(function(){function add(family,rest,text){var raw=atob(text),bytes=new Uint8Array(raw.length);for(var i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);var face=new FontFace(family,bytes.buffer,rest);document.fonts.add(face);face.load().catch(function(){})}\n${calls.join("\n")}\n})()\n`,
        })
      },
    },
  }
}

export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: [react(), tailwindcss(), dataAppHtml(mode), fontsAsScript(mode)],
  resolve: {
    alias: {
      // One data source per build, so the Tableau build carries no sample data.
      "@data-source": src(
        mode === "tableau" ? "lib/data/source-tableau.ts" : "lib/data/source-sample.ts"
      ),
      "@": src(""),
    },
  },
  server: { port: 3000, strictPort: true },
  preview: { port: 3000, strictPort: true },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    // No data: URLs: the Data App CSP allows them only for images (see fontsAsScript).
    assetsInlineLimit: 0,
    modulePreload: false,
    // One stylesheet file, linked from index.html (not injected by script).
    cssCodeSplit: false,
    // The app is one script by design (no chunks to load), so it is large.
    chunkSizeWarningLimit: 1500,
    rolldownOptions: {
      // index.html only: qa.html and samples.html are dev-server pages and are never built.
      input: fileURLToPath(new URL("./index.html", import.meta.url)),
      output: {
        format: "iife",
        entryFileNames: "assets/app.js",
        assetFileNames: (asset) =>
          asset.names?.some((n) => n.endsWith(".css")) ? "assets/app.css" : "assets/[name][extname]",
      },
    },
  },
}))
