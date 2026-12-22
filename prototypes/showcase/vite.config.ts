import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath, URL } from "node:url"

import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react-swc"
import { defineConfig, type Plugin } from "vite"

import { dashboardConfig } from "./src/dashboard.config.ts"
import { locales } from "./src/i18n/locales.ts"
import { LOOKS } from "./src/showcase/looks.ts"
import { LAYOUTS, LIMITS } from "./src/showcase/recipe.types.ts"

// Two kinds of build:
// - `npm run build` (mode "tableau"): the Data App. Copy dist/ into the
//   package's content/ folder (see docs/publish-trial.md). Data comes from Tableau.
// - `npm run build:sample`: the same app on the synthetic data, to preview dist/ locally.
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
        const { loadFailed } = locales[locale].messages.app
        const { title } = locales[locale].messages.showcase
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
              '<script defer src="./src/tableau.extensions.1.latest.min.js"></script>'
            : ""
        return html.replace("<!-- %TABLEAU_EXTENSIONS_API% -->", api)
      },
    },
  }
}

/**
 * Dev server only: the pick page (pick/) reads the candidates that `npm run pick` wrote, and leaves the user's choice
 * in .pick/choice.json for `npm run pick -- --apply`. Only names the kit knows are kept.
 */
function pickPage(): Plugin {
  const dir = fileURLToPath(new URL("./.pick/", import.meta.url))
  const known = (names: readonly string[], value: unknown) => typeof value === "string" && names.includes(value)
  return {
    name: "pick-page",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/pick/candidates.json", (_req, res) => {
        res.setHeader("cache-control", "no-store")
        try {
          const found = readFileSync(`${dir}candidates.json`)
          res.setHeader("content-type", "application/json")
          res.end(found)
        } catch {
          res.statusCode = 404
          res.end()
        }
      })
      server.middlewares.use("/pick/choice", (req, res) => {
        // Another site the browser has open must not choose: its requests carry its own origin.
        const own = [`http://${req.headers.host}`, `https://${req.headers.host}`].includes(req.headers.origin ?? "")
        if (req.method !== "POST" || !own) {
          res.statusCode = 403
          res.end()
          return
        }
        let body = ""
        req.on("data", (chunk) => {
          body += chunk
          if (body.length > 2000) req.destroy()
        })
        req.on("end", () => {
          try {
            const { layout, look, switcher } = JSON.parse(body)
            const buttons = switcher === null || (Array.isArray(switcher) && switcher.length >= LIMITS.switcher[0] && switcher.length <= LIMITS.switcher[1] && new Set(switcher).size === switcher.length && switcher.includes(layout) && switcher.every((l) => known(LAYOUTS, l)))
            if (!known(LAYOUTS, layout) || !known(LOOKS, look) || !buttons) throw new Error("unknown name")
            mkdirSync(dir, { recursive: true })
            writeFileSync(`${dir}choice.json`, JSON.stringify({ layout, look, switcher }))
            res.statusCode = 204
          } catch {
            res.statusCode = 400
          }
          res.end()
        })
      })
    },
  }
}

export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: [react(), tailwindcss(), dataAppHtml(mode), pickPage()],
  resolve: {
    alias: {
      // One data source per build, so the Tableau build carries no synthetic data.
      "@showcase-source": src(
        mode === "tableau" ? "showcase/data/source-tableau.ts" : "showcase/data/source-sample.ts"
      ),
      "@": src(""),
    },
  },
  server: { port: 3000, strictPort: true },
  preview: { port: 3000, strictPort: true },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    // Keep fonts as files: the Data App CSP allows data: only for images, so an
    // inlined font could be blocked.
    assetsInlineLimit: 0,
    modulePreload: false,
    // One stylesheet file, linked from index.html (not injected by script).
    cssCodeSplit: false,
    // The app is one script by design (no chunks to load), so it is large.
    chunkSizeWarningLimit: 1500,
    rolldownOptions: {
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
