# Stop B — Guide, two more data sets, kit integration

The showcase is now a second template of the kit. A new data set is four files, chosen by following
`SHOWCASE.md`. Sonnet (a fresh Sonnet 5.5 agent that saw only the project, `SHOWCASE.md` and the retail example)
wrote the recipes of two new data sets; after one round of fixes to the guide and the checks, both pass every
check and look like the same product.

## What changed

**A data set is four files** (everything else is the fixed look):

| File | Holds |
|---|---|
| `data/showcase.csv` | Dev data. Without it the dev server uses the synthetic retail rows |
| `src/lib/data/fields.ts` | Logical names → CSV columns and Tableau captions |
| `src/showcase/recipe.ts` | The recipe (unchanged shape since stop A, plus `filterOrder`) |
| `src/i18n/messages/showcase.ts` | The screen's text, en and ja (split out of `en.ts` / `ja.ts`; `ja` is typed as `en`) |

**New in the project**

- `SHOWCASE.md`: how to read a data set and write its four files (roles, data shape → view form, KPIs, palette,
  text lengths, checks).
- `examples/retail`, `examples/web-traffic`, `examples/support-desk`, each the four files (the two new ones with a
  seeded `generate.mjs`); `npm run example -- <name>` copies one in.
- `npm run profile -- <file.csv>`: every column's kind, distinct values, ranges, and every text value up to 30.
- `check:showcase` **rule 10**: when `data/showcase.csv` exists, the recipe runs on it. A detail with several
  values for one bucket, or no previous period, fails; folds into Other are printed as notes.
- `scripts/examples.test.mjs` (in `npm test`): every example's recipe is valid, its text names every view and KPI
  in both locales, it has no data problems, and its totals agree under every tab.
- The model tests no longer depend on the active data set (they carry their own retail recipe), so a user's
  project keeps passing `npm test` after its data changes.
- `docs/gallery/`: six reference screenshots of the three examples. `docs/dashboard-spec.md` is now a showcase
  spec (data, recipe tables, notes).
- Engine: `filterOrder` (tab order for ordered values); compact count figures with one decimal in panels
  (`3.0万` next to `3.8万`); a detail that varies within a bucket is dropped and reported.

**In the plugin**

- `scripts/sync-template.mjs` syncs two templates: `starter/` → `template/` and `prototypes/showcase/` →
  `template-showcase/` (without `review/`, except `RUBRIC.md`).
- `setup-dashboard`: a new step asks Standard or Showcase; `setup.mjs --template=showcase`.
- `build-dashboard`: a project with `SHOWCASE.md` follows `references/showcase.md` (interview → spec → the four
  files → checks, shots and rubric with the gallery → report; the same three stops).
- End to end: `setup.mjs --template=showcase` into an empty folder, `npm ci`, all eight checks pass there; then
  `npm run example -- support-desk`, `check:showcase` and `typecheck` pass.

## Sonnet runs

Each run: a fresh Sonnet agent, told to follow `SHOWCASE.md`, write the three example files, run
`npm run example`, `typecheck` and `check:showcase` until they pass, and report what was unclear. It did not see
the screen; I took and judged the screenshots.

### Round 1 (files and two images kept in `round-1/`)

Both passed typecheck and check:showcase at once, but the screenshots showed five problems the checks could not
see:

| # | Seen in | Problem | Fixed by |
|---|---|---|---|
| R1 | `round-1/web-traffic/shots/view-1-1440.png` | Ranking detail `country` for pages: a page has visitors from many countries, so the detail line showed one arbitrary country ("Home · France") | Engine drops a detail that varies within a bucket; check:showcase rule 10 fails on it; the guide says a detail has one value per ranked thing |
| R2 | same | KPI name "Revenue / session" cut to "Revenue / sessi…" | Guide: KPI names about 14 / 7 characters, with examples |
| R3 | `round-1/web-traffic/shots/view-1-ja-1280x720.png` | `3万` next to `3.8万` in a column | Compact count figures always have one decimal |
| R4 | `round-1/support-desk/shots/view-2-1440.png` | Priority tabs alphabetical: High, Low, Normal, Urgent | `filterOrder` in the recipe; guide row for it |
| R5 | same | "Feature req…" cut in the series panel; "70.77" with no unit | Guide: give long values a shorter en name; put a unit in a `decimal` KPI's name |

Sonnet's own notes (where the files go, the `./types` import, Tableau captions, which values need display names,
the full value list) were answered in the guide and in `npm run profile`.

### Round 2 (the committed examples)

Fresh agents, from scratch, with the revised guide. Both passed on the first try.

| | web-traffic | support-desk |
|---|---|---|
| Measure | sessions (count) | tickets (count, good down) |
| Series | channel (7 → top 5 + Other) | category (5) |
| Tabs | device (3) | priority (4, ordered Low → Urgent) |
| Ranking | page, detail section | agent, detail team |
| KPIs | conversions; conv. rate; revenue / session | resolve (min); reopen rate |
| Views | day, weekday (bars); page (treemap, section); section (bubbles); country (treemap) | day, hour, weekday (bars); agent (treemap, team); channel (bubbles) |
| Palette | harbor | harbor |
| check:showcase notes | series channel folds into Other | none |

## Images

`web-traffic/` and `support-desk/` each hold the full `npm run shots` set (16 images): every view at 1440, hover
on each, 1280 × 720 en and ja, 1920 ja, a filtered state, and the labelled morph frames. Views are numbered in
recipe order (web-traffic: 1 day, 2 weekday, 3 page, 4 section, 5 country; support-desk: 1 day, 2 hour,
3 weekday, 4 agent, 5 channel). The retail screen was shot again and compared with stop A: identical except for
up to 14 anti-aliased pixels on bubble rings, the same jitter seen between runs of one build.

## Checks

| Check | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run lint` | pass |
| `npm run lint:design` | pass (0 errors, 0 warnings) |
| `npm run check:theme` | pass (68 tokens) |
| `npm test` | 50 / 50 pass (3 of them the examples) |
| `npm run check:showcase` | pass (rules 1–3, 5–10) — also for each example after `npm run example` |
| `npm run build` | pass; `app.js` 328.8 kB (gzip 110.3 kB) |
| `npm run check:package` | pass; package 384.1 KB, no synthetic data |
| `node scripts/sync-template.mjs --check` | both templates match their sources |
| New showcase project from `setup.mjs` | `npm ci` and all eight checks pass |

## Self-review (round 2, both data sets)

| # | Item | web-traffic | support-desk | Evidence |
|---|---|---|---|---|
| 1 | Layout fidelity | 4 | 4 | Panels in their slots at 1280, 1440, 1920 (`view-1-ja-1280x720`, `view-2-ja-1920`); marks inside the plot |
| 2 | Color | 4 | 4 | Harbor tokens only; six series told apart by legend and hover (`web-traffic/view-1-1440`); good-down measure shows a rise in orange (`support-desk/view-1-1440`) |
| 3 | Spacing and type | 4 | 4 | Type steps only; ja fits. One cut name left: "Organic sea…" in the web-traffic series panel (the agent did not shorten it) |
| 4 | Information priority | 4 | 4 | No numbers on the chart; hover on every form (`hover-view-*`); each view answers one question (hourly peaks, top pages, channel mix) |
| 5 | Transitions | 4 | 4 | Same morph (`morph-frames-1440`), labelled frames |
| 6 | Linking | 4 | 4 | Tabs and checkboxes move every part (`filtered-1440`); ordered priority tabs |
| 7 | Honesty | 5 | 5 | Totals agree under every tab (examples test); no misleading detail (rule 10) |
| 8 | Data App and language | 5 | 5 | All checks pass; en and ja complete (typecheck and examples test) |

Every item is 4 or higher. Known small items: "Organic sea…" (could be shortened with a `values` entry), and the
Tableau captions in both examples are placeholders the guide tells the user to confirm.

## Not done (Later)

- Running the full `build-dashboard` skill end to end with Sonnet through Claude Code (`claude -p` is not signed
  in inside this container; the Sonnet runs were agents following the guide).
- Moving the showcase source out of `prototypes/` (it now feeds a template; a rename is a separate change).
- Reading Excel directly; a week grain for periods over 31 days.

## Revision 1 (Gemini review, 2026-12-20)

| # | Severity | Finding | Decision | What changed |
|---|---|---|---|---|
| F1 | High | `locale` / `currency` in `dashboard.config.ts` missing from the guide; the showcase path contradicted "four files only" | Fix | `SHOWCASE.md` section 1 names the two settings (ask for the currency when the data has money); `references/showcase.md` asks the currency in the interview and lists the settings in Build |
| F2 | High | No Coast image in the gallery | Fix | `docs/gallery/coast-support-desk-hour.png` and `coast-support-desk-agent-hover-ja.png` (support desk with `?palette=coast`); the interview names them |
| F3 | High | "Organic search" cut; the guide's 14 characters too generous; no check | Fix | Guide: series names about 11 / 6. Example gives "Organic search" the en name "Organic" (`web-traffic/view-1-1440`). `check:showcase` prints a note for view, KPI, series and tab names longer than their slot fits (tabs by how many share the bar); test in `check-showcase.test.mjs` |
| F4 | Medium | Treemap 10–60 too wide; small cells lose names | Fix (guide) | Best 10–24; past about 25 the small cells lose names (hover still works). The label-size rule in the layout is unchanged, so the retail screen stays identical |
| F5 | Medium | Guide silent on rule 10; sample-data branch unclear | Fix | Section 9 describes rule 10 and the notes; `references/showcase.md` step 2 runs `npm run example -- <name>` when the user chose sample data |
| F6 | Medium | build-dashboard description does not name SHOWCASE.md | Fix | Description mentions showcase projects and SHOWCASE.md |
| F7 | Low | "rules 1–3 and 5–10" also when rule 10 did not run | Fix | Without `data/showcase.csv`: "rules 1–3 and 5–9 (rule 10 skipped: no data/showcase.csv)" |
| F8 | Low | Two decimals for minutes; 101 % from rounding | Later | Recorded in decisions.md (a decimals option for KPIs) |

`web-traffic/` was shot again after F3 (the other images are unchanged apart from the "Organic" name). All eight
checks pass (tests 51 / 51) and both templates match their sources.
