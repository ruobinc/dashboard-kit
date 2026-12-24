# Quality checks

Machine checks first, because they are fast and certain. Then the AI review. Run everything from the project root.

## 1. Machine checks

Run every command in the Checks table of `CLAUDE.md`, in its order. All must pass before the review. Do not
loosen a rule, skip a test or edit DESIGN.md to get a pass.

## 2. Code review

1. **Rules**: read [bundled/web-interface-guidelines.md](bundled/web-interface-guidelines.md) in full from "Rules" on (a pinned copy; never fetch it) and
   the screen's files (`src/views/`, `src/components/` and `src/hooks/`, not `src/components/ui/`, which is shadcn source). List every finding as
   `file:line`, and fix every one that applies. These rules do not apply here:
   - Title Case for headings and buttons: DESIGN.md sets the headline style, and Japanese has no letter case.
   - Language from `Accept-Language` or `navigator.languages`: the locale comes from `dashboard.config.ts`.
   - State in the URL, deep links: a Tableau Data App has no URL of its own; keep state in React.
   - Hydration safety: the app renders only in the browser.
   - `<link rel="preconnect">` and other external origins: never add one.
2. **Worst case, the data**: make it possible to show the screen with the worst data that is still real, from
   [bundled/worst-case-data.md](bundled/worst-case-data.md): long category names, a name with no spaces, zero rows, one row, one value ten
   times the rest, huge and negative numbers, missing values, and more categories than today where each one
   adds a column, a line or a color. You look at it in step 4.
   - The worst-case data lives only behind the sample source, `src/lib/data/source-sample.ts` (for example a
     `?data=worst` URL parameter, like `?state`). The Tableau build replaces that file, so the data never ships.
     Never import a fixture from a screen or a component. Leave it there when you are done: it is for the next change.
   - A toggle for it, if you add one, renders only when `import.meta.env.DEV` is true and uses DESIGN.md tokens.
   - `check:package` fails if "worst case" text reaches the build.
3. Run the machine checks again if anything changed.

## 3. Motion review (demo mode only)

Do this before scoring: the Showpiece score depends on it. In standard mode, skip to 4.

Read [bundled/animation-standards.md](bundled/animation-standards.md), review the showpiece code against it and fix what applies.
DESIGN.md wins where they differ (for example, DESIGN.md allows a count-up in demo mode, so the
rules on frequency and on 300 ms do not count against it). Then play it: reload the page and take a few screenshots in its first second. No
number may leave the range between its start and its final value, not even in the first frame. Flag above all: motion without a reason,
`ease-in`, `scale(0)`, `transition: all`, animated `width`, `height`, `top` or `left`, and movement that ignores
`prefers-reduced-motion: reduce`, which must show the final values at once. Note each finding and what you did about it, for the
completion report.

## 4. Screenshots

Start the dev server (`npm run dev`, port 3000; `.claude/launch.json` has the same command). Take screenshots in
the first way that works:

1. **Built-in browser** of Claude Code (preview), if this session has it.
2. **agent-browser**, if it is installed (`agent-browser --help`).
3. **Playwright**, if it is installed (`node -e "require('playwright')"`), with a short script you keep outside
   the project.
4. None of these: ask the user to open `http://localhost:3000/qa.html` and look at it with you. Score only what they
   confirm, and say in the report that you could not see the screen yourself.

Pages and settings (the dev server ignores these parameters in builds):

- `http://localhost:3000/index.html?theme=light&locale=<lang>` and `theme=dark`, add `&mode=demo` in demo mode.
- Widths **375, 1440 and 3440**, full page. `qa.html` shows all three side by side with switches.
- The other display language at 1440 light, to catch text that does not fit.
- States at 1440: `?state=loading`, `empty`, `error`, `kpi-error`, `source-error`.
- Worst case at 375 and 1440: `?data=worst` (step 2). Find what breaks with the table at the end of
  [bundled/worst-case-data.md](bundled/worst-case-data.md), fix it, and run the machine checks again. What has more than one right
  answer (cut a name or wrap it?) goes into the completion report with what you chose.
- Linking: a row selected and a date hovered, at 1440.

Save them in `qa-screenshots/` (ignored by Git). Look at every image you score; reading the code is not seeing
the screen.

## 5. Self-review with the rubric

1. Open the gallery images named in the spec (the PNG files in `gallery/`, next to this file; `gallery.md` alone
   is not enough) and look at each next to your screenshot.
2. Go through [bundled/smells.md](bundled/smells.md) line by line on your screenshots, and fix what you find.
3. Score every item in [rubric.md](rubric.md) from 1 to 5, with the evidence for each score.
4. **Pass: every item 4 or higher.** If an item is under 4, fix the causes, take new screenshots and score
   again. **At most two rounds of fixes.** After the second round, stop fixing: an item still under 4 goes into
   the report as a remaining issue.

## Completion report

In the user's language, in this order. Then stop.

1. **What was built**: screens, and how they follow the approved spec. Any change from the spec, and why.
2. **Screenshots**: 1440 light and dark, 375, in the display language (paths, or the images themselves).
3. **Checks**: each machine check with pass or fail; the main findings of the code review and of the worst case, and
   what was fixed. In demo mode, also the **motion review**: what it found and what you did about
   each finding. In standard mode, write "Motion review: not applicable (standard mode)".
4. **Scores**: the rubric table, after the last round:

   | Item | Score | Evidence | Compared with |
   |---|---|---|---|
   | Information priority | 4 | … | `01-overview-1440-ja-light.png` |

   "Compared with" names the gallery image file you opened for that item.

   With the number of rounds used (0, 1 or 2) and the result: pass, or not passed.
5. **Remaining issues**: every item under 4, what is wrong, and what would fix it. If there are none, say "None".
   Never call the screen passed when an item is under 4.
6. **Next step**: publishing (handover to `tableau-data-app-authoring`) when the user is ready.
