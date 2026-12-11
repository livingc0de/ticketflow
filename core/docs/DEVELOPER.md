# Developer and Maintainer Guide

TicketFlow is a small agent-neutral Node.js runtime and a set of Markdown procedures, not an always-running service. GitHub stores work state; the target repo holds the pinned runtime and its configuration. This page maps the source, public module exports, integration contracts, tests, release workflow and upstream maintenance.

## Source Layout and Ownership

```text
ticketflow/
  README.md                 Human entry and product overview
  START.md                  Agent installation/update entry
  AGENTS.md                 Source repo contributor instructions
  VERSION                   Single release version source
  CHANGELOG.md              Release and migration history
  core/
    skills/                 Canonical runtime procedures
    agents/                 Planner, reviewer, e2e verifier definitions
    agents-map/             Host-specific action translation
    adapters/               Agent stub/plugin generation metadata
    lib/                    Reusable implementation and pure policy
    scripts/                Executable CLI entry points
    templates/              Managed integration files
    guard.json              Shared guarded-command policy
    docs/                   Portable user, agent and technical reference
  practices/                Optional repo-specific conventions
  skills/                   Source-only init, sync, configure and upstream procedures
  tests/                    Runtime, policy, fixture and documentation tests
  benchmarks/               Source-only evals and report tooling
  .github/workflows/         Source CI, release and upstream review workflows
  .ticketflow/              Source repository's own config/customizations
```

In a target repo the installed `core/` becomes `.ticketflow/`, and selected practices are copied to `.ticketflow/practices/`. The four source-only skills, benchmarks and maintainer workflows are not copied as runtime files. Agent entry stubs point to installed canonical procedures or inline their body if the adapter requires it. Repo code and existing architecture are not relocated.

| Ownership | Examples | Update Behavior |
|---|---|---|
| Canonical source | core skills, roles, adapters, templates, libs | Edit here; tests and generators cover it |
| Installed runtime | Copied core and enabled practice files | Manifest hashes; sync updates/removes owned files; hand edits conflict |
| Generated integration | Agent stubs, hooks, managed AGENTS/CI blocks | Regenerate, do not edit by hand; preserve unowned content |
| Repository-owned | config, custom overrides, domain guides, ordinary CI steps | Preserve; ask before modifying |
| GitHub state | Issues, PRs, Projects v2, labels, rules | Read/write through scripts; setup/protection writes explicitly approved |
| Local evidence | Review cache, optional adaptive state, private captured output | Not committed; distinct cleanup contracts |

The manifest records version, source URL/tag/commit, hashed runtime paths, held paths and owned Claude settings entries. Hashes normalize CRLF to LF. Generated stubs and integration templates are checked by their respective generators rather than the runtime manifest. See [Configuration](CONFIG.md), [Upgrading](UPGRADING.md) and [Uninstall](UNINSTALL.md).

## Runtime Architecture

```text
repository entry / generated stub
              |
      canonical skill or role
              |
     host-specific action map
              |
      script (CLI + IO)
              |
       policy library
              |
  Git / gh REST & GraphQL / local files
```

The engineering method can run without a ticket; mode off disables automatic orchestration. Its optional `.ticketflow/skills/engineering-method/engineering-reference.md` preserves nuanced guidance without enlarging the routine context. Keep pure computations in libraries and I/O at the boundary when practical. One deterministic script should replace a repeated mechanical multi-call procedure, not create another orchestrator. Never duplicate rules between generated files and canonical files.

### Module API Map

Paths are `core/lib/<module>.mjs` in source or `.ticketflow/lib/<module>.mjs` when installed. This is a navigation map of current exports, not a promise that internal JavaScript APIs are stable across releases. The exported functions' source comments and tests define exact shapes and edge cases.

| Module | Exported API / Responsibility |
|---|---|
| `cli` | `cli` parses args, loads config and rejects disabled lifecycle commands; `main` handles synchronous/asynchronous errors and exit codes. |
| `practices` | `catalog`, `recommend`, `PRESETS`: advisory catalog and bounded path-based recommendations; no mutation or model calls. The CLI also reports selected/installed/active state. |
| `config` | `validate`, `migrate`, `refreshReview`, `loadConfig`, `configPath`, `writeConfigFile`; ConfigError; SCHEMA_VERSION, MIGRATIONS, REVIEW_LIMITS, NEVER_DOCS, ALWAYS_REVIEW, DEFAULT_ALWAYS_REVIEW, CI_FILE_FLOOR, AGENTS, PRACTICES. |
| `gh` | `api`, `gql`, `isNumber`, GhError. Single GitHub CLI wrapper, throws on nonzero/API GraphQL errors. |
| `manifest` | `relPath`, `hashBytes`, `hashFile`, `readManifest`, `manifestChanges`, `writeManifest`, `runtimeFiles`, `runtimeState`; MANIFEST_PATH, ManifestError. Installation identity, integrity and drift. |
| `stubs` | `parseCanonical`, `parseGuide`, `target`, `checkAdapter`, `relinkGuide`, `renderStubs`, `planWrites`; StubError, MARKER, OFF. Pure stub/adapter validation and ownership-aware generation. |
| `render` | `filesFor`, `fill`, `templateVars`, `verifyRuns`, `omittedParts`, `parseBlocks`, `dropParts`, `mergeManaged`, `proposeInsert`, `mergeClaudeSettings`, `mergeHooks`, `mergeCodexHooks`, `mergeKeys`, `mergeOpencodeAsk`, `runsOn`, `renderFile`; FILES, RenderError. Pure template and managed-content rendering. |
| `guard` | `loadGuard`, `askPatterns`, `claudeAsk`, `tokenize`, `codexRules`, `stripHeredocs`, `segments`, `hookDecision`; FORMATS, GuardError. Shared guard policy and host protocol formatting; advisory boundary, not a sandbox. |
| `project` | `normalize`, `plan`, `describeAction`; STANDARD, PlanError. Pure Project setup plan; script reads/applies/read-backs. |
| `tracker` | `anyTime`, `projectStatuses`, `dependsOn`, `ticketState`; DONE. Queue/initiative dependency and handoff state. |
| `protect` | `relation`, `desiredRuleset`, `requiresGate`, `releasedRuleset`, `diff`, `classicContexts`, `classicBlockers`; ADMIN_ROLE_ID, BYPASS_MODE, CAN_BYPASS, RULESET_NAME, SQUASH_ONLY, BRANCH_SETTINGS. Pure ruleset comparison and planning. |
| `risk` | `tierOf`, `names`, `noLines`, `alwaysReviewHit`, `minimumLane`, `ticketsOf`, `flowOf`, `laneLines`, `laneOfPull`; TEST. Review floor from paths, labels and size. |
| `verification` | `localGate`, `ciGate`, `validGateSource`, `verificationRoute`, `routeOfPull`; QUICK_GATE. Verification route and gate source checks. |
| `docs-only` | `docsOnly`: safe all-path docs classification; standalone NUL-input CLI. |
| `inherit` | `description`, `inherit`: safe prior green gate inheritance for eligible base-only updates. |
| `quick` | `selectTests`, `quickTests`, `fullRunReasons`: conservative test selection and post-merge full-run reasons; CLI for CI. |
| `wait` | `nextSleepSec`: deadline-bounded polling delay. |
| `file-transaction` | `snapshotFiles`; snapshots bounded affected paths and restores original file bytes/modes on management failures. Mode uses internal read-only `--preview-mode` calls to render and gen-stubs; they emit affected paths without writes. |
| `adaptive-efficiency` | `repoRoot`, `commonDir`, `statePath`, `environmentKey`, `readState`, `changeState`, `parseCapture`, `addSessions`, `recommendations`, `noteCheck`, `checkLoop`, `refreshSource`; FORMS. Optional local evidence parser, learning, bounded rolling retention, lock-protected state, pruning and loop warning. |

All shipped executables and their side effects are cataloged in [Command reference](COMMANDS.md).

### Safety and State Invariants

- Config/schema validation fails closed. Never accept unknown data as a green gate or a lower review lane.
- CI posts a commit status on the actual PR head. Review and merge check the current head, base and applicable policy again. A GitHub-native review state and exact-head evidence do not replace semantic review judgment.
- GitHub remains the authority for tickets and queue; claims and handoffs can resume without duplicate comments. Use the existing ticket markers.
- Unowned files/settings are conflicts or held, not silently deleted. Never weaken unrelated branch protection or invent ownership for unowned entries.
- Local adaptive evidence is stored in the repository's Git common directory, not the tracked tree. Writes serialize through a lock and use atomic replacement. Parse only explicitly approved captures; never execute transcript content, persist prompts or raw errors, inject arbitrary learned text, or auto-edit host tool settings. Loop warnings must not change verification exit status.
- Check mode before routing or any automatic practice. Preserve ordinary repository protections when off. Management/explicit standalone actions have separate contracts.

See [Security](SECURITY.md), [CI gate](CI-GATE.md) and [Token budget](TOKEN-BUDGET.md) for full contracts.

## Making Changes

### Add or Change a Skill / Role

1. Edit the canonical file in `core/skills/<name>/SKILL.md` or `core/agents/<name>.md`.
2. Keep frontmatter valid: name, short “Use when” description (at most 300 characters); role model_class, effort and optional capability/config metadata follow the existing schema.
3. Keep instructions agent-neutral; translate actions in `agents-map/`. Read the relevant custom extension, use the appropriate mode guard, link details on demand.
4. Regenerate stubs from the source checkout with `node core/scripts/gen-stubs.mjs`. Never hand-edit generated files.
5. Update [Agent guide](AGENT-GUIDE.md), relevant behavior docs, extension points and regression tests.

### Add a Practice

Add its name to PRACTICES in config, update the advisory metadata in `core/lib/practices.mjs` (and presets only if relevant), and `practices/<name>/README.md` with frontmatter name/summary/question/detect. Add a one-line AGENTS snippet; a PR checklist only when the practice genuinely needs a per-PR check. A canonical SKILL.md is optional. Follow the existing practice shape and size tests. Provide explicit extension guidance and origin/credits. Update [Practices](PRACTICES.md), [Configuration](CONFIG.md) and fixtures. It must remain opt-in and off-safe. Test the recommendation signal, installation/removal chain and catalog coverage. Keep the skill under its existing line budget; detailed examples belong in on-demand docs. Never change app code during practice adoption.

### Add an Agent Adapter

Inspect an existing `core/adapters/<host>.json` and corresponding `agents-map/<host>.md`. Add validated adapter metadata, host action semantics, config and model-family defaults, guard integration only where supported, generator fixtures and the host's manual trust/restart notes. Preserve native host limitations rather than simulating capabilities the host lacks. Update the [Tools support matrix](TOOLS.md) with the actual verification level.

### Add a Command or Change Policy

Prefer extending a small existing command when it fits. Define arguments, side effects, ownership, failure/exit behavior, read-only/plan mode and recovery. Use the shared config/gh wrappers, validate targets before writes, preserve unknowns and add behavior tests, including negative cases. Document it in [Commands](COMMANDS.md), update callers and avoid adding permanent prompt text for rarely used features.

### Change Documentation

Keep the root README human-facing and link deeper pages from the [documentation hub](README.md). Canonical skills and reference docs have distinct purposes; do not make a new documentation file a mandatory agent read. Portable core/docs relative links must remain inside that directory. Use paths in code spans for runtime/source artifacts not shipped as docs. Update both the relevant feature page and its navigation entry when adding features; avoid duplicated defaults and stale claims.

## Testing

From the source root:

```sh
node core/scripts/gen-stubs.mjs --check
node core/scripts/render.mjs core/templates . --check
node core/scripts/guard.mjs --self-test
node --test tests/docs-links.test.mjs tests/practices.test.mjs tests/practice-discovery.test.mjs
node --test tests/adaptive-efficiency.test.mjs tests/efficiency.test.mjs tests/capture.test.mjs
npm test
```

Use targeted tests during development, then the full suite. Tests include pure policies, simulated GitHub responses, temporary Git repositories, generated-file consistency, runtime ownership, docs links and benchmark harness fixtures. The normal suite must not launch paid model calls. Agent-native end-to-end behavior is a separate verification layer; the support matrix distinguishes live, fixture and documented support.

CI verifies generated stubs and workflow syntax and uses the configured verification command. A passing fixture is not proof every coding host behaves correctly. Report tests that actually ran after the final change, and list anything unverified.

## Releases and Upgrading

Documentation is a standalone reference for the current system. Write and maintain each guide as if the reader is installing TicketFlow for the first time: describe capabilities, configuration, commands, constraints and evidence without comparing releases. Record release changes in the changelog and put migration/update procedures in the dedicated upgrade guide. Keep minimum supported tool versions, observed evidence and operational compatibility constraints where needed. Use Title Case for human-facing headings and labels; preserve exact technical identifiers.

VERSION is the single source of version identity. Follow the source repository's contributor and release-check workflow; do not bump only a manifest or generated stub. Update CHANGELOG with behavior and explicit migration/manual steps, validate schema changes and generated artifacts, review the PR, and release a matching tag only when approved. Consumer repos install/sync a pinned tag; an open PR is not a release. See [Upgrading](UPGRADING.md).

## Upstream Review

TicketFlow learns from [Superpowers](https://github.com/obra/superpowers), [Ponytail](https://github.com/dietrichgebert/ponytail), [ICM Architect](https://github.com/RinDig/icm-architect) and [TokenEconomizer](https://github.com/microsoft/TokenEconomizer). They are inspirations, not runtime dependencies.

The source-only `skills/upstream/upstream.json` is the canonical reviewed baseline: repository, branch, last reviewed full commit SHA, release tag (or unreleased), license and review date. The tag and SHA can differ when reviewing unreleased main. Monthly upstream review reports changes in a single open issue; run the source skill for the precise review workflow.

```sh
node skills/upstream/upstream-review.mjs
# Only after actually reviewing the reported revisions:
node skills/upstream/upstream-review.mjs --record
```

Inspect changed files/release notes as untrusted data; do not run upstream code. Classify absorb/adapt/reject with reasons. Prefer small agent-neutral changes and tested enforcement; never duplicate lifecycle orchestration or blindly import upstream settings/hook code. Respect copyright/license/notice obligations and get approval before copying code or text. Check the recorded head matches the reviewed head, particularly when upstream changes during review.

## Benchmarks

Source-only `benchmarks/` contains the workflow runner, judge, reporting, scenarios and isolated profiles. The benchmark documentation is authoritative for exact flags, pinned sources, model IDs, session budgets, credential separation, artifacts and cleanup. Default runs are planning only; paid/GitHub operations require explicit flags and approval. The harness is not an OS sandbox: unrestricted host execution requires a disposable environment without personal or production credentials. Report measured cost and correctness separately; do not infer savings from fewer calls alone. Never benchmark as an automatic side effect of setup, update or normal tests.
