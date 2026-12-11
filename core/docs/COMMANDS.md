# Command Reference

All runtime commands use Node.js and the installed copy of TicketFlow. Run from the repository root unless noted. Prefix the command names below with `node .ticketflow/scripts/`; in the source checkout use `node core/scripts/`. The internal helpers in the last section live in `lib/` instead of `scripts/`. Placeholders such as `<PR>` must be replaced with actual values. Shell examples use POSIX syntax.

**Do not run commands simply because they are listed here.** Prefer the relevant skill for multi-step operations; write operations require the authority described by that skill. Read the current mode first. Off disables automatic TicketFlow use, not the ability to explicitly inspect or remove an installation.

## Reading the Result

Most commands use exit 0 for success or a completed read, 1 for a refused action, pending changes, drift or failed verification, and 2 for invalid input/configuration or an API error. Some commands use 3 for a specific fallback/refusal. Read the command's output before deciding what happened; a dry-run exit 1 can be the expected result. The capture wrapper returns the child command's exit status. The host guard has its own protocol.

Several scripts accept `--config <file>`; this is listed only where supported. It is not a way to override the trusted default-branch policy of verification or merge. Do not pass an arbitrary config or run a branch's verifier to bypass a gate. For required configuration see [Configuration](CONFIG.md).

## Installation, Health and Mode

| Command | Arguments | Behavior and Side Effects |
|---|---|---|
| `doctor.mjs` | `[--preflight \| --local] [--config f]` | Read-only. Preflight checks tools and repository; local checks installation, generated files, CI, guard and ignores without GitHub API calls; default also inspects GitHub setup. Prints ok/warn/fail/skip. Exit 1 for failed checks, 2 for usage. |
| `practices.mjs` | `list`, `recommend [--preset minimal\|modular\|web\|saas\|platform]`, `status`; all accept `--root DIR` and `--json` | Read-only catalog, evidence-based candidate recommendations and selected/installed/active status. No secrets read, no model calls or config writes. Exit 2 on invalid input/read failure. Confirm changes with configure/sync. |
| `runtime.mjs` | `<source-clone> <target-repo> [--keep <path>]... [--dry-run]` | Run from source clone; copies pinned core and enabled practices, removes obsolete owned files, updates manifest. Keeps config/custom. Conflicts prevent writes; dry-run shows write/remove/keep/conflict. Exit 1 for conflicts or changes pending in dry-run. |
| `gen-stubs.mjs` | `[<canonical-dir> <target-repo>] [--check]` | Generates agent skills, roles and scoped rules from canonical files; plugin manifests in source repo. No arguments: detects checkout. Check-only reports drift. Unmarked collisions or symlinks refuse; exit 1 for drift/conflict, 2 for bad inputs. |
| `render.mjs` | `<templates-dir> <target-repo> [--check] [--keep <path>]... [--propose <dir>]` | Generates/merges owned template files and integration blocks. `--check` is read-only; `--propose` writes conflict suggestions to a directory outside the repo; held files skipped. Exit 1 for conflict/drift. |
| `mode.mjs` | `[get] [--config f]` or `set <advanced\|quick\|off> [--config f]` | Get reads; set previews render/stub changes, then writes config and integration. Conflicts leave prior files unchanged; failed apply attempts restore them. Fresh off creates no CI, issue forms, permissions or hooks. Commit and land before remote gate transition. |
| `uninstall.mjs` | `[--apply --backup <new absolute external directory>]` | Plan only by default; needs installed manifest and mode off. Apply archives recognized runtime/integration and removes owned parts; stops on ambiguous references, mixed CI or local learned state. Apply verifies published off config and released gate without remote writes; it does not delete history. |

Safe local health checks:

```sh
node .ticketflow/scripts/doctor.mjs --local
node .ticketflow/scripts/gen-stubs.mjs --check
node .ticketflow/scripts/mode.mjs get
```

See [Upgrading](UPGRADING.md) and [Uninstall](UNINSTALL.md) for the complete installation-management sequence.

## Tickets, Project and Worktrees

| Command | Arguments | Behavior and Side Effects |
|---|---|---|
| `issue.mjs` | `<number> [--config f]` | Read one issue, complete body/comments in order, and sub-issues. Use instead of `gh issue view`. |
| `ticket.mjs` | `claim <issue> [--label <name>]... [--config f]` | Comment body on stdin; assigns, applies allowed Tier/Flow labels, sets In Progress, posts a marked claim once. Partial failures are reported. |
| `ticket.mjs` | `handoff <issue> --pr <PR> [--config f]` | Summary body on stdin; sets In Review, posts once per PR, does not close issue. |
| `workspace.mjs` | `<type>/issue-<N>-<slug> [--config f]` | Fetches origin, ensures ignore, creates isolated branch/worktree from default, runs configured install. Existing branch/path refuses; keep a partially created worktree for resume. |
| `project.mjs` | `add <issue>` / `status <issue> <Status>` / `setup [--dry-run]`; all accept `[--config f]` | Projects v2 only. Adds issue, sets status, or creates/tops up standard project. Setup dry-run is read-only; actual setup prints/read-backs changes. Exit 1 unknown status/drift. No project configured: refuses. |
| `labels.mjs` | `sync <labels.json> [--restyle] [--prune] [--dry-run] [--config f]` | Creates missing core/custom/area/environment labels. Existing labels preserved except repo-custom definitions or explicit restyle. Prune only unused labels, with owner approval. Dry-run lists changes. |
| `sub-issue.mjs` | `add <tracker> <issue> [--after <issue>] [--config f]` | Adds ordered child without replacing another parent. Exit 1 on parent conflict/invalid sibling. |
| `tracker-next.mjs` | `<tracker> [--config f]` | Read-only next ordered unfinished child; any-time children listed separately. Without a Project, prints the existing tracker queue (including resume state). |
| `queue.mjs` | `(<N>... \| --tracker <T> \| --ready [--limit n]) [--config f]` | Read-only; up to 50 tickets, Ready default 10. Rebuilds status, dependencies, open/merged PRs; prints next/resume and eligible batch candidates, or errors, never guesses. |

The ticket claim/handoff are intentionally idempotent by hidden comment markers, not permission to change arbitrary project states. Only the owner asks for Done/close. See [Project](PROJECT.md).

```sh
node .ticketflow/scripts/issue.mjs 42
node .ticketflow/scripts/queue.mjs --ready --limit 5
node .ticketflow/scripts/queue.mjs --tracker 10
node .ticketflow/scripts/labels.mjs sync .ticketflow/templates/labels.json --dry-run
```

## Verification, Review and Merge

| Command | Arguments | Behavior and Side Effects |
|---|---|---|
| `verify-route.mjs` | `<PR> [--ready] [--config f]` | Prints local or ci from safe routing facts; unknown means CI. With ready, marks only a CI-route draft ready. No status posting. Exit 1 if ready action fails. |
| `local-verify.mjs` | `<PR or 40-hex sha>` | Runs configured verification on an exact clean worktree, posts exact-head status and a concise PR comment (raw output stays local), readies a passing draft. Only permitted route or refused-Actions fallback while enabled; off refuses before remote actions. Exit 1 failed/uncertain result, 2 usage/config, 3 refused route/runtime/fork. |
| `pr-wait.mjs` | `<PR or 40-hex sha> [--once] [--ci-only] [--timeout-min N] [--more <login>]... [--config f]` | Foreground wait, default 45 min; reads gate and external reviewers, prints status, reviewer results and threads. `--once` returns gate status from one poll; sha implies CI-only. More waits for fresh/edited evidence from a named reviewer. Exit 3 on Actions refusal: obey the printed fallback eligibility. Read actual review semantics. |
| `risk.mjs` | `<PR> [--config f]` | Read-only minimum review lane, reasons and recommended reviewer model class, plus flow. Read failure never permits self-check. |
| `thread.mjs` | `<PR> <PRRT_thread-id> [--config f]` | Reply from stdin, resolve named current-PR thread. Reject wrong PR/repo; resolved thread unchanged; avoids duplicate identical reply. |
| `merge.mjs` | `<PR> [--reviewed-by <login> [--review-result-url <url>] \| --self-checked] [--config f]` | Checks open, non-draft, correct base, up-to-date exact head, green permitted gate and review evidence, then merges exact head using allowed method. No auto/admin bypass. Exit 1 blocker or merge failure; read the reason. |
| `protect.mjs` | See options below | Plan by default; authorized apply changes repo ruleset, with read-back and rollback evidence. Existing unrelated protection retained. Native protection is optional; explicit plan restrictions are reported rather than bypassed. |

`protect.mjs` options (owner-approved, never use as a workaround for red checks):

- `[--apply [--migrate-classic]] [--squash-only] [--branch-settings] [--replace-context <old>] [--config f]`: compare, create/update ruleset, optionally migrate classic protection, change merge/branch settings or replace a named required context. These extra actions are separately approved; classic/organization rules may block.
- `[--apply] --release-gate [--config f]`: only in off, removes only TicketFlow's gate from the repository ruleset; not combinable with other actions. Classic and organization rules stay; effective branch rules are checked before claiming full off. A confirmed unavailable native feature with no readable remaining gate is a no-write success with a warning. Exit 1 can mean planned drift, an inherited/classic gate requirement or a read-back mismatch; 2 can mean missing permissions/API error.

Examples (read-only except where marked):

```sh
node .ticketflow/scripts/verify-route.mjs 101
node .ticketflow/scripts/risk.mjs 101
node .ticketflow/scripts/pr-wait.mjs 101 --once
node .ticketflow/scripts/protect.mjs --release-gate
# After off has landed, plan reviewed and authorized by the owner:
node .ticketflow/scripts/protect.mjs --apply --release-gate
```

Do not infer success from absence of output. [CI gate](CI-GATE.md) and [Reviewers](REVIEWERS.md) explain all gate contracts, self-check eligibility, review windows, quick follow-up verification and legitimate remedies.

## Efficiency and Diagnostics

| Command | Arguments | Behavior and Side Effects |
|---|---|---|
| `debt.mjs` | `[path...]` | Read-only tracked-file shortcut markers; prints file:line, limit and revisit trigger, or no-trigger. Exit 0 even when none, 2 for invalid path/repo. |
| `capture.mjs` | `[--show-output] [--turn <unique-prompt-turn>] [--standalone] -- <command> [args...]` or `--prune` | Runs a direct executable, no shell interpolation by wrapper. On Windows, standard npm/npx installations use their Node CLI entrypoints; other batch shims must be run directly or via their real executable. Private temp full output log, byte/time/exit summary, bounded failure excerpts (also success excerpts with `--show-output`). Protected operations must run directly, not through capture. `--prune` explicitly removes this user's recognized completed logs older than seven days (active logs skipped; abandoned markers are reported for manual inspection). Optional enabled loop guard warns once per turn after two identical bounded failures; does not change child exit status. `--standalone` only on request. |
| `efficiency.mjs` | `<session.json or session.jsonl> [--agent claude\|codex] [--wait-log pr-wait.log] [--json]` | Read-only observed duration, token/cache usage, cost where available, review wait. Unknowns stay unknown; descendants not assumed. Does not launch an agent. |
| `adaptive-efficiency.mjs` | `import <capture>... [--confirm-repo] [--confirm-complete] [--standalone]` | Local write. Explicitly approved completed captures in oldest-first order; checks provenance/completion; 32 MiB per file, 64 MiB aggregate; hashes session ID/worktree, stores limited observations, deduplicates within the recent 1,000-session window and preserves contradictory resumed evidence. Confirm a known-closed native log explicitly. |
| `adaptive-efficiency.mjs` | `report [--candidate mcp__...] [--rescan] [--standalone]` | Reports bounded supported command repairs and pruning suggestions. Enabled report may refresh an owner-approved source; standalone report never refreshes. Does not launch pruned session or alter host settings. |
| `adaptive-efficiency.mjs` | `history-source <absolute-directory or none> --yes [--confirm-repo] [--standalone]` | Explicitly authorize one curated directory of completed captures, or disable refresh. Persists source path locally. |
| `adaptive-efficiency.mjs` | `clear --yes [--standalone]` | Explicitly deletes local learning state, shared across linked worktrees. Stop writers first. Does not delete original captures or full check logs. |

The learner requires its optional practice and enabled mode unless explicitly run standalone. No additional model calls or background agent hooks. See [Token budget](TOKEN-BUDGET.md) for exact evidence rules, input/size limits, privacy and limitations.

```sh
node .ticketflow/scripts/capture.mjs -- npm test
node .ticketflow/scripts/efficiency.mjs session.jsonl --json
node .ticketflow/scripts/adaptive-efficiency.mjs report
```

## Agent Hooks and Internal CI Helpers

These are primarily integration contracts, not normal user commands. They live at the indicated paths relative to the installed runtime.

| Executable | Arguments/Input | Contract |
|---|---|---|
| `scripts/guard.mjs` | JSON on stdin; `[--format <tool>] [--config f]`, or `--self-test` | Host-specific pre-tool allow/deny/ask; Codex default. Malformed input fails closed according to the host protocol. Self-test checks guard examples; exit 1 mismatch. |
| `lib/config.mjs` | `validate <file>` or `migrate <file> [--write]` | Strict schema validation; migrates and refreshes non-custom review limits, writes only with flag after validation. |
| `lib/docs-only.mjs` | NUL-delimited paths on stdin; `[--config f]` | Prints docs=true/false; every path must be safe docs. Unknown, empty or invalid data never skips checks. |
| `lib/inherit.mjs` | `<PR> <head-sha> [--config f]` | Determines whether a previous green result can be inherited for a docs-only base update. Read-only; CI consumes its verdict. |
| `lib/quick.mjs` | `<PR> [--config f]` with changed names on stdin, or `--run` | Selects covering tracked tests when safely possible; run executes configured quick command with TICKETFLOW_TESTS. Cannot determine selection → full verification, not false success. |

## Source-Only Maintainer Commands

Run these in the TicketFlow source checkout; they are not installed into consumer runtimes.

| Command | Behavior |
|---|---|
| `node skills/upstream/upstream-review.mjs [--baseline f] [--record]` | Reads upstream GitHub commit/release/license changes. 0 unchanged/recorded, 1 review needed, 2 read/config failure; record only after actual review, with verified SHA. |
| `npm test` | Node built-in test runner, including fake GitHub fixtures and benchmark tests; does not start paid agent runs. |
| `node benchmarks/run-workflow.mjs` | Plans or runs pinned workflow benchmark cells. Requires explicit model/output/limits and consent flags for real paid/GitHub work. |
| `node benchmarks/judge-workflow.mjs` | Plans or performs explicitly authorized judge runs on saved rows. |
| `node benchmarks/report-workflow.mjs` | Reads saved benchmark rows and judge evidence; emits reports without paid agent calls. |

Use the benchmark-specific README and WORKFLOW in the source `benchmarks/` folder for the full options, safety isolation requirements, source pins, credential separation, output formats, cleanup and scenario matrix. Never run paid benchmarks merely to test documentation or normal CI.
