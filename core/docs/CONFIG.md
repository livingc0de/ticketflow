# Configuration

All of TicketFlow's settings for your repo live in one small file, `.ticketflow/config.json`. The setup writes it for you after a
short interview; afterwards you edit it whenever something changes (a new verify command, an extra practice) and run
the generators so the rest follows. This page lists every key.

The file sits in the repo's git toplevel. Configuration-aware scripts validate it with `core/lib/config.mjs`; supported scripts accept `--config <file>`. Read-only usage/capture helpers do not necessarily load configuration. See the [command reference](COMMANDS.md) for exact arguments. The loader **fails closed**: a missing or unreadable file, bad JSON,
an unknown key, a wrong type, an invalid regex, or a `schema_version` other than the core's is an error
(scripts exit 2; the CI helpers print nothing on stdout, which CI reads as "run everything"). Prerequisites for the scripts: [UPGRADING.md](UPGRADING.md) (`doctor`).

Regexes are JavaScript regex source strings, tested against repo-relative paths with `/` separators.

| Key | Type | Default | Read By |
|---|---|---|---|
| `schema_version` | integer, must equal the core's (`2`) | required | `config`, `sync` |
| `repo` | `owner/name` | required | all scripts |
| `default_branch` | branch name | required | `inherit`, `local-verify`, `merge`, `pr-wait`, `render` |
| `mode` | `advanced` (default), `quick` or `off`: the operating mode. A missing key is `advanced`; new setup recommends `quick` for routine delivery. Fresh `off` setup adds no CI, GitHub labels/project, hook or permission requirements. `off`: disables automatic agent lifecycle, review and practice routing; explicit standalone techniques and management commands remain available. Set with `mode.mjs set <mode>`, land the config PR, then release the TicketFlow GitHub gate as authorized ([WORKFLOW.md](WORKFLOW.md#modes)) | `advanced` | `mode`, `verification`, `guard`, `render`, `gen-stubs` |
| `ticketless_policy` | `review` (default) or `risk-based`: explicitly authorized PRs without an issue follow Normal-tier verification and review limits; full verification remains required, and all built-in review floors apply | `review` | `risk`, `merge`, `verification` |
| `verify.mode` | `tiered` (default for new repos), `ci` or `local` | required | `pr-wait`, `local-verify`, `merge`, `render`; `tiered` chooses local Low/Normal or Actions High/Critical, while `local` uses one local gate |
| `verify.install` | string (shell) | `""` | `local-verify`, `render` |
| `verify.command` | non-empty string (shell) | required | `local-verify`, `render` |
| `verify.quick_command` | string or `null`: the command the quick flow's pull request gate runs on the selected tests, which it receives in `$TICKETFLOW_TESTS` (for example `node --test $TICKETFLOW_TESTS`); it must contain `TICKETFLOW_TESTS`. `null`: the quick flow runs the full `verify.command`. The ci.yml Verify step must skip on `steps.scope.outputs.quick != 'true'` ([CI-GATE.md](CI-GATE.md#the-quick-gate)) | `null` | `local-verify`, `quick`, `render`, `doctor` |
| `verify.ci_only_paths` | list of repo-relative regexes: matching old or new paths require real full Actions verification in enabled modes; no docs-only, inheritance, quick subset or refused-Actions fallback | `[]` | `verification`, `docs-only`, `inherit`, `quick`, `pr-wait`, `merge`, `render` |
| `verify.full_before_merge` | boolean: when true, run the full suite before merge instead of after merge whenever the quick selection triggers a full-run reason (High risk, shared or verification files, uncovered code, large changes or uncertain evidence) | `false` | `quick`, `pr-wait`, `merge` |
| `verify.timeout_min` | integer 1..360 | `45` | `local-verify`, `render` |
| `gate.context` | string: the commit status that is the merge gate ([CI-GATE.md](CI-GATE.md)) | `"CI / Gate"` | `inherit`, `merge`, `pr-wait`, `local-verify`, `render` |
| `gate.check` | string: the Actions job behind the gate | `"Verify"` | `pr-wait`, `render` |
| `gate.inherit` | boolean | `false` | `local-verify` (and CI: call `inherit.mjs`), `render` |
| `gate.ci_files` | list of regexes | `[]` | `inherit` |
| `docs_only.docs` | list of regexes: paths that are documentation | `[]` | `docs-only`, `inherit`, `local-verify` |
| `docs_only.code` | list of regexes: paths that are code even if they match `docs` | `[]` | `docs-only`, `inherit`, `local-verify` |
| `deploy_branch` | branch name or `null`; must differ from `default_branch` | `null` | `local-verify`, `render` |
| `project` | project object, or `null` for none | `null` | `project`, `tracker-next`, `queue` |
| `agents` | unique list of `claude`, `codex`, `cursor`, `gemini`, `opencode`, `antigravity` and `copilot`: the agents to generate stubs and guard files for. The agents that read the shared `.agents/skills/` folder (every one but Claude Code) share one skill stub, whose action-map line then lists them | `[]` | `gen-stubs`, `render` |
| `models` | `{ default?, <agent>? }`, each `{ strong, standard, light }`; a value is a model id or tool-native selector (`[\w][\w .:/[\]-]*`, without leading or trailing spaces) or `null` (inherit: the stub names no model). OpenCode values are `provider/model`; Gemini and Antigravity accept their native aliases; Copilot accepts supported model display names, including spaces. `default` is the universal fallback; an agent-specific entry wins over it. Every active agent needs either its own entry or `default`. The config template includes versionless examples for all built-in agents; entries for agents not in `agents` are ignored | `{}` | `gen-stubs` |
| `plans_dir` | repo-relative directory (no `..`, no leading `/`) where Technical plans are committed | `docs/plans` | skills, `render` |
| `worktrees_dir` | repo-relative directory for ticket worktrees (gitignored by `init`) | `.worktrees` | skills |
| `live_verify_skill` | name of the repo's live-verification skill, or `null`; while `null` the `e2e-verifier` role gets no stub | `null` | `gen-stubs`, skills |
| `deferred_checks_issue` | number of the issue that lists deferred checks, or `null` | `null` | skills |
| `areas` | unique list of 1-44 character names (no commas, braces or control characters): the `Area:` labels. `[]`: no Area | `[]` | `labels`, skills |
| `environments` | unique list of 1-37 character names (no commas, braces or control characters): the `Environment:` labels. `[]`: no Environment labels | `[]` | `labels`, skills |
| `practices` | unique list of names from `live-verify`, `runtime-settings`, `i18n`, `database`, `provider-adapters`, `api-endpoints`, `ui-screens`, `domain-guides`, `deploy-gating`, `analytics-events`, `adaptive-efficiency`, `config-driven`, `integration-contracts`, `reusable-engine`, `embedded-ui`: the optional practices copied to `.ticketflow/practices/` and wired into the AGENTS block, plus stubs and PR checklists where applicable | `[]` | `runtime`, `gen-stubs`, `render`, `doctor`, `practices` |
| `ci.push_paths` | `null`: the CI workflow has no push run; `[]`: it runs on every push to the default branch; a list of globs: only when one of them changes. Must be `null` or `[]` while `deploy_branch` is set (the deploy signal needs every push) | `null` | `render` |
| `review.self_check` | boolean: `false` makes every PR need a review, as before | `true` | `merge`, `risk` |
| `review.self_check_max_files` | integer 1..50: most non-test, non-docs files a self-check may cover | `5` | `merge`, `risk` |
| `review.self_check_max_lines` | integer 1..2000: most added plus deleted lines in those files; four times it is also where `risk` suggests a strong reviewer | `120` | `merge`, `risk` |
| `review.self_check_untested_lines` | integer 1..2000 or `null` (off): more changed code lines than this with no test file touched need a review | `40` | `merge`, `risk` |
| `review.fix_check_max_lines` | integer 1..2000: most added plus deleted lines of the fix delta since a ready review | `30` | `merge` |
| `review.custom_limits` | boolean: `false` means the four limits above are this release's defaults, which `sync` rewrites when a release changes them; `true` means they are yours and `sync` keeps every value. Set it to `true` when you edit one. A config without the flag is read as custom when a limit is neither the current nor a previous default (4 files, 80 lines, 10 untested lines; later 5 files, 120 lines, 20 untested lines) | `false` | `sync` |
| `review.ignore_bots` | optional list of exact notification-only bot logins (for example `deployment[bot]`); PR-level comments/reactions only are ignored, not submitted current-head reviews or inline findings | `[]` | `pr-wait`, `merge` |
| `review.always_review` | list of regexes: your paths that always need a review, added to the built-in defaults (dependency manifests and lockfiles, `migrations/` directories, `.sql` files). Add your auth, billing or permission paths, and the whole runtime of a repo where it is not `.ticketflow/` | `[]` | `merge`, `risk` |
| `review.default_always_review` | boolean: `false` drops the built-in defaults above, so only `always_review` (and the built-in floor below) applies | `true` | `merge`, `risk` |

`gate.context` and `gate.check` must differ: the verdict is the commit status, and the Actions workflow-runs/jobs APIs are
only read to detect a refused Actions run.

The template's model entries are working examples, not an assertion that every account has access to every model. They use
versionless model-family or tier hints for the built-in tools. Each tool's action map keeps a native alias when possible and
resolves the hint to a full model id only when the runtime requires it. Replace an example with a model your account can access
when needed; use `null` only to inherit the tool's selected model.

A project object (the GitHub Project, Projects v2, that tracks the repo's issues; see [PROJECT.md](PROJECT.md)):

| Key | Type | Default |
|---|---|---|
| `owner` | login of the user or organization that owns the project | required |
| `number` | integer, the project number; `0` means not created yet (`project setup` creates it) | required |
| `title` | string; required while `number` is `0` (setup finds or creates the project with exactly this title) | `null` |
| `views` | the optional views to create, a unique subset of `All Work`, `Initiatives`, `Open Decisions`, `P0/P1 Open` | `[]` |

`project setup` does not edit the config: after it creates a project, put the printed number in `project.number`.
`project add`, `project status` and `tracker-next` need `number` above `0`, and so does `queue --ready`.

## Manifest, Runtime, Doctor and Migration

See [UPGRADING.md](UPGRADING.md). 

## Built-in Floors

The config can add to these, never remove them.

- Never docs (always code): `^\.ticketflow/`, `^\.github/workflows/`.
- Always needs a review (the self-check lane; `review.always_review` adds to it): `^\.github/workflows/`, `^\.ticketflow/`, `(^|/)\.env`, the agents' rule and permission folders (`.claude/`, `.codex/`, `.cursor/`, `.gemini/`, `.opencode/`, `.agents/`) and `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md`, `.github/agents|instructions|hooks|prompts/`, plugin folders (`.*-plugin/`) and `gemini-extension.json`. If your runtime is not `.ticketflow/` (this repo's is `core/`), add its whole runtime directory to `review.always_review`, or an agent could loosen the gate on a self-check.
- CI files (a pull request that changes one never inherits a gate result): `^\.github/`, `^\.ticketflow/`, `^core/`.

## gen-stubs

`gen-stubs <canonical-dir> <target-repo> [--check]` writes the agent stubs from the canonical `skills/<n>/SKILL.md` and
`agents/<n>.md` (`.ticketflow/` in a repo, `core/` in TicketFlow itself) for the agents in `agents`. A stub is a thin file
in the agent's own format that points at the canonical file; a role stub carries the `model` for its `model_class`
(`strong`, `standard`, `light`) from `models`. A stub carries a `Generated by ticketflow gen-stubs` marker: a file at a stub
path without it is a conflict (exit 1, nothing written), and a marked file that is not expected by the configured integration (a deleted canonical
file, an agent dropped from `agents`) is removed. `--check` writes nothing and exits 1 on any difference. Exit 2: config or
canonical error, before any write.

Canonical frontmatter is `key: value` lines only. Skills: `name` (the directory name) and `description`. Roles also have
`model_class`, `effort` (`low`, `medium`, `high`, `xhigh`), `tools` (`read-only` or `full`) and an optional `needs_config`
(a config key that must not be `null`, otherwise the role gets no stub). A description starts with `Use when` and is at
most 300 characters.

## render

`render <templates-dir> <target-repo> [--check] [--keep <path>]... [--propose <dir>]` writes the CI workflow, the issue forms,
the PR template, the AGENTS block, `GEMINI.md` (with `gemini` in `agents`), the Claude settings, the Codex hook and rules, the guard files of the other configured agents (`.cursor/hooks.json`, `.gemini/settings.json`, `.github/hooks/ticketflow-guard.json`, `.agents/hooks.json`, `opencode.json`; merged into yours, never replacing it) and `.ticketflow/custom/README.md` from
`core/templates/`. `<templates-dir>` is `core/templates` in the TicketFlow repo itself (the runtime is then `core/`) and any other
directory for a user repo (the runtime is `.ticketflow/`).

A managed block is delimited by `# ticketflow:begin <part>` and `# ticketflow:end <part>` (in Markdown: `<!-- ... -->`), each on its
own line. Render replaces the block of a part and leaves every other byte of the file alone, so the text between and around the blocks
(the `repo section`: your own CI steps, extra form fields, a top-level `env`) is yours. A file that exists without markers, or that
lacks a required managed part, is a **conflict**: nothing is written (exit 1) and the file is listed; `--propose <dir>` writes the
suggested file for each conflict to `<dir>` (outside the target) to compare. A managed part that is not required by the current configuration (the `deploy` job
once `deploy_branch` is `null`) is removed. Settings and hook files are merged by entry: your own entries stay, TicketFlow's are added
(or, for the hook, replaced). `--keep <path>` leaves one rendered file alone (it is neither written nor checked). `--check` writes
nothing and exits 1 on drift. Exit 2: config or template error.

The install and verify steps are written into `ci.yml` only when the file is created (they are the repo section): later edits of
`verify.install` or `verify.command` do not reach it, and `--check` does not flag that. `gate.context` and `gate.check` accept letters, digits,
spaces and `. / : ( ) # + @ & -`; `verify.install` and `verify.command` accept no control character, lone CR, unicode line break (U+0085, U+2028, U+2029) or `${{`; an area is not `None` and has no surrounding spaces. A file with a
CRLF marker line merges (the managed block is rewritten with LF). Invalid JSON in a settings or hooks file is a conflict.

How the rendered workflow decides and posts the gate: [CI-GATE.md](CI-GATE.md).
