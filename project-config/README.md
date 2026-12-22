# Project Configuration Overview

This directory holds non-discovery repository governance documentation and platform directory notes.

## Platform-Mandated Root Directories (Do Not Rename)

| Directory | Status | Technical Reason |
| --- | --- | --- |
| `.aistudio/` | Retained (gitignored) | Used directly by Google AI Studio for workspace artifacts, session logs, and media storage. Renaming breaks platform artifact resolution. Ignored in `.gitignore` so it is never committed to GitHub. |
| `.github/workflows/` | Retained | Mandatory discovery path for GitHub Actions. GitHub only executes workflow YAML files located inside `.github/workflows/`. |

## Active Layout

- `project-config/github/README.md` — Canonical inventory of GitHub Actions automation and secret requirements (no duplicated workflow YAML files).
- `vercel.json` — Vercel deployment headers and rewrites.
- `firebase-blueprint.json`, `firestore.rules` — Firebase schema reference and database security rules.
- `scripts/` — Canonical build, validation, cover capture, and GitHub snapshot tooling.
