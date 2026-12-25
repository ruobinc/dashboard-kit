# dashboard-kit

A Claude Code plugin and a starter app that let anyone in the company build high-quality dashboards, published as Tableau Data Apps.

日本語: [README.ja.md](README.ja.md)

- `starter/` — dashboard starter built with Vite, React, Tailwind v4 and shadcn/ui (Base UI). It runs inside Tableau as a Data App and queries Tableau data with `queryAsync()`. See [starter/README.md](starter/README.md); third-party notices in [starter/THIRD_PARTY.md](starter/THIRD_PARTY.md).
- `prototypes/showcase/` — the showcase template: one full-screen demo screen (a large morphing chart, floating panels, values on hover) with eight looks (five light, three dark) the user picks from, and whose data is chosen by a short recipe. See [prototypes/showcase/README.md](prototypes/showcase/README.md) and [SHOWCASE.md](prototypes/showcase/SHOWCASE.md).
- `plugins/dashboard-kit/` — the Claude Code plugin: three skills. `showcase` goes from an Excel or CSV file to a finished demo screen in one command, `build-dashboard` builds a dashboard for daily work, and `setup-dashboard` copies the starter or the showcase template into a new project (third-party material in [plugins/dashboard-kit/THIRD_PARTY.md](plugins/dashboard-kit/THIRD_PARTY.md)).
- `.claude-plugin/marketplace.json` — makes this repository a plugin marketplace, so the plugin installs from it.
- `docs/publish-trial.md` — how to publish the starter to Tableau Cloud once and what to check.
- `docs/reference-skills.md` — the six skills from other projects that the kit used to carry: where they are, what they were picked for, what is left of them.

## Showcase templates

A showcase template is a layout × a look: twenty-three layouts (**Stage**, one chart that morphs between views,
**Timeline**, the ranking racing through the period with a time scrubber, **Particles**, the total as dots that
fly into new groups, **Face-off**, two things side by side on two halves, **Split map**, circles by size and growth that split into the ones below
them, **Scene deck**, the views as full-screen
scenes with one huge figure each, **Drop**, every thing a ball that falls into its bin and can be thrown, **Magnets**, things
drawn to magnets for growth, size or a share, which the viewer moves, **Guess**, where the viewer draws the second half of the
period and the real line answers, **Zipper**, two running totals that open as they drift apart, **Hand of cards**, mixes laid on one another until only
the difference is left, **Strings**, lines that ring together when they move alike, **Balloons**, pulled up to see whom one would pass, **Droplets**, water that runs together into any sum, **Knock-out**, towers that lose one part at a time and change places, **Balance**, any things against
any others on two pans, **Water**, a level the viewer moves to see what stays above it,
**Flow**, the total as a river whose bars can be closed, **Trails**, things that wander by size and growth as time is pulled,
**Dice**, a box that rolls another number of every item to the front, **Turning town**, changes as pillars that fall together by part or by thing,
**Bead curtain**, strings to pull out to see what is left without one, and **Tablecloth**, pulled away to leave what is not common to all) and eight looks. `/dashboard-kit:showcase`
opens a page with every layout that fits the data, the best three first, with the user's own numbers in them to touch and pick. These are sample images
(`prototypes/showcase/looks/`, retaken with `npm run look-images` whenever a look or layout changes).

Stage, in every look:

| Editorial Paper | Tactile Pop |
|---|---|
| ![Editorial Paper](prototypes/showcase/looks/editorial-paper.png) | ![Tactile Pop](prototypes/showcase/looks/tactile-pop.png) |
| **Obsidian Stage** (dark) | **Precision Glass** |
| ![Obsidian Stage](prototypes/showcase/looks/obsidian-stage.png) | ![Precision Glass](prototypes/showcase/looks/precision-glass.png) |
| **Swiss Poster** | **Blueprint** (dark) |
| ![Swiss Poster](prototypes/showcase/looks/swiss-poster.png) | ![Blueprint](prototypes/showcase/looks/blueprint.png) |
| **Risograph** | **Aurora Night** (dark) |
| ![Risograph](prototypes/showcase/looks/risograph.png) | ![Aurora Night](prototypes/showcase/looks/aurora-night.png) |

Timeline, in two of them (every look has one: `looks/<look>.timeline.png`):

| Tactile Pop | Aurora Night (dark) |
|---|---|
| ![Tactile Pop timeline](prototypes/showcase/looks/tactile-pop.timeline.png) | ![Aurora Night timeline](prototypes/showcase/looks/aurora-night.timeline.png) |

Particles, in two of them (every look has one: `looks/<look>.particles.png`); it also fits a phone:

| Risograph | Aurora Night (dark) |
|---|---|
| ![Risograph particles](prototypes/showcase/looks/risograph.particles.png) | ![Aurora Night particles](prototypes/showcase/looks/aurora-night.particles.png) |

Face-off, in two of them (every look has one: `looks/<look>.faceoff.png`); it also fits a phone:

| Tactile Pop | Obsidian Stage (dark) |
|---|---|
| ![Tactile Pop face-off](prototypes/showcase/looks/tactile-pop.faceoff.png) | ![Obsidian Stage face-off](prototypes/showcase/looks/obsidian-stage.faceoff.png) |

Split map, in two of them (every look has one: `looks/<look>.splitmap.png`); it also fits a phone:

| Swiss Poster | Obsidian Stage (dark) |
|---|---|
| ![Swiss Poster split map](prototypes/showcase/looks/swiss-poster.splitmap.png) | ![Obsidian Stage split map](prototypes/showcase/looks/obsidian-stage.splitmap.png) |

Drop, in two of them (every look has one: `looks/<look>.drop.png`); it also fits a phone:

| Tactile Pop | Aurora Night (dark) |
|---|---|
| ![Tactile Pop drop](prototypes/showcase/looks/tactile-pop.drop.png) | ![Aurora Night drop](prototypes/showcase/looks/aurora-night.drop.png) |

Magnets, in two of them (every look has one: `looks/<look>.magnets.png`); it also fits a phone:

| Precision Glass | Obsidian Stage (dark) |
|---|---|
| ![Precision Glass magnets](prototypes/showcase/looks/precision-glass.magnets.png) | ![Obsidian Stage magnets](prototypes/showcase/looks/obsidian-stage.magnets.png) |

Guess, drawn and answered, in two of them (every look has one: `looks/<look>.guess.png`); it also fits a phone:

| Editorial Paper | Blueprint (dark) |
|---|---|
| ![Editorial Paper guess](prototypes/showcase/looks/editorial-paper.guess.png) | ![Blueprint guess](prototypes/showcase/looks/blueprint.guess.png) |

Zipper, in two of them (every look has one: `looks/<look>.zipper.png`); it also fits a phone:

| Swiss Poster | Aurora Night (dark) |
|---|---|
| ![Swiss Poster zipper](prototypes/showcase/looks/swiss-poster.zipper.png) | ![Aurora Night zipper](prototypes/showcase/looks/aurora-night.zipper.png) |

Hand of cards, in two of them (every look has one: `looks/<look>.cards.png`); it also fits a phone:

| Risograph | Obsidian Stage (dark) |
|---|---|
| ![Risograph hand of cards](prototypes/showcase/looks/risograph.cards.png) | ![Obsidian Stage hand of cards](prototypes/showcase/looks/obsidian-stage.cards.png) |

Strings, in two of them (every look has one: `looks/<look>.strings.png`); it also fits a phone:

| Precision Glass | Blueprint (dark) |
|---|---|
| ![Precision Glass strings](prototypes/showcase/looks/precision-glass.strings.png) | ![Blueprint strings](prototypes/showcase/looks/blueprint.strings.png) |

Balloons, in two of them (every look has one: `looks/<look>.balloons.png`); it also fits a phone:

| Tactile Pop | Aurora Night (dark) |
|---|---|
| ![Tactile Pop balloons](prototypes/showcase/looks/tactile-pop.balloons.png) | ![Aurora Night balloons](prototypes/showcase/looks/aurora-night.balloons.png) |

Droplets, in two of them (every look has one: `looks/<look>.droplets.png`); it also fits a phone:

| Editorial Paper | Obsidian Stage (dark) |
|---|---|
| ![Editorial Paper droplets](prototypes/showcase/looks/editorial-paper.droplets.png) | ![Obsidian Stage droplets](prototypes/showcase/looks/obsidian-stage.droplets.png) |

Knock-out, in two of them (every look has one: `looks/<look>.knockout.png`); it also fits a phone:

| Tactile Pop | Aurora Night (dark) |
|---|---|
| ![Tactile Pop knockout](prototypes/showcase/looks/tactile-pop.knockout.png) | ![Aurora Night knockout](prototypes/showcase/looks/aurora-night.knockout.png) |

Balance, in two of them (every look has one: `looks/<look>.balance.png`); it also fits a phone:

| Editorial Paper | Obsidian Stage (dark) |
|---|---|
| ![Editorial Paper balance](prototypes/showcase/looks/editorial-paper.balance.png) | ![Obsidian Stage balance](prototypes/showcase/looks/obsidian-stage.balance.png) |

Water, in two of them (every look has one: `looks/<look>.water.png`); it also fits a phone:

| Risograph | Blueprint (dark) |
|---|---|
| ![Risograph water](prototypes/showcase/looks/risograph.water.png) | ![Blueprint water](prototypes/showcase/looks/blueprint.water.png) |

Flow, in two of them (every look has one: `looks/<look>.flow.png`); it also fits a phone:

| Aurora Night | Tactile Pop |
|---|---|
| ![Aurora Night flow](prototypes/showcase/looks/aurora-night.flow.png) | ![Tactile Pop flow](prototypes/showcase/looks/tactile-pop.flow.png) |

Trails, in two of them (every look has one: `looks/<look>.trail.png`); it also fits a phone:

| Blueprint | Editorial Paper |
|---|---|
| ![Blueprint trail](prototypes/showcase/looks/blueprint.trail.png) | ![Editorial Paper trail](prototypes/showcase/looks/editorial-paper.trail.png) |

Dice, in two of them (every look has one: `looks/<look>.dice.png`); it also fits a phone:

| Aurora Night | Swiss Poster |
|---|---|
| ![Aurora Night dice](prototypes/showcase/looks/aurora-night.dice.png) | ![Swiss Poster dice](prototypes/showcase/looks/swiss-poster.dice.png) |

Turning town, in two of them (every look has one: `looks/<look>.town.png`); it also fits a phone:

| Aurora Night | Swiss Poster |
|---|---|
| ![Aurora Night turning town](prototypes/showcase/looks/aurora-night.town.png) | ![Swiss Poster turning town](prototypes/showcase/looks/swiss-poster.town.png) |

Bead curtain, in two of them (every look has one: `looks/<look>.curtain.png`); it also fits a phone:

| Precision Glass | Risograph |
|---|---|
| ![Precision Glass bead curtain](prototypes/showcase/looks/precision-glass.curtain.png) | ![Risograph bead curtain](prototypes/showcase/looks/risograph.curtain.png) |

Tablecloth, in two of them (every look has one: `looks/<look>.cloth.png`); it also fits a phone:

| Obsidian Stage | Tactile Pop |
|---|---|
| ![Obsidian Stage tablecloth](prototypes/showcase/looks/obsidian-stage.cloth.png) | ![Tactile Pop tablecloth](prototypes/showcase/looks/tactile-pop.cloth.png) |

Scene deck, in two of them (every look has one: `looks/<look>.deck.png`); it also fits a phone:

| Swiss Poster | Aurora Night (dark) |
|---|---|
| ![Swiss Poster scene deck](prototypes/showcase/looks/swiss-poster.deck.png) | ![Aurora Night scene deck](prototypes/showcase/looks/aurora-night.deck.png) |

## Recommended model

Use **Sonnet 5.5 with effort high** in Claude Code. The workflow is written so this model follows it step by step. The starter's project settings (`starter/.claude/settings.json`, copied into every new project) set `"effortLevel": "high"`, so the effort is already high. They do not set the model: choose Sonnet 5.5 yourself in `/model`.

## Prerequisites

- Node.js 22.18 or later (tests run TypeScript with Node's built-in type stripping)
- Network access to ui.shadcn.com, only to add a component the starter does not have (`shadcn add`)
- Claude Code v2.1.281 or later (`.claude/settings.json` uses `"attribution": false`)
- To publish to Tableau:
  - Tableau Cloud 2026.3.1 or later, with Data Apps (extension packages) allowed on the site, and publishing rights
  - **tableau-plugin** for Claude Code (the `tableau-data-app-authoring` skill). It is a separate install; dashboard-kit does not bundle it.
  - **Tableau MCP** connected, with the `scaffold-data-app`, `publish-workbook` and `request-workbook-upload` tools
  - The `dashboard-kit:build-dashboard` skill hands publishing over to these two; it does not repeat their steps.

## Install the plugin

In Claude Code v2.1.275 or later:

```
/plugin install dashboard-kit --marketplace ruobinc/dashboard-kit
```

On older versions, in two steps:

```
/plugin marketplace add ruobinc/dashboard-kit
/plugin install dashboard-kit@dashboard-kit
```

Claude Code fetches the plugin with your own Git access to this repository.

## Starting a project

Open Claude Code in an empty folder and ask it to set up a dashboard project (or run `/dashboard-kit:setup-dashboard`). It asks for the template: **Standard** (the starter: several screens, light and dark, charts chosen per question) or **Showcase** (one demo screen in one of eight looks, five light and three dark; 1280 px and wider; daily or monthly data). It copies the template into the folder, runs `npm ci` and the checks in the project's `CLAUDE.md`, and reports. If the folder already has files that would be replaced, it asks first and recommends a new subfolder. Then open Claude Code again in the project folder, so it reads the project's `CLAUDE.md`.

## Building a dashboard

In the project, ask Claude Code for the dashboard you want. The `/dashboard-kit:build-dashboard` skill runs the work and stops for you three times:

1. **Interview**: multiple-choice questions on the purpose, audience, questions to answer, data, mode and display language. You confirm the answers.
2. **Spec**: it writes `docs/dashboard-spec.md` (screens, KPIs, chart types, annotations, linking, states, showpiece, data fields). You approve it.
3. **Build and checks**: it builds the screens, runs the checks in `CLAUDE.md`, reviews the code, takes screenshots and scores them with a rubric (every item 4 of 5 or higher to pass, at most two rounds of fixes). It reports the screenshots, results, scores and any remaining issues.

For a showcase, run `/dashboard-kit:showcase` with your Excel or CSV file, as it is: it asks only what the screen is for and what to show most (and what the file leaves open, such as the month a business year begins in), sets up the project if needed, reads the file, writes the recipe (which columns are the measure, colors, tabs, ranking and views), opens a page where you touch the layouts that fit with your own numbers in them, and stops for you to pick one and a look, then finishes, checks and scores the screen and stops again with screenshots. That is the whole flow: two stops. Worked examples: retail, web traffic and support desk (daily), HR (monthly); weekly and quarterly data work too.

Publishing comes after, when you ask for it.

## Display language

Set `locale` in `starter/src/dashboard.config.ts` to `"en"` (default) or `"ja"`. The currency is a separate setting (`currency`, default `"USD"`).
To add a language, add `starter/src/i18n/messages/<code>.ts` and one entry in `starter/src/i18n/locales.ts`.

## Mode and chart samples

Set `mode` in `starter/src/dashboard.config.ts` to `"standard"` (default: only quick hover and focus feedback) or `"demo"` (adds one showpiece per screen, such as KPIs counting up). Reduced-motion settings stop all motion in both modes.

With `npm run dev`, `http://localhost:3000/samples.html` shows one sample per chart type (bars, stacked bar, difference bar, ranking list, bullet, small multiples, heatmaps, annotated lines, demo-mode motion), with theme, language and mode switches. The rules for choosing a chart, writing headlines and annotations, and linking charts are in `starter/DESIGN.md`. The page is for development only and is never built.

## Data source

`npm run dev` uses the bundled sample data (`starter/data/sample.csv`). The Tableau build (`npm run build`) queries the data source wired into the Data App workbook, found by the name in `tableauDataSourceName` (`starter/src/lib/data/fields.ts`). Map Tableau field captions in the same file. Queries run in Tableau as the viewing user, so the app holds no credentials, secrets or environment variables.

## For maintainers

`starter/` is the source of truth. The setup-dashboard skill carries a copy of it in `plugins/dashboard-kit/skills/setup-dashboard/template/`, and a copy of `prototypes/showcase/` (without `review/`, except `RUBRIC.md`) in `template-showcase/`; never edit those copies. After changing the starter or the showcase, commit (or `git add`) the change, then run from the repository root:

```bash
node scripts/sync-template.mjs          # copy the Git-tracked files into both templates
node scripts/sync-template.mjs --check  # exit 1 if a template is out of date
```

Raise `version` in `plugins/dashboard-kit/.claude-plugin/plugin.json` for each release: installed copies update only when the version changes. Check the plugin with `claude plugin validate plugins/dashboard-kit` and the marketplace with `claude plugin validate .`.

## Trial publish

See [docs/publish-trial.md](docs/publish-trial.md): build, scaffold the Data App, put the build in `content/`, set the data source name, package as `.twbx`, publish, then run the checks and record the results.
