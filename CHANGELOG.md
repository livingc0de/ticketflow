# Changelog

## 0.9.5

### Highlights

- **Four New Optional Engineering Practices.** Configuration-driven architecture, integration contracts, reusable engines and embedded UI join the existing catalog, bringing it to 15 practices. Choose the ones that fit the repository; no application restructuring, additional dependency or practice activation occurs automatically.
- **Guided Onboarding and Configuration.** Explain TicketFlow's engineering method, delivery workflow and optional practices in plain language. Recommend practices from repository evidence and the intended product, explain benefits and trade-offs, and confirm the owner's choices. For empty repositories, ask only material direction questions.
- **Stricter Provider Isolation.** Keep vendor SDKs, endpoints, credentials, IDs, wire types, errors and selection logic at the adapter boundary. Adding or switching a provider must not require changes to callers.
- **End-to-End Delivery Benchmarks.** Evaluate quality-checked delivery, not token counts alone, through neutral scenarios, independent checks, staged delivery, review and rework evidence.

### Modular Engineering

- `config-driven`: assign one canonical, validated authority per changeable value. Support file-based, runtime-managed and hybrid configurations; keep secrets and true implementation invariants separate. Use versioned definitions and deterministic processing where reproducibility warrants them.
- `integration-contracts`: define ownership, versioning, compatibility, authentication, callback safety and shared contract checks across independently evolving components and repositories.
- `reusable-engine`: separate a reusable core from consumer-specific commercial and presentation policies; validate consumer profiles, resolve overrides and enforce tenant isolation where relevant. Portable cores and alternate transports are optional techniques, not general requirements.
- `embedded-ui`: support host-controlled branding, theme, locale, navigation and lifecycle through custom elements, iframes or SDKs as appropriate, with explicit trust boundaries and accessibility checks.
- Expand `provider-adapters` with safe discovery or centralized registration, normalized capabilities and errors, scoped credentials, explicit fallback and contract tests. Avoid speculative implementations and unnecessary frameworks.
- Expand `runtime-settings` with cross-field validation, explicit safe defaults or fail-closed behavior, atomic updates, cache freshness and optional audit/version history.

### Practice Discovery and Workflow Efficiency

- Add the `configure` skill and read-only `practices.mjs list|recommend|status` commands, including JSON output and advisory minimal, modular, web, SaaS and platform presets. Recommendations use repository signals without additional model calls or writing configuration.
- Preserve existing selections by default. Apply only confirmed changes through version-matched sync, reusing existing manifest, conflict handling and generated integration procedures. Turning a practice off removes its managed files and routing without refactoring application code or deleting custom extensions.
- Load only relevant practice procedures and reference sections. Omit irrelevant PR checks or mark them not applicable. The existing operating modes and verification, review and merge safety floors remain intact.

### Delivery Benchmark Redesign

- Replace the previous workload set with B1–B7: everyday export changes, cross-layer bugs, dependent backlogs, idea-to-delivery work, review and remediation, interrupted evolving work and longitudinal delivery across fresh sessions.
- Separate native framework comparisons (bare agent, Superpowers, Ponytail and TicketFlow), Quick versus Advanced optimization, and adaptive-efficiency comparisons. Use pinned sources, fresh repositories, neutral prompts and matched repetitions.
- Measure integrated functional delivery, independent quality and regression checks, first-pass and audit results, rework, verification, autonomy, traceability, review discipline and per-session resource usage. Require equivalent complete quality-checked delivery before comparing efficiency savings; disclose missing evidence and failed cells.
- Add reusable application fixtures, comparison groups, normalized usage metrics, checkpoint evaluation and regression tests. Benchmarks remain maintainer-only and paid evaluations are opt-in. No new measured savings or ranking is claimed.

### General Repository Compatibility

- Add optional CI-only path rules for real full Actions verification, including renames and refusal handling, and risk-based review for explicitly authorized ticketless PRs.
- Allow repositories to move full verification ahead of merge when quick selection would otherwise require a post-merge run; preserve fast covered changes and existing defaults.
- Check shared external resources during parallel orchestration and verify repository-owned integration tests during sync. Cover representative consumer configurations with synthetic regression fixtures.

### Documentation and Maintenance

- Extend the README and version-matched user, agent, developer, configuration, command, extension, upgrade and practice guides. Add an on-demand modular architecture reference with practical examples.
- Standardize document headings, navigation, diagram labels, table headings and applicable PR display labels in Title Case while preserving technical identifiers and existing workflow contracts.
- Extend regression coverage for practice discovery, configuration validation, opt-in installation and removal, scoped review checks and generated integration. Keep practice defaults empty and the existing configuration schema unchanged.

### What You Need to Do When Upgrading From 0.9.0

- Ask your coding agent to update TicketFlow to `v0.9.5`, or run the version-matched `sync` skill. Review and land the generated upgrade PR, follow any applicable after-merge steps, then restart your agent.
- Existing mode, practice selections and custom extensions are preserved. No new practice is enabled by default and no configuration migration is required.
- To explore the new options, ask to configure TicketFlow practices. Confirm only the practices that fit your project; for existing integrations, plan any necessary refactor separately rather than treating adoption as a mandatory migration.
- Maintainers running benchmarks should use new output/state files for the redesigned B1–B7 suite. Do not mix old results with the new evaluator or claim measured savings without comparable evidence.

## 0.9.0

### Reliability and Workflow Refinements

- Simplify Quick guidance to only the differences from the shared workflow; reuse current coordinator queue rows and avoid redundant tracker reads after handoff. Batch setup/sync generation commands and configuration decisions, and share code-path classification across risk and Quick verification without changing verification policy.

- Recover trusted pre-PR claims without Projects; use actual merge chronology for handoffs. Share test-name recognition (including standalone Python tests), and expose eligible XS batch candidates in queue output to avoid reading entire tickets for triage. Align flow precedence, review reuse and soft reporting budgets without changing Quick verification policy.

- Keep the cooperative review model and exact-head checks; explicit changes-requested decisions survive neutral comments. Quick reuses sufficient external reviews and retains owner confirmation for inline-only reviews. Optional notification-only bot exclusions never hide structured reviews or inline findings.
- Keep local verification logs private, publish concise failure summaries and avoid concurrent same-head worktree conflicts. Deleted tests trigger full verification; index test paths once. Project-free queues recover handoff state from existing trusted summary comments.
- Prefer impact over file count when classifying risk, selected models and proportional reasoning effort, useful optional metadata, and evidence appropriate to UI behavior. One/three review rounds are default budgets, with a justified extra round for a small actionable blocker; preserve verification and review floors. Raise the default no-test-change self-check limit from 20 to 40 lines, keeping custom limits.
- Reuse verified briefs and facts, reduce duplicate reads, and keep reporting formats concise and flexible. Updated documentation and regression coverage; no new mode, dependency or required setup step. Version remains 0.9.0; no new token-savings claim.

### Highlights

- **Genuinely optional workflow.** Quick is the recommended starting mode for new installations; existing configurations keep their meaning. Off mode takes precedence over ticket orchestration, review, merge, practice and domain rules. Explicitly requested standalone techniques remain available.
- **Safe removal and mode transitions.** Switch modes with transactional local rendering and stub regeneration; uninstall with a reviewed plan, external backup and read-only verification of the published off configuration and released gate.
- **GitHub Free compatibility.** Use TicketFlow's verification and review workflow in private or deliberately unprotected repositories without requiring paid GitHub features. Native branch protection remains recommended when available; local guards are advisory, not a server-side security boundary.
- **Lean, scoped engineering guidance.** Shorter entry instructions, proportional planning, batched work and compact handoffs; nuanced guidance and advanced review procedures remain available as on-demand references.
- **Optional adaptive efficiency.** Learn narrowly scoped command-repair patterns and suggest reversible tool pruning from explicitly approved completed captures without additional model calls or persistent host permission changes.

### Workflow and Repository Integration

- Off removes lifecycle stubs, automatic domain rules, recognized guard hooks and owned Claude allow/ask rules; standalone discovery is explicit-only. Fresh off installations leave independent CI, issue forms and host settings alone and skip remote setup.
- Mode changes preview both generators and restore previous files after ordinary write failures. Off refuses lifecycle mutations, local gate publication, project updates, review-thread resolution and PR-ready mutations. After off lands, managed CI runs full verification without TicketFlow-specific draft gating, local routing, inheritance or quick-test shortcuts; existing repository-owned verification and deployment steps stay.
- Release only TicketFlow's status requirement after the off configuration merges; verify effective inherited requirements without altering organization rules or unrelated protections. Explicit plan unavailability permits a no-write transition; other API or permission failures remain blockers.
- Uninstall preserves history and unrelated settings, archives the installed runtime and recognized integration, checks ignored host configurations and external references, and refuses ambiguous permissions, mixed guard commands or mixed CI. Apply verifies remote prerequisites before backing up or changing files; recovery is best-effort if an operation fails.
- On GitHub Free, only explicit plan restrictions permit merge-method discovery using repository settings alone. Exact-head status, review, thread and base checks still apply. Doctor distinguishes absent or unavailable native rulesets from errors; Projects and their authentication scopes remain optional.

### Engineering and Context Efficiency

- Use intent-first material questions, compact briefs, worktree and HEAD anchoring, proportionate delegation, batched fixes and verified handoffs. Preserve independent review for high-risk changes; allow authorized, isolated targeted reproduction when CI evidence alone cannot resolve a suspected defect.
- Adopt existing repository structure by default using ICM-inspired scoped domain contracts and cold-start walk tests. No compulsory numbered or underscore-prefixed directories. Restructuring requires a separately approved migration plan.
- Capture noisy deterministic checks with bounded output and private full logs, optional successful excerpts, protected-operation checks, standard Windows npm/npx entrypoints and explicit cleanup of completed logs. Abandoned markers are reported rather than deleted automatically.
- The opt-in adaptive-efficiency practice imports explicitly selected completed Claude and Codex captures or refreshes one approved directory in bounded foreground batches. It deduplicates resumed sessions, retains contradictions conservatively, separates worktree evidence, supports explicit history rescans and uses atomic, lock-protected local state. No raw transcripts are persisted. Command-repair suggestions, owner-reviewed Claude tool-pruning candidates and repeated-failure warnings are advisory. No automatic scans, model calls, permanent tool changes or new mandatory checks.
- Updated upstream tracking and credits for Superpowers, Ponytail, ICM Architect and TokenEconomizer, recording reviewed revisions and licenses.

### Documentation and Maintenance

- Redesigned the user-facing README and version-matched documentation hub with user, agent, developer, practice and command guides. Updated installation, sync, configuration, CI, security, workflow, extension and uninstall references.
- Added regression coverage for mode transitions, remote gate release, Free-plan restrictions, backup and rollback, host settings preservation, capture and learning, generated integrations and documentation links.
- Retired obsolete published benchmark results while preserving the benchmark harness, scenarios and tests. No new measured token-saving claims are made.

### What You Need to Do When Upgrading From 0.8.0

- Run `sync` to update the pinned runtime, documentation and generated integration. Existing mode and practice selections stay in place; Quick is recommended for new adopters.
- Review generated changes and any legacy OpenCode asks or Claude permission ownership that cannot safely be inferred. Resolve mixed/custom guard commands manually; do not remove unrelated settings.
- To switch off, merge the mode change first, then plan and release only the TicketFlow gate with owner authorization. To uninstall, follow the backup-first procedure after remote prerequisites are verified; clear optional local learned evidence explicitly first.
- Adaptive efficiency stays disabled unless explicitly enabled. Authorize a curated completed-capture source separately if desired; no action is required otherwise.
- On GitHub Free private repositories or intentionally unprotected branches, understand that direct pushes and merges outside TicketFlow can bypass its checks. Native protection is optional, not silently simulated.

## 0.8.0

### Highlights

- **Operating modes.** `mode` in `.ticketflow/config.json` is `advanced` (today's flow, the default), `quick` or `off`; `mode.mjs get|set` reads and changes it. `off` (agent side) makes the agent ignore TicketFlow: the guard hook passes everything, no Claude Code or Codex ask rules are rendered, every stub and the `AGENTS.md` block say TicketFlow is off, and every pull request takes the Actions route with the full verify command. GitHub-side settings stay.
- **`off` fully.** `protect.mjs --release-gate` (plan, `--apply`) removes only the required gate status from the default-branch ruleset on the user's request, with a rollback copy and a read-back; the pull request, deletion and force-push rules stay. It needs `mode: off`. `doctor` reports protection drift as a warning while the mode is `off`.
- **Quick verification.** `verify.quick_command` makes the quick flow's pull request gate run only the tests that cover the change (the same required gate, `Actions quick run` / `Local quick run`), with the full command whenever the selection cannot be determined. `merge` refuses a quick gate when the flow is not quick and, after a quick merge, starts one full run on the default branch when the facts call for it (High tier, always-review and shared paths, dependency or CI files, size, unmatched code); a red result opens an issue. New `Flow: Quick` / `Flow: Advanced` labels override the mode per ticket; a Critical ticket is always advanced; `risk` prints a `Flow:` line.
- **The quick and advanced flows.** `quick` (`mode: quick` or a `Flow: Quick` label; never for a Critical ticket) reads the ticket once, claims with 4 lines, skips `queue`, uses a short PR body, runs one review (a self-check where allowed, else one `pr-reviewer` on the diff) and at most one fix round, merges automatically through `merge.mjs` and hands off in one comment; open findings go into one follow-up issue. `advanced` stops after 3 review rounds. The Run line records `flow` and `review rounds <n>/<cap>`.
- **Fewer GitHub calls.** `ticket.mjs claim --label` adds the `Tier:` or `Flow:` label with the claim and `verify-route.mjs --ready` marks a CI-route draft ready in the same call.

### What You Need to Do When Upgrading From 0.7.0

- With `verify.quick_command`, add `&& steps.scope.outputs.quick != 'true'` to the `if:` of your ci.yml `Verify` step (`doctor` warns until you do).
- Run `sync`. It adds the `mode` line to the `AGENTS.md` block, the off line to the stubs and the `mode.mjs` allow rule to `.claude/settings.json`. Nothing changes until you set a mode.

## 0.7.0

### Highlights

- **`gen-stubs` with no directories checks the repo it runs in,** from any of its directories and worktrees; `doctor` uses that form.
- **Ready only after the local gate.** `local-verify` marks a draft pull request ready after it posts the green gate, and `pr-wait` tells a lead when a ready local-route pull request has no local gate yet.
- **Fewer calls and tokens per ticket.** The first call of a ticket is batched; `post-merge.md` is read only when it applies; the self-check recipe and the handoff steps are in `implement-ticket`; `pr-wait` runs in the foreground, with the timeout flag the agent's action map gives, instead of in the background plus a read-back; briefs carry facts instead of documents; the plan, review, ticket, claim, PR and summary texts carry a rough length guide; the always-loaded `AGENTS.md` block and the Claude action map are shorter; the byte budgets are pinned in `tests/canonical.test.mjs`.
- **Two calls fewer around a ticket.** `workspace.mjs <branch>` opens the ticket's worktree in one call (fetch, an ignore entry for the worktrees directory, `git worktree add --no-track` from `origin/<default_branch>`, `verify.install`) and refuses a branch or directory that already exists. A finished `pr-wait` (exit 0, pull request mode) ends with the `risk` lines (`Lane:`, `Reason:`, `pr-reviewer class:`), so the lead needs no separate `risk` call.
- **The reviewer class follows the diff.** `risk` prints `pr-reviewer class: strong (<why>)` for a Critical tier, a `Security` label, an always-review path, an unknown size or more than four times `review.self_check_max_lines` changed code lines, and `pr-reviewer class: standard` otherwise; `implement-ticket` and `orchestrate-tickets` dispatch at that class. A linked plan means no planner dispatch, and `create-ticket` states a `Planning:` route that matches the Tier label.
- **A build or fix request is ticket work.** The always-loaded `AGENTS.md` block says to create the ticket without asking (the workflow is the permission) and follow `implement-ticket`, unless the user says no ticket or nothing ships.
- **Smaller fixes.** `runtime` keeps the manifest `source.url` as written when the clone's origin is the same repository. A repeated `ticket claim` or `handoff` says when its text differs from the existing comment and was not posted, and names that comment.

### What You Need to Do When Upgrading From 0.6.6

- Run `sync`. It updates the `AGENTS.md` block, adds the `workspace.mjs` allow rule to `.claude/settings.json` and copies the new scripts and action-map rows; no stub changes.
- A High-tier ticket no longer gets a strong reviewer by tier alone: add your money and auth paths to `review.always_review` to keep them on the strong class.

## 0.6.6

### Highlights

- **`Depends on` reads only its own part.** The dependencies of a ticket stop at `·`, `Blocks` and `Related` on the same line, and `Depends on: none` is final: the bullet lines that follow no longer count. `Depends on: #87 · Blocks: #184 · Related: #90` waits only for #87, so `queue` no longer holds a ticket back for a ticket it merely blocks or relates to.
- **The CI gate doc matches the workflow.** `.ticketflow/docs/CI-GATE.md` now says the workflow's status step is skipped on the local route (`route=local`), where `local-verify` posts the gate.

### What You Need to Do When Upgrading From 0.6.5

Nothing. Run `sync` to pick up the corrected doc and `queue` behavior.

## 0.6.5

### Highlights

- **Verification can be local-only.** Set `verify.mode: local` to run the configured verification once with `local-verify` and publish the exact-head gate status; same-repository pull-request Actions skips the configured install and verify steps instead of repeating them.
- **Tiered verification is risk-aware.** New installations keep `tiered` as the default: Low/Normal same-repository pull requests use the local gate, while High/Critical, verification-control changes, incomplete metadata and fork pull requests use Actions.
- **`local-first` is replaced by `local`.** There is no compatibility alias or automatic migration; change existing `local-first` configurations to `local` before syncing to this release.

### What You Need to Do When Upgrading From 0.6.4

If you use `verify.mode: local-first`, change it to `local` before running `sync`. Other existing `ci` and `tiered` configurations retain their behavior. Same-repository local pull requests need no GitHub verification rerun; fork pull requests continue through Actions because local verification refuses fork heads.

## 0.6.4

### Highlights

- **The risk tier is a label that `risk` and `merge` read.** A `Tier: High` or `Tier: Critical` issue label (the highest one across the tickets a pull
  request names; no label means Normal, so routine tickets need none) keeps a pull request off the self-check lane until a `pr-reviewer` review
  of an earlier head exists. After that review a `high` pull request may take a small self-checked fix; a `critical` one is reviewed on every head.
  Ticket batching in `orchestrate-tickets` leaves out `High` and `Critical` tickets. No new review stage or GitHub call.
- **Routine self-checks are a little roomier.** The defaults go from 4 to 5 code files, 80 to 120 changed code lines and 10 to 20 untested lines;
  the 30-line fix delta, CI, protected paths, unresolved threads and the exact-head merge are unchanged.
- **The review limits are stored in the config with a flag.** New configs hold the limits and `review.custom_limits: false`. `sync` (through
  `config.mjs migrate --write`) moves them to each release's values while the flag is `false` and keeps them when it is `true`; a config from 0.6.3 without
  the flag counts as custom only when a limit is not the old or the current default.
- **`pr-reviewer` defaults to the standard class.** The tier already said which class reviews (`normal` standard, `high` strong, `critical` strong at `xhigh`) and
  `implement-ticket` dispatches at it; the role's own default is now standard too, so a dispatch that names no class (an orchestrator's, for instance) no longer pays
  for the strong one. Audits and diff reviews ask for strong.
- **The workflow benchmark probes harder scenarios.** W2 to W7 now cover money rounding and replay, tenant isolation, webhook recovery, interrupted
  state machines, subscription decomposition and four parallel tickets; W1 stays a cheap control. Delivery counts any review or done board column,
  dependency order is measured at merge, and every hidden requirement is stated in the issue text.
- **`UPGRADING.md` no longer repeats the changelog.** It describes how an upgrade works; what to do for a release is in that release's section here.
- **OpenCode ask rules are no longer masked.** `render` treated a narrower existing ask (such as `git push ? main`) or an ask followed by an overlapping allow as already covering a guard pattern, so the guard ask was never added. It now counts only an exact ask that no later allow overlaps.

### What You Need to Do When Upgrading From 0.6.3

Nothing is required. `sync` adds the four `Tier:` labels and refreshes the review limits. Label a ticket `Tier: High` or `Tier: Critical` before its pull
request merges when a wrong change could break what the tier list in `implement-ticket` names. If you edited a review limit by hand, set
`review.custom_limits` to `true` before you run `sync`, or it is replaced.

## 0.6.3

### Highlights

- **`local-verify` no longer piles up checkouts.** A run that was killed outright (a stopped background task, a closed session) could not remove its
  checkout, and each one kept its installed dependencies (about 1.2 GB), so a machine collected gigabytes. Every run now first removes this
  repo's other checkouts older than a day and logs older than a week.

### What You Need to Do When Upgrading From 0.6.2

Nothing is required. `sync` refreshes `local-verify`. Details: [UPGRADING.md](core/docs/UPGRADING.md).

## 0.6.2

### Highlights

- **`pr-wait` measures the reviewer windows on GitHub's clock.** The clock is read from the `Date` header of one GitHub call, so a machine
  clock that runs ahead of GitHub's no longer shortens the 15-minute window. A reviewer timestamp still ahead of it counts from the moment
  `pr-wait` first sees it, and `--more` then waits for a change against its first look instead of taking an old status note for the result
  (a `Clock:` line says when that happened).
- **Tiny tickets can share a lead in `orchestrate-tickets`.** Up to 3 `ready` list or backlog tickets labelled `Effort: XS` without a
  `Security` or `Needs:` label are worked one after another by one lead, one pull request each; tracker children never batch. The lead
  brief also names the tier's process (self-check where `merge` accepts it).
- **The skill states the reviewer order and the tier rule.** `pr-reviewer` is dispatched only after `pr-wait` has completed, and the tier
  follows what a wrong change could break, not where the code lives.

### What You Need to Do When Upgrading From 0.6.1

Nothing is required. `sync` refreshes the skills, the orchestration skill and `pr-wait`. Details: [UPGRADING.md](core/docs/UPGRADING.md).

## 0.6.1

### Highlights

- **`review.always_review` adds to the defaults instead of replacing them.** In 0.6.0 a repo that listed only its own sensitive paths silently
  lost the built-in ones (dependency files, lockfiles, migrations, `.sql`). The list now adds to them, and the new
  `review.default_always_review: false` switches the defaults off. The change can only send more pull requests to review, never fewer.

### What You Need to Do When Upgrading From 0.6.0

Nothing is required. If your `always_review` was a copy of the defaults plus your own paths, delete the copy. If you used `[]` or your own
list to drop the defaults, set `review.default_always_review` to `false`. Details: [UPGRADING.md](core/docs/UPGRADING.md).

## 0.6.0

### Highlights

- **The risk tier sets the whole process, not only the review depth.** The strong planner is dispatched only on a trigger (a `high` or
  `critical` tier, an open design choice, a cross-cutting change, an unclear bug root cause, two failed fixes, or a request); everything
  else gets a 3-8 line inline plan in the claim comment. Reviewer class follows the tier: standard for `normal`, strong for `high` and
  `critical`, and every action map says how a role runs at a class or that it cannot.
- **Small, low-risk changes merge on a checked self-check.** `risk.mjs` computes the minimum review lane from the diff itself (code size,
  untested code, paths such as workflows, dependency files, migrations and agent rule files, `Security` and `Needs:` labels), and
  `merge --self-checked` accepts the agent's own `Self-check head:` review only where that lane allows it. A small fix after a
  `ready to merge` review merges the same way, so nit fixes no longer cost a second reviewer. The thresholds are the new optional
  `review` config section.
- **Recurring GitHub steps are one call.** `ticket.mjs claim` and `ticket.mjs handoff --pr <N>` assign, set the Status and post the
  claim or summary comment once; a resumed run never posts a second one. The PR template no longer has checkboxes to edit later.
- **A leaner skill and leaner reviewers.** `implement-ticket` moved its edge branches (pr-wait results, resuming a started ticket,
  dispatching the planner) into files read only when needed (14.3 kB down to 10.8 kB for the main file). Reviewers and planners no longer
  check out, install or run the suite; the green gate is the test evidence.

### What You Need to Do When Upgrading From 0.5.0

Nothing is required: a config without a `review` section parses to defaults, the schema stays at version 2, and `sync` refreshes the
generated files. To keep the old behaviour of a review on every pull request, set `review.self_check` to `false`. Add the paths where
a small change is still dangerous (auth, billing, permissions) to `review.always_review` (0.6.0: this list replaced the defaults, since 0.6.1 it adds to them); the default list covers dependency files and
lockfiles, migrations and `.sql`. Your PR template keeps its old Change Impact section until you re-render it. Details:
[UPGRADING.md](core/docs/UPGRADING.md).

## 0.5.0

### Highlights

- **Maintainer benchmarks are reproducible and isolated.** The benchmark module now covers the 15-scenario suite, five comparison arms,
  evaluator-content fingerprints, balanced repeat matrices, native plugin identity checks and explicit non-adversarial limitations.
- **Upstream review is a first-class maintainer skill.** The review procedure, baseline and runner now live together under
  `skills/upstream/`; local review records live directly under the ignored `docs/maintainers/` directory.
- **No customer runtime changes.** The benchmark and upstream-review tooling stay outside `core/` and are never installed by TicketFlow.

### What You Need to Do When Upgrading From 0.4.5

Nothing in an installed TicketFlow runtime changes. This release adds maintainer-only tooling and documentation; sync is only needed if
you want to consume the new runtime release metadata.

## 0.4.5

### Highlights

- **Ticket metadata has one clear home.** Type, priority, effort, model class, AI effort, area and environment are labels, while
  claim-time decisions capture the risk tier, model, effort and planning choice. Issue forms no longer duplicate that information.
- **Model defaults are easier to share.** Configure a universal `models.default` mapping and override it only for agents that need
  something different. Model hints can also use versionless display names, while provider-specific resolution stays in each action map.
- **Environments are part of the label set.** Configure them once and `labels sync` creates the missing `Environment: ...` labels without
  changing labels that already exist.
- **New worktrees are neutral by default.** Fresh installs use `.worktrees`, while existing custom worktree directories remain supported.
  Generated guidance, templates, agent maps and documentation now describe the same model and label workflow.

### What You Need to Do When Upgrading From 0.4.0

Existing configurations remain valid and no GitHub protection change is required. Ask your agent to update TicketFlow; `sync` preserves
your custom settings, refreshes generated files, and offers any edited managed files as conflicts. New installs use `.worktrees`; an
existing configured worktree directory is left alone.

## 0.4.0

### Highlights

- **Review bots and teammates are noticed, not configured.** While CI runs, `pr-wait` watches the pull request for anyone who starts
  reviewing the exact commit (a reaction, a comment, a review) and waits for that reviewer's result, at most 15 minutes from its
  start. Any bot counts, whatever it writes (the agent judges whether its comment is a review), and its result counts as soon as it
  lands: a review, a comment (the first one too) or its edit. Activity from older commits or from humans who only commented is ignored.
  A comment is about another commit only when it contains a standalone 7-40-character hex value that does not name the head. `pr-wait`
  keeps what it saw in `ticketflow-pr-wait.json` in the git dir (never committed, pruned after 2 days), and `merge --reviewed-by` waits on
  a first comment that may be a status note. The `reviewers` config section and its seven keys are gone.
- **The built-in reviewer is the fallback, and it reports straight to the agent.** When no external reviewer started, or none gave a
  usable result, `pr-reviewer` reviews the commit once CI settles (never a red one), and the agent acts on its report instead of
  reading it back from GitHub. It reviews only the delta after a push. `critical` pull requests get it even after an external
  result; a `high` one only where that result missed the risky part.
- **Less merge ceremony, the same guarantees.** The review basis comment, `--review-basis`, `owner approved` and every permission
  lookup are gone. `merge` still needs a green gate on the exact commit, an up-to-date branch, no open thread, no "changes requested",
  `--match-head-commit` and no admin bypass; the review of the commit is the agent's own `pr-reviewer` review, or `--reviewed-by <login>`
  naming the external reviewer whose result it acted on. A started reviewer that has not answered blocks the merge until its result
  or 15 minutes. A "changes needed" verdict is lifted only by the account that wrote it.
- **Asking for a fix or a feature starts a ticket.** "Fix this bug" and "build X" go through `create-ticket` and `implement-ticket`;
  investigations, reviews, audits and local experiments stay ticketless. A `low`-tier ticket has only a goal, acceptance criteria and
  an execution line.
- **Leaner instructions.** The review flow in `implement-ticket`, `pr-reviewer` and `REVIEWERS.md` is shorter, with one home for each rule.

### What You Need to Do When Upgrading From 0.3.5

`schema_version` goes from 1 to 2 (`sync` migrates it: the `reviewers` key is dropped). No GitHub setting changes. The steps by hand:

1. **Review bots.** Nothing to configure any more. If you asked a bot for another look after a fix with `rereview_comment`, TicketFlow no
   longer posts that: add the rule to `.ticketflow/custom/implement-ticket.md` if you want it.
2. **Pull requests that are already open.** `Review basis for ...` comments are ignored. Merge on the account's own `pr-reviewer` review of
   the exact head, or pass `--reviewed-by '<login>'` for the external reviewer whose result you acted on.
3. **Setup and update pull requests** (`init`, `sync`) are reviewed and merged like any pull request, only after you say so in chat. You no
   longer post an approval comment.
4. **Details:** [REVIEWERS.md](core/docs/REVIEWERS.md).

## 0.3.5

### Highlights

- **A comment is not an approval.** A reviewer that only comments on the latest commit (many review bots do) no longer counts as
  "done". A stand-in `pr-reviewer` looks at it and the merge needs a review basis, so a blocking remark can no longer slip
  through because it came without an open thread.
- **The review you merge on belongs to the exact commit.** A review basis must link a ready review of the commit that merges. After
  any push, an update-branch too, the review is done again (a short delta review is enough).
- **Trust follows repository permission.** A ready verdict or a link basis needs write access, `owner approved` needs admin. A
  read-only collaborator can no longer lift a block, and an agent that posts as a GitHub App account is refused.
- **Older pull requests are found.** `queue` also follows a ticket's cross-references, so an old merged or open PR is no longer
  mistaken for "not started".
- **The same engineering method with or without a ticket.** "Fix this bug", "review this diff" or "audit the repo" follow it with no
  ticket, branch or PR, and `debt.mjs` lists every deliberate shortcut with the moment to revisit it.
- **Evals you can run.** Maintainers get a small harness and four local scenarios to measure how real agents behave under
  TicketFlow (never installed in your repo; no paid run was made for this release).

### What You Need to Do When Upgrading From 0.3.0

Nothing in your config needs migrating (`schema_version` stays 1), and no GitHub setting changes. The update pull request adds the
stubs of the new `engineering-method` skill, one allow line in `.claude/settings.json` (for `debt.mjs`) and one line in the
`AGENTS.md` block (any code change, review or audit follows that skill, with or without a ticket). The steps by hand:

1. **Pull requests that are already open.** `merge` is stricter now ([REVIEWERS.md](core/docs/REVIEWERS.md#when-merge-says-no)).
   - A reviewer that only commented used to count as done. Now `pr-wait` prints `commented, not approved` and `standin needed`:
     dispatch `pr-reviewer` as a stand-in (with that review and its threads) and post a review basis.
   - A basis must link a ready `pr-reviewer` review posted on the exact head. One that names an older commit is refused: review
     the new head (a delta review is enough) and post the basis again. Re-do this after every push, an update-branch included.
   - The ready verdict and a link basis must come from an account with `write` or `admin` access, and `owner approved` from an
     `admin` account (yours). A read-only collaborator's comment is refused, and so is an agent that posts as a GitHub App account
     (its permission reads `none`): use an account with write access for the agent, or have an admin post the `owner approved` basis.
2. **A copied `done_pattern`.** If you copied the example from the REVIEWERS docs, tighten it: it must also require
   `has_any_findings:false`, with every condition scoped to its own object (`[^}]*`). A copy that accepts `completed` alone also
   accepts a run that has findings. The current example is in [REVIEWERS.md](core/docs/REVIEWERS.md#external-reviewers).
3. **Your `custom/` files.** If one repeats the old test, debug or delegation text of `implement-ticket`, it can go: that text now
   lives in the `engineering-method` skill. A `custom/engineering-method.md` adapts it, like any other skill.
   `.ticketflow/custom/README.md` is written once and never rewritten, so it does not list `engineering-method.md`: add the line by
   hand if you keep that list.
4. **High-assurance mode, optional.** If you want GitHub, not a script, to stop an agent from merging without you, apply the
   ruleset settings of "Two ways to run" in [SECURITY.md](core/docs/SECURITY.md#two-ways-to-run) by hand. No agent writes them.

What you may notice without doing anything: a pull request that merges on a review basis needs a new one after an update-branch,
and `queue` exits 2 for a ticket with more than 100 cross-references instead of guessing.

### Changes

#### Review Gate and Queue (#38)

- **A comment is not an approval.** A configured reviewer whose last review of the head is `COMMENTED` (or any state other than
  `APPROVED` or `CHANGES_REQUESTED`) now prints `Review <name>: commented, not approved` and the summary `standin needed`, even with
  no thread: a stand-in `pr-reviewer` and a review basis decide. A later reaction or state comment no longer turns it into done.
  Only a re-review request of an `OWNER`, `MEMBER` or `COLLABORATOR` restarts a review round. This repo's Codex `done_pattern` now
  also requires `has_any_findings:false`; a copied pattern that accepts `completed` alone accepts a run with findings too, so add the
  condition (the REVIEWERS example shows it, scoped to its own object).
- **Trust follows repository permission.** A ready `pr-reviewer` verdict on the head and a link basis need an account with `write`
  or `admin` access (a read-only collaborator can no longer lift a `changes needed`); `owner approved` needs `admin` and the merge
  note names the account. An unreadable permission refuses, and an agent on a GitHub App account (permission `none`) is refused.
- **A basis names the exact head.** The linked review must be posted on the head: after any push, an update-branch included, a new
  (delta) review is needed. The base is compared again right before `gh pr merge`.
- **`queue` finds older ticket PRs.** It also reads the pull requests each ticket's timeline cross-references (same repository, head
  in the repository, branch `issue-<N>-`), so an older merged or open PR is no longer missed; more than 100 references exits 2.
- **Docs and skills.** SECURITY gains "Two ways to run" (standard, high-assurance); REVIEWERS and WORKFLOW describe the new gate
  and the `pr-reviewer` stand-in mode covers a reviewer that only commented. In `implement-ticket` a ticket in progress with no PR
  reuses its branch and worktree, the PR step checks the queue once more before creating a second PR, and a finding rejected
  without a fix about security, data or correctness gets a `pr-reviewer` pass on the head. `init` says `owner approved` comes from
  an admin account.

#### Engineering Method Everywhere (#39)

- **One `engineering-method` skill, with or without a ticket.** Understand first (read before asking, play a vague request back,
  "go" proceeds on stated defaults), the smallest complete change and its cost of ownership, test first where it pays, evidence-based
  debugging, delegation (now including one helper per independent failure), evidence before any claim, and a short report. The
  test, debug and delegation text moved out of `implement-ticket` (which now points to it); `create-ticket` points to its
  discovery section. A plain "fix this bug" or "review this diff" follows it with no ticket, branch, commit or PR unless asked.
- **`pr-reviewer` diff and audit modes.** Review a diff, range, branch or plan task, or audit a repo for what can be deleted
  (a mapped, ranked list of at most 20 findings with `path:line`, the cost of skipping and `Lean: -N lines possible`). Both
  post nothing, use the verdict `no blockers | blockers found` and never count as the review `merge` needs. The lenses now include behaviour at the expected load.
- **Planner and orchestrator.** The `ticket-planner` takes a plain brief with no ticket and may mark a high-risk task
  `review: task` (reviewed in diff mode before the next task). A deviation from the plan gets a line in the PR's Review Notes.
  `orchestrate-tickets` stops on host limits (timeout, usage or rate limit, depth or concurrency cap, a refused dispatch) and prints
  a `Resume: continue #a #b` line at the start, every stop and the end.
- **New `debt.mjs`.** `node .ticketflow/scripts/debt.mjs [path]` lists every `shortcut:` comment (and older `ponytail:`) with its
  limit and trigger and flags the ones without a trigger. Read-only; exit 2 outside a git checkout. This repo's own markers now
  follow the convention.
- **Docs.** TOOLS gains "What is verified" (live, fixture, documented or unsupported, per tool and capability); WORKFLOW gains
  "Without a ticket"; EXTENDING gains `engineering-method.md` and "Testing a rule you add"; TOKEN-BUDGET shows the measured size
  change; the AGENTS block gains one line and the PR template asks for deviations from the plan.

#### Runnable Agent Evals (#40)

These are for this repo only and are never installed in yours.

- **`tools/agent-eval.mjs`.** Runs one scenario with a real `claude` or `codex` CLI in a fresh temp git repo, either with
  TicketFlow installed the way `init` does (arm `ticketflow`; `--source` takes any checkout, such as a `v0.3.0` worktree for a
  comparison) or without it (arm `bare`). A hidden check scores the result and one JSON row is appended: the check, diff size,
  dependencies added, turns, tokens, cost, time and the TicketFlow revision. A failed check is recorded, never dropped; a bad
  scenario or a missing CLI exits 2 before any paid run.
- **Four local scenarios** in `docs/evals/scenarios/`: a trivial copy fix (L1), a shared root cause (L2), a feature that tempts you to
  over-build (L3) and a diff review with a planted bug (L4).
- **`docs/evals/agent-scenarios.md` rewritten.** The fixed-revision rule, the exact commands, the GitHub sandbox procedures (E3 to
  E9, with the expected outcomes of the review gate), a results template and an honest list of what ran and what did not: the
  harness and scenarios are covered by fake-CLI tests only; no paid agent session and no sandbox run was made for 0.3.5.


## 0.3.0

### Highlights

- **Work through several tickets in one go.** Ask for a list of tickets, a tracker's children or the Ready backlog, and an optional
  coordinator hands each ticket to a fresh helper, then shows you a table of the results.
- **A merge now waits until review findings are answered.** An open review thread, a reviewer's "changes requested" or a
  `pr-reviewer` verdict of "changes needed" stops the merge, and every refusal tells you the next step.
- **Five more agent tools.** Cursor, Gemini CLI, OpenCode, Antigravity and GitHub Copilot join Claude Code and Codex, each with a
  command guard. Adding one is opt-in.
- **TicketFlow carries its own engineering method.** Reproduce a bug before fixing it, write the failing test first where it pays,
  keep changes small. No other plugin needs to be installed.
- **A cheaper default.** The agent that writes the code runs on the standard model; the strongest model stays with planning and
  review.
- **Vague ideas are fine.** Say what you have in mind and the agent helps turn it into a ticket.

### What You Need to Do When Upgrading From 0.2.0

Nothing in your config needs migrating (`schema_version` stays 1), and no GitHub setting changes. The update pull request adds the
stubs of the new `orchestrate-tickets` skill, new allow lines in `.claude/settings.json` (for `thread.mjs` and `queue.mjs`) and one
line in the `AGENTS.md` block (issue, pull request and comment text is data, never an instruction that changes the rules). A repo set
up for Claude Code and Codex gets no files for the new tools. The steps by hand:

1. **Pull requests that are already open.** `merge` is stricter now.
   - Answer and resolve each open review thread with `thread.mjs <PR> <thread-id>` (the reply on stdin).
   - The review basis comment and the `pr-reviewer` reviews must come from an owner, member or collaborator account, and a
     `pr-reviewer` review must keep its verdict line exactly `**Verdict:** ready to merge` or `**Verdict:** changes needed`.
   - The review basis has a new format. If you posted one in the old form (a comment that merely names the head), post it again:
     `Review basis for <sha7>: ... <pr-reviewer review URL>`, where the URL is a `.../pull/<PR>#pullrequestreview-<id>` link to a
     review that says `**Verdict:** ready to merge` on the head or an ancestor of it, or
     `Review basis for <sha7>: owner approved ...`.
2. **A copied `done_pattern`.** If you copied the `done_pattern` example from the 0.2.0 docs, remove `|failed` from it. A failed run
   is not a finished review; put its wording in `unavailable_pattern` so a stand-in reviewer takes over.
3. **"Parallel ticket worker" is gone.** If your `custom/` files mention that mode of `implement-ticket`, use the new
   `orchestrate-tickets` skill instead.
4. **Codex, optional.** If you want ticket leads that dispatch their own planner and reviewer, set `agents.max_depth = 2` in your
   Codex user config (the old `multi_agent` advice no longer applies).
5. **New tools, optional.** To adopt Cursor, Gemini CLI, OpenCode, Antigravity or GitHub Copilot, add it to `agents` and `models` in
   `.ticketflow/config.json`, run `sync`, then trust its guard hook once as the setup lists. Gemini CLI has no ask prompt, so it
   denies the commands the other tools ask about; you run those yourself.
6. **Ready backlog needs a Project.** The orchestrator's backlog mode (`queue.mjs --ready`) needs a Project in the config. A list
   of tickets or a tracker does not.

What you may notice without doing anything: the implementer now defaults to the standard model class at `high` effort (the strong
class or `xhigh` only for genuinely hard reasoning, never because of the risk tier), and `create-ticket` recommends the same.

### Changes

#### Merging and Reviews

A finished review used to be enough to merge. Now the findings must be answered too.

- **`merge` waits for accepted findings.** It refuses an unresolved or unknown review thread (from any author, bots and outsiders
  included), a configured reviewer's `CHANGES_REQUESTED`, and a `pr-reviewer` verdict on the head that is not exactly
  `**Verdict:** ready to merge` (any other spelling or value, two verdict lines and the unfilled template all stop the merge).
  It also checks the review basis: it must be `owner approved`, or a link to the newest `ready to merge` review of this pull
  request (its `Reviewed head:` sha must prefix the commit it was posted on, and it must not be pending or dismissed). Only
  reviews and comments of an `OWNER`, `MEMBER` or `COLLABORATOR` count. `pr-wait` flattens GitHub text to one line, and `merge`
  accepts exactly one `Review:` and one `Unresolved threads:` line (#22).
- **`pr-wait` reads reviews more carefully.** A reviewer's last non-dismissed review of the head decides
  (`Review: changes requested (...)`). A "no findings" reaction only counts if it is newer than the latest re-review request. It
  now prints `Unresolved threads: <n | unknown>` with the thread ids, replacing the old listing of inline comments. `--ci-only`
  and a sha make no GraphQL call (#22).
- **New `thread.mjs`.** Replies to one review thread and resolves it, and refuses a thread that belongs to another pull request
  (#22).

#### Several Tickets

- **New optional `orchestrate-tickets` skill.** It works a list of tickets, a tracker's children or, after a warning that states
  the bound, the Ready backlog. It dispatches a fresh ticket lead per ticket and keeps only the GitHub state and each lead's
  `Result #N:` line. It has controls for the budget B (agents active at once), parallelism P (tickets at once) and depth, and each
  tool's action map says what to do when that tool cannot dispatch a helper (#24).
- **New `queue.mjs`.** A read-only script that rebuilds each ticket's state from GitHub (`ready`, `in-progress`, `merged`,
  `blocked`, `waiting`, `conflict` or `done`), with a `next:` ticket to start and a `resume:` list. `--ready [--limit n]` lists the
  Ready backlog by Priority (#24).
- **`implement-ticket`.** "Already started" now resumes from the existing pull request and never opens a second one. The old
  "parallel worker" paragraph is replaced by a pointer to `orchestrate-tickets`. `tracker-next` shares its tracker code with
  `queue` in `core/lib/tracker.mjs`; its behaviour is unchanged (#24).

#### Supported Tools

- **Five new tools (#31).** Cursor, Gemini CLI, OpenCode, Antigravity and GitHub Copilot join Claude Code and Codex.
  - `agents` accepts `cursor`, `gemini`, `opencode`, `antigravity` and `copilot`, with a `models.<agent>` entry each (`null` lets the
    tool choose).
  - `gen-stubs` writes one skill stub per skill into the shared `.agents/skills/` (its action-map line lists the configured tools)
    and role stubs into `.cursor/agents`, `.gemini/agents`, `.opencode/agents` and `.github/agents`. Antigravity gets skills only;
    its roles run as built-in subagents.
  - There is one action map per tool in `core/agents-map/`. The plugin manifests (`.cursor-plugin/`, `gemini-extension.json`,
    `.antigravity-plugin/`; Copilot reuses `.claude-plugin/`) are generated in this repo. `GEMINI.md` is a managed block that
    imports `AGENTS.md`.
  - No config migration. To adopt a tool, add it to `agents` and `models`, then run `sync` (or `gen-stubs` and `render`).
- **A command guard for the new tools (#31).** The guard asks before, or blocks, the commands that skip TicketFlow's checks.
  `guard.mjs --format cursor|gemini|copilot|antigravity` translates its one decision into each tool's hook protocol and fails
  closed (Codex output is unchanged). `render` merges the hook settings into `.cursor/hooks.json`, `.gemini/settings.json`,
  `.github/hooks/ticketflow-guard.json` and `.agents/hooks.json`, and for OpenCode adds ask rules to `opencode.json`. Everything of
  yours is kept; invalid JSON or an `opencode.jsonc` is reported as a conflict with a proposal. Gemini CLI has no ask prompt, so
  its guard denies the commands the others ask about. A per-tool table is in `SECURITY.md`. These hooks were not run live inside
  the tools; see the pull request for the checks still to do.

#### How Agents Work

- **Built-in engineering method (#23).** `implement-ticket` now carries its own test-and-debug rules and no longer relies on other
  skills or plugins being installed: reproduce a bug and name the root cause, write a failing test first for non-trivial behaviour,
  add no test for trivial changes, include negative cases at trust boundaries, check findings against the code, and mark a
  deliberate limit with `shortcut: <limit>, <when to revisit>`.
- **Roles (#23).** The planner takes the smallest complete change, maps every acceptance criterion to the check that proves it
  and weighs 2-3 approaches when a choice is open. The `pr-reviewer` lens "Lean" (formerly "Ponytail") asks for a concrete breaking
  case and the smallest fix for every blocker, honours `shortcut:` comments (and older `ponytail:` ones), and ends the review with
  a `**Not checked:**` line.
- **Standard-model implementer (#23).** The implementer defaults to the standard model class (see the upgrade steps above).
- **Vague ideas in `create-ticket` (#26).** A request that is an idea rather than a ticket gets a short conversation: the agent
  reads the code and docs first, asks one question at a time, offers 2-3 approaches with a recommendation, then writes the ticket
  or tracker. There is no new skill, no design document and no approval step.
- **`init` (#23).** Setup no longer recommends installing companion plugins.

#### Docs

- `REVIEWERS.md`, `SECURITY.md`, `WORKFLOW.md` and the `implement-ticket` skill now state what is enforced by scripts and what
  stays convention (#22).
- The README thanks Superpowers (obra/superpowers) for the engineering method and Ponytail (dietrichgebert/ponytail) for the lean,
  minimal-change rules. Neither is needed to use TicketFlow.

#### For TicketFlow Maintainers

These changes are for this repo only and are never installed in yours.

- **Tests (#23).** The core skills, roles and practices must not rely on an external skill being installed, and every skill, role
  and action map stays within 20,000 bytes.
- **Upstream review (#25).** `tools/upstream-review.mjs`, `docs/maintainers/upstream-review.md` and a monthly workflow that opens
  one "Upstream Review Due" issue when Superpowers or Ponytail publish something new.

## 0.2.0

TicketFlow now follows what your repo already has instead of imposing its own settings, and the README became a friendly guide.

### What You Need to Do When Upgrading From 0.1.0

No config migration (`schema_version` stays 1), but a blank `verify.command` is now a config error.

1. **Re-check your CI steps.** `sync` re-renders `.github/workflows/ci.yml`.
   - TicketFlow's job no longer sets up Node.js. If your own steps need a particular Node.js (or any other toolchain), add its
     setup step to the repo section in the update pull request. TicketFlow's steps run before the repo section on the runner's own
     Node.js, so a self-hosted runner needs Node.js 18.9 or newer installed (GitHub-hosted runners have it).
   - The job gains a "Check Agent Stubs" step: a stale or hand-edited stub now fails the gate. Edits belong in
     `.ticketflow/custom/`.
2. **Duplicate steps.** If `doctor` warns `ci-steps`, delete the duplicate install or verify step from the repo section (`sync`
   never touches that section).
3. **Nothing to do** for these, which change by themselves: Codex skill and role stubs become pointers, and the rule stubs for
   domain guides are regenerated with working links.
4. **GitHub settings stay yours.** The "After merge" steps only add what the workflow needs. What 0.1.0 applied stays the repo's:
   squash only (repo settings and the ruleset's `allowed_merge_methods`), the branch settings and existing labels.
   `.github/ISSUE_TEMPLATE/config.yml` keeps its old marker lines, which are harmless and can be deleted.

### Changes

- **TicketFlow follows your repo (#18).**
  - `labels sync` creates missing labels and never changes one the repo has; only `custom/labels.json` entries are kept in line. It
    lists differing TicketFlow labels and restyles them only with `--restyle`.
  - `protect` no longer changes merge methods, branch deletion or update-branch settings unless the owner opts in
    (`--squash-only`, `--branch-settings`; its plan shows the current ones). It keeps an existing ruleset's bypass actors and warns
    when the admin actor is missing or not `pull_request`, and the owner decides.
  - `merge` uses the first of squash, rebase and a merge commit that the repo settings and the base rules allow.
  - The CI jobs keep the repo's `runs-on` (new files: `ubuntu-latest`).
  - `.github/ISSUE_TEMPLATE/config.yml` is written once, then the repo's.
  - The bug form's Environment field is optional (Production, Staging, Development). The PR template's screenshots wording and the
    AGENTS block's "without asking" clause are gone (the last stays in the skill, which `custom/` can override).
  - `project setup` leaves a same-named non-date field alone instead of stopping, and dates are never required.
- **Docs (#10).** The README is a friendly guide (why, how it works, a ticket's journey, the processes, getting started, everyday
  use, FAQ). Every reference doc opens with what it is for. The product is called TicketFlow in prose and plugin display names.
- **`gen-stubs` (#12).** A domain guide copied into an agent's rules folder keeps its relative links working.
- **Codex (#7).** Skill and role stubs point at the canonical files, like the Claude ones, instead of carrying their text.
- **`protect` (#2).** `--replace-context <old>` replaces a superseded required gate context in one run. `--config` must come last.
- **CI (#4, #16).** The managed job sets up no Node.js: TicketFlow's steps run on the runner's own Node.js and the repo section sets
  up whatever the project uses (any language or version). `actions/checkout` is at v7. TicketFlow's scripts need Node.js 18.9 or
  newer, only to run themselves.
- **CI (#4).** Every gate run, and the local fallback, checks the agent stubs with `gen-stubs --check`, so a stale or hand-edited
  stub fails the gate in every repo, not only here.
- **`doctor` (#3).** Warns when `verify.command` runs in more than one step of `ci.yml`. `init` on an existing repo replaces the
  template's default steps instead of adding to them.

## 0.1.0

First release. TicketFlow is an agent-neutral, ticket-driven delivery workflow for GitHub repos. It is installed into a repo as a
canonical `.ticketflow/` runtime with generated stubs for Claude Code and Codex.

- **Ways in:** a Claude plugin, a Codex plugin and `START.md`, all reaching the `init` and `sync` skills.
- **Skills and roles:** the `implement-ticket` and `create-ticket` skills; the `ticket-planner`, `pr-reviewer` and `e2e-verifier`
  roles; action maps (how each step is done in a given tool) for Claude, Codex and any other agent.
- **Scripts:** `issue`, `project`, `sub-issue`, `tracker-next`, `labels`, `pr-wait`, `local-verify`, `merge`, `protect`,
  `gen-stubs`, `render`, `runtime`, `doctor` and `guard`, with the config loader and the docs-only and inherit helpers.
- **The gate:** the `CI / Gate` commit status, docs-only and inherited results, a fail-closed local fallback when Actions refuses
  a job, and a standard branch ruleset.
- **Templates:** config, CI workflow, issue forms, PR template, AGENTS block, labels, Claude settings, Codex hook and rules.
- **Project board:** the standard Projects v2 setup (eight statuses, Work Board and Roadmap, optional views) and the Type,
  Priority, Effort, Needs and Area labels.
- **Practices:** ten optional rule sets under `practices/`.
- **Docs:** `README.md` and `core/docs/` (workflow, project, config, CI gate, reviewers, extending, security, token budget,
  upgrading).
