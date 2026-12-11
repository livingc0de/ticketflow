# Upgrading

TicketFlow never changes under your feet. Your repo keeps a pinned copy of one release, and moves to a newer one only when you ask
for it, through a pull request you review like any other.

TicketFlow changes your repo only when you ask: `init` once, then `sync` for each release you choose. The TicketFlow repo's tags are
the releases; `VERSION` is the version source.

## What Is Copied, and What Is Yours

`runtime.mjs` copies `core/` and the enabled `practices/<n>/` into `.ticketflow/`, except `config.json`, `manifest.json` and
`custom/`, which are the repo's. `gen-stubs` writes the agent stubs and `render` the managed blocks of the generated GitHub and agent
files ([CONFIG.md](CONFIG.md)). Your extensions are never touched ([EXTENDING.md](EXTENDING.md)).

## Change Optional Practices

Ask to configure TicketFlow practices. Listing and recommendations are read-only; confirmed changes run the same conflict-safe sync process on the installed source tag by default. Select a newer release explicitly if it contains a practice you need. Keep unrelated config, custom overrides and previous selections; only requested add/remove changes are applied. Disabling a practice removes its managed runtime files, skill stubs and checklist/routing entries, not your application code or custom files. A disabled installation can retain selected practices without automatically activating them. Restart the host after landing.

## Switching the Mode

`node .ticketflow/scripts/mode.mjs set <advanced|quick|off>` validates the config, writes `mode` and renders the managed integration and regenerates installed stubs when canonical files exist. The command previews both generation steps before writing and restores affected files if a later step fails. Resolve reported conflicts and retry. Run it in an inactive checkout; inspect the diff before landing. Older Claude manifests may mark identical preexisting permissions as owned; review those before switching off. New installs record only entries actually added. Commit both on a branch and merge the pull request: The scripts and `local-verify` use the default branch's config, and the CI scope step the base side of the pull request. No sync is needed. A config without `mode` is `advanced`.

An explicit request to switch off includes the required GitHub gate-release step after the mode PR merges: plan with `protect.mjs --release-gate`, then `protect.mjs --apply --release-gate` ([CI-GATE.md](CI-GATE.md#releasing-the-gate-ticketflow-fully-off)).

## Uninstalling

Use the [uninstall procedure](UNINSTALL.md) to remove a repository installation while preserving repository-owned instructions, CI and historical tickets.

## Preserve Optional Local Learning

The adaptive-efficiency practice is enabled only by explicit selection. Opt in separately through config and sync. Local observations are shared by linked worktrees and not part of the installed runtime manifest; disabling the practice stops automatic use without deleting them. For explicit cleanup or uninstall, follow [Token budget](TOKEN-BUDGET.md) and [Uninstall](UNINSTALL.md).

## Configure Quick Verification on an Existing Installation

Setting `verify.quick_command` in an existing repo: run `sync` (it re-renders the managed `ci.yml` blocks: the dispatch input, the scope step, the Quick Verify step, the report job) and add `&& steps.scope.outputs.quick != 'true'` to the `if:` of the repo-section `Verify` step; `doctor` warns while it is missing. The labels step adds `Flow: Quick` and `Flow: Advanced`.

## The Manifest

`.ticketflow/manifest.json` records an install. `runtime.mjs` owns `version`, `source` (`url`, `tag`, `commit`), `files` (the sha256 of
every copied runtime file, CRLF read as LF) and `held`; `render.mjs` owns `claude_settings` (the `allow` and `ask` entries TicketFlow
added, so a later render can remove one it no longer wants). The file is deterministic: sorted keys and paths, no timestamps. `source.url` is kept as written when the clone the runtime is copied from has the same repository as its origin (ignoring `.git`, a trailing slash and case); another repository rewrites it. Stubs and
rendered files are not hashed: `gen-stubs --check` and `render --check` cover them. In the TicketFlow repo itself (runtime in `core/`)
it holds only `manifest_version` and `claude_settings`.

## Held Files

`runtime.mjs <source-clone> <target-repo> [--keep <path>]... [--dry-run]` writes nothing and exits 1 when a file the manifest lists
was edited, or a file in `.ticketflow/` is untracked, unless that file is byte-identical to the new one or named with `--keep`. A
kept file is recorded in `held`, never written or removed, and asked about again at every sync. `render --keep <path>` leaves one
rendered file alone. The better fix for a hand edit is to move it to `custom/` or outside the managed block, then restore the file.
Exit 2: a bad source, target, config or manifest. `--dry-run` prints `write|remove|keep|conflict <path>` per path and writes nothing.

## Config Migration

`schema_version` is an integer; the release version lives in the manifest. A config loader never changes a file: an older config is an
error ("run sync"), a newer one is an error ("core older than config: sync"). Only `sync` migrates, with
`config.mjs migrate .ticketflow/config.json --write` (applies each step in order, writes only after the result validates).
`config.mjs validate <file>` checks without writing.
The same command also refreshes the `review` limits: while `review.custom_limits` is `false` they are set to the release's values, and with `true` every value is kept ([CONFIG.md](CONFIG.md)).

## The Sync Procedure

Run the `sync` skill (a plugin, or `START.md`). On a branch it: reads the CHANGELOG sections between the installed and the target
version; lists hand edits (`doctor --local` against the installed runtime) and offers to move or keep them; migrates the config; runs
`runtime`, `gen-stubs` and `render` from the new release; runs `doctor` and the repository's configured verification (or records the exact checks deferred to CI); and opens a pull request. Nothing reaches the default branch,
and no GitHub setting (labels, Project, protection) changes, until the owner merges. `local-verify` refuses (exit 3) unless the runtime of the
checkout it runs from equals `origin/<default_branch>`, so after a sync merges, pull the default branch before using the fallback.

`doctor.mjs [--preflight | --local]` only reads. `--preflight` checks the tools (git, gh 2.48 or newer with the `repo`, `project` and
`workflow` scopes, node 18.9 or newer, `timeout`) and the repo; `--local` adds the config, runtime against the manifest, stubs,
templates, CI steps (a warning when `verify.command` runs twice), guard and gitignore with no GitHub call; the full run also dry-runs labels, the project and branch protection.
Exit 1 when a check failed, 2 on usage.

## Release-Specific Instructions

Release history, behavior changes and release-specific migration decisions belong in `CHANGELOG.md`. `sync` reads and summarizes the relevant sections. This guide contains the update procedure and compatibility precautions; other guides describe the current behavior without release history.

After an update, the "After merge" GitHub steps only add what the workflow needs: missing labels, a missing gate requirement, the
standard Project parts. They never change the repo's merge methods, branch settings, bypass actors, existing labels or existing views; each of those is offered
as a choice instead (`skills/init/github.md`).

A release or a config change that renames `gate.context` needs one protection step next to its merge (before it when CI runs the
job, after it when the local fallback does): `protect.mjs --apply --replace-context <old>` ([CI-GATE.md](CI-GATE.md#renaming-the-gate-context)).
