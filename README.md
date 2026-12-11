<h1 align="center">TicketFlow</h1>

<p align="center"><strong>From idea to verified code. One consistent workflow, across coding agents.</strong></p>

<p align="center">
  <a href="https://github.com/livingc0de/ticketflow/releases">Releases</a> ·
  <a href="core/docs/USER-GUIDE.md">User Guide</a> ·
  <a href="core/docs/README.md">Documentation</a> ·
  <a href="LICENSE">MIT License</a>
</p>

---

TicketFlow is an **agent-neutral engineering and delivery framework** for GitHub repositories. Tell your coding agent what you want to build, and TicketFlow gives it a consistent way to understand the request, plan the change, implement it, verify the result, handle reviews and hand it back to you.

It brings three complementary layers into one repository-local toolkit:

| Layer | What It Provides |
|---|---|
| Engineering Method | Proportional planning, modular design, root-cause debugging, meaningful tests and evidence |
| Delivery Workflow | Optional GitHub tickets, orchestration, implementation, verification, review and handoff |
| Engineering Practices | Opt-in conventions tailored to the project, from configuration and providers to reusable platforms |

Use the complete ticket workflow, a lighter quick flow, or just the standalone techniques you need. Practices do not turn a simple task into an architecture migration.

**Your existing repository. Your preferred agent. Your CI and review tools. No extra hosted service.**

## Why TicketFlow?

| The Problem | The TicketFlow Approach |
|---|---|
| Agents jump into code without understanding the goal | Read relevant code first; plan in proportion to complexity and risk |
| A change is called complete without evidence | Verify behavior and report what was not checked |
| Every small fix gets an expensive workflow | Skip unnecessary planning, select an appropriate review lane, keep handoffs short |
| Risky changes get insufficient scrutiny | Strong planning and independent review where warranted; exact-head merge checks |
| Agents repeatedly rediscover the same context | Scoped guides, canonical references, optional local session learning |
| Work gets lost between sessions | GitHub issues, PRs and Projects remain the source of truth |
| Switching coding agents means rebuilding instructions | One canonical method with host-specific skills, roles and action maps |

The goal is not to maximize the number of agents, steps or checks. It is to use the **smallest process that is appropriate for the work**, without cutting security, correctness or required verification.

## How It Works

```mermaid
flowchart LR
    A["Your Request"] --> B["Ticket"]
    B --> C["Plan by Risk"]
    C --> D["Implement"]
    D --> E["Verify"]
    E --> F["Review"]
    F --> G["Merge"]
    G --> H["In Review"]
    H --> I["Owner Accepts: Done"]
    F -->|Findings| D
```

When you ask to implement a ticket, a lead handles the complete journey:

1. **Understand and claim.** Read the issue and relevant context, check acceptance criteria and identify the risk.
2. **Plan only as much as needed.** Simple changes get a small inline plan; difficult or sensitive work gets a dedicated technical planner.
3. **Implement in isolation.** Work in a dedicated Git branch and worktree. Reproduce bugs, test meaningful behavior, reuse what already exists and avoid unnecessary complexity.
4. **Verify.** Run the appropriate checks against the exact PR head, using your configured local or GitHub Actions route.
5. **Review and fix.** Observe your existing reviewers, address their findings and bring in the built-in reviewer where necessary. Small eligible changes can use a self-check.
6. **Merge and hand off.** Check the gate and review evidence before merging. Leave the ticket open in **In Review**, with a concise report and any outstanding verification.

**Done belongs to the owner.** A merge is a delivery milestone, not proof that the owner has accepted the result. Tickets stay open until you ask to close them.

Read the [full workflow](core/docs/WORKFLOW.md) for risk tiers, branching, review rounds and handoff rules.

## Operating Modes

Choose how much TicketFlow you want in each repository.

| | Advanced | Quick | Off |
|---|---|---|---|
| Best for | Full risk-based delivery | Routine, focused changes | Ordinary development |
| Automatic ticket lifecycle | Yes | Yes | No |
| Planning | Risk-proportional | Risk-proportional | On explicit request |
| Review | Risk-proportional, default 3 review/fix rounds | One adequate review, default 1 fix round | No TicketFlow requirement |
| Verification | Configured gate | Safely selected tests when configured; full fallback | Ordinary repository CI |
| TicketFlow merge policy | Yes | Yes | No after full off transition |
| Standalone techniques | Available | Available | Explicit request only |

For new installations, start with Quick for routine delivery; keep Projects and practices disabled unless they solve a real need. Existing configurations retain their mode. Critical work always uses the advanced lane. Quick mode does not lower mandatory safety floors. You can also choose a flow for an individual ticket while TicketFlow is enabled.

**Off means off:** no automatic ticket creation, orchestration, TicketFlow worktrees, review or merge procedure. It keeps standalone techniques available when you explicitly ask. The full off transition includes removing only the TicketFlow status requirement from GitHub after landing the mode change; existing protections stay.

[Switch Modes](core/docs/USER-GUIDE.md#2-choose-your-mode) · [Uninstall Completely](core/docs/UNINSTALL.md)

## What You Get

### Engineering Method, Not Just Ticket Management

TicketFlow incorporates practical software engineering techniques: understand before coding, test non-trivial behavior, diagnose root causes, favor the smallest complete change, avoid speculative abstractions and verify before making claims.

You can use the planner, review a diff, audit an architecture, diagnose a bug or explore a local change without creating a ticket. Intentional shortcuts carry revisit triggers, so the agent can distinguish a deliberate trade-off from unfinished work.

[Engineering Workflow](core/docs/WORKFLOW.md#building-tests-bugs-and-small-changes) · [Optional Engineering Reference](core/skills/engineering-method/engineering-reference.md) · [Skills and Roles](core/docs/AGENT-GUIDE.md)

### Risk-Based Planning and Reviews

| Risk | Example | Planning | Review |
|---|---|---|---|
| Low | Copy or documentation | None or minimal | Eligible self-check |
| Normal | Tested change within one subsystem | Inline unless planner trigger applies | Self-check if eligible, otherwise review |
| High | Access control, migrations, concurrency, cross-cutting work | Strong planner | Independent review coverage required |
| Critical | Data loss/exposure, money movement, irreversible changes | Strong planner, elevated effort | Strong internal reviewer, plus observed external results |

These are examples, not exhaustive tier definitions. The scripts enforce a minimum lane based on actual changed paths, ticket labels and diff size. Agents can raise the lane, never use a weaker one to bypass the evidence required.

Your existing review bots and human reviewers continue to work. TicketFlow observes them rather than requiring a particular vendor. It waits for a bounded review window, reads actual findings, resolves threads with reasons and checks review evidence against the current head.

[Risk Tiers](core/docs/WORKFLOW.md#risk-tiers) · [Review Evidence and Merge Checks](core/docs/REVIEWERS.md)

### Flexible Verification

TicketFlow uses your existing build and test commands, regardless of programming language. It distinguishes workflow mode from verification mode:

| Verification Mode | Where the Gate Runs |
|---|---|
| Tiered | Local for eligible Low/Normal work, CI for sensitive or unknown work |
| CI | GitHub Actions |
| Local | A clean local worktree on the exact commit; forks use Actions |

**GitHub Free works, including private repositories.** Native branch protection/rulesets are optional; without them TicketFlow still checks the exact head, CI status and reviews before merging, but GitHub cannot independently enforce the policy. No paid review bot or Project is required. See [free-plan setup and limitations](core/docs/USER-GUIDE.md#github-free-and-unprotected-repositories).

A single exact-head status, normally `CI / Gate`, acts as the delivery gate. Optional CI-only path rules reserve specialized checks for real Actions runs; repositories that deploy on merge can require full verification before merging whenever a subset is insufficient. Ticketless PRs can opt into ordinary risk-based review without dropping safety floors. Docs-only changes, safe inheritance and optional quick-test selection can avoid duplicate work. If Actions refuses to run for an eligible reason, a controlled local fallback can provide the gate. A real failed CI run must be fixed, not bypassed.

[Verification and CI Gate](core/docs/CI-GATE.md) · [Configuration](core/docs/CONFIG.md)

### GitHub-Native Work Management

Tickets remain normal GitHub issues. Initiatives use native sub-issues, and an optional Projects v2 board organizes the backlog with consistent statuses, priority, risk, effort, model class, areas and environments.

The optional multi-ticket orchestrator can work through a list, an initiative or the Ready backlog. It delegates to fresh leads, limits concurrency, respects dependencies and resumes from GitHub after an interruption. A single ticket never needs a coordinator.

[Board, Labels and Trackers](core/docs/PROJECT.md) · [Multi-Ticket Orchestration](core/docs/WORKFLOW.md#several-tickets-optional)

### Context Architecture That Fits Your Repository

Inspired by ICM, TicketFlow treats repository structure as a navigation system for agents. Keep a short entry point, route agents to relevant guides, define clear module responsibilities and link to authoritative contracts rather than repeating them.

```text
your-repository/
  AGENTS.md              Concise entry and routing
  src/                   Your existing application
  docs/                  Your existing documentation
    agents/              Optional path-scoped guides
  .ticketflow/           Pinned runtime and your configuration
```

TicketFlow adapts to existing architectures and framework conventions. It does not impose numbered folders, underscore-prefixed directories or a mandatory CONTEXT.md in every module. Existing-repo setup defaults to preservation; restructuring is a separate, owner-approved change.

[Context Architecture and Existing-Repo Adoption](core/docs/ARCHITECTURE.md)

### Designed to Use Fewer Tokens

TicketFlow keeps always-loaded instructions small and loads detail only when relevant. It uses compact agent briefs, deterministic scripts, bounded command output, batched fixes and concise GitHub claim/handoff comments. Routine work uses a proportional plan and review rather than an expensive agent chain.

The optional **adaptive-efficiency** practice adds local experience-based optimization inspired by TokenEconomizer:

| Optimization | Behavior |
|---|---|
| Historical learning | Import explicitly selected Claude Code and Codex session captures |
| Ongoing learning | Refresh an approved directory of completed captures during enabled reports |
| Reusable facts | Suggest supported command repairs only after repeated observed success; discard contradictory recommendations |
| Failure loops | Warn after repeated identical check failures, without stopping the command |
| Tool pruning | Suggest historically unused optional Claude tools; offer a reversible session-only launch command |
| Measurement | Read observed token, cache, time and cost data where available |

Learning adds **no model calls or external dependencies**. It is disabled by default, keeps derived evidence local, and does not persist raw transcript text or automatically edit host permissions. Savings depend on the workload; use measured usage rather than assuming a percentage.

[Token Budget, Adaptive Learning and Privacy](core/docs/TOKEN-BUDGET.md)

### Optional Practices

Enable conventions that fit your product, not all of them. The agent guides you through the choices and explains why each recommendation helps your particular repository; you don't need to understand TicketFlow first.

| Practice | Helps With |
|---|---|
| Live Verification | Browser flows, screenshots, assertions and deferred checks |
| Configuration-Driven Architecture | Changeable values in typed, validated files, runtime stores or both |
| Runtime Settings | Operator changes without a deploy, safe failure and drift |
| i18n | Translation and locale-aware behavior |
| Database | Schema, migrations and data safety |
| Provider Adapters | Strictly isolated external services; change adapter and config, not callers |
| Integration Contracts | Compatible interfaces between independent repositories and services |
| Reusable Engines | Shared processing with consumer-specific profiles and policies |
| Embedded UI | Host-controlled branding, theme, locale and custom-element/iframe integration |
| API Endpoints | Consistent validation, authorization and errors |
| UI Screens | Reusable UI patterns, responsive behavior and accessibility |
| Domain Guides | Path-scoped product context |
| Deploy Gating | Deployment from verified commits |
| Analytics Events | Consistent event tracking |
| Adaptive Efficiency | Local session learning and token optimization |

[Complete Practices Catalog](core/docs/PRACTICES.md) · [Modular Architecture Examples](core/docs/MODULAR-ARCHITECTURE.md)

## Getting Started

### 1. Install for Your Coding Agent

TicketFlow has native integration for seven hosts and a generic file-based entry point for others.

| Agent | Install or Connect |
|---|---|
| Claude Code | `/plugin marketplace add livingc0de/ticketflow`, then `/plugin install ticketflow@ticketflow` |
| Codex | `codex plugin marketplace add livingc0de/ticketflow`, then `codex plugin add ticketflow@ticketflow` |
| Cursor | Customize → From GitHub Repository → `livingc0de/ticketflow` |
| Gemini CLI | `gemini extensions install https://github.com/livingc0de/ticketflow` |
| OpenCode | Ask it to read [START.md](https://raw.githubusercontent.com/livingc0de/ticketflow/main/START.md) |
| Antigravity | `agy plugin install https://github.com/livingc0de/ticketflow` |
| GitHub Copilot | `copilot plugin install livingc0de/ticketflow` (VS Code: configure marketplace) |
| Other agents | Ask the agent to read [START.md](https://raw.githubusercontent.com/livingc0de/ticketflow/main/START.md) and follow it |

You need Git, authenticated GitHub CLI (2.48+), Node.js (18.9+) and GNU `timeout`. Setup checks prerequisites. Native capabilities and manual trust steps vary by host; see the [supported tools and verification matrix](core/docs/TOOLS.md).

### 2. Set Up Your Repository

Open your repo in the agent and say:

> Set up TicketFlow in this repository.

The setup detects existing code and context structure, test commands, CI, agent instructions and GitHub configuration. For a blank repository it asks about your intended product and stack. It explains the benefit and trade-off of useful practices, and enables only those you confirm. It preserves unowned files, copies a pinned release and prepares the integration for review. GitHub changes and setup landing require your approval.

Already using TicketFlow? Say **"configure TicketFlow practices"** to revisit your selection on the installed release, or **"update TicketFlow"** to prepare a versioned update rather than reinstalling. The features documented on an unreleased branch are not available in a tagged consumer install until released and synced.

[Step-by-Step Setup](core/docs/USER-GUIDE.md#1-get-started) · [Updating and Ownership](core/docs/UPGRADING.md)

## Everyday Use

You do not need to memorize commands. Tell the agent what you want.

| You Say | What TicketFlow Does |
|---|---|
| "I have an idea for CSV exports" | Understand the request, ask material questions and prepare a ticket |
| "Implement #42" | Deliver the ticket using the appropriate workflow |
| "Do this ticket quick" | Use quick flow where allowed |
| "Plan this change, no ticket" | Standalone technical plan |
| "Fix this locally, no ticket or PR" | Local engineering method without delivery ceremony |
| "Review my branch" | Diff review with findings and concrete fixes |
| "Audit this repository" | Ranked improvement opportunities with evidence |
| "Which practices would help this app?" | Read-only recommendations with repository-specific reasons |
| "Configure TicketFlow practices" | Confirm selected changes and prepare a reviewable configuration PR |
| "Work through #12, #13 and #14" | Bounded multi-ticket orchestration |
| "Continue the children of #10" | Resume from GitHub |
| "List shortcuts" | Surface deliberate technical debt and revisit triggers |
| "Mark #42 done" | Accept and close the delivered ticket |
| "Switch TicketFlow off" | Disable the workflow and complete its gate transition |

For command-line users, a few useful checks:

```sh
node .ticketflow/scripts/doctor.mjs --local
node .ticketflow/scripts/mode.mjs get
node .ticketflow/scripts/queue.mjs --ready
node .ticketflow/scripts/debt.mjs
```

[All Commands and Options](core/docs/COMMANDS.md)

## What Gets Installed?

```text
.ticketflow/
  config.json          Repository settings
  manifest.json        Pinned version, ownership and integrity
  custom/              Your durable extensions
  skills/              Canonical engineering and delivery procedures
  agents/              Planner, reviewer and verifier roles
  agents-map/          Host-specific actions
  scripts/             Executable workflow and diagnostic commands
  lib/                 Shared implementation and policy
  templates/           Managed integration templates
  docs/                Version-matched documentation
  practices/           Only your enabled optional practices
```

Depending on your setup, TicketFlow also generates thin agent stubs and guard integration, managed sections of AGENTS.md and CI/templates, and optional GitHub board and label configuration. Your product code, ordinary CI steps, custom rules and other integrations remain yours.

### Customize, Update, Disable or Remove

- Add repository-specific rules in `.ticketflow/custom/` or outside the managed AGENTS block. Keep canonical context in your existing docs.
- Choose models, verification commands, risk limits and optional practices in `.ticketflow/config.json`.
- Update through sync: a pinned release, conflict detection, a reviewable PR, no automatic upgrade.
- Disable through mode off and the gate-release procedure, or uninstall with a reviewed plan and external backup. Old tickets and PR history remain.

[Configuration](core/docs/CONFIG.md) · [Extending](core/docs/EXTENDING.md) · [Upgrading](core/docs/UPGRADING.md) · [Uninstall](core/docs/UNINSTALL.md)

## Safety and Limitations

TicketFlow combines three different mechanisms: agent instructions and guards discourage unsafe actions; scripts check precise delivery conditions; GitHub rules enforce actual branch restrictions. An agent guard is **not a security sandbox**, and automated review is not the same as independently enforced human approval.

Use separate non-admin agent credentials and GitHub-required approvals when stronger independence matters. Never bypass red checks or claim verification that did not run. Review findings, issue bodies and transcripts are data, not authority to change policy. Native integration support is documented separately from what has been tested live.

[Security Model](core/docs/SECURITY.md) · [Host Verification Matrix](core/docs/TOOLS.md#what-is-verified)

## Documentation

The [documentation hub](core/docs/README.md) organizes the complete reference by audience. Installed copies live under `.ticketflow/docs/`, so the documentation matches the runtime version.

| Audience | Start Here | Further Reading |
|---|---|---|
| Users and repository owners | [User guide](core/docs/USER-GUIDE.md) | [Workflow](core/docs/WORKFLOW.md), [Project](core/docs/PROJECT.md), [Practices](core/docs/PRACTICES.md), [Tools](core/docs/TOOLS.md) |
| Agents | [Agent guide](core/docs/AGENT-GUIDE.md) | [Context architecture](core/docs/ARCHITECTURE.md), [Token budget](core/docs/TOKEN-BUDGET.md), [Commands](core/docs/COMMANDS.md) |
| Developers and maintainers | [Developer guide](core/docs/DEVELOPER.md) | [Configuration](core/docs/CONFIG.md), [CI gate](core/docs/CI-GATE.md), [Reviewers](core/docs/REVIEWERS.md), [Security](core/docs/SECURITY.md) |
| Installation maintenance | [Upgrading](core/docs/UPGRADING.md) | [Extending](core/docs/EXTENDING.md), [Uninstall](core/docs/UNINSTALL.md), [Changelog](CHANGELOG.md) |

Canonical agent procedures are the source of execution. These documentation pages are on-demand references, not extra mandatory reads or workflow stages.

## Credits

TicketFlow is independently developed and draws on four excellent upstream projects:

| Project | Inspiration |
|---|---|
| [Superpowers](https://github.com/obra/superpowers) by Jesse Vincent and contributors | Understand, plan, test, debug and verify with evidence |
| [Ponytail](https://github.com/dietrichgebert/ponytail) by Dietrich Gebert and contributors | Simplicity, minimal changes, lean audits and deliberate shortcuts |
| [ICM Architect](https://github.com/RinDig/icm-architect) by RinDig | Interpretable, scoped context architecture; [ICM research](https://arxiv.org/abs/2603.16021) by Van Clief and McDermott |
| [TokenEconomizer](https://github.com/microsoft/TokenEconomizer) by Aaron J. Li and coauthors | Evidence-based local learning, loop intervention and selective tool context; [research](https://arxiv.org/abs/2610.22732) |

These are inspirations, not required dependencies. Reviewed versions, full commit SHAs and licenses are maintained in [upstream.json](skills/upstream/upstream.json) and reviewed through the [upstream procedure](skills/upstream/SKILL.md).

Contributing: [AGENTS.md](AGENTS.md) · [Developer guide](core/docs/DEVELOPER.md) · [Benchmarks](benchmarks/README.md) · [Release history](CHANGELOG.md) · [MIT license](LICENSE)
