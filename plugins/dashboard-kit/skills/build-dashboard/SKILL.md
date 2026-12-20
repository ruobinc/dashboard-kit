---
name: build-dashboard
description: The workflow for building a dashboard screen in a dashboard-kit project, from interview to spec, build, quality checks with a scored self-review, and handover for publishing as a Tableau Data App. Also puts a new data set on a showcase project. Use when the user asks to make, add, redesign or finish a dashboard or a dashboard screen, or to show their data on the showcase, in a project that has DESIGN.md and docs/dashboard-spec.md (a showcase project also has SHOWCASE.md).
---

# Build a dashboard

Follow these steps in order. The project's rules (design, language, checks) are in `CLAUDE.md` and `DESIGN.md`;
this skill is only the procedure. The skills named below are bundled in the dashboard-kit plugin; their full names
start with `dashboard-kit:` (for example `dashboard-kit:shadcn`).

**Showcase project?** If the project has `SHOWCASE.md` at its root, follow
[references/showcase.md](references/showcase.md) instead of steps 1–6 below; step 7 (publish) is the same.

**Stop and wait for the user three times**: after the interview, when the spec is written, and at the
completion report. Do not go past a stop without their answer.

## 1. Interview → stop

Ask with AskUserQuestion, using the questions and options in [references/interview.md](references/interview.md):
purpose, audience, the questions the screen must answer, data, mode (standard or demo), display language (en or
ja). Then summarize the answers in a short table and **stop**: ask whether to write the spec.

## 2. Information design → stop

Write `docs/dashboard-spec.md` from its template, following
[references/information-design.md](references/information-design.md). It uses the `dashboard-design` skill
(load it with the Skill tool as `dashboard-kit:dashboard-design`; its playbooks are at
`${CLAUDE_PLUGIN_ROOT}/skills/dashboard-design/references/playbooks.md`), DESIGN.md (Chart Selection, Headlines and Annotations, Linking, Motion) and the gallery
([references/gallery/gallery.md](references/gallery/gallery.md)). Show the user a short summary of the spec and
**stop** for approval. Change the spec until they approve it.

## 3. Build

Build what the approved spec says, nothing more. Use the `shadcn` skill for components. Stay inside DESIGN.md.

- Set `locale`, `currency` and `mode` in `src/dashboard.config.ts` from the spec.
- Start from the closest sample: the Overview screen (`src/views/overview.tsx`) and the chart samples
  (`src/samples/`). Copy and adapt; never build a general-purpose chart component.
- Data: fields in `src/lib/data/fields.ts`, KPIs in `src/lib/data/metrics.ts`, events in
  `src/lib/data/events.ts`, loading in `src/lib/data/dashboard.ts`.
- Headlines are computed from the data; annotations use `ChartAnnotations`.
- Every section has its loading, empty and error states.
- Add every new display string to both `src/i18n/messages/en.ts` and `ja.ts`, whichever language is shown;
  typecheck fails when their keys differ.

## 4. Showpiece (demo mode only)

Only when `mode` is `"demo"`: add the one showpiece per screen that the spec names, through `useMotion()`. Start
from `src/samples/motion.tsx`. For its easing, timing and polish, read this file (it does not load on its own):
`${CLAUDE_PLUGIN_ROOT}/skills/emil-design-eng/SKILL.md`. DESIGN.md wins where they differ. In standard mode skip this step entirely, and do not read that skill.

## 5. Quality checks and self-review

Run them in the order given in [references/quality-checks.md](references/quality-checks.md):

1. Machine checks: every command in the Checks table of `CLAUDE.md`. All must pass.
2. The `web-design-guidelines` skill, then the `break-ui` skill. Fix what they find.
3. **Demo mode only: motion review.** Read both files (that skill does not run on its own) and review the
   showpiece with them before scoring; the completion report lists what they found:
   `${CLAUDE_PLUGIN_ROOT}/skills/review-animations/SKILL.md` and
   `${CLAUDE_PLUGIN_ROOT}/skills/review-animations/STANDARDS.md`.
4. Screenshots (built-in browser → agent-browser → Playwright → ask the user to look).
5. **Open the gallery images** the spec names, from `${CLAUDE_PLUGIN_ROOT}/skills/build-dashboard/references/gallery/`,
   and look at each next to your screenshot. Then score with [references/rubric.md](references/rubric.md).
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
