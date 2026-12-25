---
name: build-dashboard
description: The workflow for building a dashboard for daily work in a standard dashboard-kit project, from interview to spec, build, quality checks with a scored self-review, and handover for publishing as a Tableau Data App. Use when the user asks to make, add, redesign, review or finish a dashboard or a dashboard screen in a project that has DESIGN.md and docs/dashboard-spec.md. Not for a demo or showcase screen, or a project that has SHOWCASE.md: that is the showcase skill.
---

# Build a dashboard

Follow these steps in order. The project's rules (design, language, checks) are in `CLAUDE.md` and `DESIGN.md`;
this skill is only the procedure. `REF` below is `${CLAUDE_PLUGIN_ROOT}/skills/build-dashboard/references`, in the plugin's folder, not the
project's. DESIGN.md wins over everything in it, above all in `REF/bundled/`, which comes from other projects: no color value from there.

**A demo screen?** If the project has `SHOWCASE.md` at its root, or the user wants a screen to impress customers with, use the
`dashboard-kit:showcase` skill instead of this one (it sets up a project of its own). A dashboard of this project that is also shown to
customers stays here, with `mode: "demo"`: the same screen plus one showpiece.

**Stop and wait for the user three times**: after the interview, when the spec is written, and at the
completion report. Do not go past a stop without their answer.

## 1. Interview → stop

Ask with AskUserQuestion, using the questions and options in [references/interview.md](references/interview.md):
purpose, audience, the questions the screen must answer, data, mode (standard or demo), display language (en or
ja). Then summarize the answers in a short table and **stop**: ask whether to write the spec.

## 2. Information design → stop

Write `docs/dashboard-spec.md` from its template, following
[references/information-design.md](references/information-design.md). It uses the playbooks and layouts in `REF/bundled/`,
DESIGN.md (Chart Selection, Headlines and Annotations, Linking, Motion) and the gallery
([references/gallery/gallery.md](references/gallery/gallery.md)). Show the user a short summary of the spec and
**stop** for approval. Change the spec until they approve it.

## 3. Build

Build what the approved spec says, nothing more. Stay inside DESIGN.md.

- Components: look in `src/components/ui/` first; most are there. Add a missing one with `npx shadcn@latest add <name>` and check its
  diff: it must keep to the existing tokens (`npm run check:theme`). Never run `shadcn init`, `apply` or a `--preset`. When
  ui.shadcn.com cannot be reached, say so and compose from what is there. The components
  stand on Base UI (`render`, not `asChild`), the icons are lucide's. Use a component's variants before classes of your own,
  and `className` for layout only.
- Set `locale`, `currency` and `mode` in `src/dashboard.config.ts` from the spec.
- Start from the closest sample: the Overview screen (`src/views/overview.tsx`) and the chart samples
  (`src/samples/`). Copy and adapt; never build a general-purpose chart component.
- Data: fields in `src/lib/data/fields.ts`, KPIs in `src/lib/data/metrics.ts`, events in
  `src/lib/data/events.ts`, loading in `src/lib/data/dashboard.ts`.
  **Data of another shape than the sales sample** (the usual case): put the user's file in `data/`, and give it a field map in `fields.ts`,
  a loader, metrics and tests of its own next to the sample's (`src/lib/data/<topic>.ts`), then point `source-sample.ts` and
  `source-tableau.ts` at it. The sample's own files stay as they are: `samples.html` and the tests read them, so let
  `use-dashboard.ts` go on loading `data/sample.csv`.
- Screens: list only the ones in the spec in `src/views/index.tsx`. Take the starter's empty ones (Reports, Customers, Settings) out.
- Headlines are computed from the data; annotations use `ChartAnnotations`.
- Every section has its loading, empty and error states.
- Add every new display string to both `src/i18n/messages/en.ts` and `ja.ts`, whichever language is shown;
  typecheck fails when their keys differ.

## 4. Showpiece (demo mode only)

Only when `mode` is `"demo"`: add the one showpiece per screen that the spec names, through `useMotion()`. Start
from `src/samples/motion.tsx`. For its easing and timing, read `REF/bundled/animation-standards.md`. In standard mode skip this step
entirely, and do not read that file.

## 5. Quality checks and self-review

Run them in the order given in [references/quality-checks.md](references/quality-checks.md):

1. Machine checks: every command in the Checks table of `CLAUDE.md`. All must pass.
2. Code review against `REF/bundled/web-interface-guidelines.md`, and worst-case data for the screen
   (`REF/bundled/worst-case-data.md`). Fix what they find.
3. **Demo mode only: motion review.** Review the showpiece against `REF/bundled/animation-standards.md` before scoring; the
   completion report lists what you found.
4. Screenshots, the worst case too (built-in browser → agent-browser → Playwright → ask the user to look).
5. **Open the gallery images** the spec names, from `REF/gallery/`,
   and look at each next to your screenshot. Go through `REF/bundled/smells.md` on your screenshots. Then score with [references/rubric.md](references/rubric.md).
   Pass: every item 4 or higher. Otherwise fix and score again, **at most two rounds**. A score whose "Compared
   with" cell names no gallery image you opened does not count.

## 6. Completion report → stop

Report in the format at the end of [references/quality-checks.md](references/quality-checks.md): screenshots,
check results, the score table, and remaining issues. An item still under 4 after two rounds is a remaining issue:
say so plainly, never round it up. Then **stop**.

## 7. Publish

When the user wants to publish, hand over to the `tableau-data-app-authoring` skill (tableau-plugin). Tell it that
the app is built with `npm run build` into `dist/` (checked by `npm run check:package`), and the data source name
it must wire is `tableauDataSourceName` in `src/lib/data/fields.ts`. Do not repeat its steps here.
