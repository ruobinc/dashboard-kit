# Skills the kit used to carry

Until v0.1.0 the plugin carried six skills from other projects. They were picked for this kit, so this page keeps where they come from, what they
were picked for and what is left of them. It is a list to read, not a skill: nothing here is installed with the plugin.

They were taken out in v0.2.0. They answered to the same requests as the kit's own skills, and only parts of them were read. The parts still in use are in
[`references/bundled/`](../plugins/dashboard-kit/skills/build-dashboard/references/bundled/), with their licenses ([THIRD_PARTY.md](../plugins/dashboard-kit/THIRD_PARTY.md)).

| Skill | Picked for | Where it lives on | Look at it again when |
|---|---|---|---|
| [shadcn](https://github.com/shadcn-ui/ui/tree/b37b8de86abf8da35698ac8a0249118959330ed6/skills/shadcn) | Building: it reads the project's config and base library, then uses matching APIs | Rules for components in step 3 of `build-dashboard`; the starter's `CLAUDE.md`, `DESIGN.md` and `components.json`. No text of it is kept | shadcn/ui or Base UI gets a new major version, or many new components are needed |
| [dashboard-design](https://github.com/abdiraimov-otabek/dashboard-design-skill/tree/16253ae8fdb9a04c397baa3f58afc1de90b82d06/skills/dashboard-design) | Judgment: rules made for dashboards, on KPIs, charts, states and checking screenshots | `playbooks.md`, `layouts.md`, `smells.md` | A dashboard's subject has no fitting playbook |
| [web-design-guidelines](https://github.com/vercel-labs/web-interface-guidelines/blob/434b7f91364665f2f733b310ec54809bf8f37937/command.md) | Checking: a code review against written rules | `web-interface-guidelines.md`, the whole rule file | The rules are updated upstream |
| [break-ui](https://github.com/emilkowalski/skills/tree/82d613b20ae1ef6e8c1951232d8f8edabf784f95/skills/break-ui) | Checking: a stress test with worst-case data | `worst-case-data.md` | A screen breaks on data that the list does not have |
| [emil-design-eng](https://github.com/emilkowalski/skills/tree/82d613b20ae1ef6e8c1951232d8f8edabf784f95/skills/emil-design-eng) | Motion design, in demo mode only | Nothing of its own: `animation-standards.md` comes from the same author | A new kind of motion or gesture is designed |
| [review-animations](https://github.com/emilkowalski/skills/tree/82d613b20ae1ef6e8c1951232d8f8edabf784f95/skills/review-animations) | A strict review of motion, in demo mode only | `animation-standards.md` | Motion feels wrong and the standards do not say why |

- **"Picked for"** is what the review brief of 2026-12-19 and the hand-over notes of 2026-12-20 say. Nothing more is on record about how they were compared with
  others. "Look at it again when" was written for this page, on 2026-12-24.
- **Left out on purpose at the time**: ui-ux-pro-max, frontend-design, modern-web-guidance, apple-design, learn-taste. Their design judgment overlaps with the fixed
  DESIGN.md; some need Python or are made for app-like gestures.
- **The versions the kit carried**, with its own changes: `plugins/dashboard-kit/skills/<name>/` at
  [c51069e](https://github.com/ruobinc/dashboard-kit/tree/c51069e/plugins/dashboard-kit/skills). `web-design-guidelines` had a SKILL.md written for this kit, because the
  one in vercel-labs/agent-skills comes without a license file.
- **All six are MIT.** To take one up again, use the part that is needed as a reference file, not the whole skill, and list it in THIRD_PARTY.md.
