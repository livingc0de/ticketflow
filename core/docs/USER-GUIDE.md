# User Guide

TicketFlow gives coding agents a consistent engineering method and, when enabled, a GitHub delivery workflow. You can use it for a single bug, a multi-ticket initiative, a local experiment or an architecture review. You do not need to learn the CLI to use it: plain-language requests are the usual interface.

TicketFlow has three layers: a common engineering method, a configurable delivery workflow, and optional practices that help agents preserve application architecture and conventions. A practice is not a separate workflow or a requirement to use a specific framework.

## 1. Get Started

**Requirements:** a Git repository, GitHub CLI `gh` 2.48+ authenticated with the needed repository, Project and workflow scopes, Node.js 18.9+, Git, a shell and GNU `timeout` (macOS: `brew install coreutils`). The preflight checks these. GitHub administration rights are needed only for changes to protection that you approve. A normal project may use any language or build system.

Install the plugin for your host using [Agent tools](TOOLS.md), or point a generic agent at the source repository's `START.md`. Say **"set up TicketFlow in this repository"**. The setup skill downloads the selected tagged version and follows its own instructions.

| Setup Step | What Happens | Your Decision |
|---|---|---|
| Preflight | Check tools, repository, current branch and authentication | Resolve failures |
| Existing-repo survey | Inspect existing context structure, CI, agent instructions and Project | Keep architecture by default; approve any proposed changes |
| Interview | Detect build/test commands, agents, models, board, labels; explain which practices help your project and why | Confirm the options you want, or decline them |
| Generate | Copy versioned runtime; generate stubs and managed integration blocks | Resolve collisions with your files; never overwrite silently |
| GitHub preparation | Show plans for labels, Project and deferred checks | Approve remote writes |
| Setup PR | Existing repos get a reviewable PR; a new repo has its own confirmed initial-push procedure | Review and approve landing |
| After landing | Plan branch protection; finish host trust and Project automation | Approve protection changes and restart agent |

Keep existing framework folders, monorepo boundaries, architecture docs and instructions. TicketFlow does not require numbered directories or an ICM-specific directory layout. See [Context architecture](ARCHITECTURE.md).

### Choose Practices Without Learning the Jargon

For example, if the repo sends email through an external service, the agent may recommend **Provider adapters** so a future vendor switch changes one adapter and config instead of the contact form. If prices change without a release, it may recommend **Runtime settings**; if a site only needs editable release-time values, file-based configuration is enough. An empty repo gets a few direction questions about the product, data, external services, languages, deployment and embedding. You can answer tentatively and revisit later.

The agent presents evidence or planned needs, benefits, trade-offs and optional choices. Nothing is enabled without confirmation. See the [complete practice catalog](PRACTICES.md) for all 15 choices and examples. No automatic refactor, database or extra dependency is part of setup.

## GitHub Free and Unprotected Repositories

GitHub Free personal and organization accounts can use TicketFlow on public and private repositories. No paid GitHub plan, Copilot subscription or third-party review bot is required. The core workflow uses issues, labels, branches, draft/ready PRs, review comments, commit statuses and ordinary merges. Draft PRs became free for all repositories in May 2025 ([GitHub announcement](https://github.blog/changelog/2025-05-01-draft-pull-requests-are-now-available-in-all-repositories/)).

| Feature | Free-Compatible Route |
|---|---|
| Branch protection, rulesets, required reviewers/CODEOWNERS | Optional native enforcement; on unprotected repos, use `merge.mjs`, exact-head checks and agent guardrails. No equivalent hard enforcement. |
| Actions | Use included minutes, `verify.mode: tiered` for routine local work or `local` for local verification. Eligible refused runs can use the existing exact-head fallback; real failed runs and CI-workflow changes still need real CI. |
| Review bots and multi-reviewer requests | The built-in reviewer works without them; use ordinary submitted reviews and address every finding. |
| Projects v2 | Optional. A single auto-add workflow or manual additions suffice; with `project: null`, use explicit issue lists or trackers instead of the Ready backlog. |
| Deployment environments | Optional. Use a CI-verified deployment commit or a builder's secret store and check its exact commit status before deployment when native protection is absent. |

If GitHub explicitly reports that native branch rules are not included in the repository's plan, setup can skip protection; the merge script falls back to repository merge-method settings after all other checks. `doctor` warns when protection is absent or unavailable, and permission errors are not mistaken for plan limits. The actual GitHub merge must still succeed normally. Off/uninstall need not remove a feature GitHub explicitly says is unavailable; a readable inherited gate or an ambiguous API error still requires attention.

Never interpret the absence of native protection as permission to push directly to the default branch, merge without review or skip verification. A user or tool with write access can bypass TicketFlow outside its scripts; use native protection for independent enforcement where supported. See [security model](SECURITY.md) and [CI gate](CI-GATE.md). GitHub's [plan comparison](https://docs.github.com/en/get-started/learning-about-github/githubs-plans) describes the platform limits.

## 2. Choose Your Mode

| Mode | Use It For | Ticket and Review Behavior |
|---|---|---|
| `advanced` (default) | Full, risk-proportional delivery | Tickets, worktrees, verification, risk-based reviews, default three review/fix rounds |
| `quick` | Routine delivery with less ceremony | One ticket read, compact claim/handoff, reuse adequate review evidence, default one fix round; quick tests only when configured and safely selected |
| `off` | Ordinary development without TicketFlow orchestration | No automatic tickets, TicketFlow worktrees, required TicketFlow review or merge policy. Standalone methods only on request |

Critical changes use the advanced lane; per-ticket Flow labels and risk constraints are described in [Workflow](WORKFLOW.md#the-quick-flow). Quick does not mean skipping required safety checks. A small actionable blocker may justify an extra round; stop if stalled or scope grows.

To change mode, ask your agent or run:

```sh
node .ticketflow/scripts/mode.mjs get
node .ticketflow/scripts/mode.mjs set quick
```

For new setup, prefer Quick for routine delivery and leave Projects/practices disabled unless useful. Advanced is the compatibility default when no mode is specified; off is for standalone techniques. The mode command previews conflicts and restores files after an apply failure. Land the config and generated changes through existing protections. For full off, there is a second step after landing: plan and explicitly apply release of only the TicketFlow status requirement. Review any legacy OpenCode ask rules, customized guard commands and stale custom instructions. Effective inherited rules are checked; a remaining gate requirement or unreadable protection state must be reported. Ordinary GitHub rules and checks stay. See [full off procedure](WORKFLOW.md#modes) and [gate release](CI-GATE.md#releasing-the-gate-ticketflow-fully-off). Restart existing agent sessions so they do not act on old loaded instructions. Off does not delete the installation or old tickets. A fresh off setup installs only the runtime/standalone entry points; it does not create CI, issue forms, host permissions or hooks, or configure GitHub labels, projects or protections.

## 3. Everyday Requests

| Say This | What You Get |
|---|---|
| "I have an idea for CSV exports" | Code-informed questions on actual choices, a ticket or initiative |
| "Create a bug ticket for broken login" | Duplicate check, minimal reproduction and acceptance criteria, labels |
| "Implement #42" | Claim, appropriate plan, worktree, code, tests, review, merge and handoff |
| "Do this ticket quick" | Quick lane where policy allows |
| "Plan this change, no ticket" | Standalone technical plan and open decisions; no delivery lifecycle |
| "Fix this locally, no ticket or PR" | Engineering method, tests and a local report without automatic delivery |
| "Review my branch" / "audit this repository" | Diff or audit report; no GitHub review posted |
| "Review PR #42" | Enabled: submitted review on the current head; off: no posting unless requested |
| "Work through #12, #13 and #14" | Optional coordinator, fresh ticket leads, bounded scope |
| "Continue the children of #10" | Resume from GitHub rather than repeating completed work |
| "List shortcuts" | Deliberate technical debt with revisit triggers |
| "Mark #42 done" | Owner-authorized acceptance and issue closure |
| "Why did this cost so much?" | Observed usage or transcript evidence, repeated work and unknowns |

The full skill and role catalog is in the [Agent guide](AGENT-GUIDE.md).

## 4. Example: Deliver One Ticket

Suppose issue #42 asks to add CSV export with an explicit authorization requirement.

1. The lead reads the issue, comments, applicable repository guides and acceptance criteria. It reuses existing design and asks only unresolved material questions.
2. It decides risk, claims the issue and works in an isolated branch/worktree. Access-control work needs a strong plan and independent review, even in a quick request.
3. It tests relevant behavior and implements the smallest complete change, including the forbidden path.
4. It opens the PR and uses the configured verification route. The gate must be green on the exact commit, not a previous one.
5. The lead reads external review findings if available, obtains its own independent review when required, fixes related findings and resolves threads with reasons.
6. The merge script checks the exact head, base, gate and review evidence. When permitted the lead merges and hands off with a short report and what was not verified.
7. You inspect the result. The issue stays open in **In Review**; only your request changes it to **Done**.

[Workflow](WORKFLOW.md) has the full tier matrix. [Project board](PROJECT.md) explains every status, label and tracker.

### Decisions and Interruptions

The agent should ask about choices involving scope, data, money, security or other material trade-offs, not choices already settled by the code. A decision can become a separate issue. The coordinator cannot silently decide for you; a lead that needs a decision reports it. To resume, name the original issues or tracker. The queue checks their status, PRs and dependencies before selecting the next work; it does not rely on the previous chat.

Multiple tickets are optional. Default agent budget is three including the coordinator, one ticket at a time; raise parallelism only for genuinely independent work. The Ready backlog is limited to ten by default, ordered by priority. A tracker stops at a dependency or material decision; a list may continue with other eligible tickets.

## 5. Verification and Reviews

Choose the verification route independently of the workflow mode:

| `verify.mode` | Meaning |
|---|---|
| `tiered` | Default for new repositories; eligible Low/Normal PRs verify locally once; sensitive/unknown work uses CI |
| `ci` | Focused checks during implementation, full gate in Actions |
| `local` | Verify exact same-repository head once in a clean local worktree; fork PRs use Actions |

A docs-only or safely inherited result may avoid expensive checks. A configured quick subset is used only when selection is supported; otherwise full verification runs. Do not treat a real failed Actions run as a billing fallback. [CI gate](CI-GATE.md) explains eligible refusals, failure behavior and status evidence.

Review bots and human reviewers are observed, not triggered by TicketFlow. You can opt out of notification-only bot activity with `review.ignore_bots`; actual reviews and inline findings still count. It waits up to fifteen minutes from each observed review start and reads actual findings. Small changes may qualify for a self-check; higher risks need independent review. A green status alone is not sufficient. For genuine human independence, use separate non-admin agent credentials and GitHub-required approvals ([Security](SECURITY.md)).

## 6. Customize and Reduce Costs

- Set repository options in `.ticketflow/config.json` ([all keys](CONFIG.md)).
- Keep your own review guidelines in AGENTS.md outside the managed block. Put skill-specific additions in `.ticketflow/custom/<name>.md` ([extension guide](EXTENDING.md)).
- Ask "configure TicketFlow practices" to add/remove selected [practices](PRACTICES.md); the agent explains the benefits, preserves current selections and uses the installed release unless you choose an upgrade. Use scoped existing docs instead of copying broad instructions into every prompt.
- Prefer quick where appropriate; do not lower verification or review floors just to save tokens.
- The [token budget guide](TOKEN-BUDGET.md) explains bounded output, usage reporting and the optional adaptive-efficiency practice. Local learning can import explicitly approved captures and suggest repeated command repairs or unused Claude tools. No extra model calls, raw transcript persistence or automatic host settings changes. Recent local evidence rolls forward automatically; original captures are not deleted.

## 7. Upgrade, Disable or Remove

| Goal | Procedure |
|---|---|
| Update to a chosen release | Ask "update TicketFlow to vX.Y.Z"; review the sync PR and follow after-merge steps |
| Change practices | Say "configure TicketFlow practices"; confirm add/remove/keep choices, review the configuration PR, then restart the host |
| Change agents | Edit config through sync, resolve conflicts and restart the host |
| Pause all automatic TicketFlow | Set off, land config, release the TicketFlow gate with approval, check legacy integration |
| Restore enabled workflow | Set advanced or quick, land changes and restore the gate |
| Remove TicketFlow | Follow the [uninstall guide](UNINSTALL.md): off, remote gate release, clear approved local learning state, backup-first cleanup, ordinary CI |

Sync preserves your custom rules, unowned files and existing architecture. A held path is intentionally not managed until you decide to integrate it. See [Upgrading](UPGRADING.md).

## 8. Troubleshooting

| Symptom | First Action |
|---|---|
| Setup fails | Run `doctor.mjs --preflight`; fix named prerequisite |
| Generated stubs/settings drift | Run `doctor.mjs --local`; inspect conflicts and regenerate from canonical files |
| No skills in a new session | Check configured agent, host trust, generated stubs and restart |
| Agent creates tickets while off | Check loaded config, default branch, stale sessions and unowned instructions; verify full off transition |
| Merge refused | Read its named blocker; [reviewer troubleshooting](REVIEWERS.md#when-merge-says-no) gives legitimate remedies |
| CI unavailable | Inspect `pr-wait`; use local fallback only if explicitly allowed |
| Board status not updated | Check configured Project, authentication and ticket command output |
| Multiple open PRs for one issue | Stop, resolve conflict with owner; never guess which to merge |
| Learning report has no suggestions | Need independent supported evidence; missing catalogs/unsupported capture shapes do not count |
| Uninstall refuses | Resolve named unowned references, mixed CI or local evidence; preserve the backup and ordinary checks |

Health commands are read-only unless explicitly documented otherwise. The [command reference](COMMANDS.md) lists exact syntax and side effects.
