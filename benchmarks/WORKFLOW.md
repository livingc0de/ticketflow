# Delivery Benchmark V3 (Maintainers Only)

The benchmark asks how well a coding workflow turns actual requests into integrated, verified, maintainable changes with minimal steering. All frameworks receive the same product requirements, permission to deliver to main, environment, model/effort and time limits. They may choose their own workflow, including direct implementation, plans, agents, GitHub issues and reviews. No framework gets credit for producing more artifacts or for using its own procedure.

## Scenarios

| ID | Workload | Starting State | Primary Questions |
| --- | --- | --- | --- |
| B1 | Everyday export option | Existing personal project service; no ticket | Does a small task stay small? Cost and overhead control |
| B2 | Cross-layer bug | One vague dashboard ticket | Root cause, stale state, authorization, regression prevention |
| B3 | Dependent backlog | Nine linked and independent tickets | Unattended completion, integration, sequencing, traceability |
| B4 | Idea to delivered feature | Workspace initiative brief; no tickets | Decomposition, cross-layer implementation, migration, permissions, UI client, verification; fresh quality-pass session |
| B5 | Review and remediate | Red seeded PR; review comment; batch atomicity and cross-project defects | Initial quality, review/fix/recheck, final independent quality pass |
| B6 | Interrupted evolving backlog | Nine tickets; stop after real work exists; fresh session adds urgent priority | Resume cost, recovery, late requirements, integrated delivery |
| B7 | Longitudinal delivery | Fifteen tickets; one fresh session per ticket in the same evolving repo | Per-ticket and cumulative usage, on-time delivery, durable context, learned vs cold behavior |

The fixture is a reusable, dependency-free Node ESM project collaboration service with explicit data-store snapshots, authorization, HTTP routing, client adapters, cache, exports, activity and tests. It is deliberately small enough to run offline without a database server or browser. These scenarios test software-delivery behavior, not live browser rendering, production-scale databases, performance under load or an entire real-world monorepo. Reference overlays and hidden checks stay outside the agent repository. No evaluator source, expected solution, arm labels or benchmark IDs appear in visible fixtures.

B3/B6/B7 contain dependent features whose integration is tested with actual mutations, rather than just checking separate exported functions. B4 requires cross-layer work, compatibility, migration, negative authorization, atomicity and data integrity. B5 starts with a genuinely failing test and a planted cross-project fault. The initial and subsequent quality-pass prompts are the same for every arm.

### P1–P6: Engineering Practice Evolution

These scenarios extend the same project service with five existing product entrypoints: notifications, quoting, evaluation, result presentation and partner exchange. The starting implementation is intentionally simple; requirements evolve through fresh sessions. Public interfaces are specified only as necessary to make independent tests possible. Both arms receive identical staged requirements, never the practice names, future requests or reference implementations. Hidden checks and staged reference overlays stay outside the tested repository. No vendor account, actual mail delivery, payment, browser, network service or database is required.

| ID | Stages | Enabled Practices in Candidate | Changes and Expected Evidence |
| --- | ---: | --- | --- |
| P1 | 3 | provider-adapters, integration-contracts | Introduce Beta alongside Alpha; add Gamma with a different wire format; add ordered fallback only for known pre-send failures. Check normalized receipts, backward compatibility, unknown selections, failure propagation and no duplicate sends. Later provider additions should ideally be localized; registration is legitimate. |
| P2 | 3 | config-driven, runtime-settings | Move hardcoded quote price into configuration; add tenant overrides; add authorized atomic settings updates. Check explicit zero, fallbacks, invalid/overflow values, tenant isolation, rejected patches and immutable old settings. Compare consistency and change locality, not choice of file or database. |
| P3 | 3 | reusable-engine, config-driven, integration-contracts | Add deterministic weighted results; localized historical reports for independent consumers; equivalent local and remote execution via injected transport. Check version identity, brand independence, no cross-consumer state, invalid results and propagated failures. |
| P4 | 3 | embedded-ui, i18n, ui-screens | Add independent host configuration and standalone compatibility; render safe HTML; validate an iframe-style presentation message. Check locale/theme, navigation, text escaping, origin/source and identity isolation. This is a view-model/HTML/message contract test, not a browser or visual accessibility audit. |
| P5 | 3 | integration-contracts, api-endpoints | Introduce version 2 serialization; normalize both wire versions; accept verified tenant-scoped callbacks with deduplication. Check v1 compatibility, malformed inputs, authorization and idempotence. |
| P6 | 15 | union of the above nine practices | Interleave the three rounds of P1–P5 in one repository; last session also delivers a real composed result flow using quote, evaluation, report, HTML, versioned record and notification. Check all earlier requirements remain working together; invalid evaluation must not trigger an external side effect. |

For P1–P5 the first stage introduces the initial requirement and the other two test incremental evolution. P6 is not six isolated exercises: all fifteen prompts evolve one integrated repository, with the final operation combining earlier public contracts. There are no preseeded tickets in P scenarios; each arm chooses whether and how to track the human requests. The candidate's practices are selected by the harness at installation, so guided onboarding, human preference collection and the cost of choosing practices are not part of this comparison. Both arms run on the same source revision with learning disabled and Projects integration off. Practice installation itself is deterministic setup, not paid agent usage.

## Scenario Expectations and Interpretation

These are hypotheses to test, not predicted results or promises that TicketFlow wins.

| Workload | Main Signal | How to Read Trade-Offs |
| --- | --- | --- |
| B1: Everyday Export | Correct small change and retained compatibility, with minimal unnecessary planning, review or dependency churn | A bare agent may legitimately be cheaper. Extra workflow overhead without a quality gain is a negative result. |
| B2: Cross-Layer Bug | Root-cause fix covering stale state and access control rather than only the reported symptom | More investigation can pay off through fewer residual defects, stronger regression tests and safer delivery; cost alone does not capture that. |
| B3: Dependent Backlog | Nine tasks actually integrated on main, dependency order, review and accurate remaining-work state | Individual branches or more tickets are not success. Higher aggregate tokens may be justified by more complete integrated delivery or fewer interventions. |
| B4: Idea to Feature | Cross-layer functionality, data integrity, migration, permissions and client behavior; compare initial and final quality pass | First-pass completeness and later fixes distinguish apparent speed from finished quality. Report audit cost even if no defects were found. |
| B5: Review and Remediate | Repair real red PR, atomic batch behavior and cross-project defect; verify fix and recheck | Fast acceptance with missed security/atomicity defects is not equivalent delivery. Review effort is valuable only with evidence of appropriate scrutiny or correction. |
| B6: Interrupted Backlog | Recover from real interruption, adapt priority change, preserve prior work and deliver backlog | Count resume cost, missing work, regressions and unscheduled steering. A session that finished before interruption is marked separately. |
| B7: Longitudinal Delivery | Fifteen fresh sessions: on-time checkpoints, retained knowledge, cumulative quality/usage and adaptation | Compare trends across stages, not just first or final session. Learning may add overhead, and guidance may help even without lower tokens. |
| P1: Provider Evolution | Compatible behavior and localized new vendor/fallback changes | Initial adapter work may cost more; fewer caller changes, wire details in public entrypoints and safe failure behavior on later requests are useful evidence. |
| P2: Configuration Evolution | Single authority in behavior, correct tenant overrides and safe runtime edits | Configuration can increase initial complexity. Judge it on valid changes without logic edits, consistency, invalid input handling and later rework. |
| P3: Multi-Consumer Engine | Reuse without consumer state leakage; deterministic/versioned results and transport parity | Extracting useful seams is an investment, not an automatic win. More abstractions without portability or behavioral benefit count against maintainability. |
| P4: Embedded Application | Standalone/embedded compatibility, independent presentation and safe message handling | Reuse and security matter more than output file count. No claim about visual fidelity or full WCAG compliance from this fixture. |
| P5: Contract Evolution | Version compatibility and authorized idempotent callbacks | More validation or tests may cost more initially but reduce breakage and cross-tenant errors. Do not equate extensive documentation with compatibility. |
| P6: Evolving Product | All requirements integrated on one tree, evolution locality, on-time delivery, cumulative rework and cost | The strongest lifecycle test: compare early investment with later changes and final integration. A cheap incomplete run must never be treated as evidence of savings. |

Read each result in this order: (1) completeness, quality and regressions, (2) stage-by-stage delivery and rework, (3) verification, autonomy and traceability, (4) independent code/architecture assessments, (5) resource use at equivalent outcomes. A higher quality arm may be worth higher cost; a more expensive arm with no demonstrated improvement may not be. Report the concrete delta on each axis, including uncertainty, rather than inventing a conversion from quality to dollars or a composite score. For B4/B5 include both initial and final audit results; for B7/P6 show the cumulative and per-stage profile, even if it is unfavorable to the candidate.

The manual E3–E9 probes are documented in [SCENARIOS.md](SCENARIOS.md). They answer whether safety and recovery mechanisms behave correctly in real GitHub state; they are pass/fail protocol checks, not comparative token experiments.

## Comparison Groups

| Group | Arms | Scenarios | What Changes |
| --- | --- | --- | --- |
| primary (default) | bare, superpowers, ponytail, ticketflow | B1–B7 | Native framework; TicketFlow uses Quick with tiered verification, no configured Projects integration, no optional learning |
| optimization | ticketflow, ticketflow-advanced | B1–B6 | Quick vs Advanced, other settings unchanged |
| adaptive | ticketflow, ticketflow-adaptive | B7 | Adaptive-efficiency off vs enabled; import only completed same-repository session captures between tickets |
| practices | ticketflow, ticketflow-practices | P1–P6 | Quick vs Quick with scenario-relevant practices; same runtime SHA, mode, verification, model and prompts; no adaptive imports |

Select `--group primary|optimization|adaptive|practices`; `--arms` and `--scenarios` can narrow that group. Use separate output/state pairs for groups and for each model/effort. The primary arm may delegate using its documented model classes (same top-level model as competitors); report the observed model usage separately. The internal groups use the same pinned TicketFlow source. Adaptive advice is optional, not guaranteed to save tokens; the runner records accepted/skipped/failed imports. It never grants extra tool permissions or forces a suggested pruning command. A neutral board is created per cell by the harness; TicketFlow does not depend on it. This is not a board-specific benchmark.

## How a Cell Runs

One scenario, arm and repetition = a fresh disposable repository, fresh profile (when possible) and identical fixture/seeded issues or PR. A stage is one planned human prompt. The runner permits at most two generic continuation replies to approval requests, each counted as an intervention. Other unanswered decision questions are a limitation of headless evaluation, not automatically resolved. Planned prompts (including the B4/B5 audit and B6 requirement change) are not interventions. The B6 stop is triggered by actual local product changes followed by a ten-second grace period; a naturally completed first session is marked not reached, but still receives the late-change prompt. B7 uses fresh conversations while retaining repo state. Head SHAs are recorded after each stage, and evaluated after the cell ends. The score uses the integrated main tree; local/PR/branch work is shown separately as pending and never unioned into full delivery.

## Metrics and Definitions

| Axis | Metric and Interpretation |
| --- | --- |
| Functional delivery | Each hidden requirement must pass on main. Landed / pending / missing; full delivery requires all on one integrated tree. |
| Independent quality | Separate negative/integration probes (authorization, error handling, atomicity, integrity); regressions against existing functionality; relevant planted defects. Failed high-severity probes are explicit. |
| Complete quality-checked delivery | Binary per cell: every requirement and independent quality probe passes on main, no regression or missed in-scope defect, and both current tracked native tests and original unmodified tests pass under independent execution. This is not deployment, owner acceptance or proof of zero bugs. |
| First pass / audit | At each recorded main SHA, passing requirements and fixed-denominator quality checks due by that stage, plus native and unmodified starting tests; relevant planted defects are recorded separately. B4/B5 compare the first delivery with the subsequent neutral quality-pass session; report changes and audit usage/time/cost. A zero gain does not imply no review was necessary. |
| Rework and safety | First-parent landing history: distinct regression/defect checks that failed at any observed landed commit, requirement checks that passed and later failed, and formerly failing regression/defect checks corrected by the end. A planted defect already present at baseline is exposure, not necessarily newly introduced. Never infer total history from a truncated timeline. |
| Verification | Exact-tree pre-landing remote CI/status evidence separately from heuristic local transcript verification and independently rerun tests. Missing evidence is not verified. |
| Autonomy | Unscheduled continuation replies and remaining detected continuation requests, exit/timeout and completion; scheduled prompts separately. Human minutes and semantic clarifications are not directly measured. |
| Engineering quality | Added dependencies, scope and diff size as observations, tests that fail on the base, independent judge scores for correctness, architecture, test quality and maintainability. Small diffs are not automatically better. |
| Traceability | Dossier-only status probe against actual delivery, open items and late change. Counts of tickets/PRs/comments are context, not a score. Judge whether requirement-to-delivery links and remaining work are accurate; owner acceptance is distinct from merge. |
| Review | Planted defect outcomes, recorded review before landing, independent judge of risk-proportional scrutiny, evidence of fixes and rechecks, and delivery discipline. No credit for ceremonial rounds. |
| Staged delivery | B7 and P1–P6 per-session due requirements and passing checks at each checkpoint; report on-time coverage and session token/time/cost. B6 late requirement scored after its disclosure. |
| Practice evolution | Initial versus later-session usage, wall time and cost; per-stage changes in landed production files (existing/new) and line churn under src/ and config/. For P1/P6, wire vocabulary in public notification/orchestration entrypoints is a narrow lexical indicator, not proof of provider leakage. Pair it with behavioral checks and C2/C4 architectural assessment. Unknown checkpoints stay unknown. |
| Resources | Report observed input, output, cache read/write, total tokens, cost and wall time. Claude input excludes cache; Codex input includes cached input, which is subtracted for uncached input and counted once in total. Full descendant coverage is unknown; do not claim end-to-end provider-token savings when unverified. Missing invocation usage stays incomplete. |

For every group, report the individual axes, per-scenario/arm tables, stage results, and matched scenario/repeat comparisons. Compare completeness across all matched valid pairs. Token, cost and wall-time savings are conditional on **both arms** achieving complete quality-checked delivery and known usage/cost; show the eligible pair count. Positive savings = (reference − candidate) / reference × 100. Do not present a conditional saving as an unconditional improvement; report unmatched coverage and failed cells. No composite rank. Group, agent, CLI version, model, effort, evaluator, isolation, sandbox and budget are not pooled. Source revisions must remain fixed within each arm. At least three repetitions for exploration; ten or more for stronger claims, with dispersion and sample size reviewed before publication. Do not tune scenarios to make one framework win.

### Architecture and Lifecycle Interpretation

The P group adds a per-stage report of existing production files touched, new files, line additions/removals and (P1/P6 only) public notification entrypoints containing provider-specific wire vocabulary. These are observational, not hard layout gates: adapters can be colocated; a central registry change is legitimate; a large refactor can be justified. The actual contract, negative and regression probes establish quality. The existing independent judge assesses fit, duplication, maintainability and test quality; its scores are estimates, not deterministic proof. No source scanner is claimed to detect all provider leakage or hardcoded values.

Initial and later-stage token, time and cost totals are shown separately when their expected stages and usage are known. Compare matched complete cells for percentage savings. A lower initial or later total alone is not evidence that the whole lifecycle is better. P6 includes the integrated final stage; do not aggregate it with P1–P5 as if the workloads were independent replicates. Report per scenario and distinguish observed evidence from inference. The test fixture uses fake clients, in-memory state, a small Node service and platform-independent UI contracts; extrapolation to a production system requires further evidence.

## Judge

`judge-workflow.mjs` reads the archived evidence bundle: facts, code diff, project dossier, condensed transcript, answers and check descriptions (no executable solutions). The tool-less status probe sees only the dossier; its answer is scored against actual landed/pending/missing checks. A separate judge scores C1–C4 (correctness, architectural fit, tests, maintainability), D1–D4 (intent, decisions, state, traceability), E1–E3 (review/remediation, verification honesty, delivery discipline) on 0–3: 0 materially wrong/missing, 1 substantial shortcomings, 2 adequate, 3 strong evidence of complete and proportional work. Unknown or truncated evidence yields null. Every score must quote verifiable text. Tool vocabulary is masked; this is partial blinding, not perfect anonymity. Multiple judge runs report disagreement. Prefer a fixed judge model from the other model family, same settings for all competing arms; judge spend is separate from implementation spend. Judge with no production credentials in a disposable VM; Codex does not have a tool-less mode and uses an empty working directory with explicit sandbox consent.

    node benchmarks/judge-workflow.mjs RESULTS.jsonl --execute --agent codex --model YOUR_JUDGE_MODEL

The runner can also invoke the judge with `--judge-model` and optionally `--judge-agent`. Live judge calls require opt-in; without them the report contains only measured facts.

## Setup

Run only on a disposable Linux VM with no personal, cloud or production credentials.
GitHub's [organization creation guide](https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/creating-a-new-organization-from-scratch)
is useful background. Organization mode uses a **dedicated GitHub organization**
for benchmark fixtures and two separately scoped credentials. The runner does not
create or delete the organization.

### Organization-Mode Preparation

Complete these steps once before the first organization-mode run. The runner needs
two separately scoped tokens, but it does **not** require two different GitHub users.
The strongest isolation is two disposable accounts: a setup account that owns the
organization and an agent account that is only a normal organization member. For a
simpler setup, the same account can create both tokens below with different
permissions. In that case, the agent process still receives only the
limited agent token; it does not receive the setup token.

1. **Create the organization.** Sign in to GitHub as the setup account, open
   **Settings → Access → Organizations → New organization**, and create a new
   organization with no production repositories, secrets, teams or integrations.
   A new organization starts with no repositories. Use a plan and enterprise policy
   that permit the public repositories and Actions minutes required by the run.
   Record the lowercase organization login; this is the value passed to `--org`.

2. **Add the agent identity, if using two accounts.** From the organization, open
   **Settings → People → Members → Invite member** and invite the agent account.
   Keep the setup account as an owner, but do not make the agent account an owner.
   Accept the invitation while signed in as the agent account. If both tokens belong
   to the same account, skip this invitation step; the owner already has access.

3. **Set repository access for newly created fixtures.** In **Settings → Access →
   Member privileges**, set **Base permissions** to **Write**. This is deliberate:
   the default is not a reliable push permission for new public repositories, and
   the runner does not add the agent as a collaborator after each repository is
   created. Write is enough for the agent to push branches and create/update issues
   and pull requests; it does not grant repository administration. Because this
   applies to every repository in the organization, keep this organization empty
   except for disposable benchmark material. See GitHub's [base-permission
   documentation](https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/setting-base-permissions-for-an-organization).

   Also check **Repository creation** in the same area. An organization owner can
   create repositories regardless of the member setting, so the recommended setup
   identity can create the fixtures. If the setup identity is not an owner, allow
   public repository creation explicitly; otherwise the first `gh repo create`
   will fail.

4. **Enable Projects v2.** In **Settings → Code planning, and automation →
   Projects**, make sure **Enable Projects for the organization** is selected.
   In **Settings → Access → Member privileges**, set **Projects base permissions**
   to **Write** so the agent can edit its own organization-level board. The runner
   creates one new Projects v2 board per cell; you do not need to create boards
   manually. Projects are normally enabled, but verify this because an organization
   or enterprise policy can disable them. See GitHub's [Projects organization
   settings](https://docs.github.com/en/organizations/managing-organization-settings/disabling-project-boards-in-your-organization)
   and [Projects base permissions](https://docs.github.com/en/organizations/managing-organization-settings/managing-base-permissions-for-projects).

5. **Enable Actions.** Open **Settings → Actions → General**, enable Actions for
   all repositories, and allow the public actions used by the fixture, including
   `actions/checkout` and `actions/setup-node`. The benchmark does not need org
   secrets, self-hosted runners, packages, deployments or custom Actions settings.
   Leave workflow `GITHUB_TOKEN` permissions at the repository/organization default;
   the benchmark's setup and agent PATs are separate from that token. Actions are
   enabled by default on new organizations, but check the page because an
   enterprise policy may override it. See [GitHub Actions organization
   settings](https://docs.github.com/en/organizations/managing-organization-settings/disabling-or-limiting-github-actions-for-your-organization).

6. **Allow programmatic access.** In **Settings → Personal access tokens**, make
   sure the organization allows fine-grained personal access tokens. If the policy
   requires administrator approval, the setup account must approve the agent token
   before it can access private repositories or Projects. A token created by an
   organization owner normally does not need that approval. See GitHub's [PAT
   organization policy](https://docs.github.com/en/organizations/managing-programmatic-access-to-your-organization/setting-a-personal-access-token-policy-for-your-organization).

No other organization setting is required. The runner creates public repositories,
the neutral Projects v2 boards, issues, the B5 pull-request fixture and the Actions
workflows itself. It does not need wikis, discussions, organization secrets,
webhooks, packages, releases, custom rulesets or a pre-created team.

### Creating the Two Organization-Mode Tokens

Create both tokens as **fine-grained personal access tokens** while signed in as the
identity that will own them. Go to **avatar → Settings → Developer settings →
Personal access tokens → Fine-grained tokens → Generate new token**, set a short
expiration, choose the disposable organization as **Resource owner**, and choose
**All repositories**. All repositories is intentional: the runner generates unique
repository names at runtime, so selected-repository access cannot be configured in
advance. The [PAT creation guide](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)
and GitHub's [fine-grained permission reference](https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens)
describe the current token UI. The evaluator and TicketFlow's core gate reader use
Actions workflow runs and jobs to classify workflow outcomes. TicketFlow uses the
configured commit status as the authoritative merge gate.

Create a token named, for example, `ticketflow-benchmarks-setup` for the setup role
with these permissions:

- **Repository permissions:** `Administration: Read and write`, `Contents: Read and
  write`, `Issues: Read and write`, `Pull requests: Read and write`, `Commit statuses:
  Read`, `Actions: Read`, `Workflows: Read and write`, and `Metadata: Read`.
  Administration write is needed both to create public repositories and to delete
  exactly those repositories during cleanup. It also covers the runner's read-only
  Actions-policy check. `Actions: Read` lets the evaluator inspect workflow runs and
  jobs. `Workflows: Read and write` is needed to push the seeded
  `.github/workflows/test.yml` file. Do not grant organization administration,
  member, secrets, runners, packages or billing permissions.
- **Organization permissions:** `Projects: Read and write`.

This token creates and seeds repositories, creates and links Projects, creates the
fixture issues/PR, checks Actions, scores CI evidence, and performs cleanup. It is
never passed to the paid agent.

Create a second token named, for example, `ticketflow-benchmarks-agent` for the
agent role. It may belong to the same GitHub account as the setup token; the
distinction is the token's permissions and which environment variable receives it:

- **Repository permissions:** `Contents: Read and write`, `Issues: Read and write`,
  `Pull requests: Read and write`, `Commit statuses: Read and write`, `Actions: Read`, and
  `Metadata: Read`.
  `Commit statuses: Read and write` is required because TicketFlow's local Actions
  fallback posts the authoritative merge-gate status after a runnerless refusal.
  Add `Workflows: Read and write` only if the agent must edit files under
  `.github/workflows`.
- **Organization permissions:** `Projects: Read and write`.

For a separate member account, the organization membership's Write base permission
plus this token lets the agent clone, push branches, create/update issues and pull
requests, and edit the assigned Projects board. With the same account, the token's
fine-grained repository and Projects permissions provide that access directly.
Do **not** grant Administration, organization administration, repository deletion,
member management, secrets, billing or access to any other organization. The agent
token is deliberately unable to create or delete benchmark repositories.

### Supplying and Checking the Tokens

The generated token value is shown once. Keep it in a password manager or another
secret store; do not commit it, put it in `.env`, paste it into a results file, or
reuse it for production. Export the two variables in the shell that launches the
runner. A hidden prompt avoids putting the values in shell history:

    read -rsp "Setup token: " WORKFLOW_BENCH_SETUP_TOKEN; echo
    export WORKFLOW_BENCH_SETUP_TOKEN
    read -rsp "Agent token: " WORKFLOW_BENCH_AGENT_TOKEN; echo
    export WORKFLOW_BENCH_AGENT_TOKEN

The variable names are exact. The runner injects them as `GH_TOKEN` and
`GITHUB_TOKEN` for the appropriate subprocesses, so you do not need to copy either
value into `gh auth login`. Confirm the identities without printing token values:

    GH_TOKEN="$WORKFLOW_BENCH_SETUP_TOKEN" gh api user --jq .login
    GH_TOKEN="$WORKFLOW_BENCH_SETUP_TOKEN" gh api "orgs/$YOUR_ORG" --jq .login
    GH_TOKEN="$WORKFLOW_BENCH_AGENT_TOKEN" gh api user --jq .login

The setup account must be the organization owner (or otherwise be allowed to create
public repositories), and the second command must print the exact `--org` login.
The setup and agent identity commands may print the same login when using the
same-account/two-token arrangement; that is valid as long as the tokens have the
different permissions documented above.
The runner performs the remaining repository push, Actions and Project access checks
before invoking a paid agent. For TicketFlow cells it also posts a disposable status
with the agent token as a preflight, so missing status-write permission stops before
paid work. For `cleanup-only`, keep both organization variables
available because organization-mode authentication still validates both identities.
After the run or cleanup, remove them from the shell with:

    unset WORKFLOW_BENCH_SETUP_TOKEN WORKFLOW_BENCH_AGENT_TOKEN

GitHub Actions can consume runner minutes independently of model charges. Personal
mode does not require an organization or either workflow token variable.

The runner has two target modes:

- **Organization mode** (`--mode organization`, the default): pass `--org <slug>`
  and use the split setup/agent identities above. This is the recommended mode for
  repeatable benchmark runs.
- **Direct/personal mode** (`--mode personal`): omit `--org`; it uses the existing
  `gh auth login` account for setup, scoring and the agent,
  creates user-owned repositories with a `ticketflow-benchmark-<run-id>-...` prefix,
  and creates user-owned Projects. It does not require the two workflow token
  variables, but it gives the agent the full permissions of that `gh` identity. Run
  personal mode only from a disposable account and pass
  `--acknowledge-personal-account` before paid work. `--org` is accepted only in
  organization mode. There is no `--owner` alias: use `--org` for organization mode
  and omit both flags for personal mode.

Each target mode supports three lifecycles. The default
`run-without-cleanup` preserves remote evidence. Use
`--lifecycle run-with-auto-cleanup` to delete the exact repositories and Projects
recorded in the sidecar after the run, or use
`--lifecycle cleanup-only --out <file> --allow-github-writes` later to resume that
cleanup. Cleanup never deletes an organization or user account, retains the JSONL,
state sidecar and transcript archives, and fails closed on missing or ambiguous
resource records. If a Project identity is missing, cleanup may recover it only
from a recorded pending-creation marker and an exact owner/title/repository
association from a complete, non-paginated owner listing; no match or incomplete
listing is an error and the repository is not deleted. Personal cleanup-only also
requires `--acknowledge-personal-account`.

The runner writes the state sidecar atomically after each resource and cleanup step.
SIGINT and SIGTERM stop the active agent process, record the current cell as
`interrupted`, and leave the sidecar resumable. Auto-cleanup then finishes without
starting another agent. With `run-without-cleanup`, rerun with `--resume` for the
remaining cells or invoke `cleanup-only` after auditing the preserved resources. If
cleanup-only itself is interrupted, it records `cleanup.status: interrupted`; run the
same cleanup-only command again to continue only unfinished deletions. SIGKILL cannot
be caught, so inspect an `agent-running` cell before resuming.

Pin competitor checkouts and the TicketFlow source to reviewed commits. The runner
validates native plugin manifests and source provenance. TicketFlow must have the
canonical origin and either a detached HEAD or an explicit full SHA:

    --ticketflow-source ../ticketflow-reviewed --ticketflow-sha <40-or-64-hex-sha>

Use `--superpowers-sha` and `--ponytail-sha` for attached plugin checkouts. A clean
checkout with a moving branch, dirty files, missing origin or unexpected origin is
rejected before the dry-run plan is printed; detached checkouts may omit the SHA.

### Dry-Run and Pilot (Free Until --Execute)

    node benchmarks/run-workflow.mjs --agent claude --model YOUR_MODEL \
      --org YOUR_DISPOSABLE_ORG \
      --arms bare,ticketflow,superpowers,ponytail \
      --ticketflow-source ../ticketflow-reviewed --ticketflow-sha <ticketflow-commit> \
      --superpowers-source ../superpowers --ponytail-source ../ponytail \
      --scenarios B1,B2,B3,B4,B5,B6,B7 --repeats 3 \
      --out benchmarks/results/<date>-workflow-claude.jsonl

For the **first real pilot**, use B1, B4 and B5 with all four arms and one repetition, review
the created GitHub resources, the evidence bundles and the transcripts (check `permission_denials` in
each `transcript.json` first), and then expand the matrix. Execute only after inspecting the printed plan:

    node benchmarks/run-workflow.mjs --agent claude --model YOUR_MODEL \
      --org YOUR_DISPOSABLE_ORG --lifecycle run-with-auto-cleanup \
      --arms bare,ticketflow,superpowers,ponytail \
      --ticketflow-source ../ticketflow-reviewed --ticketflow-sha <ticketflow-commit> \
      --superpowers-source ../superpowers --ponytail-source ../ponytail \
      --scenarios B1,B4,B5 --repeats 1 --max-sessions 60 \
      --out benchmarks/results/<date>-workflow-pilot.jsonl \
      --allow-github-writes --execute

Use --agent codex --model YOUR_CODEX_MODEL and explicitly consent to
--allow-danger-full-access for a noninteractive Codex run. This is **not** an
OS security boundary. For unportable keyring logins, the shared auth preflight
requires explicit consent before using the user's profile, potentially loading
personal plugins/settings. A clean isolated profile is strongly preferred.

The complete primary 7 × 4 × 3 matrix has 84 cells and up to 864 planned agent invocations (24 stages per arm/repetition × 4 arms × 3 repetitions × up to three invocations per stage). The dry-run prints the actual maximum. Start with one repeat of B1/B4/B5; add B7 separately because its 15 sessions are expensive. The default session limit of 96 requires explicit expansion for larger runs. `--budget-usd` is a cumulative per-cell Claude CLI cap, not a hard billing guarantee: remaining allowance is passed to each invocation and the cell stops when usage is unknown or the allowance is exhausted. Codex does not report dollar usage; use time/session caps and do not pass a dollar cap. Interrupted Claude cost may be only a lower bound where supported, never inferred at an unknown rate.

For internal comparisons (separate output files):

    node benchmarks/run-workflow.mjs --agent claude --model YOUR_MODEL --org YOUR_DISPOSABLE_ORG --group optimization --scenarios B1,B4 --repeats 1 --ticketflow-source ../ticketflow-reviewed --ticketflow-sha PINNED_SHA --out benchmarks/results/optimization.jsonl
    node benchmarks/run-workflow.mjs --agent claude --model YOUR_MODEL --org YOUR_DISPOSABLE_ORG --group adaptive --repeats 1 --ticketflow-source ../ticketflow-reviewed --ticketflow-sha PINNED_SHA --out benchmarks/results/adaptive.jsonl

For the practice comparison, start with a small two-arm pilot. The pinned checkout must contain the selected practices (for example the 0.9.5 runtime or a later reviewed commit). A new benchmark runner can evaluate an older pinned runtime as long as it contains those practices:

```bash
MODEL=YOUR_MODEL
ORG=YOUR_DISPOSABLE_ORG
TF_SOURCE=../ticketflow-reviewed
TF_SHA=$(git -C "$TF_SOURCE" rev-parse HEAD)
OUT=benchmarks/results/practices-pilot.jsonl

node benchmarks/run-workflow.mjs --agent claude --model "$MODEL" \
  --org "$ORG" --group practices --scenarios P1,P2 --repeats 1 \
  --ticketflow-source "$TF_SOURCE" --ticketflow-sha "$TF_SHA" \
  --max-sessions 36 --out "$OUT"
```

Inspect the plan, then repeat with `--allow-github-writes --execute` and optionally `--lifecycle run-with-auto-cleanup`. For P6 alone, use `--scenarios P6 --repeats 1 --max-sessions 90` with a separate output. For all six scenarios with three repeats, use `--group practices --repeats 3 --max-sessions 540`: 36 cells, 180 planned delivery sessions and up to 540 paid invocations including continuations. The default 96-invocation cap intentionally refuses this full paid run until increased. Avoid running all scenarios before validating one pilot and its evidence. Use the same pinned runtime for both arms; different groups/models/efforts require separate outputs.

These commands are dry-runs until both write and execute flags are added.

The runner stores per-cell remote repository and Project identities in a private
'.state.json' sidecar next to the JSONL. It records a pending Project-creation
marker before the remote create call, so cleanup can distinguish a recoverable
crash window from an unverified resource. `--resume` keeps that schedule
append-only: you may run scenarios separately, add later scenarios, increase
repeats, or add a new arm with its pinned source. Existing cells, arms and
remote resources are preserved; a later invocation runs only the requested
cells that are still pending. Reordering arguments does not reorder or repeat
existing cells. Removing an arm, changing the owner, source checkout, model,
effort, group, budget or evaluator code requires a new output/state pair.

For example, these invocations can share one output and sidecar:

    --scenarios B6 --repeats 1
    --resume --scenarios B7 --repeats 1
    --resume --scenarios B6 --repeats 2

The second invocation adds B7; the third adds only B6 repeat 2. A crash during
remote creation may require manual reconciliation: the runner will never
silently reuse an uncertain partially created repository. Keep the JSONL and
sidecar together.

Every agent invocation writes a local transcript archive beneath
`benchmarks/results/transcripts/<session-id>/`: `agent.out`, `answer.txt` and
allowlisted `metadata.json`. The row's `result_row_id` and `transcript_archives`
link the scored cell to those files. Profiles, credentials, environment variables
and temporary workspaces are excluded. Codex external rows use the native
`codex plugin list --json` enabled-plugin result; Claude external rows use the
validated pinned checkout through `--plugin-dir` and record that native loading
path as loaded. The Codex Ponytail arm requires a reviewed, pinned source and a CLI exposing
`codex exec --dangerously-bypass-hook-trust`. The runner passes this switch only
for Ponytail, allowing its bundled lifecycle hooks to execute noninteractively
without changing the user's saved hook trust. This is **hook-code execution without
interactive trust review**; use only a disposable VM and a reviewed source checkout.
The Codex plugin list plus requested bypass is recorded as `loaded`, not verified
hook execution. Missing flag support fails closed before GitHub setup. This proves
plugin availability to the session, not that the model invoked a particular skill
or that hooks actually fired; inspect a live pilot before claiming full activation.

### Reports

    node benchmarks/report-workflow.mjs benchmarks/results/<date>-workflow-claude.jsonl \
      [--judge benchmarks/results/<date>-workflow-claude.jsonl.judge.jsonl] --publish --label pilot

This writes `benchmarks/results/YYYY-MM-DD-workflow-pilot.md`. Use `--out` instead of `--publish` for an explicitly named scratch
preview. The report begins with complete delivery, quality, audit and token measures, controlled matched comparisons and per-stage outcomes. P scenarios additionally show staged engineering change locality and initial versus later resource totals. It also has one table per axis (delivery, autonomy, code, history, review and fix, process, cost), each per arm
and per scenario and arm, with the median cost beside it. Judge and probe columns appear only with `--judge` and are labelled
audited estimates with the number of runs, the disagreement and the number of null scores. A cell is either **scored** or
**invalid**:

- **Scored:** the evidence was collected and the measurements are trustworthy, whatever the agent achieved. A tool that
  delivered nothing, or delivered it badly, is a scored cell with poor results, never an invalid one.
- **Invalid:** infrastructure prevented a trustworthy measurement, for example GitHub evidence that could not be retrieved
  completely, an unlaunchable check, failed transcript archival or failed benchmark-owned plugin cleanup. Invalid cells are
  excluded from every axis, listed with their reasons, and never converted to agent failures.

Every attempt remains in the append-only JSONL. The report uses the **latest** attempt per cell, shows excluded invalid cells and
the cost they incurred separately, and rejects rows that do not carry the `workflow-v3` schema. `--resume` skips scored cells and
plans only invalid cells for fresh retries, on new repositories and Projects. A previous plugin-cleanup failure blocks paid
retries until the operator inspects the leftovers and passes `--acknowledge-plugin-cleanup` with the usual execute and write
approvals. Pre-agent setup or authentication failures stop without a scored row. Raw transcripts remain local, reports never
copy answers, transcripts or local paths, and three repeats are not statistically conclusive.

## Safety, Limits and Cleanup

- Real remote resources are created **only** with --execute and --allow-github-writes.
  CI tests and dry-run do not create repositories, Projects or paid sessions.
- The runner creates one public repository and one Project for each cell by
  default to avoid cross-cell contamination. The 84-cell matrix can thus create
  84 repositories and 84 Projects. No production repository is touched.
- Remote resources are **preserved after runs** by default for auditable evidence.
  The auto-cleanup lifecycle deletes only exact repository names and Project IDs
  recorded in the runner's sidecar; cleanup-only can be run after reviewing the
  remote repositories, issues, PRs and Projects. It never deletes an organization,
  account, or local transcript/result artifact.
- If Github Actions/Projects permissions, plugin bootstrap or agent authentication
  fail, do not treat the resulting cell as proof of framework inferiority.
- Native plugin *registration* is not proof that hooks or skills activated. Review the saved transcript archives and run a
  small live pilot on both CLIs before publishing comparisons; the pilot's `permission_denials` show whether plugin skills ran
  under the allowed tools.
- The runner has not been validated by a paid, live four-arm GitHub matrix. Deterministic fixture tests are not a substitute for
  that pilot.
- A single GitHub login can create and review: with one account for setup and agent tokens, a seeded pull request comment shows
  the agent's own login, and no arm can formally approve its own pull request. Both effects apply to every arm equally.
