# Optional practices

Practices are opt-in repository conventions, not mandatory stages of TicketFlow. Enable only the ones that fit the project. During setup, the interview detects likely matches and asks you to confirm. Later, add or remove a name in `practices` in config and run sync. The source folder is `practices/<name>/`; only enabled folders are copied into `.ticketflow/practices/<name>/`.

## Catalog

| Practice | When to enable | What it adds | Skill? |
|---|---|---|---|
| `live-verify` | Web/app user flows can be tested in a running stack | Test accounts, browser assertions, screenshots, cleanup and evidence | Yes |
| `runtime-settings` | Operations change thresholds, flags, limits or provider order without deploying | Seed/schema/reader lifecycle, safe defaults, drift checks; secrets excluded | Yes |
| `i18n` | Multiple locales or translation infrastructure | Translation keys, locale-aware text, dates, formats and checks | Yes |
| `database` | Persistent database, schema and migrations | Migration discipline, types, permissions, safe data changes and verification | Yes |
| `provider-adapters` | External providers behind replaceable implementations | Common interface, provider registration and behavior, explicit selection and fallbacks | Yes |
| `api-endpoints` | HTTP/API handlers and clients | Consistent endpoints, validation, authorization, error and test conventions | Yes |
| `ui-screens` | New or changed UI screens and navigation | Existing patterns, layout/state, accessibility, responsive behavior and checks | Yes |
| `domain-guides` | Growing agent instructions or scoped product rules | Path-scoped guides, generated Claude rule files and routing for other agents | No |
| `deploy-gating` | Deployment needs a green verified commit | Deployment-gate signal convention; no extra PR checklist | No |
| `analytics-events` | Product analytics or event tracking | Consistent tracking and event conventions | No |
| `adaptive-efficiency` | Owner wants optional local evidence-based session optimization | Compact report, explicit history import/approved refresh, loop warnings and optional pruning advice; no PR checklist | No |

Each practice's own README and, when applicable, SKILL.md define its exact procedure. The catalog is for choosing a practice, not substituting for it.

## Enabling and extending

Example configuration fragment (merge into the complete config, not a replacement file):

```json
{
  "practices": ["domain-guides", "live-verify", "provider-adapters"],
  "live_verify_skill": "live-verify"
}
```

A skill-bearing practice gets an agent stub. All practices contribute a short managed AGENTS line. Most contribute a PR checklist; deploy-gating and adaptive-efficiency deliberately do not. Mode off removes automatic practice routing. Keep project specifics in `.ticketflow/custom/<practice>.md`; use existing docs and schemas as the source of truth.

### Context guides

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

### Live verification

Set `live_verify_skill` to `live-verify` to wire the built-in recipe to e2e-verifier. Alternatively leave the practice disabled and point the config to your own skill. Define stack URLs, safe test accounts, supported viewports, themes/locales and cleanup in your extension. Screenshots without assertions are not a pass. If the stack or credentials are unavailable, report the gap; do not invent evidence or modify shared production data.

### Adaptive efficiency

Off by default. Import only authorized completed captures; a selected history directory can be refreshed during enabled reports. Suggestions require completed, same-worktree evidence; timestamps supersede import order, resumed contradictions are preserved, and uncertain captures cannot contribute positive evidence. The recent evidence window rolls forward automatically. Tool pruning is advisory and reversible in a new Claude session, not a persisted permission change. See [commands](COMMANDS.md#efficiency-and-diagnostics) and [token budget](TOKEN-BUDGET.md#optional-adaptive-efficiency-no-added-model-calls) for formats, privacy, limits, flags and cleanup. Removing this practice stops automatic use; explicit state removal is separate.

### Deployment

Only configure deploy-gating when the repository actually uses the deployment signal and can verify it against the desired commit. The deploy workflow and hosting environment remain repository-owned. See [CI gate](CI-GATE.md) and [configuration](CONFIG.md).

## Maintenance

A sync updates enabled practice files from the chosen release, without overwriting repo-owned customizations. New practice conflicts are resolved during the setup/update procedure. For authoring a new practice, see [Developer guide](DEVELOPER.md). For removing the whole installation, use [Uninstall](UNINSTALL.md).
