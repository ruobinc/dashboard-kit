# dashboard-kit

A Claude Code plugin and a starter app that let anyone in the company build high-quality web dashboards.

日本語: [README.ja.md](README.ja.md)

- `starter/` — dashboard starter built with Next.js (App Router), Tailwind v4 and shadcn/ui (Base UI)

## Prerequisites

- Node.js 22.18 or later (tests run TypeScript with Node's built-in type stripping)
- Network access to ui.shadcn.com (required by `shadcn init` / `shadcn add`)
- Claude Code v2.1.281 or later (`.claude/settings.json` uses `"attribution": false`)

## Display language

Set `locale` in `starter/src/dashboard.config.ts` to `"en"` (default) or `"ja"`. The currency is a separate setting (`currency`, default `"USD"`).
To add a language, add `starter/src/i18n/messages/<code>.ts` and one entry in `starter/src/i18n/locales.ts`.

## Data source

The starter reads `starter/data/sample.csv` by default. To use Tableau, copy `starter/.env.example` to `starter/.env.local` (ignored by Git), set `DATA_SOURCE=tableau` and fill in the `TABLEAU_*` values. Tableau credentials stay in server-side environment variables only. Map your column names or Tableau field captions in `starter/src/lib/data/fields.ts`.
