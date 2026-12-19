---
name: setup-dashboard
description: Sets up a new dashboard-kit project by copying the starter (DESIGN.md, theme, CLAUDE.md, data layer, samples, /qa page, spec template, launch.json) into a folder, installing it and running its checks. Use when the user asks to start, create or set up a new dashboard project or a Tableau Data App dashboard with dashboard-kit.
---

# Set up a dashboard project

Copy the starter into the project folder with the script, never by hand. The script and the starter are in this
skill's folder:

- Script: `${CLAUDE_SKILL_DIR}/scripts/setup.mjs`
- Starter: `${CLAUDE_SKILL_DIR}/template/` (read only; never edit it)

## 1. Prerequisites

Run `node --version`. Node.js 22.18 or later is required; if it is older or missing, tell the user and stop.

## 2. Plan

The target is the current working folder unless the user named another. Run the plan (it copies nothing):

```
node "${CLAUDE_SKILL_DIR}/scripts/setup.mjs" --target "<folder>"
```

It prints the number of new files and lists the **conflicts**: files that already exist with different content.

## 3. Conflicts → ask

If there are no conflicts, go to step 4. Otherwise show the user the conflict list and ask with AskUserQuestion:

| Option | What happens |
| --- | --- |
| New subfolder (Recommended) | Set up in a new subfolder (ask its name; suggest `dashboard`). Nothing existing is touched. |
| Overwrite | The listed files are replaced by the starter's. Name the files that will be lost and confirm once more before running. |
| Skip | Existing files are kept; only new files are copied. Warn that the project may not build if a kept file (such as `package.json`) is not the starter's. |
| Stop | Copy nothing. |

For a new subfolder, run the plan again with the new target.

## 4. Copy

```
node "${CLAUDE_SKILL_DIR}/scripts/setup.mjs" --target "<folder>" --apply [--on-conflict=overwrite|skip]
```

Add `--on-conflict` only with the user's choice from step 3. The script refuses to overwrite without it.

## 5. Install and check

In the target folder, run `npm ci`, then every command in the Checks table of the new project's `CLAUDE.md`. All
must pass. If one fails, report the command and its error to the user; do not change the starter to make it pass.

## 6. Report

Tell the user, in their language:

- Where the project is, and that the checks passed.
- `npm run dev` shows the sample dashboard at `http://localhost:3000` (also `/samples.html` and `/qa.html`).
- Open Claude Code again **in the project folder** so it reads the project's `CLAUDE.md`; then ask for the
  dashboard they want. The `dashboard-kit:build-dashboard` skill runs that work.
- Publishing to Tableau needs tableau-plugin (the `tableau-data-app-authoring` skill) and a connected Tableau MCP.
- If the folder is not a Git repository yet, suggest `git init` (do not run it). `.gitignore` is already there.
