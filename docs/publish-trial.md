# Trial publish: the starter as a Tableau Data App

This guide publishes the starter once to Tableau Cloud as a Data App and records what works. It is a one-time trial to confirm the setup before more screens are built. Write the results in the table at the end.

日本語: [README.ja.md の「試し公開」](../README.ja.md#試し公開tableau-data-app)

## Prerequisites

- **Tableau Cloud 2026.3.1 or later.** The app uses `DataSource.queryAsync()` (Extensions API 1.18.1).
- **Publishing rights**: a Creator or Explorer (can publish) site role, and permission to publish to the target project (or your Personal Space).
- **Data Apps allowed on the site**: a site admin must allow extension packages (Data Apps) on the site.
- **tableau-plugin** for Claude Code (the `tableau-data-app-authoring` skill), installed separately. dashboard-kit does not bundle it.
- **Tableau MCP** connected to the site, with the `scaffold-data-app`, `publish-workbook` and `request-workbook-upload` tools. If any of them is missing, reconnect Tableau or ask your admin; the trial cannot go on without them.
- A published data source to query, with fields matching the captions in `starter/src/lib/data/fields.ts` (`tableauFields`), or change those captions to match yours.
- Node.js 22.18 or later.

## Steps

### 1. Build the app for Tableau

```bash
cd starter
npm install
npm run build          # Tableau build: dist/
npm run check:package  # must end with "✓ dist/ is ready for a Data App package"
```

To check Japanese, set `locale: "ja"` in `src/dashboard.config.ts` and build again. Publish each language as a separate workbook (for example "Dashboard trial (en)" and "Dashboard trial (ja)").

### 2. Scaffold the Data App

In Claude Code, with tableau-plugin installed, ask it to scaffold a Data App (the `tableau-data-app-authoring` skill calls `scaffold-data-app`). Don't build the package by hand. The result is a workspace like:

```
<App Name>/
  <App Name>.twb
  Packages/com.tableau.mcp.<slug>/
    manifest.json
    extensions/data-app.trex
    content/index.html
    content/src/app.js
    content/src/styles.css
    content/src/tableau.extensions.1.latest.min.js
```

### 3. Put the build in `content/`

In `Packages/com.tableau.mcp.<slug>/content/`:

1. Delete the template app: `index.html`, `src/app.js` and `src/styles.css`.
2. **Keep** `src/tableau.extensions.1.latest.min.js`. The built `index.html` loads it from `./src/`.
3. Copy everything in `starter/dist/` into `content/`.

The result:

```
content/
  index.html
  boot-error.js
  assets/app.js
  assets/app.css
  assets/geist-latin-wght-normal.woff2
  licenses/geist-font.OFL.txt
  src/tableau.extensions.1.latest.min.js
```

### 4. Wire the data source and set its name

Ask Claude Code (tableau-plugin) to wire your published data source into the workbook (`wire_datasource.py`). Then open the workbook's data source list (or the wiring output) and note the data source's **name** as it appears in the workbook.

Set that exact name in `starter/src/lib/data/fields.ts`:

```ts
export const tableauDataSourceName = "Sales"   // ← the name in the workbook
```

If you changed it, build again (step 1) and copy `dist/` again (step 3). The app finds the data source by this name.

### 5. Package as .twbx

Ask Claude Code (tableau-plugin) to package the workspace (`package_twbx.py`). Don't zip it by hand. Note the size of the `.twbx` file.

### 6. Publish

Ask Claude Code (tableau-plugin) to publish (`publish-workbook`). Before or after publishing, also call `request-workbook-upload` with the file name once, only to read **`maxSizeBytes`**, and record it next to the `.twbx` size. An unused upload expires on its own.

## What to check in Tableau

Open the published workbook in a browser. For the console checks, open the browser's developer tools, and in the Console choose the extension's frame (the frame whose URL ends in `content/index.html`) as the context.

| # | Check | How | Expected |
|---|---|---|---|
| 1 | **Geist loaded** (not a fallback) | Console: `[...document.fonts].map(f => f.family + ": " + f.status)` | `Geist: loaded`. If it says `error`, look in the Console for a CORS message about the `.woff2` file. |
| 2 | **Japanese in gothic** (ja workbook) | Elements → select a Japanese label → Computed → Rendered Fonts | Hiragino Sans / Hiragino Kaku Gothic ProN (Mac), Meiryo (Windows). Never a serif or Mincho face. |
| 3 | **Light/dark follows Tableau** | Switch the Tableau theme setting, then reload the view (Tableau has no theme-change event, so the app reads it when it opens) | The app's theme matches Tableau's. Console: `tableau.extensions.environment.theme` |
| 4 | **Data source found by name** | Look at the page | No "Couldn't connect to the data source." message at the top. No `[data]` errors in the Console. |
| 5 | **`queryAsync` returns numbers** | KPIs and table show values. Console (replace the names with yours): see the snippet below | `typeof row.revenue` is `"number"` |
| 6 | **Errors show on screen** | Publish one more copy with a wrong `tableauDataSourceName` (for example `"Wrong name"`), or open the app with no data source wired | One message at the top of the page; KPIs show `—`; chart and table keep empty frames. The Console says `No data source named "Wrong name" in this workbook (found: …)`. The page is never blank. |
| 7 | **Package size limit** | Compare `maxSizeBytes` with the `.twbx` size | Record both. |

Snippet for check 5:

```js
const all = await tableau.extensions.workbook.getAllDataSourcesAsync()
const ds = all.find((d) => d.name === "Sales")
const result = await ds.queryAsync({
  fields: [{ fieldCaption: "Sales", function: "SUM", fieldAlias: "revenue" }],
})
console.log(result.data, typeof result.data[0].revenue)
```

### What was already checked locally

Before the trial, the Tableau build was run on a local copy of the package inside a sandboxed iframe (a `null` origin, like a Data App) with a fake Extensions API:

- The scripts and stylesheet load as classic (non-CORS) requests, and the app renders.
- **The showcase brings its fonts as a script** (`assets/fonts.js`, since 2026-12-25): the copy above blocks the font file, and data: URLs are blocked by the CSP. In the showcase check 1 must say `Geist: loaded`. The standard template (`starter/`) still ships the font as a file, as follows.
- **The font is the one request made in CORS mode.** Without an `Access-Control-Allow-Origin` header on the `.woff2` response it is blocked, and the page falls back to the system fonts (still no serif). Whether Tableau sends that header is what check 1 finds out.

## Results

| # | Check | en | ja | Notes |
|---|---|---|---|---|
| 1 | Geist loaded | | | |
| 2 | Japanese in gothic | — | | |
| 3 | Light/dark follows Tableau | | | |
| 4 | Data source found by name | | | |
| 5 | `queryAsync` returns numbers | | | |
| 6 | Errors show on screen | | | |
| 7 | `maxSizeBytes` / `.twbx` size | | | |

Tableau Cloud version: ______ · Browser: ______ · Date: ______
