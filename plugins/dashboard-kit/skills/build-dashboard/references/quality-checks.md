# Quality checks

Machine checks first, because they are fast and certain. Then the AI review. Run everything from the project root.

## 1. Machine checks

Run every command in the Checks table of `CLAUDE.md`, in its order. All must pass before the review. Do not
loosen a rule, skip a test or edit DESIGN.md to get a pass.

## 2. Code review with skills

1. Run the `web-design-guidelines` skill on the screen's files (`src/views/`, `src/components/`, not
   `src/components/ui/`). Fix every finding that applies.
2. Run the `break-ui` skill on the screen as `<screen> + fix`: worst-case data through the data layer (long
   category names, zero rows, one row, huge and negative values, missing values), then its fixes. Do not stop
   for its "Decisions for you": list them in the completion report.
   - The worst-case data lives only behind the sample source, `src/lib/data/source-sample.ts` (for example a
     `?data=worst` URL parameter, like `?state`). The Tableau build replaces that file, so the data never ships.
     Never import a fixture from a screen or a component.
   - A toggle, if break-ui adds one, renders only when `import.meta.env.DEV` is true and uses DESIGN.md tokens.
   - `check:package` fails if "worst case" text reaches the build.
3. Run the machine checks again if anything changed.

## 3. Screenshots

Start the dev server (`npm run dev`, port 3000; `.claude/launch.json` has the same command). Take screenshots in
the first way that works:

1. **Built-in browser** of Claude Code (preview), if this session has it.
2. **agent-browser**, if it is installed (`agent-browser --help`).
3. Neither: ask the user to open `http://localhost:3000/qa.html` and look at it with you. Score only what they
   confirm, and say in the report that you could not see the screen yourself.

Pages and settings (the dev server ignores these parameters in builds):

- `http://localhost:3000/index.html?theme=light&locale=<lang>` and `theme=dark`, add `&mode=demo` in demo mode.
- Widths **375, 1440 and 3440**, full page. `qa.html` shows all three side by side with switches.
- The other display language at 1440 light, to catch text that does not fit.
- States at 1440: `?state=loading`, `empty`, `error`, `kpi-error`, `source-error`.
- Linking: a row selected and a date hovered, at 1440.

Save them in `qa-screenshots/` (ignored by Git). Look at every image you score; reading the code is not seeing
the screen.

## 4. Self-review with the rubric

1. Open the gallery examples named in the spec. Put each screenshot next to its closest example.
2. Score every item in [rubric.md](rubric.md) from 1 to 5, with the evidence for each score.
3. **Pass: every item 4 or higher.** If an item is under 4, fix the causes, take new screenshots and score
   again. **At most two rounds of fixes.** After the second round, stop fixing: an item still under 4 goes into
   the report as a remaining issue.

## 5. Motion review (demo mode only)

Read `SKILL.md` and `STANDARDS.md` in the `review-animations` folder of this plugin's skills folder, next to
this skill: `<build-dashboard base directory>/../review-animations/SKILL.md` and `…/STANDARDS.md`, where the base
directory is the one shown when build-dashboard loaded (not the project folder). Review the showpiece code with
them. That skill does not run on its own; read its files. DESIGN.md
wins where they differ (for example, DESIGN.md allows a count-up in demo mode). Check that
`prefers-reduced-motion: reduce` shows the final values at once.

## Completion report

In the user's language, in this order. Then stop.

1. **What was built**: screens, and how they follow the approved spec. Any change from the spec, and why.
2. **Screenshots**: 1440 light and dark, 375, in the display language (paths, or the images themselves).
3. **Checks**: each machine check with pass or fail; the main findings of web-design-guidelines and break-ui, and
   what was fixed.
4. **Scores**: the rubric table, after the last round:

   | Item | Score | Evidence | Compared with |
   |---|---|---|---|
   | Information priority | 4 | … | Gallery 1 |

   With the number of rounds used (0, 1 or 2) and the result: pass, or not passed.
5. **Remaining issues**: every item under 4, what is wrong, and what would fix it. If there are none, say "None".
   Never call the screen passed when an item is under 4.
6. **Next step**: publishing (handover to `tableau-data-app-authoring`) when the user is ready.
