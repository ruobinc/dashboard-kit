# Project rules

A showcase dashboard that runs inside Tableau as a Data App (Vite, React, Tailwind v4, Base UI, SVG + d3-hierarchy).
To build or change the dashboard, use the `dashboard-kit:showcase` skill; it holds the procedure. These rules always apply.

## Design

- **`DESIGN.md` comes first.** Follow it over any skill, sample or habit. Never edit it. If a request conflicts with
  it, follow DESIGN.md and tell the user.
- **No color values in code.** Colors exist only as CSS variables in `src/globals.css`; components use them through
  Tailwind classes or `var(--…)`. No hex, rgb, oklch or Tailwind palette classes such as `text-blue-600`.
- Display text comes from the locale files in `src/i18n/messages/` (every locale), never inline strings.

## Tableau Data App

- No credentials, secrets or environment variables anywhere, `.claude/launch.json` included. Queries run in
  Tableau as the viewing user.
- No external URLs, no `fetch()` of the app's own files, no URL routing. `npm run check:package` enforces this.
- The screen gets data through `src/showcase/data/`; field names live only in `src/lib/data/fields.ts`.
- **To show a new data set, read `SHOWCASE.md` first.** A data set is four files: `data/showcase.csv`,
  `src/lib/data/fields.ts`, `src/showcase/recipe.ts` and `src/i18n/messages/showcase.ts`. The look is fixed in the
  Stage, the parts, the chart and `globals.css`; never change those for a data set.

## Language

- Write every file in English: code, comments, docs, commit messages.
- Talk with the user in the user's language.

## Checks

Run all of these before saying a change is done. Fix the cause; never loosen a check.

| Command | Checks |
|---|---|
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint |
| `npm run lint:design` | DESIGN.md against the design.md spec |
| `npm run check:theme` | `globals.css` matches DESIGN.md; no color values in `src/` |
| `npm test` | Model, layout, morph, adapter and check:showcase tests |
| `npm run check:showcase` | Showcase rules (styles, positioning, tokens, SVG geometry, looks, recipe, and the recipe on `data/showcase.csv`: does the layout fit, do its numbers agree with the file) |
| `npm run build` | The Tableau build in `dist/` |
| `npm run check:package` | The build is a valid Data App package (run after `build`) |

`npm run dev` serves the screen at http://localhost:3000, on `data/showcase.csv` when it exists, otherwise on
synthetic retail data. `npm run import -- "<file>"` makes that file from an Excel workbook or a CSV. `npm run pick` prepares the pick page (`/pick/` on the dev server) where the user chooses the
layout and the look; `npm run pick -- --apply` writes the choice into the recipe. `npm run shots -- --out <folder>` takes the review screenshots (dev server running).
