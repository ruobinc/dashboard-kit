# Third-party skills

Skills in `skills/` that come from other projects. Each skill folder keeps the upstream license file. All are MIT.
`skills/build-dashboard/` and `skills/setup-dashboard/` are this project's own work. `skills/setup-dashboard/template/`
is a copy of the dashboard-kit starter; its own third-party material is listed in
[skills/setup-dashboard/template/THIRD_PARTY.md](skills/setup-dashboard/template/THIRD_PARTY.md).

| Skill | Source (repository, path) | Commit | License | Changes |
|---|---|---|---|---|
| `shadcn` | [shadcn-ui/ui](https://github.com/shadcn-ui/ui), `skills/shadcn` | `b37b8de86abf8da35698ac8a0249118959330ed6` | MIT, © 2023 shadcn: [skills/shadcn/LICENSE.md](skills/shadcn/LICENSE.md) | Removed `agents/` (OpenAI Codex metadata), its two icon files `assets/shadcn.png` and `assets/shadcn-small.png`, and `evals/` (test data). Added the section "In this kit (dashboard-kit)" at the top of `SKILL.md`: DESIGN.md and `src/globals.css` are not to be changed (no `init`, `apply` or `--preset`), existing components first, charts from the samples. Every other file is unchanged. |
| `dashboard-design` | [abdiraimov-otabek/dashboard-design-skill](https://github.com/abdiraimov-otabek/dashboard-design-skill), `skills/dashboard-design` | `16253ae8fdb9a04c397baa3f58afc1de90b82d06` | MIT, © 2026 Otabek Abdiraimov: [skills/dashboard-design/LICENSE](skills/dashboard-design/LICENSE) | See [dashboard-design changes](#dashboard-design-changes). |
| `web-design-guidelines` | Rules: [vercel-labs/web-interface-guidelines](https://github.com/vercel-labs/web-interface-guidelines), `command.md` | `434b7f91364665f2f733b310ec54809bf8f37937` | MIT, © 2025 Vercel Labs: [skills/web-design-guidelines/LICENSE](skills/web-design-guidelines/LICENSE) | `references/command.md` is an unchanged copy (SHA-256 `d246b026f4f29b5823a9cc857f9edf3d2507002e055e32040cadeaf3b38e0234`). `SKILL.md` is this project's own, written so the rules are read from the local copy, pinned, never fetched, and adapted to the kit. See [web-design-guidelines note](#web-design-guidelines-note). |
| `break-ui` | [emilkowalski/skills](https://github.com/emilkowalski/skills), `skills/break-ui` | `82d613b20ae1ef6e8c1951232d8f8edabf784f95` | MIT, © 2026 Emil Kowalski: [skills/break-ui/LICENSE](skills/break-ui/LICENSE) | None. |
| `emil-design-eng` | [emilkowalski/skills](https://github.com/emilkowalski/skills), `skills/emil-design-eng` | `82d613b20ae1ef6e8c1951232d8f8edabf784f95` | MIT, © 2026 Emil Kowalski: [skills/emil-design-eng/LICENSE](skills/emil-design-eng/LICENSE) | One line added to the frontmatter, `disable-model-invocation: true`, so it never loads on its own: build-dashboard reads it in demo mode only. |
| `review-animations` | [emilkowalski/skills](https://github.com/emilkowalski/skills), `skills/review-animations` | `82d613b20ae1ef6e8c1951232d8f8edabf784f95` | MIT, © 2026 Emil Kowalski: [skills/review-animations/LICENSE](skills/review-animations/LICENSE) | None. Upstream already sets `disable-model-invocation: true`; build-dashboard reads its files in demo mode. |

## dashboard-design changes

- Removed the "Sign-off" section of `SKILL.md`: the sentence introducing the author and the links promoting the
  author's apps.
- Removed SwiftUI content: `references/swiftui.md`, the "Code (SwiftUI)" section of `references/motion.md`, the
  SwiftUI line in `references/perception.md`, and the SwiftUI mentions in `SKILL.md` (description, build steps 5
  and 7). Citations of Apple's WWDC talks in `references/sources.md` stay, because rules elsewhere cite them.
- Added the section "In this kit, DESIGN.md comes first" to `SKILL.md`: DESIGN.md decides colour (values only from
  the CSS variables in `src/globals.css`) and wins any other conflict.
- Build step 4 of `SKILL.md` now uses the kit's existing tokens instead of creating new ones.
- Added a note at the top of `references/tokens.md`: its colour values show structure only and are not to be
  copied.

## web-design-guidelines note

The upstream skill of the same name lives in
[vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) (`skills/web-design-guidelines`, commit
`18e8440f8e9eebe072fe1617bf19af957e942a97`). That repository has no license file; only its README says "MIT",
with no copyright notice. Its `SKILL.md` is therefore not bundled. The rules themselves (`command.md`) come from
vercel-labs/web-interface-guidelines, which has an MIT license file.

## Not bundled

The upstream skills refer to some skills that are not bundled: `choreograph` and `prototype` (emilkowalski/skills).
Their references are left as they are; the rule each reference summarises is stated in place.
