---
name: sync
description: Use when asked to update, upgrade or re-sync ticketflow in a repository that already has .ticketflow/manifest.json, to move it to another ticketflow release, or to apply confirmed practice configuration changes.
---

# Update TicketFlow in a Repository

Rules: START.md's rules apply, and so do the rules of `skills/init/SKILL.md` (run from the repo root, `<TF>` written out in full, exit 2 means stop, no bypass). **No change reaches the default branch, and no GitHub setting (labels, Project, protection) changes, until the owner merges** (one exception: a gate rename, step 6).

## 0. Fetch and Hand Over

1. The installed version and the source URL are `version` and `source.url` in `.ticketflow/manifest.json`. For practice-only reconfiguration use the installed source tag unless the owner explicitly chooses an upgrade (an untagged install needs an explicit target). Otherwise the target version is the one the user named, else the latest release (`gh release view -R <owner>/<repo> --json tagName --jq .tagName`, from the URL). A target below the installed version: stop.
2. Show `source.url` and ask before cloning unless it is `https://github.com/livingc0de/ticketflow.git`. `git clone -q --depth 1 --branch <tag> <source.url> "$(mktemp -d)/ticketflow"`; `<TF>` is that path.
3. **Read `<TF>/skills/sync/SKILL.md` and continue there from section 1.** Part files are read from `<TF>/skills/init/`.

## 1. Branch

A manifest is required (else offer the `init` skill). Run `node <TF>/core/scripts/doctor.mjs --preflight`, then `git fetch origin` and `git checkout -b chore/ticketflow-<target version> origin/<default branch>`. For practice-only changes use a fresh `chore/ticketflow-configure` branch instead; never overwrite an existing branch.

## 2. Read the Upgrade Notes

Read the sections of `<TF>/CHANGELOG.md` between the installed and the target version and summarize them. A note that needs a decision: ask. A file the notes say was removed: delete it on a yes.

## 3. Check for Hand Edits

With the **installed** runtime run `node .ticketflow/scripts/doctor.mjs --local`. For each `runtime`, `stubs` or `templates` hit show `git diff "$(git log -1 --format=%H -- .ticketflow/manifest.json)" -- <path>`:

- An empty diff on a template means only the config changed: continue.
- Otherwise offer (a) move the edit to `.ticketflow/custom/` or outside the managed block, then restore the file (recommended); or (b) keep the file with `--keep <path>` (not for stubs; runtime.mjs takes every kept path, render.mjs only the rendered files among them).
- Present all held/edited files in one decision table, including previously held files. Confirm only changes or unresolved choices.

## 4. Migrate the Config

A sync does not reorganize a repository or replace its existing context architecture. If this upgrade changes context routing, check the affected existing guides/entry points using the read-only adoption survey in `<TF>/skills/init/existing-repo.md`; otherwise reuse the previous decisions and skip the survey. Recommend any material restructure separately and do not implement it without the owner's approval.

`node <TF>/core/lib/config.mjs migrate .ticketflow/config.json --write`. A question the notes added goes through `<TF>/skills/init/interview.md`. For an explicit practice configuration request, follow only the Practices section of the version-matched interview, preserving other choices. Ordinary upgrades preserve all selected names; mention useful new options without requiring a second interview or enabling them. Show the final add/remove/keep set before editing config. When enabling live-verify, set `live_verify_skill` to `live-verify` only if no custom verification skill is in use (ask before replacing one); when disabling it, clear that value only if it names the built-in skill. Preserve deferred-check history and custom files. In off mode explain that selections stay inactive until a separately requested mode change. Validate the resulting config with `node <TF>/core/lib/config.mjs validate .ticketflow/config.json`.

## 5. Update

Run in one shell call, in order with `&&` (stop on failure):

1. `node <TF>/core/scripts/runtime.mjs <TF> . [--keep <path>]...` (pass every kept path)
2. `node .ticketflow/scripts/gen-stubs.mjs .ticketflow .`
3. `node .ticketflow/scripts/render.mjs .ticketflow/templates . [--keep <path>]...` (only the kept rendered files, such as `.github/workflows/ci.yml`)

Exit 1: resolve as `<TF>/skills/init/existing-repo.md` section Conflicts says, then rerun the failed step and continue. Exit 2: stop.

## 6. Check

Run `node .ticketflow/scripts/doctor.mjs`. Fix local failures. Check repository-owned tests that import or exercise the runtime and run the configured verification where feasible; otherwise name the checks deferred to PR CI. GitHub lines (labels, project, protection) go under "After merge" in the PR; never apply them now. One exception: a renamed `gate.context` follows `.ticketflow/docs/CI-GATE.md` ("Renaming the gate context"), whose protection step can come before the merge.

## 7. Open the Pull Request

Stage explicit paths, commit `chore: update ticketflow to <version>` (or `chore: configure ticketflow practices` for practice-only changes), push, and open the PR from the PR template with the upgrade notes, the held files, "After merge", the manual steps (such as the Codex `/hooks` re-trust) and a note that the local fallback refuses (exit 3) until the checkout it runs from has pulled the merged default branch. If the default branch has mode off, use ordinary repository checks and its normal owner-approved landing process; otherwise run `node .ticketflow/scripts/pr-wait.mjs <PR>` once, in the background: on exit 3 Actions refused the run and the owner lands it. Report, then review and merge it like any PR, only when the owner says so in chat (as in init section 5).

## 8. After the Merge, on Request

Clone the release again if `<TF>` is gone, run the "After merge" steps only if enabled (they add what the workflow needs; existing settings stay) with the confirmations of `<TF>/skills/init/github.md`, then `node .ticketflow/scripts/doctor.mjs`. Finally remove `<TF>` and any `--propose` directory you created.
