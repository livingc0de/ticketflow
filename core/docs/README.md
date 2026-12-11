# TicketFlow documentation

This is the documentation hub for both the source checkout and an installed repository. The same pages are copied from `core/docs/` to `.ticketflow/docs/` when installing or updating. Start with the page for your role; you do not need to read them all.

## 👤 For repository owners and everyday users

| Page | Answers |
|---|---|
| [User guide](USER-GUIDE.md) | Install, choose a mode, work with tickets or without them, update, disable and remove. Includes examples and troubleshooting. |
| [Workflow](WORKFLOW.md) | Full lifecycle, risk tiers, planning, verification, review, merge, handoff and multiple tickets. |
| [Project board](PROJECT.md) | Statuses, labels, initiatives, dependencies and ordering. |
| [Optional practices](PRACTICES.md) | Plain-language benefits, setup examples, recommendations, presets and how to enable/remove each practice. |
| [Modular architecture](MODULAR-ARCHITECTURE.md) | Technical patterns for config, providers, integration contracts, reusable engines and embedding; read only the section you need. |
| [Agent tools](TOOLS.md) | Supported hosts, installation, trust settings, roles and verified limitations. |
| [Upgrading](UPGRADING.md) | Pinned releases, safe updates, configuration migration and held files. |
| [Uninstall](UNINSTALL.md) | Backup-first removal and remote/manual cleanup. |

## 🤖 For agents

| Page | Answers |
|---|---|
| [Agent guide](AGENT-GUIDE.md) | Select the correct skill or role, read only needed context, respect mode and stop conditions. |
| [Context architecture](ARCHITECTURE.md) | ICM-inspired routing, contracts, existing-repo adoption and the cold-start walk. |
| [Extending](EXTENDING.md) | Repository-owned rules, custom skill overrides and path-scoped guides. |
| [Token budget](TOKEN-BUDGET.md) | Context cost, bounded command output, usage measurement and optional adaptive learning. |
| [Command reference](COMMANDS.md) | Script inputs, flags, outputs, side effects and exit codes. |

The canonical skill or role in the installed runtime is the executable procedure. These pages are explanations and lookup references, not extra workflow stages. Agents should follow the entry instructions and load a page only when the current task requires it.

## 🛠️ For maintainers and developers

| Page | Answers |
|---|---|
| [Developer guide](DEVELOPER.md) | Source layout, module APIs, ownership model, adapters, tests, release and upstream review. |
| [Configuration](CONFIG.md) | Every configuration key, type, default and validation contract. |
| [Command reference](COMMANDS.md) | Every shipped executable, including internal CI helpers and maintainer-only commands. |
| [CI gate](CI-GATE.md) | Exact-head status, verification routes, quick gates, inheritance and fallback. |
| [Reviewers](REVIEWERS.md) | Review evidence, risk floors, thread handling and merge refusals. |
| [Security model](SECURITY.md) | What is enforced by scripts or GitHub, what is advisory, known trust limits. |

## Conventions

Installed commands are shown relative to a target repository's Git root: `node .ticketflow/scripts/<name>.mjs`. In the TicketFlow source checkout use `core/scripts/` instead, unless a command explicitly uses the source-only `skills/` or `benchmarks/` folder. Runtime docs link only to other runtime docs so they remain usable after installation. Canonical skills and scripts are referenced by their paths; optional practices are copied only when enabled.

Do not mistake documentation on an unreleased branch for a released feature. Check the source checkout's `VERSION` and the installed `.ticketflow/manifest.json`; follow the documentation from the same version. Use the source URL recorded in the installed manifest for the public repository, issue tracker and releases.
