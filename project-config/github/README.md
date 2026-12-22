# GitHub Actions Automation Reference

All executable workflow files intentionally remain in `.github/workflows/` because GitHub Actions only discovers workflows from that exact directory. Workflow YAML files are **not** duplicated here to prevent accidental double execution or configuration drift.

## Canonical Workflows

| Workflow File | Trigger | Script / Target | Required Secret |
| --- | --- | --- | --- |
| `.github/workflows/sync-github.yml` | Hourly cron (`0 * * * *`), `workflow_dispatch` | `node scripts/sync-github.mjs` → updates `public/data/github.json` and `public/github-data.json` | Default `GITHUB_TOKEN` (`contents: write`) |
| `.github/workflows/sync-profile.yml` | Push to `main` touching `github-profile/README.md`, `workflow_dispatch` | Copies `github-profile/README.md` to `codesbysayam/codesbysayam` | `PROFILE_REPO_TOKEN` |
| `.github/workflows/sync-project-covers.yml` | Weekly cron (`0 4 * * 1`), `workflow_dispatch` | `npm run capture:covers` → updates `public/images/project-covers` | Default `GITHUB_TOKEN` (`contents: write`) |

## Governance Notes

- All workflows use explicit `permissions`, `concurrency` groups, `timeout-minutes`, Node.js `22`, `set -euo pipefail`, and a commit-SHA-pinned `actions/checkout` reference.
- Obsolete duplicate script `scripts/sync-github-data.mjs` has been removed; `scripts/sync-github.mjs` is the single canonical sync script.
- See `github-profile/SETUP.md` for fine-grained token setup instructions for `PROFILE_REPO_TOKEN`.
