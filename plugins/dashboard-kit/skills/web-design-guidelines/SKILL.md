---
name: web-design-guidelines
description: Review UI code against Vercel's Web Interface Guidelines (accessibility, focus, forms, motion, typography, content handling, performance, theming, i18n). Use when asked to review UI, check accessibility, audit a screen against best practices, or as the first quality check after building a dashboard screen.
argument-hint: <file-or-pattern>
---

# Web Interface Guidelines review

Review files against the rules in [references/command.md](references/command.md), a pinned local copy of Vercel's
Web Interface Guidelines. Never fetch the rules from the network.

## Steps

1. Read [references/command.md](references/command.md) in full.
2. Read the files the user named. If none were named, review the screen's components and views under `src/`
   (not `src/components/ui/`, which is shadcn source).
3. Check every rule that applies. Where command.md says `$ARGUMENTS`, use those files.
4. Report in the output format command.md gives: grouped by file, `file:line`, terse.

## In this kit

The project's `DESIGN.md` wins over these rules. Skip or adapt these rules:

- **Title Case for headings and buttons**: does not apply. DESIGN.md sets the headline style, and Japanese has no
  letter case.
- **Language from `Accept-Language` / `navigator.languages`**: does not apply. The locale comes from
  `dashboard.config.ts`.
- **URL reflects state / deep links**: does not apply inside a Tableau Data App, which has no URL of its own. Keep
  state in React.
- **Hydration safety**: does not apply. The app renders only in the browser.
- **`<link rel="preconnect">` and other external origins**: never add one. A Data App may load nothing from the
  network except through the Tableau Extensions API.

Everything else applies as written.

## Pinned version

- Source: https://github.com/vercel-labs/web-interface-guidelines/blob/434b7f91364665f2f733b310ec54809bf8f37937/command.md
- SHA-256 of `references/command.md`: `d246b026f4f29b5823a9cc857f9edf3d2507002e055e32040cadeaf3b38e0234`
- License: MIT, in [LICENSE](LICENSE).

To update: download `command.md` from a newer commit, review the changes, then update the commit and SHA-256 here
and in `THIRD_PARTY.md` (`sha256sum references/command.md`).
