---
name: setup-dashboard
description: Sets up a new dashboard-kit project by copying a template (the standard starter, or the showcase screen) into a folder, installing it and running its checks. Use when the user asks to start, create or set up a new dashboard project or a Tableau Data App dashboard with dashboard-kit. For a finished demo screen, with the user's data or without, use the showcase skill, which sets up its own project.
---

# Set up a dashboard project

Copy a template into the project folder with the script, never by hand. The script and the templates are in this
skill's folder:

- Script: `${CLAUDE_SKILL_DIR}/scripts/setup.mjs`
- Standard starter: `${CLAUDE_SKILL_DIR}/template/` (read only; never edit it)
- Showcase: `${CLAUDE_SKILL_DIR}/template-showcase/` (read only; never edit it)

## 1. Prerequisites

Run `node --version`. Node.js 22.18 or later is required; if it is older or missing, tell the user and stop.

## 2. Choose the template

If the request does not already say, ask with AskUserQuestion:

| Option | What it is |
| --- | --- |
| Standard (Recommended for everyday use) | A dashboard for daily work: KPI cards, charts and tables built from a spec, light and dark, phone to wide screens. |
| Showcase | One full-screen demo screen for presentations and workshops: a large chart with views that morph into each other, floating panels, values on hover. You pick a layout and a look by touching them with your data, which goes into a short recipe. 1280 px and wider; daily, weekly, monthly or quarterly data. |

When the user wants a finished demo screen, with data or without, stop here and use the `dashboard-kit:showcase` skill: it does this
setup itself. The Showcase template here is for someone who asks only for the empty project. Pass
`--template=showcase` for it in every command below (the default is standard).

## 3. Plan

The target is the current working folder unless the user named another. Run the plan (it copies nothing):

```
node "${CLAUDE_SKILL_DIR}/scripts/setup.mjs" --target "<folder>" [--template=showcase]
```

It prints the number of new files and lists the **conflicts**: files that already exist with different content.

## 4. Conflicts → ask

If there are no conflicts, go to step 5. Otherwise show the user the conflict list and ask with AskUserQuestion:

| Option | What happens |
| --- | --- |
| New subfolder (Recommended) | Set up in a new subfolder (ask its name; suggest `dashboard`). Nothing existing is touched. |
| Overwrite | The listed files are replaced by the starter's. Name the files that will be lost and confirm once more before running. |
| Skip | Existing files are kept; only new files are copied. Warn that the project may not build if a kept file (such as `package.json`) is not the starter's. |
| Stop | Copy nothing. |

For a new subfolder, run the plan again with the new target.

## 5. Copy

```
node "${CLAUDE_SKILL_DIR}/scripts/setup.mjs" --target "<folder>" --apply [--template=showcase] [--on-conflict=overwrite|skip]
```

Add `--on-conflict` only with the user's choice from step 4. The script refuses to overwrite without it.

## 6. Install and check

In the target folder, run `npm ci`, then every command in the Checks table of the new project's `CLAUDE.md`. All
must pass. If one fails, report the command and its error to the user; do not change the starter to make it pass.

## 7. Report

Tell the user, in their language:

- Where the project is, and that the checks passed.
- Standard: `npm run dev` shows the sample dashboard at `http://localhost:3000` (also `/samples.html` and
  `/qa.html`). Showcase: `npm run dev` shows the showcase on synthetic retail data at `http://localhost:3000`;
  `npm run example -- web-traffic`, `support-desk` or `hr-monthly` (monthly data) shows the other worked
  examples. To put their own data on it, the `dashboard-kit:showcase` skill (`/dashboard-kit:showcase`) does the
  whole flow in one command.
- Open Claude Code again **in the project folder** so it reads the project's `CLAUDE.md`. Standard: then ask for the
  dashboard they want; the `dashboard-kit:build-dashboard` skill runs that work.
- Publishing to Tableau needs tableau-plugin (the `tableau-data-app-authoring` skill) and a connected Tableau MCP.
- If the folder is not a Git repository yet, suggest `git init` (do not run it). `.gitignore` is already there.
