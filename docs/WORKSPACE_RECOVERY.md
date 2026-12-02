# Workspace Recovery Procedure

## Purpose

Preserve project integrity when a development session fails, is cancelled, or stops before completing its requested changes.

> **Important Principle**: Workspace tooling cannot prevent external network interruptions or environment execution limits. This recovery procedure ensures every interrupted task leaves an inspectable, recoverable audit trail so work is never lost, discarded, or needlessly re-executed from scratch.

---

## 1. Before Starting a Major Change

1. **Check Environment State**:
   - Inspect existing files, recent edits, and the latest status recorded in `docs/IMPLEMENTATION_LOG.md`.
   - Run typecheck (`npm run lint`) and build (`npm run build`) to ensure you are starting from a clean baseline.
2. **Identify Small, Atomic Scopes**:
   - Deconstruct complex tasks into independently testable steps (1–3 related files maximum per step).
3. **Record Planned Task**:
   - Note the Task ID and intended files in `docs/IMPLEMENTATION_LOG.md` under `Active task`.
4. **Preserve Checkpoints**:
   - When remote Git synchronization is configured (`https://github.com/codesbysayam/Sayam-Mukherjee-Portfolio`), ensure previous work is synced or captured in local snapshot records.

---

## 2. If a Task Is Cancelled or Interrupted

When resuming after an unexpected stop, timeout, or context compaction:

1. **NEVER Discard or Reset Blindly**:
   - Do NOT run destructive reset commands like `git reset --hard` or delete entire directories.
   - Do NOT assume that no files were changed; partial edits often exist on disk.
2. **Inspect Current Project Files**:
   - Check modified files and timestamps.
   - If Git is initialized, run `git status` and `git diff` to see exactly what changed.
   - If running inside a container without local `.git` metadata, check the timestamps and content of target files directly.
3. **Compare with `docs/IMPLEMENTATION_LOG.md`**:
   - Identify which changes from the previous active task were completed, partially applied, or untouched.
4. **Preserve Valid Completed Work**:
   - Keep verified edits that compile and pass type checks.
   - Fix partially applied syntax with targeted, surgical line edits.
5. **Rerun Available Verification Commands**:
   - Execute `npm run lint` (`tsc --noEmit`).
   - Execute `npm run validate:data` (`python3 tools/python/portfolio_data_validator.py`).
   - Execute `npx vitest run`.
   - Execute `npm run build` to confirm production bundling succeeds.
6. **Resume from the Last Verified Checkpoint**:
   - Resume ONLY the unfinished subtask rather than rerunning the entire sequence from the beginning.
7. **Update the Implementation Log**:
   - Document what was found, what was fixed, and the actual test outcomes.

---

## 3. How to Inspect Partially Modified Files

When an edit gets truncated or interrupted midway:
- Run `npm run lint` or `tsc --noEmit`. The TypeScript compiler pinpoints broken syntax, unmatched brackets, or missing exports with exact line and column numbers.
- Inspect lines around the reported error to review the incomplete code block.
- Apply surgical edits to close unclosed tags, restore missing commas, or complete the intended function.
- Verify again with `npm run lint` before touching other files.

---

## 4. How to Restore a Known-Good Version When Necessary

- **If Git tracking is active**:
  - To discard only an unverified, broken file: `git checkout -- <file-path>`
  - Never run `git reset --hard` across the entire working tree unless explicitly instructed.
- **If Git is not active in the runtime**:
  - Revert only the specific problematic function cleanly.
  - Reference documented baseline states in `docs/ARCHITECTURE.md` and `docs/MEMORY.md`.

---

## 5. Preventing Regressions and Overwriting

- **Read Before Write**: Always inspect existing code before applying edits.
- **Surgical Edits**: Prefer targeted replacements over unnecessary whole-file rewrites.
- **Zero Placeholder Data**: Never overwrite verified biographical or technical portfolio data with generic placeholders.
- **Safe Area & Responsive Discipline**: Test that layout changes preserve responsiveness across 320px–2560px without horizontal overflow.
