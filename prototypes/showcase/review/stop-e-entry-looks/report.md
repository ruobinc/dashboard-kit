# Stop E — One entry command and four looks

The first step of the kit's new core (owner's interview, 2026-12-20): **one command, two stops**. The user gives
data, says what the screen is for and what to show most, picks one of three looks by their images, and gets a
finished showcase. A template is a layout × a look; there is one layout today (the Stage), and this stop adds the
look system and the first four looks. Owner's choices for this stop: entry + four looks first (chart types next);
every deal shows one dark look; Geist Serif for Latin headings in Editorial Paper only; grow the looks gradually
toward 8 layouts × 20+ looks in a year.

## 1. The look system

A look is the surface of the screen: colors, panels, heading font, figure weight, backdrop and motion. It replaces
the palette (`recipe.palette` → `recipe.look`).

| Where | What |
|---|---|
| `src/globals.css` `[data-look="<name>"]` | The 22 color tokens as before, plus 7 surface tokens: `--panel-alpha`, `--panel-blur`, `--panel-radius`, `--panel-shadow`, `--heading-font`, `--figure-weight`, `--backdrop`. Surface tokens hold no color of their own (only `var()` and `color-mix`). Used through four classes: `.look-panel` (FloatingPanel), `.look-backdrop` (one layer in the Stage), `.look-heading` (title, panel titles), `.look-figure` (the headline number). |
| `src/showcase/looks.ts` | `LOOKS` and `LOOK_MOTION`: per look a length (600–900 ms) and an easing character (calm, bouncy, heavy, crisp). `morph.ts` takes the motion; exit and entry fades keep their share of the move. |
| `looks/<name>.md` | The description the AI reads (only the chosen one): front matter `name, title, tone, summary, keywords`, then when it fits, what the viewer sees, when to avoid. 1.2–1.4 KB each (limit 8 KB). |
| `looks/<name>.png` | The fixed sample image: retail data, first view, 1440 × 900, en. `npm run look-images` retakes them. |

The four looks (sample images in `looks/`, more in `images/`):

| Look | Tone | Surface | Type and figures | Motion |
|---|---|---|---|---|
| Editorial Paper | light | Warm paper `#f5f1ea` with a still halftone grain; opaque panels, small corners, a hairline shadow. Dusk series. | Latin headings in Geist Serif; figures medium | 850 ms, ease-in-out |
| Tactile Pop | light | Bright `#f5f5f5`; solid white panels, 24 px corners, on a crisp 4 px press lip (revision 1). Coast series; positive is the kit's blue. | Geist; figures bold | 700 ms, ease-out with ~4% overshoot |
| Obsidian Stage | dark | Near-black `#0d1117` with a soft pool of light behind the chart; panels a step lighter at 86% with blur. New bright series, tuned for the dark stage (chroma of 2–5 lowered about 13% in revision 1). | Geist; figures light | 900 ms, ease-in-out (quint) |
| Precision Glass | light | Cool `#e9eef3` with two soft color pools; frosted white panels at 62% with 20 px blur. Harbor series. | Geist; figures regular | 650 ms, ease-out (quart) |

Color numbers (`npm run check:showcase -- --report`; panels measured at each look's own alpha):

| Measure | editorial-paper | tactile-pop | obsidian-stage | precision-glass |
|---|---|---|---|---|
| ink on panel (≥ 7) | 14.10 | 8.44 | 14.82 | 15.64 |
| ink on stage (≥ 4.5) | 12.73 | 7.74 | 16.08 | 14.15 |
| ink-muted on panel / stage (≥ 4.5) | 5.93 / 5.36 | 5.74 / 5.26 | 6.99 / 7.58 | 6.80 / 6.15 |
| on-accent on accent (≥ 4.5) | 9.14 | 8.44 | 9.06 | 8.39 |
| positive / negative on panel (≥ 4.5) | 5.10 / 5.11 | 5.19 / 4.83 | 7.56 / 8.31 | 5.63 / 5.03 |
| closest series pair, OKLab (≥ 0.1) | 0.101 (2–6) | 0.107 (1–4) | 0.112 (3–6) | 0.117 (5–6) |
| … under deuteranopia (≥ 0.04) | 0.086 (2–3) | 0.082 (2–5) | 0.050 (3–6) | 0.073 (5–6) |
| … under protanopia (≥ 0.04) | 0.059 (2–6) | 0.099 (1–4) | 0.063 (2–6) | 0.093 (1–4) |

## 2. Dealing three candidates

`npm run deal -- --purpose "<purpose>" --show "<what to show most>"` (`scripts/deal-looks.mjs`):

- Candidates are layout × look. Layouts declare the date grains they fit (the Stage: daily and monthly); a layout
  that does not fit the data is left out. With one layout, all three candidates use the Stage.
- Three different looks, **always exactly one dark**, so the user is never asked where the demo takes place.
- Looks are ranked by how many of their keywords (en and ja) appear in the purpose and what to show; ties keep the
  order of `looks.ts`; the best is marked recommended and listed first. The same input always deals the same cards.
- Images are fixed samples (fast, no build per candidate). The user's own data in a candidate: the dev server at
  `?look=<name>` (dev only).

Deals for three purposes: `images/deal-customer-demo.png` ("顧客向けデモ" → Editorial Paper, Tactile Pop,
Obsidian Stage), `images/deal-saas-demo.png` (Precision Glass first), `images/deal-booth.png` ("展示会のブースで流す"
→ Obsidian Stage first). These sheets are made for this review only; the skill shows the image paths and titles.

## 3. The entry command

New skill `plugins/dashboard-kit/skills/showcase/SKILL.md` (`/dashboard-kit:showcase [csv] [purpose]`):

1. Read the request. Ask only purpose and what to show most, in one AskUserQuestion call, and only if missing. No
   data → sample data, said in one line. Language from the user; currency asked only when unclear.
2. Set up the project (setup script, `--template=showcase`) when the folder is not one, without asking.
3. Profile the CSV and write the four files by `SHOWCASE.md`; what to show most decides the first view.
4. Deal → **stop 1**: three looks with image paths, summaries and live links; the user picks; only the chosen
   look's file is read; `look` is set.
5. Checks, screenshots, RUBRIC with the chosen look's sample image (at most two fix rounds).
6. Completion report → **stop 2**; then change requests directly. Publishing to Tableau is optional.

`build-dashboard` now sends showcase projects to this skill (its old three-stop showcase path is replaced by a
pointer); `setup-dashboard` and both READMEs describe the looks and the command.

## 4. Decisions changed by this stop

- **Dark is allowed in the showcase** (was light only): Obsidian Stage, one in every deal (owner).
- **Geist Serif** is bundled for Latin headings in Editorial Paper only (owner). `DESIGN.md` Typography names this
  one exception; Japanese headings stay gothic; never Mincho. `check:package` now allows exactly Geist and Geist
  Serif, each with its OFL license next to it (`public/licenses/geist-serif.OFL.txt`, `THIRD_PARTY.md`).
- The examples move to looks: retail → Editorial Paper, hr-monthly → Tactile Pop, web-traffic and support-desk →
  Precision Glass. `docs/gallery/` is retaken; the `coast-*` images are now `tactile-pop-*`.

## 5. Checks

`check:showcase` rule 7 now covers looks: every color and surface token in each block; no color values in surface
tokens; `--panel-alpha` 0.5–1 and contrast measured at that alpha; `looks.ts`, `globals.css` and `looks/*.md`
name the same looks; each description at most 8 KB with complete front matter and a tone that matches its stage;
a sample image per look; at least one light and one dark look. New tests: rule 7 (two tests: look blocks and look files), the deal (5 tests),
every look's motion length and exact landing, and the easing overshoot (at most 8%).

| Command | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run lint` | pass |
| `npm run lint:design` | pass (0 errors, 0 warnings) |
| `npm run check:theme` | pass (68 color tokens) |
| `npm test` | pass (84 tests after revision 1) |
| `npm run check:showcase` | pass (4 looks, rules 1–3 and 5–9; rule 10 runs per example in the tests) |
| `npm run build` | pass (fonts: Geist 28.7 KB, Geist Serif 47.9 KB) |
| `npm run check:package` | pass |
| `node scripts/sync-template.mjs --check` | pass (after sync) |

## 6. Images

`images/<look>-…`: per look, the treemap in ja (`view-4-ja-1440`), the bubbles hover (`hover-view-5-1440`), a
filtered screen, the narrow band (`view-1-en-1280x720`), the wide band (`view-1-ja-1920`) and morph frames
(`morph-frames-1440`, at a quarter, half and three quarters of each look's own motion length). The first view of each look is `looks/<look>.png`.

## 7. For the reviewer

1. Are the four looks different enough that three dealt images never look like one screen in three colors?
   Which look is weakest, and what in it (not new looks) would set it apart?
2. Obsidian Stage: is the dark stage readable on a projector (grid, muted text, the light pool), and is the bright
   series calm enough?
3. Is the deal rule right: always one dark, keyword ranking, fixed sample images plus the live `?look=` preview?
4. The entry skill: are the two stops really the only ones? Is anything asked that need not be, or missing?
5. Does the look system stop the AI from choosing visual values (looks are files the user picks; surface tokens
   hold no colors; the build reads one look file)?

## Revision 1 (Gemini review: 0 Critical, 1 High, 3 Medium, 3 Low; owner's bug report and decisions)

| # | Finding | Sort | What changed |
|---|---|---|---|
| H1 | Morph frames ignored `--look` and assumed 750 ms | fix | `shots.mjs` passes the look to the morph page and samples at 1/4, 1/2, 3/4 of `LOOK_MOTION[look].ms`, captioned "… ms of 850 (editorial-paper)". All four `*-morph-frames-1440.png` retaken; each now shows its own look. |
| M2 | Deal keywords matched inside words ("it" in "items") and "web" counted twice | fix | `mentions()`: Latin keywords match whole words (three letters or fewer) or word starts; Japanese anywhere. Keywords deduplicated; the duplicate "Web" removed. Test: the skill's own "Which items lead" and "exhibition booth" deal as expected. |
| M3 | Precision Glass `--panel-border` equal to `--panel` | fix | `#d2dce6`: pills, divider and tooltip edges show again. |
| M4 | Currency could add a stop; SHOWCASE.md stopped the dev server the report links to | fix | Unclear currency: the language's usual currency until stop 1, asked in the same AskUserQuestion as the look. The dev server stays up through the report (SKILL.md and SHOWCASE.md agree). |
| L5 | Tactile Pop positive equal to ink; Obsidian grid faint and series loud | fix | Tactile Pop positive `#0072b2` (5.19 on panel). Obsidian `--grid` `#232c3a`; series 2–5 chroma lowered about 13% (OKLab; CVD 0.050 / 0.063). |
| L6 | `--grain` not passed; image paths relative to the project | fix | SKILL.md passes `--grain` from the profile and prefixes image paths with the subfolder it made. |
| L7 | `color(` missing from the surface check; Windows paths; stale font comment | fix | All three. |
| Later | `--backdrop-size` / `--backdrop-position` tokens; 1920 px shots | later / fix | Backdrop tiling tokens go to Later (when Blueprint comes). 1920 px ja shots are now in `images/`. |
| Owner | Grid lines | fix | The full-bleed background lines (every 48 px) are gone in every look; bar views keep their value rules. |
| Owner | Tactile Pop surface | fix | The soft floating shadow became a crisp 4 px press lip (owner chose it after Gemini's point that it read like Precision Glass). |
| Owner | Bug: the hover details of the last bar hid under the right panel | fix | The details were kept on the stage, not in the plot, so near the right edge they went under the floating panel. `tooltipPlace.ts` keeps them inside the plot safe area (right of the mark, else left, else the side with more room); 3 tests, and `images/fix-tooltip-last-bar-ja-1440.png` shows Sunday's bar. |

All images, `looks/*.png` and `docs/gallery/` are retaken after these changes.

## Later

- Spring motion (interruptible, velocity carried over), unified select and highlight, number roll: the experience
  foundation stop.
- New chart forms on the Stage: slope/dumbbell, calendar heatmap, waffle, beeswarm (the next stop).
- Two more looks per stop toward 8 (Swiss Poster, Blueprint next), then 20+.
- A machine check that every dealt image is visibly different (for example, a mean color distance).
- `--backdrop-size` and `--backdrop-position` surface tokens, so pattern backdrops stay declarative (Gemini).
