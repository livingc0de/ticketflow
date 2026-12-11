# Optional Practices

Practices are opt-in repository conventions, not mandatory stages of TicketFlow. Enable only the ones that fit the project. During setup, the agent explains useful choices for your repository and asks you to confirm. Later, say "configure TicketFlow practices" to revisit them without having to reinstall or learn the configuration format. The source folder is `practices/<name>/`; only enabled folders are copied into `.ticketflow/practices/<name>/`.

## Choose What Helps Your Project

You don't need to know the names. Tell the agent what you are building, what may change and how you want to work. For an existing codebase it checks architecture and likely needs; for a blank repository it asks about your intended product, external services, data, localization, deployment and embedding. You can accept, decline or defer any practice. No app refactor, database or extra dependency is installed automatically.

Examples of decisions:

| Your Situation | Useful Starting Choices | What You Can Skip |
|---|---|---|
| Small marketing site | config-driven, UI screens; i18n if multilingual; provider adapters if it sends mail | Runtime store, reusable engine |
| CLI or library | config-driven if it has settings, integration contracts if external consumers depend on its interface | UI, embedding, database |
| SaaS with billing and operator settings | config-driven, runtime-settings, provider-adapters, database, API endpoints, UI, live verification where relevant | Multi-tenant engine/embedding unless needed |
| Shared platform serving different hosts | reusable-engine, integration-contracts, config-driven, provider-adapters; embedded-ui if clients embed it | Unused delivery modes or provider categories |

Optional presets (minimal, modular, web, SaaS and platform) suggest candidates, never enable a bundle automatically. Keep your existing choices during upgrades. A detected file is a clue, not proof a practice is necessary.

## Catalog

| Practice | When to Enable | What It Adds | Skill? |
|---|---|---|---|
| `live-verify` | Web/app user flows can be tested in a running stack | Test accounts, browser assertions, screenshots, cleanup and evidence | Yes |
| `config-driven` | Changeable values, catalogs or declarative rules belong outside feature logic | Typed canonical configuration, file/runtime/hybrid choice, validation and precedence | Yes |
| `runtime-settings` | Operations change thresholds, flags, limits or provider order without deploying | Runtime authority, safe defaults/fail-closed behavior, validation, caching and optional audit/version history | Yes |
| `i18n` | Multiple locales or translation infrastructure | Translation keys, locale-aware text, dates, formats and checks | Yes |
| `database` | Persistent database, schema and migrations | Migration discipline, types, permissions, safe data changes and verification | Yes |
| `provider-adapters` | External providers behind replaceable implementations | Strict vendor isolation, safe selection and fallback, adding a provider without editing callers | Yes |
| `integration-contracts` | Repositories, packages, SDKs or services change independently | Ownership, versioning, compatibility, secure callbacks and shared contract tests | Yes |
| `reusable-engine` | One core serves different products, runtimes or brands | Consumer-independent core, validated profiles and applicable tenant isolation | Yes |
| `embedded-ui` | Applications embed UI in another host | Host contract, theme/locale/brand, custom elements or iframes, accessibility and trust boundaries | Yes |
| `api-endpoints` | HTTP/API handlers and clients | Consistent endpoints, validation, authorization, error and test conventions | Yes |
| `ui-screens` | New or changed UI screens and navigation | Existing patterns, layout/state, accessibility, responsive behavior and checks | Yes |
| `domain-guides` | Growing agent instructions or scoped product rules | Path-scoped guides, generated Claude rule files and routing for other agents | No |
| `deploy-gating` | Deployment needs a green verified commit | Deployment-gate signal convention; no extra PR checklist | No |
| `analytics-events` | Product analytics or event tracking | Consistent tracking and event conventions | No |
| `adaptive-efficiency` | Owner wants optional local evidence-based session optimization | Compact report, explicit history import/approved refresh, loop warnings and optional pruning advice; no PR checklist | No |

Each practice's own README and, when applicable, SKILL.md define its exact procedure. The catalog is for choosing a practice, not substituting for it. For technical examples and distinctions between these architecture practices, see [Modular architecture](MODULAR-ARCHITECTURE.md).

## Enabling and Extending

Ask the agent to list, recommend or configure practices. Recommendations are read-only; confirmed changes use the existing version-matched sync procedure and a reviewable PR. By default reconfiguration stays on the installed tag; choose an upgrade explicitly to obtain a practice from a newer release.

For technical users, run from the target Git root:

```bash
node .ticketflow/scripts/practices.mjs list
node .ticketflow/scripts/practices.mjs recommend --preset modular
node .ticketflow/scripts/practices.mjs status
```

All three commands are read-only, even in off mode; use `--json` for machine output. The catalog is shipped even when no practice is selected. `recommend` checks tracked/nonignored filenames and bounded package manifests, not the contents of source/configuration files; the agent evaluates actual architecture and planned needs. `status` distinguishes selected, installed and active. Neither command makes model calls, writes settings, or configures GitHub.

Example configuration fragment (merge into the complete config, not a replacement file):

```json
{
  "practices": ["domain-guides", "live-verify", "provider-adapters"],
  "live_verify_skill": "live-verify"
}
```

A skill-bearing practice gets an agent stub. All practices contribute a short managed AGENTS line. Most contribute a PR checklist; deploy-gating and adaptive-efficiency deliberately do not. Assess only checks relevant to the change; omit or mark other checks not applicable, and do not load unrelated skill bodies. Mode off removes automatic practice routing. Keep project specifics in `.ticketflow/custom/<practice>.md`; use existing docs and schemas as the source of truth.

### Context Guides

For the optional domain-guides adapter, a guide under `docs/agents/billing.md` can contain:

```md
---
paths:
  - "src/billing/**"
---
# Billing
Purpose, canonical inputs and callers, outputs and invariants,
the implementation entry points and relevant verification.
```

Reuse existing documentation with links rather than rewriting the repository. Claude gets generated path-matched rules; other agents are directed to the guide. The ICM-inspired [architecture guide](ARCHITECTURE.md) applies even without this practice, and does not require moving existing docs.

### Live Verification

Set `live_verify_skill` to `live-verify` to wire the built-in recipe to e2e-verifier. Alternatively leave the practice disabled and point the config to your own skill. Define stack URLs, safe test accounts, supported viewports, themes/locales and cleanup in your extension. Screenshots without assertions are not a pass. If the stack or credentials are unavailable, report the gap; do not invent evidence or modify shared production data.

### Adaptive Efficiency

Off by default. Import only authorized completed captures; a selected history directory can be refreshed during enabled reports. Suggestions require completed, same-worktree evidence; timestamps supersede import order, resumed contradictions are preserved, and uncertain captures cannot contribute positive evidence. The recent evidence window rolls forward automatically. Tool pruning is advisory and reversible in a new Claude session, not a persisted permission change. See [commands](COMMANDS.md#efficiency-and-diagnostics) and [token budget](TOKEN-BUDGET.md#optional-adaptive-efficiency-no-added-model-calls) for formats, privacy, limits, flags and cleanup. Removing this practice stops automatic use; explicit state removal is separate.

### Deployment

Only configure deploy-gating when the repository actually uses the deployment signal and can verify it against the desired commit. The deploy workflow and hosting environment remain repository-owned. See [CI gate](CI-GATE.md) and [configuration](CONFIG.md).

## Maintenance

A sync updates enabled practice files from the chosen release, without overwriting repo-owned customizations. New practice conflicts are resolved during the setup/update procedure. For authoring a new practice, see [Developer guide](DEVELOPER.md). For removing the whole installation, use [Uninstall](UNINSTALL.md).
