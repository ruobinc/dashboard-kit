# dashboard-kit

A Claude Code plugin and a starter app that let anyone in the company build high-quality dashboards, published as Tableau Data Apps.

日本語: [README.ja.md](README.ja.md)

- `starter/` — dashboard starter built with Vite, React, Tailwind v4 and shadcn/ui (Base UI). It runs inside Tableau as a Data App and queries Tableau data with `queryAsync()`. See [starter/README.md](starter/README.md).
- `plugins/dashboard-kit/` — the Claude Code plugin: the `build-dashboard` workflow skill and the bundled skills it uses (licenses in [plugins/dashboard-kit/THIRD_PARTY.md](plugins/dashboard-kit/THIRD_PARTY.md)).
- `docs/publish-trial.md` — how to publish the starter to Tableau Cloud once and what to check.

## Recommended model

Use **Sonnet 5.5 with effort high** in Claude Code (choose both in `/model`). The workflow is written so this model follows it step by step. The project settings do not set the model or the effort, so choose them yourself.

## Prerequisites

- Node.js 22.18 or later (tests run TypeScript with Node's built-in type stripping)
- Network access to ui.shadcn.com (required by `shadcn init` / `shadcn add`)
- Claude Code v2.1.281 or later (`.claude/settings.json` uses `"attribution": false`)
- To publish to Tableau:
  - Tableau Cloud 2026.3.1 or later, with Data Apps (extension packages) allowed on the site, and publishing rights
  - **tableau-plugin** for Claude Code (the `tableau-data-app-authoring` skill). It is a separate install; dashboard-kit does not bundle it.
  - **Tableau MCP** connected, with the `scaffold-data-app`, `publish-workbook` and `request-workbook-upload` tools
  - The `build-dashboard` skill hands publishing over to these two; it does not repeat their steps.

## Building a dashboard

Ask Claude Code for the dashboard you want. The `build-dashboard` skill runs the work and stops for you three times:

1. **Interview**: multiple-choice questions on the purpose, audience, questions to answer, data, mode and display language. You confirm the answers.
2. **Spec**: it writes `starter/docs/dashboard-spec.md` (screens, KPIs, chart types, annotations, linking, states, showpiece, data fields). You approve it.
3. **Build and checks**: it builds the screens, runs the checks in `starter/CLAUDE.md`, reviews the code, takes screenshots and scores them with a rubric (every item 4 of 5 or higher to pass, at most two rounds of fixes). It reports the screenshots, results, scores and any remaining issues.

Publishing comes after, when you ask for it.

## Display language

Set `locale` in `starter/src/dashboard.config.ts` to `"en"` (default) or `"ja"`. The currency is a separate setting (`currency`, default `"USD"`).
To add a language, add `starter/src/i18n/messages/<code>.ts` and one entry in `starter/src/i18n/locales.ts`.

## Mode and chart samples

Set `mode` in `starter/src/dashboard.config.ts` to `"standard"` (default: only quick hover and focus feedback) or `"demo"` (adds one showpiece per screen, such as KPIs counting up). Reduced-motion settings stop all motion in both modes.

With `npm run dev`, `http://localhost:3000/samples.html` shows one sample per chart type (bars, stacked bar, difference bar, ranking list, bullet, small multiples, heatmaps, annotated lines, demo-mode motion), with theme, language and mode switches. The rules for choosing a chart, writing headlines and annotations, and linking charts are in `starter/DESIGN.md`. The page is for development only and is never built.

## Data source

`npm run dev` uses the bundled sample data (`starter/data/sample.csv`). The Tableau build (`npm run build`) queries the data source wired into the Data App workbook, found by the name in `tableauDataSourceName` (`starter/src/lib/data/fields.ts`). Map Tableau field captions in the same file. Queries run in Tableau as the viewing user, so the app holds no credentials, secrets or environment variables.

## Trial publish

See [docs/publish-trial.md](docs/publish-trial.md): build, scaffold the Data App, put the build in `content/`, set the data source name, package as `.twbx`, publish, then run the checks and record the results.
