# Interview

Start from `<TF>/core/templates/config.json` and write the result to `.ticketflow/config.json` (the schema is `<TF>/core/docs/CONFIG.md`). Detect first; show one table of detected values and recommended defaults, highlighting choices that need the owner. Confirm the configuration once, grouping unresolved independent choices rather than asking about each default. Never invent a value you could not detect: leave the default and say so.

| Config Row | How to Detect or Recommend |
|---|---|
| `repo`, `default_branch` | `gh repo view --json nameWithOwner,defaultBranchRef`; an empty new repo returns an empty branch name: use the local `git init -b` branch (`main`). No question |
| `agents` | `.claude/` or CLAUDE.md: claude; `.codex/`: codex; `.cursor/`: cursor; `.gemini/` or GEMINI.md: gemini; `.opencode/` or `opencode.json(c)`: opencode; `.github/agents/` or `.github/copilot-instructions.md`: copilot; `.agents/hooks.json`: antigravity; plus yourself. `.agents/` alone says nothing (several tools read it) |
| `models` | Use the selected agents' versionless model-family or tier hints from `<TF>/core/templates/config.json`; each tool's action map keeps a native alias or resolves the hint to a full model id only when necessary. Keep `default: {strong: null, standard: null, light: null}` as the universal fallback for an agent-specific mapping you do not want to pin. An agent-specific entry wins over `default`; entries for agents not in `agents` are examples only. Set a class to `null` only when the owner explicitly wants that tool to inherit its selected model. Any other agent uses the generic action map and its own selected model |
| `verify.install` | from the lockfile: `npm ci`, `pnpm install --frozen-lockfile` or `yarn install --immutable`; the toolchain setup (for example `actions/setup-node`, `setup-python`) goes in the repo section of `ci.yml` |
| `verify.command` | in order: the `verify` script, the `test` script, a Makefile target, `pytest`, `cargo test`, `go test ./...` |
| `mode` | Recommend `quick` for routine delivery, `advanced` for teams needing the full workflow, `off` only for explicit standalone techniques. Keep existing repository choices. |
| `verify.mode` | `tiered` by default for new repos: Low/Normal verified locally, High/Critical and sensitive paths in CI; `ci` for GitHub-only, `local` for one local verification |
| `gate` | `CI / Gate` and `Verify`, or the context already required (`gh api repos/<R>/rules/branches/<b>` and classic protection); an explicit plan restriction means no native setup, not no verification. `inherit` false |
| `docs_only` | docs = `^docs/` and `^[^/]+\.md$`; ask which of those are really code |
| `areas` | existing `Area:` labels, else the top-level source directories. Labels in use outside the core set go to `custom/labels.json`; issue forms do not duplicate label choices in the body |
| `environments` | detect the repository's documented deployment environments or existing `Environment:` labels; ask the owner to confirm the names. Keep `[]` when environments do not matter. Values become repository-specific `Environment:` labels; issue forms do not duplicate them in the body |
| UI | front-end dependencies, `playwright.config.*` or `e2e/` found: the `live-verify` practice is recommended through the Practices questions; when it is enabled set `live_verify_skill` to `live-verify` (otherwise the `e2e-verifier` role gets no stub). Also recommend a `deferred_checks_issue` (create one). A repo that keeps its own live-verification skill leaves the practice off and names that skill in `live_verify_skill` |
| `deploy_branch` | a non-default branch in the workflows' `on.push.branches`, else null. `ci.push_paths` null |
| `project` | projects linked to the repo (GraphQL `repository{projectsV2}`): reuse one only if wanted; otherwise leave `null`. Offer a new project (number 0, title = the repo name) only on request |
| `practices` | see Practices below |
| `plans_dir`, `worktrees_dir` | reuse an existing worktree directory if there is one; otherwise use the neutral `.worktrees/` directory |
| `review` | keep the template's limits and `custom_limits: false`: `sync` then moves them to each release's values. Set `custom_limits: true` only for limits the owner chose |
| `custom/` | draft the repo-specific workflow rules found in AGENTS.md, CLAUDE.md and the skills ticketflow replaces; show every draft before writing it |

## Reviewers

Review bots and people need no configuration: they are observed from GitHub activity (`<TF>/core/docs/REVIEWERS.md`), and the `pr-reviewer` role covers a PR no one else reviews.

## Practices

- Explain the three layers in plain language: engineering method, optional ticket delivery modes, and optional engineering practices that keep project decisions consistent. The user need not know TicketFlow. Link the version-matched catalog `<TF>/core/docs/PRACTICES.md`; do not ask them to read it first.
- Run `node <TF>/core/scripts/practices.mjs recommend --json` once from the target root. Signals are hints, not decisions. Use the bounded repo survey and the relevant practice README to verify actual need; ignore generated/irrelevant signals, and include relevant practices the heuristic missed. If detection fails, continue with the survey and report the gap.
- For an empty or unclear repository, ask only unanswered direction questions together: what is being built (site, app, library, service, platform), external services/data, localization/UI, multiple consumers or embeds, and how it will be deployed/tested. Ask what needs to change without deployment. A tentative answer is enough; do not make the user design the architecture in the interview.
- Show a short grouped recommendation: practice (plain name and ID), concrete evidence or planned need, benefit for THIS repo, cost/trade-off, and recommended/optional/defer. Explain file-only, runtime-only and hybrid configuration without assuming a database; use both practices if both fit. Explain the provider switch boundary, independent contracts and reusable engines only where relevant.
- Offer an illustrative preset (minimal, modular, web, SaaS, platform) only if it helps; it is a candidate list, not a bundle to enable blindly. Show the remaining catalog as optional via the guide. Never select all practices by default. Confirm the final list with the owner in the same setup decision, including explicitly requested practices; empty is valid. In a reconfiguration, preserve current selections unless the owner explicitly changes them.
- Before enabling a practice that has a skill (`<TF>/practices/<n>/SKILL.md`), look for an unmarked `.claude/skills/<n>` or `.agents/skills/<n>`. If one exists, show it and ask: move its repo-specific content to `.ticketflow/custom/<n>.md` and delete it, or skip the practice.
- `domain-guides`: the guides are the repo's own product content at `docs/agents/<name>.md` (a `paths:` list in the frontmatter); every `*.md` in that folder is a guide (an index file needs another name or place). An existing `.claude/rules/<name>.md` symlink to a guide is replaced by a generated rule file after you delete the symlink; an existing real rule file moves into `docs/agents/<name>.md` (with a `paths:` list) first.
- The enabled names go into `practices` in the config; section 3 of the skill copies their folders and wires the skills, rule files, AGENTS lines and PR lines.
