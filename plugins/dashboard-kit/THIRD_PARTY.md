# Third-party material

The three skills in `skills/` are this project's own work. `build-dashboard` reads a few reference files that come from other
projects. They are in [skills/build-dashboard/references/bundled/](skills/build-dashboard/references/bundled/), with their licenses in
`licenses/` there. All are MIT. The project templates in `skills/setup-dashboard/` list their own third-party material
([template](skills/setup-dashboard/template/THIRD_PARTY.md), [template-showcase](skills/setup-dashboard/template-showcase/THIRD_PARTY.md)).

| File | Source (repository, path) | Commit | License | Changes |
|---|---|---|---|---|
| `web-interface-guidelines.md` | [vercel-labs/web-interface-guidelines](https://github.com/vercel-labs/web-interface-guidelines), `command.md` | `434b7f91364665f2f733b310ec54809bf8f37937` | MIT, © 2025 Vercel Labs: `licenses/web-interface-guidelines.LICENSE` | None (SHA-256 `d246b026f4f29b5823a9cc857f9edf3d2507002e055e32040cadeaf3b38e0234`). |
| `playbooks.md`, `layouts.md`, `smells.md` | [abdiraimov-otabek/dashboard-design-skill](https://github.com/abdiraimov-otabek/dashboard-design-skill), `skills/dashboard-design/references/`: `playbooks.md`, `layout-ideas.md`, the smell list of `qa.md` | `16253ae8fdb9a04c397baa3f58afc1de90b82d06` | MIT, © 2026 Otabek Abdiraimov: `licenses/dashboard-design.LICENSE` | New introductions; links to files that are not here removed. |
| `animation-standards.md` | [emilkowalski/skills](https://github.com/emilkowalski/skills), `skills/review-animations/STANDARDS.md` | `82d613b20ae1ef6e8c1951232d8f8edabf784f95` | MIT, © 2026 Emil Kowalski: `licenses/emilkowalski-skills.LICENSE` | One reference to a skill that is not here replaced by the rule itself. |
| `worst-case-data.md` | [emilkowalski/skills](https://github.com/emilkowalski/skills), `skills/break-ui`: `CATALOG.md` and the failure table of `SKILL.md` | `82d613b20ae1ef6e8c1951232d8f8edabf784f95` | MIT, © 2026 Emil Kowalski: `licenses/emilkowalski-skills.LICENSE` | The two joined in one file, one sentence of the introduction changed. |

To update a file: take it from a newer commit, review the changes, make the changes above again, and update the commit here.

Until v0.1.0 these projects, `shadcn` ([shadcn-ui/ui](https://github.com/shadcn-ui/ui)) and `emil-design-eng` came as whole skills. They
answered to the same requests as this kit's own skills, and only these parts were used.
What each was picked for: [docs/reference-skills.md](https://github.com/ruobinc/dashboard-kit/blob/master/docs/reference-skills.md).
