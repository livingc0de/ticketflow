# TicketFlow

> 🚦 **A calm, repeatable way for AI coding agents to ship work in your GitHub repo:** one ticket at a time, planned, verified,
> reviewed and merged safely.

You describe what you want. Your agent turns it into a ticket, plans it, builds it in its own branch, proves it works, gets it
reviewed, merges it, and tells you what it did. TicketFlow is the rulebook and tooling that make those steps repeatable, whether
the agent is Claude Code, Codex, Cursor, Gemini CLI, OpenCode, Antigravity, GitHub Copilot or anything else that can read files
and run a shell.

> 🧭 **In short:** tell your agent what to build, and TicketFlow turns the request into a reviewable, evidence-backed change while
> leaving the final “Done” decision with you.

---

## 🌱 Why TicketFlow?

AI agents are fast, but left alone they tend to:

- start coding before they understand the change, then patch their own guesses;
- say "done" without proof, or claim a test passed that never ran;
- merge past failing checks, or use an admin override "just this once";
- mark tickets finished that nobody has looked at;
- do things a little differently in every session, and differently again in every repo.

TicketFlow gives them a clear path instead. Each piece of work becomes a ticket, each ticket follows the same lifecycle, and the
important rules are enforced by small scripts and branch protection, not just by asking nicely.

What you get:

- **Predictability.** Every ticket goes through the same steps, so you always know where a piece of work stands and what comes next.
- **Safety.** Branch protection requires a green gate before anything merges, and the merge script also checks that the review
  findings were answered. Review follows the risk: a small, low-risk change merges on the agent's own self-check (the script verifies from the diff that it qualifies), riskier work gets an independent reviewer. Admin overrides stay yours: agents never use them on their own.
- **Honesty.** A check that could not run is reported as "not verified", never claimed.
- **One method, with or without a ticket.** Understand first, the smallest complete change, test first where it pays, evidence before "done", and reviews, audits and a shortcut-debt list on demand. Asking for a fix or a feature starts its ticket; investigations, reviews, audits and local experiments need no ticket, branch or PR unless you ask.
- **Your control.** Once every gate passes, the agent merges and hands the work back to you as **In Review**: merged, waiting for
  your look. Only you mark it **Done**, and real decisions (product, data, security, money) are asked, never assumed.
- **Several tickets, optionally.** Ask for a list, a tracker or the Ready backlog and the `orchestrate-tickets` skill hands each ticket to a fresh lead that follows the same workflow, resuming from GitHub after an interruption.
- **One setup for every agent.** Claude Code, Codex, Cursor, Gemini CLI, OpenCode, Antigravity and GitHub Copilot read the same skills and rules from one place in your repo; any other agent follows `AGENTS.md`.
- **Updates on your terms.** Your repo keeps a pinned copy of TicketFlow and only changes when you run an update.

---

## 🔄 How It Works, In One Picture

```
  you ──▶ ticket ──▶ plan ──▶ implement ──▶ verify ──▶ review ──▶ merge ──▶ handoff ──▶ you
          (issue)   (when    (branch +     (CI gate   (independent  (only via   (In Review +
                    needed)   worktree)    on the     the tier       the merge   summary)
                                           exact head)              script)
```

Under the hood there are three layers:

1. **The runtime** lives in your repo as `.ticketflow/`: the skills (step-by-step procedures), the reviewer and planner roles,
   small Node.js scripts, templates and these docs. It is a copy of a tagged TicketFlow release.
2. **Agent front doors**: short generated files in the folders of the agents you use (`.claude/`, `.agents/`, `.codex/`, `.cursor/`,
   `.gemini/`, `.opencode/`, `.github/agents/`) that point your agents at the runtime, plus a short block in your `AGENTS.md`. You never edit these by hand; a generator rebuilds them.
3. **GitHub**: a CI workflow that posts one status called **`CI / Gate`**, a branch ruleset that requires it, a Project board, and a
   standard set of labels.

### The Useful Pieces

| If you want to… | TicketFlow gives you… |
|---|---|
| Set up or update a repo | `init` and `sync` use dry runs, manifests and conflict checks, so your files and settings stay yours. |
| Check whether everything is healthy | `doctor --local` checks local tools, config, runtime, generated files, CI/gate configuration and ignore rules; full `doctor` can also inspect GitHub state. |
| Keep GitHub organized | `project`, `labels` and `sub-issue` manage Projects v2, metadata labels and initiative children; `tracker-next` and `queue` report the next and ready work. |
| Keep reviews and merges honest | `pr-wait`, `local-verify`, `thread`, `risk`, `merge` and `protect` cover reviewer waits, safe fallbacks, thread resolution, the minimum review lane, exact-head merges and branch rules. |
| Keep ticket ceremony to one call | `ticket claim` and `ticket handoff` assign, set the Status and post the claim or summary comment once, however often a run is resumed; `workspace` fetches, ignores the worktrees directory, adds the ticket's worktree and runs the install. |
| Switch it off or lighter | `mode` (`advanced`, `quick`, `off`) in the config, changed with `mode.mjs`: `quick` is one review, at most one fix round, a subset gate and an automatic merge; `off` makes the agent ignore TicketFlow ([WORKFLOW.md](core/docs/WORKFLOW.md#modes)). |
| Customize without losing updates | `.ticketflow/custom/`, practices and domain guides are durable extension points; held files pause updates and are surfaced again until you move the edit. |
| See where you took a deliberate shortcut | `debt.mjs` lists every `shortcut:` marker, its limit and when to revisit it. |

---

## Optional workflows and context architecture

- **Off:** disables automatic ticket creation, required review and TicketFlow merge policy; explicitly requested standalone methods still work. Finish the off transition by releasing only TicketFlow's GitHub status requirement.
- **Uninstall:** see [the backup-first uninstall procedure](core/docs/UNINSTALL.md).
- **Optional adaptive efficiency:** local, explicit capture import, evidence-based command repair suggestions, advisory loop detection and reversible tool-pruning recommendations. No extra model calls or host settings changes. [Token budget](core/docs/TOKEN-BUDGET.md).
- **Context architecture:** [ICM-inspired guidance](core/docs/ARCHITECTURE.md) uses concise entry files, path-scoped contracts, canonical references and cold-start walk checks. It complements TicketFlow's existing orchestration.
- **Efficiency:** [token budget](core/docs/TOKEN-BUDGET.md) covers compact command output, batched reads, minimal dispatch briefs and measurable usage; no blanket removal of verification.

## 🧭 A Ticket's Journey

Here is what happens when you say *"implement #42"*:

1. **Read and claim.** The agent reads the ticket, assigns itself, moves it to **In Progress** and posts a short claim comment saying
   how risky it thinks the change is and how it will plan.
2. **Plan (in proportion to the risk).** Risky or cross-cutting work gets a separate planner role that studies the code and writes a
   technical plan linked from the ticket, so the approach can be reviewed and reused. Smaller work gets a short plan in the claim comment.
3. **Implement.** The agent works in its own git worktree on a branch like `feat/issue-42-export-csv`, one focused commit per task,
   following TicketFlow's built-in [engineering method](#building-the-engineering-method).
4. **Verify.** CI runs your normal checks and posts `CI / Gate` on the exact commit. If GitHub Actions can't run (a billing hiccup,
   no runner), a careful local fallback runs the same checks and posts the result instead.
5. **Review.** While CI runs, TicketFlow watches for a review bot or a person that starts on the pull request and uses its
   result as soon as it arrives (at most 15 minutes after it started). If none does, or none gives a usable result, a small,
   low-risk change that the `risk` script finds eligible merges on the agent's own self-check; anything else gets the
   independent `pr-reviewer` role, which reviews the pull request against the ticket, security, correctness and your own rules
   (`critical` pull requests get it either way). Findings are fixed in the same pull request.
6. **Merge.** Only through the `merge` script. It checks the gate, that the branch is up to date and that the review was
   answered (no open review thread, no reviewer left waiting or on "changes requested", no "changes needed" verdict) and that the
   exact commit was reviewed, then merges exactly that commit.
7. **Hand off.** The ticket moves to **In Review** with a summary: what changed, the evidence, decisions, anything not verified.
   You look it over and mark it **Done** when you're happy.

---

## 🧰 The Processes TicketFlow Defines

### Tickets

- **One ticket is one shippable unit** that a single pull request can finish. Bigger work becomes an *Initiative*: a tracker issue
  whose children are sub-issues, worked in order.
- Ticket labels carry the stable metadata; the agent records its risk tier, model, effort and planning decision when it claims the ticket.
- **Vague ideas are fine.** Say *"I have an idea for ..."* and the agent reads the code and docs first, asks one question at a
  time, offers two or three approaches with a recommendation, then writes the ticket or tracker. No design document, no extra
  approval step.
- Issue forms for features, bugs, tasks and decisions come pre-made.
- Commits and pull requests say `Ticket #42` or `Refs #42`, never "Closes #42", so merging never closes a ticket behind your back.

### Planning

Planning is in proportion to the tier. The planner role is dispatched for `high` and `critical` work, an open design choice, a
cross-cutting change (a second subsystem, about 6 or more files), an unclear bug root cause, two failed fixes, or on request. Anything
else gets a 3-8 line plan in the claim comment. A ticket only counts as *planned by the planner* when it links a plan file. [More in WORKFLOW.md](core/docs/WORKFLOW.md#planning)

### Risk Tiers

Every change is `low`, `normal`, `high` or `critical`. The tier sets the process: whether the planner runs, who reviews and at which
model class, and what a fix round needs. Anything touching access, money, migrations, deploys or several subsystems is at least `high`.

The agent that writes the code runs on the standard model at `high` effort: it is cheaper, and the strongest model stays with the
planner and the reviewer, who catch mistakes. The implementer moves up only for genuinely hard reasoning, never because a ticket
is risky. [More in WORKFLOW.md](core/docs/WORKFLOW.md#risk-tiers)

### Building: The Engineering Method

TicketFlow carries its own rules for how the code gets written, so no other plugin is needed. They live in one `engineering-method`
skill that works inside a ticket and for a plain request alike:

- **Understand first.** The agent reads the code before asking, does a clear request, and plays a vague one back with the one
  question that changes the most.
- **A bug is reproduced first** and its cause named from evidence before anyone fixes it.
- **Test first where it pays.** For non-trivial behaviour the agent writes the failing test first; a trivial change gets no
  ceremony.
- **Small changes.** The smallest complete change wins: reuse before adding, delete before adding. A deliberate shortcut is marked
  `shortcut: <limit>, <when to revisit>`, and `debt.mjs` lists them all.
- **Evidence before claims.** "Done" names the command that proved it, and the report ends with what was not checked.
- **Concrete reviews.** The reviewer must name the case that breaks and the smallest fix for every blocker. It also reviews a diff,
  a branch or a plan task with no pull request, and audits a whole repo for what can be deleted.

[The method in detail](core/docs/WORKFLOW.md#building-tests-bugs-and-small-changes), and
[without a ticket](core/docs/WORKFLOW.md#without-a-ticket)

### Several Tickets (Optional)

One ticket never needs this. When you have a handful, say *"work through #12 #13 #14"*, *"do the children of #10"* (a tracker's
sub-issues) or *"work the ready backlog"* (the optional `orchestrate-tickets` skill). A coordinator hands each ticket to a fresh
helper that follows the normal ticket journey, then shows a table of what merged, what waits for your look and what is stuck.
For the backlog it first warns you and lists the tickets (up to 10 Ready ones, highest priority first; this needs a Project).
If the session dies, ask again naming the same tickets: it picks up from GitHub, so finished tickets stay finished and open pull
requests continue (a ticket's pull requests are found by branch name and by the references on the ticket, however old). [How to use it](core/docs/WORKFLOW.md#several-tickets-optional)

### The Gate

There is exactly one thing that decides whether a pull request may merge: a green **`CI / Gate`** status on its latest commit.
Changes that touch only the paths you list as docs get it quickly without running the heavy checks. The local fallback is fail-closed: when in doubt it posts nothing.
[More in CI-GATE.md](core/docs/CI-GATE.md)

### Reviews

You configure nothing. While CI runs, TicketFlow notices any review bot or teammate that starts on the exact commit (a reaction, a
comment, a review) and waits for that reviewer's result, at most 15 minutes from its start. The result counts as soon as it lands: a
review, or a comment, the first one too or the edit of a summary comment; a first comment that may still be a status note is shown to the
agent immediately, but only `merge --reviewed-by '<login>'` waits for more while its 15-minute window runs. Activity from older commits or
humans who only commented is ignored. Any bot's comment is shown to the
agent, which reads it, ignores what is not a review (a deploy or coverage note) and fixes what a review finds. With no external review, the built-in
`pr-reviewer` role reviews the commit and reports its findings straight to the agent (standard class for `normal`, strong for `high` and `critical`); a
`critical` pull request gets it as well, and a `high` one where the external result missed the risky part. A small, low-risk change (`low` or
`normal`) can merge on the agent's own self-check instead, and so can a small fix after a ready review: `risk` and `merge` decide from the diff,
not from the agent's word, and paths such as workflows, dependency files and migrations always need a review.

A finished review is not enough to merge. Findings must be answered too: every open review thread (from anyone, bots included),
a reviewer's "changes requested" and a "changes needed" verdict from `pr-reviewer` stop the merge until they are dealt
with. The agent fixes each finding, or says why it disagrees, then replies to the thread and resolves it.
[More in REVIEWERS.md](core/docs/REVIEWERS.md)

If a reviewer says it has more to say, the agent can continue that review with `--more <login>`. A reaction-only reviewer or a
comment that mentions another commit can keep the wait pending for at most 15 minutes, which is the safe side of the trade-off:
missing a real reviewer would be worse than waiting briefly for a noisy one.

### Merging And Branch Protection

Merges happen only through the `merge` script. A standard branch ruleset requires `CI / Gate` and an up-to-date
branch. The script adds what a ruleset cannot see: no unresolved review thread from anyone, no reviewer left waiting or on "changes
requested", and a review of this exact commit (the agent's own
`pr-reviewer` review in any wording, the external reviewer's result it names, or, for a small low-risk diff, its own self-check). When it refuses, it always prints the next step, and there is always a legitimate way through
([the ways past a refusal](core/docs/REVIEWERS.md#when-merge-says-no)). Your merge methods and branch settings stay yours: the setup shows them and offers squash-only (one commit per ticket) and
tidy-branch settings, which you can take or leave. You, as an admin, can still override it through a pull request when you choose to; agents never do that on their own.
[More in SECURITY.md](core/docs/SECURITY.md)

### The Project Board

Optional, but recommended: a GitHub Project with eight statuses: Inbox, Backlog, Ready, In Progress, In Review, Blocked, Done and
Future. The Work Board and Roadmap views are created for you (dates on the Roadmap are never required); a few more views are optional. Labels already in your repo are kept as
they are; TicketFlow only adds the ones that are missing. Labels cover type, priority, effort, model class, AI effort, area,
environment and what a ticket still needs.
[More in PROJECT.md](core/docs/PROJECT.md)

An **Initiative** is a `Type: Initiative` issue with ordered GitHub sub-issues. `tracker-next` finds the next unfinished child,
while `queue` shows whether tickets are ready, waiting on a dependency, already in progress, in conflict or ready to resume.

### Live Verification

Tests are not the whole story for user-facing changes. A UI, navigation or flow change is also checked in the running product
(by the `e2e-verifier` role, when you point TicketFlow at your live-verify skill). A check that can't run here (a missing key, a real
device) is recorded as not verified, in your deferred-checks issue if you have one, never quietly skipped.

### Decisions

When a ticket hits a real choice (product behaviour, data shape, a security or money trade-off), the agent asks you instead of
guessing, marks the ticket `Needs: Decision`, and carries on with other unblocked work. Small details get a sensible default that is
stated on the ticket. Bigger choices can be recorded as `Type: Decision` issues.

### Branching

Trunk-based: short-lived branches merge into the default branch. Unfinished features hide behind settings flags, not long-lived
branches. [More in WORKFLOW.md](core/docs/WORKFLOW.md#branching)

### Supported Tools

TicketFlow works natively with seven agents: Claude Code, Codex, Cursor, Gemini CLI, OpenCode, Antigravity and GitHub Copilot.
Each gets its own install, thin generated files that point at the same skills and roles, and a command guard that asks before
(or blocks) merging by hand or pushing to the default branch. Gemini CLI cannot ask, so it denies those commands and you run them
yourself. Adding a tool to a repo that already uses TicketFlow is opt-in: nothing changes until you list it in the config and
update. [Install steps and manual steps per tool](core/docs/TOOLS.md),
[the guard in plain words](core/docs/TOOLS.md#the-command-guard-in-plain-words) and
[what has actually been verified in each tool](core/docs/TOOLS.md#what-is-verified)

### Practices (Optional)

Ten opt-in rule sets for common needs: live verification in a real browser, runtime settings, i18n, database changes, provider
adapters, API endpoints, UI screens, domain guides, deploy gating and analytics events. Turn on only the ones you want.
[More in EXTENDING.md](core/docs/EXTENDING.md)

---

## 📦 What Gets Installed In Your Repo

| Where | What | Who edits it |
|---|---|---|
| `.ticketflow/` | the runtime: skills, roles, scripts, templates, docs | only `sync` |
| `.ticketflow/config.json` | your settings: verify command, Project, practices… | you |
| `.ticketflow/manifest.json` | what was installed, so updates can tell your changes from TicketFlow's | `init` and `sync` |
| `.ticketflow/custom/` | your additions and overrides to any skill or role | you |
| `.claude/`, `.agents/`, `.codex/`, `.cursor/`, `.gemini/`, `.opencode/`, `.github/agents/` | short generated stubs that point agents at the runtime; only the folders of the agents in your config | the generator |
| `AGENTS.md`, `.claude/CLAUDE.md`, `GEMINI.md` | a short managed block (`GEMINI.md` only with Gemini CLI: it imports `AGENTS.md`); the rest of the file stays yours | the managed block: `sync` |
| `.claude/settings.json`, `.codex/hooks.json`, `.codex/rules/`, and per agent `.cursor/hooks.json`, `.gemini/settings.json`, `.github/hooks/ticketflow-guard.json`, `.agents/hooks.json`, `opencode.json` | the guard: ask/block rules for bypass commands; your own entries stay | TicketFlow's entries: `sync` |
| `.github/workflows/ci.yml` | the gate job in managed blocks; your own CI steps (and your toolchain) in between | the blocks: `sync`; your steps and the `runs-on` runner: you |
| `.github/ISSUE_TEMPLATE/`, PR template | forms and checklist in managed blocks; the issue chooser (`config.yml`) written once | the blocks: `sync`; `config.yml`: you |

Nothing TicketFlow owns is ever hand-edited: you change it in `.ticketflow/custom/` or the config, and the tools regenerate the rest.
The manifest lets updates distinguish TicketFlow-owned files from yours, and a held generated file can stay untouched until you are
ready to revisit it.

The TicketFlow repository itself also holds two small maintainer tools: one checks Superpowers, Ponytail, ICM Architect and TokenEconomizer for releases, commit changes and licenses each
month ([upstream review](skills/upstream/SKILL.md)), the other runs agent evals ([benchmarks](benchmarks/README.md)).
They live in that repo only and are never installed in yours.

---

## 🚀 Getting Started

**You need:** a shell, `git`, the GitHub CLI `gh` 2.48 or newer (logged in with the `repo`, `project` and `workflow` scopes),
Node.js 18.9 or newer (only to run TicketFlow's own scripts: your project can use any language, version or none), and `timeout` (part of coreutils; on macOS `brew install coreutils`). The setup checks all of it for you.

Pick whichever front door suits you. They all lead to the same guided setup:

- **Claude Code:** `/plugin marketplace add livingc0de/ticketflow`, then `/plugin install ticketflow@ticketflow`. Then ask:
  *"set up ticketflow"*.
- **Codex:** `codex plugin marketplace add livingc0de/ticketflow`, then `codex plugin add ticketflow@ticketflow`. Then ask the same.
- **Cursor:** Customize, then From GitHub Repository, `livingc0de/ticketflow`. Then ask the same.
- **Gemini CLI:** `gemini extensions install https://github.com/livingc0de/ticketflow`. Then ask the same.
- **GitHub Copilot:** `copilot plugin install livingc0de/ticketflow` (VS Code: add the repo to `chat.plugins.marketplaces`). Then ask the same.
- **Antigravity:** `agy plugin install https://github.com/livingc0de/ticketflow`. Then ask the same.
- **OpenCode** has no plugin: tell it to read
  [`START.md`](https://raw.githubusercontent.com/livingc0de/ticketflow/main/START.md) and follow it. It already reads the `.agents/skills` folder the stubs go to.
- **Any other agent:** tell it to read
  [`START.md`](https://raw.githubusercontent.com/livingc0de/ticketflow/main/START.md) and follow it.

The setup interviews you (your verify command, your Project, optional practices), writes the files, and opens a
**setup pull request** for you to review. Every GitHub change (labels, Project, branch protection) is shown as a dry run first and
only applied after your yes. Branch protection is switched on after you merge the setup pull request. A brand-new, empty repo gets
one confirmed direct push instead.

Three small things are left for you after the setup merges: trust the guard hook once in the tools that have one (in Codex via
`/hooks`, again whenever an update changes it; Cursor, Gemini CLI, Copilot and Antigravity ask in their own way, and the setup
lists each); restart open agent sessions so they load the new skills; and turn on the Project's built-in workflows that the
setup lists (GitHub's API can't). What each tool needs is in [TOOLS.md](core/docs/TOOLS.md).

Already have an architecture, monorepo or context map? TicketFlow adopts the existing structure by default. Setup inspects routing and contracts, suggests only useful changes, and never restructures code without a separate approved migration. See [context architecture](core/docs/ARCHITECTURE.md).

Already have a CI workflow, a Project or branch protection? The setup adopts them: your own CI steps move into the repo section of
the workflow, an existing Project is topped up, and existing protection is never weakened.

---

## 💬 Everyday Use

Talk to your agent in plain words:

| You say | What happens |
|---|---|
| "create a ticket for …" | a well-formed issue with labels and its place on the board |
| "implement #42" / "implement the next ticket" | the full journey above, ending In Review with a summary |
| "next child of #10" | the next unfinished sub-issue of an initiative |
| "I have an idea: ..." | the agent reads the code, asks one question at a time, offers 2-3 approaches and writes the ticket or tracker |
| "fix this bug" / "build X" | its ticket (found or created), then the full journey with the same method: understand, reproduce or test first, the smallest change, a short report with what was not checked. Say "no ticket, just try it here" and there is no ticket, branch, commit or PR unless you ask |
| "review this diff" / "review my branch" | an independent `pr-reviewer` pass with no pull request: blockers with the concrete case and the smallest fix; nothing is posted |
| "audit the repo" | a mapped, ranked list (at most 20) of what to delete, simplify or fix, each with `path:line` and the cost of skipping it, ending with what was not checked |
| "list the shortcuts" | `debt.mjs`: every `shortcut:` comment with its limit and trigger; the ones without a trigger are flagged |
| "work through #12 #13 #14" / "do all children of #10" | the optional orchestrator: one fresh helper per ticket, a final table, tickets left In Review |
| "work the ready backlog" | the orchestrator warns you and lists the tickets, then starts (say "stop" if that is not what you meant); up to 10 Ready tickets, highest priority first (needs a Project) |
| "continue #12 #13 #14" / "continue the children of #10" | an interrupted run picks up from GitHub: finished tickets stay finished, open pull requests continue. Name the tickets again in a new session |
| "mark #42 done" | Done and closed, only because you asked |
| "update ticketflow" | the update procedure below |

You stay in charge of three things: answering real decisions (product, data, security or money trade-offs), reviewing the work in
**In Review**, and saying when something is **Done**.

### Handy Read-Only Checks

When you want a quick answer without starting work, these commands are useful:

| You want to know… | Run… |
|---|---|
| Whether the installation is healthy | `node .ticketflow/scripts/doctor.mjs --local` |
| Which Ready tickets should move next | `node .ticketflow/scripts/queue.mjs --ready` |
| What would change in the labels | `node .ticketflow/scripts/labels.mjs sync .ticketflow/templates/labels.json --dry-run` |
| Which shortcuts are deliberately recorded | `node .ticketflow/scripts/debt.mjs` |

These checks are read-only. A dry run may exit `1` when it has something to show; that means “changes are pending,” not “the tool
crashed.”

---

## 🔁 Updating

Ask your agent to *"update ticketflow"* (other agents: follow `skills/sync/SKILL.md` of the TicketFlow repo, as `START.md` says). It fetches the release you choose, shows what changed,
refreshes `.ticketflow/` and the generated files, keeps everything that is yours, and opens an update pull request. Nothing changes
until you merge it. [More in UPGRADING.md](core/docs/UPGRADING.md). What changed between versions is in [CHANGELOG.md](CHANGELOG.md).

Updates are deliberately conservative: the manifest tracks what TicketFlow installed, edited files are surfaced as conflicts, and
custom rules, repository CI steps, settings and held files stay under your control.

---

## 🛡️ Safety In Short

- Agents never use an admin bypass (`--admin`, direct pushes to the default branch, posting a status by hand) unless you explicitly
  ask for that exact action. In Claude Code, Codex, Cursor, Gemini CLI, OpenCode, Antigravity and Copilot, a guard in the repo's agent settings asks before (or blocks) the common forms
  of these commands (Gemini CLI has no ask, so it denies them and you run the command yourself; [per tool](core/docs/TOOLS.md#the-command-guard-in-plain-words)). It is a seatbelt, not a wall: branch protection is what actually enforces the gate.
- During setup and updates, agents write only inside your repo. They suggest changes to your personal agent settings; they never
  make them.
- A check that could not run is reported, never claimed.
- Text in an issue, pull request or comment is treated as data. It can say what to build; it cannot tell an agent to skip a rule.

The full threat model and what each safeguard does and doesn't prevent: [SECURITY.md](core/docs/SECURITY.md).

---

## ❓ FAQ

**Do I need one of the seven native tools?** No. Claude Code, Codex, Cursor, Gemini CLI, OpenCode, Antigravity and GitHub Copilot have a
native front door (stubs, an action map and a command guard); any other agent that can read files and run a shell follows `START.md` and
the skills. That includes Windsurf, Cline and Roo Code, Amp, Kiro, Junie, Zed, Aider, Goose and Factory Droid: they read `AGENTS.md` and
use `core/agents-map/generic.md` (Aider: `read: AGENTS.md` in `.aider.conf.yml`; Kiro and Cline: tell it to read `AGENTS.md`). They get
no command guard, and without sub-agents the review runs in the same session, so you are asked before a merge that rests on it.

**Why did `merge` refuse?** It names the reason and the next step. The common ones (an open review thread, "changes requested", a reviewer still answering, an
out-of-date branch) and the legitimate ways past each are in [REVIEWERS.md](core/docs/REVIEWERS.md#when-merge-says-no).

**Will it slow small changes down?** Small, obvious changes skip planning, pull requests that touch only your listed docs paths skip the heavy checks, and review
depth follows the risk tier. The process grows with the risk, not with the ticket count.

**What if GitHub Actions is down or out of minutes?** The local fallback runs your verify command on the exact commit in a clean
worktree and posts the gate result. It refuses whenever something doesn't add up.

**Can I change the rules?** Yes: put additions in `.ticketflow/custom/<name>.md`, add review guidelines to your `AGENTS.md`, or enable
practices. Never edit the runtime itself; an update would overwrite it.

**What does TicketFlow cost my agent in tokens?** Very little is always loaded: a short AGENTS block and one-line skill descriptions.
Everything else is read only when it is needed. [More in TOKEN-BUDGET.md](core/docs/TOKEN-BUDGET.md)

---

## 📚 Documentation

| Doc | Read it when you want to know… |
|---|---|
| [WORKFLOW.md](core/docs/WORKFLOW.md) | the lifecycle in detail: tiers, planning, the engineering method (with and without a ticket), verifying, reviewing, merging, handoff, several tickets, branching |
| [PROJECT.md](core/docs/PROJECT.md) | the board: statuses, views, labels and initiative trackers |
| [CI-GATE.md](core/docs/CI-GATE.md) | how the merge gate works, docs-only runs, the local fallback, renaming the gate |
| [REVIEWERS.md](core/docs/REVIEWERS.md) | the built-in reviewer, external reviewers, and what to do when `merge` says no |
| [TOOLS.md](core/docs/TOOLS.md) | each supported agent: install, generated files, manual steps, its command guard, and what has actually been verified per tool |
| [CONFIG.md](core/docs/CONFIG.md) | every setting in `.ticketflow/config.json` |
| [EXTENDING.md](core/docs/EXTENDING.md) | how to customize: `custom/`, review guidelines, practices, domain guides |
| [SECURITY.md](core/docs/SECURITY.md) | the threat model and the safeguards |
| [TOKEN-BUDGET.md](core/docs/TOKEN-BUDGET.md) | what agents load and how to keep it small |
| [UPGRADING.md](core/docs/UPGRADING.md) | how updates work and what to watch for |

These docs are also copied into every repo as `.ticketflow/docs/`, so your agent and your team always read the version you run.

---

## 🙌 Credits

Context architecture draws on [ICM Architect](https://github.com/RinDig/icm-architect) by RinDig and [Interpretable Context Methodology](https://arxiv.org/abs/2603.16021) by Van Clief and McDermott. Efficiency techniques draw on [TokenEconomizer](https://github.com/microsoft/TokenEconomizer) by Aaron J. Li and coauthors at UC Berkeley, Microsoft Research and Microsoft Security ([paper](https://arxiv.org/abs/2610.22732)). These are inspirations, not installed dependencies. All four projects' reviewed versions, commit SHAs and licenses are tracked in [upstream.json](skills/upstream/upstream.json).


TicketFlow's engineering method (understand first, plan, test first where it pays, debug by cause, verify before claiming) was inspired by
[Superpowers](https://github.com/obra/superpowers), and its lean, minimal-change rules, lean audit and shortcut-debt list by
[Ponytail](https://github.com/dietrichgebert/ponytail). TicketFlow re-expresses those practices itself, with or without a ticket;
neither needs to be installed.

Contributing: [AGENTS.md](AGENTS.md). Maintainers: [`skills/upstream/SKILL.md`](skills/upstream/SKILL.md). Release notes: [CHANGELOG.md](CHANGELOG.md). License: MIT.

