# Workflow

This is the heart of TicketFlow: how a piece of work travels from an idea to merged code, and why each step exists. Agents follow
the same rules step by step through the `implement-ticket`, `create-ticket` and `engineering-method` skills; this page explains them for people, in one
place. For what the board statuses and labels mean, see [PROJECT.md](PROJECT.md).

**The short version:** when TicketFlow is enabled, a change that ships normally starts as a ticket, is planned in proportion to its risk tier, is built on its own branch,
proves itself with a green gate, gets the review its tier needs (a script-checked self-check for small, low-risk changes), merges only through a script that checks all of that, and comes back
to you as In Review with a summary. You decide when it is Done.
When enabled, asking an agent to fix a bug or build something starts (or finds) a ticket unless you explicitly request otherwise. Work that ships nothing (an investigation, a review, an audit, a local experiment) gets the same engineering
method without the ticket ceremony: [Without a ticket](#without-a-ticket).

## Lifecycle

ticket, plan, implement, verify, review, merge, handoff.

1. **Ticket.** One issue is one shippable unit that one pull request can complete; anything bigger is a `Type: Initiative` tracker
   with children. Type and priority are useful labels; work effort, model class, AI effort and environment are optional metadata; tier and planning are decided when work starts.
2. **Claim.** One call, `ticket.mjs claim`: assign, set the status to In Progress, post a claim comment with the tier, the assumptions and one `Planning:` line (a `normal` change without a planner trigger carries its 3-8 line inline plan there).
   Work happens in a git worktree on a `<type>/issue-<N>-<slug>` branch from the up-to-date default branch.
3. **Plan** (below), **implement** in one context with one conventional commit per task, `verify`, open the pull request.
4. **Review** (below), then **merge** only through `merge`, which checks every gate on the exact head, then merges with a method the
   repo allows (squash first; `protect --squash-only` makes it the only one, on the owner's choice).
5. **Handoff.** One call, `ticket.mjs handoff`: status In Review, the issue stays open, and a concise summary comment records evidence and useful Run details. Done only when the owner asks.

Pull requests and commits say `Ticket #N` or `Refs #N`, never a closing keyword (Closes, Fixes, Resolves): nothing may close or
move the issue on merge.

## Modes

`mode` in `.ticketflow/config.json` is `advanced` (the flow on this page; the default when the key is missing), `quick` or `off`. Switch it by editing the file or by asking the agent
("switch ticketflow off"), which runs `node .ticketflow/scripts/mode.mjs set <mode>`: it previews the managed render and stub changes, then applies them together with the config; on failure it restores the prior files. Commit the result and merge it like any pull request; CI and
`local-verify` read the default branch's config, so the mode takes effect there when it merges.

- For explicitly requested ticketless PRs, `ticketless_policy: risk-based` permits Normal-tier review and routing with complete metadata and all existing safety floors. Ticketless PRs run full verification, not the quick subset. Default ticket creation behavior is unchanged.
- **Off means off.** No automatic tickets, TicketFlow worktrees, project updates, mandatory review, merge script, or practice instructions. Explicit standalone planning, debugging, architecture and review techniques may still be requested; they never start a ticket. Normal repository rules and GitHub protections still apply. The generated entry block is reduced to an off notice and owned Claude permissions and Codex ask rules are removed. Recognized generated guard hooks are removed; combined or customized guard commands need manual review; lifecycle stubs and automatic domain rules are removed, while remaining stubs advertise explicit-only use. OpenCode ask rules without ownership metadata are flagged for manual review rather than silently deleted.
- A request to switch off authorizes the following two-phase transition: set mode off and merge the configuration/rendered files using existing protection; then run `node .ticketflow/scripts/protect.mjs --release-gate` (plan), then `node .ticketflow/scripts/protect.mjs --apply --release-gate`. Remove only the TicketFlow status requirement, not unrelated required checks or branch protections. Release reads effective branch rules including inherited requirements. Report an admin, classic or organization protection blocker (including unreadable effective rules) explicitly; do not claim fully off while blocked. After off is published, existing managed CI runs the full configured verification without TicketFlow draft, inheritance, local-route or quick-test shortcuts. The transition PR still honors the enabled base where needed; existing repository-owned CI and deployment steps stay. A fresh off installation leaves independent CI and issue forms untouched and skips remote TicketFlow setup. To enable again, set mode and restore the gate using protect plan/apply.

## The Quick Flow

For a new adoption, Quick is the recommended starting point for routine work; Advanced remains the compatibility default. Project boards and practices are optional. `mode: quick` (or a `Flow: Quick` label on one ticket; a user's "do this one quick" adds it) runs Low, Normal and High tickets with less ceremony; a Critical ticket or a `Flow: Advanced` label runs the advanced flow; `mode: advanced` is the default when no per-ticket override applies. `implement-ticket/quick.md` is what the agent follows:

- The ticket is read once, at the start. One claim call with a 4-line comment (the tier, the flow, one `Planning:` line; a `high` ticket still gets the strong planner), no repeat `queue` call, a short pull request body, one handoff comment of about 8 lines at the end.
- Reuse an adequate external review, else a self-check for eligible Low/Normal work or one `pr-reviewer` at the suggested class. Default one fix round; after a fix, self-check when eligible, else delta review. One justified extra round may resolve a small actionable blocker; stop if stalled or scope grows. Defer only useful non-blocking work.
- It merges through `merge.mjs` as soon as the gate is green and the review is done, without asking. The merge floors (exact-head gate, always-review paths, unresolved threads, no admin bypass) are the advanced ones.
- With `verify.quick_command` the gate runs only the tests that cover the change, and `merge` starts a full run on the default branch afterwards when the facts call for it ([CI-GATE.md](CI-GATE.md#the-quick-gate)).

The advanced flow has a default budget of 3 review rounds (one round is a review whose findings get a fix push). A small actionable blocker may justify an additional round; stop and report if stalled or scope grows. Never merge with a blocker. Record the actual rounds and reason for exceeding the budget.

## Risk Tiers

The tier sets the whole process: planning, who reviews and at which class, and what a fix round needs. Classify up when unsure, by what a wrong change could break rather than where the code lives; a
ticket's recommendation can raise a tier, never lower it. The `implement-ticket` skill holds the full definitions; in short:

- `low`: copy, docs or a config value in one file.
- `normal`: logic in one subsystem, already tested.
- `high`: anything touching access, money, data migrations, concurrency or async work, legal or consent, external writes,
  production boot or deploy config, an ambiguous spec, or materially coupled subsystems. File count alone does not raise the tier.
- `critical`: `high` plus data exposure or loss, money movement, irreversible data operations, or production config.

| | `low` | `normal` | `high` | `critical` |
|---|---|---|---|---|
| Ticket | yes (Goal and criteria only) | yes | yes | yes |
| Strong planner | no | only on a planner trigger (below) | yes | yes, `xhigh` |
| Plan record | none | inline plan in the claim comment | committed plan file | committed plan file |
| Implementer | the lead | the lead | the lead; a strong helper only for an isolated hard piece | same as `high` |
| Pull request and CI gate | yes | yes | yes | yes |
| Review of record | self-check (`merge --self-checked`) | an external result, else a self-check when `merge` accepts it, else `pr-reviewer` at standard class | an external result covering the risky part, else `pr-reviewer` (class from `risk.mjs`)/`high` | `pr-reviewer` at strong/`xhigh`, plus any external result |
| After fixes to a "ready" review | self-check (fix delta) | self-check (fix delta) | self-check (fix delta) | a new review |
| After fixes to "changes needed" | n/a | delta `pr-reviewer`, class from `risk.mjs` | delta `pr-reviewer`, class from `risk.mjs` (strong if the finding was security or data) | delta `pr-reviewer`, strong |
| Per-task diff reviews (`review: task`) | no | no | only where the planner marks them | only where the planner marks them |

A self-check is only possible where `risk.mjs` finds the whole pull request small and low-risk (or a small fix delta): [REVIEWERS.md](REVIEWERS.md).
It is never the first review of `high` or `critical` work. The script sets a floor from facts and reads the `Tier: High` / `Tier: Critical` issue labels (none means Normal): a `high` PR may take a small self-checked fix after a ready `pr-reviewer` review, a `critical` one never. The tier and the reviewer's class stay the agent's call, and it can only go above the floor.

The implementer uses the selected model and normal reasoning effort for routine work, raising effort or model class for genuinely difficult reasoning (a subtle lock order or a money state machine). The planner and reviewer use proportional effort and retain the appropriate class for risk.
A plan whose diff grows past its stated scope is re-tiered up (its `Tier:` label too, when it becomes `high` or `critical`) and gets the planner for the rest.

## Planning

Planning is in proportion to the tier. The strong `ticket-planner` role is dispatched when **any** of these triggers holds:

1. The tier is `high` or `critical`.
2. A real design choice is still open after reading the code (two or more defensible approaches with different consequences).
3. The change is cross-cutting: a second subsystem, or roughly 6 or more files.
4. A bug whose root cause is not clear after one reproduction and one trace.
5. Two failed attempts at the same failure (a targeted diagnosis).
6. The ticket or the owner asks for it.

Without a trigger the lead writes a 3-8 line **inline plan** (files, approach, tests, risks) into the claim comment and builds it. If
the diff outgrows that plan's stated scope, it is re-tiered up and the planner is dispatched for the rest. The length of the
description does not decide; a ticket that reads like a plan is input to verify. After a planner plan, the lead implements it in the same session.

A ticket counts as **planned by the planner** only when its `Planning:` line links a plan file under `plans_dir`
(`YYYY-MM-DD-issue-<N>-<slug>-technical.md`) that is committed to the repo and written by the `ticket-planner` role. Model or
effort text, "plan ready" or a detailed description never counts. A linked plan is re-verified against the current code before use.
The plan ends with `Verified against <sha> on <date>`; its open decisions go to the owner, never assumed.

Exactly one `Planning:` line, in the claim comment and the ticket (formats in the skill): the planner, `planned earlier`, `inline: <plan>`, or `none (low)`.

## Building: Tests, Bugs and Small Changes

TicketFlow carries its own engineering method in the `engineering-method` skill and the two roles; no other plugin is needed. In a
ticket it is how steps 3 and 4 of `implement-ticket` are done; without one it is the whole method (next section).

- **Understand first.** Read the code and docs before asking anything. A clear request is simply done; a vague or risky one is played
  back in two sentences with the one question that changes the most. 2-3 approaches are offered only when a real choice is open, and
  "go" proceeds on the defaults the agent stated.
- **A bug is reproduced first** (a failing test, or captured output) and its root cause named from evidence: the whole error, recent
  changes, the bad value traced to its source, a working case to compare. The fix goes where every caller routes through, not at the
  symptom.
- **Test first where it pays.** For non-trivial behaviour (a branch, a loop, a parser, money, security, a data write,
  concurrency), see a test fail for the right reason, then make it pass. A trivial, docs-only or generated change gets no new test;
  its effect is verified instead.
- **Tests assert behaviour, not wiring,** and a trust boundary gets a case that must be refused.
- **The smallest complete change.** Does it need to exist? Is it already in the codebase, the standard library, the platform, an
  installed dependency? Then the least new code, counting the cost of owning it (options, dependencies, docs), never at the cost of
  security, validation, data-loss protection or accessibility. A deliberate limit gets a comment
  `shortcut: <limit>, <when to revisit>`, never over a security, data-loss or required-behaviour gap.
- **Evidence before claims.** "Fixed", "passes" or "reviewed" names the command run after the last change and what it printed; a
  helper's report is checked against the diff; what could not run is listed as "Not checked".
- **Delegation is the exception.** One context by default. A light helper searches, a strong one takes a hard isolated piece, one
  helper each for independent failures. After two failed attempts at the same failure the planner is asked for a targeted
  diagnosis; a third failure questions the design.
- **Findings are checked against the code** before they are acted on, and a feature nobody asked for is declined.
- **The roles use the same lens.** The planner takes the smallest complete change, maps every acceptance criterion to the check
  that proves it and weighs 2-3 approaches when a choice is open; it marks a task `review: task` only when it is high-risk and later
  tasks build on it. The reviewer's "Lean" lens asks what can be deleted or reused, names a concrete breaking case and the smallest fix
  for every blocker, and ends with a "Not checked" line.
- **Deviations are recorded.** A departure from the plan gets one line in the PR's Review Notes; an inline plan whose diff grows gets
  the planner for the rest.

## Without a Ticket

While enabled, asking for a change that ships ("fix this bug", "build X") is ticket work unless explicitly requested otherwise: the agent finds or creates the ticket (`create-ticket`
searches for a duplicate first), then follows `implement-ticket`. A small ticket stays small: a `low`-tier ticket has only a Goal
and acceptance criteria; model and effort labels are optional hints. Requests that ship nothing, or that you explicitly want local, get the `engineering-method`
skill's method without the ticket ceremony:

- **No ticket, branch, commit, PR or merge unless you ask.** Finishing is a short report: what changed, the evidence, what was not
  checked, the shortcuts added. A commit or PR is made when you ask. While enabled, a PR opened that way follows the review and merge policy below. In off mode, ordinary repository protections apply; no TicketFlow policy is imposed. Asking the agent to merge is not a review.
- **A change that hits a planner trigger gets a plan** from the `ticket-planner` role on a plain brief; no ticket is needed, and its open
  decisions come to you. Anything smaller gets an inline plan in the report.
- **A review without a PR:** the `pr-reviewer` role in *diff mode* reviews a diff, range, branch or one task of a plan (a plan task
  marked `review: task` is reviewed on its commits before the next task starts; the default stays one PR-level review). In *audit
  mode* it maps the repo, states the expected load and returns up to 20 numbered findings (Must / Should / Nice, each with
  `path:line`, the concrete case, the smallest fix and the cost of skipping it), ending with `Verdict: no blockers | blockers found`, `Lean: -N lines possible` and
  `Not checked:`. Both report to you and post nothing, and a diff review's verdict is never the merge wording, so neither counts as the
  review `merge` needs. A review of a PR itself ("review PR #N") is the normal mode: one review posted on the PR.
- **Shortcut debt:** `node .ticketflow/scripts/debt.mjs [path]` lists every `shortcut:` comment with its limit and trigger. A row
  marked `[no-trigger]` needs one. It reads the tracked files and changes nothing.
- **"Why did that run go wrong, or cost so much?"** The agent reads the ticket's Run line, the PR timeline and commits, and whatever usage or
  transcript record your tool keeps (TicketFlow reports observed capture usage through `efficiency.mjs`, not an independent provider counter), cites what was repeated, ignored or skipped, and changes nothing.

Work that should be tracked is `create-ticket` and `implement-ticket`; say so and the full journey starts.

## Verify

`verify.mode` in the config:

- **`ci`**: run focused checks while working; never run the full `verify.command` locally in normal operation. GitHub Actions provides the single full verification.
- **`tiered`**: run focused checks while working, then open a draft PR. `verify-route <PR>` selects `local` for Low/Normal tickets with safe paths; `ci` for High/Critical, Security or verification-control changes, unknown labels or incomplete file lists. For `local`, `local-verify <PR>` checks the exact head in a clean worktree and posts the gate, then mark ready. For `ci`, mark ready without running the full suite locally. A lightweight Actions job checks the local status and skips its expensive test steps. The usual refused-Actions fallback remains available for the CI route. Tier is decided by the agent based on engineering impact; changing application files does not silently turn review configuration into CI-routing policy. Agents must address semantic review findings, even when GitHub reports only a COMMENTED review.
- **`local`**: run `verify.command` once locally in a clean worktree, post the exact-head gate status, and mark the draft PR ready. Same-repository PRs skip the configured install and verify steps; fork PRs use Actions because local verification refuses fork heads.

With `verify.quick_command` set, a quick-flow pull request runs only the tests that cover its change as the same gate, and `merge` starts the full suite on the default branch after the merge when the facts call for it ([CI-GATE.md](CI-GATE.md#the-quick-gate)).

In all modes verify material interaction, navigation or risky flow changes live when needed (use `e2e-verifier` when enabled and useful). Cosmetic changes may use component tests or screenshots. A check that
cannot run is never claimed: it goes in the `deferred_checks_issue` (when set) or the summary under "Not verified".
The gate itself: [CI-GATE.md](CI-GATE.md).

## Review

The tier decides who reviews (the matrix above). External reviewers (a review bot, a teammate) are never configured or asked. While CI runs, `pr-wait` notices any that start on the
exact head (a reaction, a comment, a review) and waits for each one's result, at most 15 minutes from its start, ending as soon as
it lands (a review, a comment or its edit); the agent reads and fixes what it finds. Once CI is green, `risk.mjs <PR>` prints the minimum lane:
`self-check` allows a self-check for `low` and `normal` work (the lead then posts it on the head), `review` requires a review whatever the tier.
When a review is needed and no external reviewer started by the time CI settles, or none gave a usable result, the built-in `pr-reviewer` role reviews the
head and reports its findings straight to the agent; its posted review is what `merge` reads. A `critical` pull request gets
`pr-reviewer` (strong, `xhigh`) after an external result as well; a `high` one only where that result does not cover the risky part. Its effort follows complexity and risk, with its class
the `pr-reviewer class:` line of `risk.mjs` (strong for a Critical tier, a Security label, an always-review path, an unknown size or a very large diff; standard otherwise); the lead starts from it and says why when it picks another. It never approves or edits. A red CI is fixed first, with no review of a red head. Diff and audit mode review without a
pull request (above) and post nothing. What is and is not proven: [REVIEWERS.md](REVIEWERS.md).

Wait once (`pr-wait`, in the foreground), batch every finding into one push, and fix or reject each with a reason; reply to and resolve
each review thread with `thread.mjs`. **A fix round:** after a `ready to merge` review, fixes to its should-fix and nit findings merge on a
self-check when `merge --self-checked` accepts the delta (small, no risky path); a `critical` pull request always gets a new review. After `changes needed`, a delta
`pr-reviewer` review of the head (class from `risk.mjs`, strong if the finding was security or data). A security, data or correctness finding rejected without a fix gets a `pr-reviewer` pass on the head. A related small problem found along the way is fixed in the same pull request and listed as "Also fixed"; only a big or unrelated one gets its own issue.

## Merge

`merge <PR>` is the only way. It requires, on the exact head: the pull request open, not a draft, based on the default branch; the
gate status `success`; the head contains the default branch; no unresolved review thread (any author); no external reviewer that
started and has not answered (at most 15 minutes from its start) or requested changes; and a review of the head: the merging account's own `pr-reviewer` review (any wording), or, with
`--reviewed-by <login>`, that external reviewer's result on the head, which the agent read and acted on, or, with `--self-checked`, the
agent's own `Self-check head:` review where the diff itself qualifies (small, low-risk, tested; or a small fix delta after a ready review). What that proves: [REVIEWERS.md](REVIEWERS.md). It merges (squash, else rebase, else a
merge commit, as the repo allows) with `--match-head-commit`. When the gates pass, merge without asking, except when the only review
was an inline `pr-reviewer` (no sub-agents): ask the owner. The setup and update pull requests of `init` and `sync` are reviewed and merged
the same way, but only after you say so in chat, because they change the gate itself. Never `--admin`, never `--auto`; see [SECURITY.md](SECURITY.md).

## Several Tickets (Optional)

Most of the time you work one ticket: "implement #42". When you have a handful, the `orchestrate-tickets` skill can work through
them in one run. It is optional, and one ticket never needs it.

### Asking for It

Plain requests are enough:

- *"Work through #12, #13 and #14."* A list, in the order you gave it.
- *"Do all the children of #10."* A tracker: its sub-issues, in the tracker's order.
- *"Work the ready backlog."* No list, no tracker: see "The Ready-backlog warning" below.

### What Happens

The orchestrator is a coordinator only. It never edits files, merges or reads code. For each ticket it dispatches a **fresh ticket
lead**, a helper that starts with an empty head (never a copy of the orchestrator's conversation) and follows `implement-ticket`
unchanged: claim, plan, build, verify, review, merge, hand off. The lead receives the current queue row and answers with `Result #N: ...` plus material evidence. The coordinator refreshes the queue, so the lead need not separately query the tracker after handoff.

In a list or the ready backlog (never a tracker's children, whose order and stop conditions matter), tickets labelled `Effort: XS` without a `Security`, `Needs:`, `Tier: High` or `Tier: Critical` label may share a lead: at most 3 that are `ready`, worked one after another with one pull request each, and the lead returns one `Result` line per ticket. A batch uses one lead slot, the lead goes on to the next ticket only after the previous one merged (or needed a decision without a pull request), and on anything else it stops there and reports the rest as `not started`. Anything larger, and every ticket already started, keeps its own fresh lead, which stays the default.

After every result the orchestrator runs `queue.mjs`, which rebuilds each ticket's state from GitHub (the issue, its Status, labels,
`Depends on` lines and pull requests): `ready`, `in-progress`, `merged`, `blocked`, `waiting`, `conflict` or `done`. GitHub wins
over any report, so nothing depends on the orchestrator's memory. There is no ledger, lock or daemon.

### What You Will See

- At the start: one announcement of the budget, how many tickets run at once, when it will stop and the line to resume with.
- A lead cannot ask you questions. When a ticket needs a real decision, the lead labels it `Needs: Decision` with a recommended
  default and reports `needs-decision`. In a list, the run moves on to the next ticket; in a tracker it stops, because later children
  may depend on the answer.
- At the end, a table: merged, In Review, blocked, needs a decision, not started, nothing to do. For each ticket: the pull request,
  the merge commit, the review, what was not verified and any follow-ups, plus totals from the leads' Run lines.
- Every merged ticket sits **In Review**. The orchestrator never marks anything Done; that is yours.

The run also stops when nothing is ready, when you say so, when one ticket has two open pull requests (`conflict`: it reports
both and touches neither), or when the host does: a session timeout, a usage or rate limit, a depth or concurrency cap, a dispatch that
is refused and cannot be worked around. Every stop and the final report end with `Resume: continue #a #b` (or `continue the children
of #T`), listing the tickets not merged yet.

### Resuming

If a session ends or you stop it, ask again, naming the scope: *"continue #12 #13 #14"* or *"continue the children of #10"*. State is rebuilt from GitHub: a
ticket whose pull request merged gets its handoff finished, one with an open pull request continues from it, one not started starts
fresh. Nothing is done twice and no second pull request is opened. Paste the `Resume:` line, or restate the tickets or the tracker; the
orchestrator does not remember them. A single ticket resumes the same way: *"continue #42"*.

### The Ready-Backlog Warning

With no list or tracker, the orchestrator works the **Ready** column of your Project. Because that is a bigger step than naming
tickets, it **warns you first**: it says it will work the Ready backlog, states the bound (at most the 10 highest-priority Ready
tickets, by Priority label, P0 first, then by number; tickets with no Priority label come last) and lists them. It then starts without waiting for an answer, so say *stop*
if that is not what you meant. Those ticket numbers are the scope from then on, since tickets leave Ready once claimed. To resume,
restate the numbers, or ask for the backlog afresh. This mode needs a Project in the config; without one it asks for a list.

### Controls

Three separate controls, all with safe defaults, and each can be changed by asking ("budget 5, two tickets at once"):

- **Depth:** orchestrator, then leads, then specialists (planner, reviewer); nothing deeper.
- **Budget B:** agents active at once, including the orchestrator. Default 3.
- **Ticket parallelism P:** tickets worked at once. Default 1, at most floor((B-1)/2), because each lead keeps a slot for its own
  specialist. With the default budget of 3 that is one ticket at a time; each extra ticket needs two more slots (budget 5 allows two). More than one only on request, and only for independent tickets (disjoint files, config and generated files, no order
  between them).

What each tool allows (installing and enabling them: [TOOLS.md](TOOLS.md)):

| Agent | Lead Can Dispatch Roles | Concurrency Cap (Suggested, Never Written) | Fresh Context | Checked On |
|---|---|---|---|---|
| Claude Code | yes, requires 2.1.219 or later (read-only role agents cannot) | `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=2`, `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS=B-1` | yes, never a fork | 2026-10-27 |
| Codex | V1: only with `agents.max_depth = 2`; V2 ignores it | `agents.max_depth = 2`, `agents.max_concurrent_threads_per_session = B-1` | yes (`fork_context` false, V2 `fork_turns: "none"`) | 2026-10-27 |
| Cursor | yes, depth 2 at most | none documented | yes | 2026-10-27 |
| Gemini CLI | no | none | yes | 2026-10-27 |
| OpenCode | no (V2 depth 1) | none | yes | 2026-10-27 |
| Antigravity | yes | none documented | yes (does not inherit history) | 2026-10-27 |
| GitHub Copilot | VS Code only with `chat.subagents.allowInvocationsFromSubagents`; the cloud agent never | none | yes | 2026-10-27 |
| Any other | no | none | n/a | n/a |

Fallbacks: a lead that cannot dispatch plans inline and, when the change needs a review (its lane is `review`, or it is `high` or `critical`), reports `needs-review` once CI is green; the orchestrator then dispatches the
`pr-reviewer` and a fresh lead continues the ticket. With no dispatch at all, one ticket is run and the run stops, and says so.

Limits:

- The Copilot cloud agent pushes only to `copilot/*` branches, which the `*/issue-<N>-*` match misses, so it is never an orchestrator
  or a lead.
- A run lasts as long as its session. There is no daemon; resume by asking again.
- Two orchestrators can claim one ticket within seconds; it shows afterwards as `conflict` in the queue. Run one coordinator per scope.
- `queue.mjs` matches tickets to pull requests by branch name (`*/issue-<N>-*`, same repository only) among the pull requests that
  reference the ticket plus the 100 latest-updated ones (so a quiet older ticket is still found); an issue with more than 100
  references (issues that mention it count too, so on a public repo a flood of mentions can cause this) stops it with exit 2, never a
  guessed state; at most 50 tickets; at most 10 pages of Ready items.
- Without a Project a merged ticket stays `merged` until a trusted handoff marker for its latest merged PR exists; then it shows `done` (delivered, not owner-accepted).
- Follow-up work on a ticket after its merge needs its own ticket: the old merged pull request keeps the ticket `merged`.
- A `Depends on owner/other#N` ref to another repository keeps the ticket `waiting` until the owner edits it out of the ticket.

## Handoff and the Run Line

After the merge: status In Review, a summary comment (what merged, the evidence, decisions, assumptions, "Also fixed",
follow-ups, anything not verified), then clean up the worktree. The comment ends with:

`Run: tier <t> · main <model>/<effort> · planner <strong | inline | none> · lane <self-check | review (<risk.mjs reasons>)> · reviewer <names | pr-reviewer/class/effort | self-check | none> · review rounds <n> · CI runs <n> · fallback <yes|no>`

Optional `Efficiency:` metadata can be generated from an already-saved Claude Code JSON result or Codex JSONL session using `node .ticketflow/scripts/efficiency.mjs <capture> [--wait-log <pr-wait.log>]` (add `--json` for structured output). It reports the CLI's observed duration, token categories and cost; unavailable fields and descendant coverage remain `unknown`, never estimated or double-counted. Capturing sessions is optional; this is not a required service or merge gate.

The `lane` field shows which rule forces reviews, so the thresholds can be tuned from a few weeks of tickets. It is how plans, review rounds and CI runs get measured ([TOKEN-BUDGET.md](TOKEN-BUDGET.md)). When `deploy_branch` is set,
watch the merge commit's CI too.

## Branching

Trunk-based. Pull request branches are short-lived and merge into the default branch; there is no long-lived `dev` branch.
Deploy only CI-green commits. Unfinished features ship behind settings flags, not on a branch. For production, promote the same
tested commit (a tag or release, or an environment approval) rather than adding a branch that diverges from the default branch.
