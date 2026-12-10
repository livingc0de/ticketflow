# Security model

Agents act with your GitHub credentials, so it matters what they can and cannot do on their own. This page is honest about it:
what stops an agent from merging or pushing past the checks, what does not, and what was measured on a test repository. The short
version: branch protection does the hard enforcing, the scripts refuse unsafe actions, and in Claude Code, Codex, Cursor, Gemini CLI,
OpenCode, Antigravity and GitHub Copilot a guard asks you before (or blocks) the common forms of a bypass command. The guard is a seatbelt, not a wall.

## Threat model

- **The gates** are the branch ruleset (`core/scripts/protect.mjs`) and the merge script (`core/scripts/merge.mjs`).
  The ruleset is enforced by GitHub, for everyone it applies to. The merge script checks, on the exact head, the gate status,
  that the branch is up to date and the review gate, then merges with `--match-head-commit`, using the first of squash, rebase and a
  merge commit that the repository settings and every rule on the base allow.
- **The speed bumps** are the AGENTS rule, the Claude ask rules, the Codex prompt rules and the hooks of Codex, Cursor, Gemini CLI, Copilot and Antigravity, and the OpenCode ask rules (`core/guard.json`,
  rendered by `core/lib/guard.mjs`, one decision for every tool). They stop an agent that follows the rules and makes an honest mistake. They are not a boundary:
  `bash -c "..."` inside a script, a script file, `$(...)`, `git -C <dir> push`, `git -c k=v push`, a variable holding the command,
  an `env`, `command` or `sudo` prefix, a subshell, a line continuation, `gh pr -R o/r merge`, a path to `protect.mjs` that is not
  the relative one, a heredoc marker inside a multi-line quoted string (it hides the lines after it), or another tool all get past them. Writes to the default branch through the API (`git/refs`, `merges`,
  contents, GraphQL `mergeBranch` or `createCommitOnBranch`) are neither covered nor probed.
- **The bypass** exists on purpose: the repository admin may merge past the checks when the owner explicitly asks. An agent that
  runs with the owner's admin token has that right too. The ruleset therefore cannot stop an agent that uses the admin token for
  an API merge or `gh pr merge --admin` (see the table). Only the rules above, the ask/prompt rules and the owner's attention do.
- **The review gate** checks unresolved threads, pending external reviews, and GitHub's native `CHANGES_REQUESTED` state on the exact head. A submitted GitHub review (or a named external result) provides evidence of review without relying on an exact phrase. `--self-checked` still requires a submitted review of the head and a risk-eligible diff. A neutral comment cannot clear an explicit changes-requested decision. A comment's wording is interpreted by the agent, not verified by the script; a `COMMENTED` review does **not** prove approval. GitHub's branch rules can enforce independent human approvals.
- **Review judgment is not independently verifiable.** The agent that has the review must read it, act on all findings and refuse to merge while a blocker remains, even if the structured gate is green. Format variants do not override explicit GitHub requests for changes.
- **Known ceiling:** `merge` checks that the branch is up to date, reads that again right before `gh pr merge`, and passes
  `--match-head-commit`; a push to the base branch in the instant between the second read and GitHub's merge is still not caught.

## GitHub Free and unprotected branches

Native branch protection and rulesets are optional. GitHub Free private repositories lack these controls; public Free repositories can use them. The merge script still verifies the exact head, review evidence, status, unresolved threads and up-to-date base. Only an explicit GitHub plan restriction on the effective rules endpoint allows using repository merge-method settings alone; arbitrary authorization failures, missing endpoints and outages remain blockers. GitHub itself must accept the ordinary merge. The guard is advisory, never a substitute for server-side enforcement. Without a native rule a direct push or merge outside TicketFlow can bypass its checks; use a separate review account and manual approval for additional process assurance, not as a claimed hard boundary.

## Two ways to run

- **Standard.** The agent works with your credentials (or a token of the same power). Everything above holds, and it is auditable,
  not independent: the agent can post the review of record under the account `merge` trusts. Outsiders cannot set a verdict; the
  agent itself is not kept out.
- **High-assurance.** The agent runs as a separate account with `write` access (not `admin`, and not the owner's). You set these in
  the repository ruleset by hand (an agent never writes them; `protect` keeps them when they exist): required approvals of at least
  1, dismiss stale approvals when new commits are pushed, require approval of the most recent reviewable push, and require
  conversation resolution. You approve on GitHub; the agent then names you with `--reviewed-by '<your login>'` (your approval is a
  result `pr-wait` lists). GitHub, not a script, stops a merge the agent's account made without your approval.
  Optional: bind the required `CI / Gate` check to the GitHub Actions app, so a hand-posted status cannot satisfy it (not probed here; it also
  turns the local fallback off, because a status posted by `local-verify` is not from that app). An agent on a GitHub App token
  cannot say who it runs as (`gh api user` fails): `pr-wait` and `merge` both refuse it, which is not probed here.

## The quick gate and token scopes

The verify job has `issues: read` (the scope step reads the named tickets' labels to know the flow). The post-merge `report` job is the only job with `issues: write`; it has no checkout and no secret, runs only for a failed `workflow_dispatch`, and refuses a commit that is not 40 hexadecimal characters. A dispatched run verifies the `sha` it is given (`merge` passes the merge commit), never deploys and posts the gate for that sha; starting one needs write access. The quick command and docs patterns come from the base side's config, and the flow from the named tickets' labels with the strictest ticket winning (`merge` re-checks it); the test selection follows the pull request's own tree, so a test it adds next to its own code counts as new, not as coverage, and review controls the rest.

## Mode off

Off disables automatic TicketFlow orchestration, review and merge policy. The generated entry block is a short off notice, owned Claude permissions and Codex prompt rules are removed, and generated guard hooks are removed. New installations record only Claude permissions actually added by TicketFlow; older manifests may overstate ownership of identical preexisting rules, so review them before removal. Customized guard commands (including combined commands) and older OpenCode asks without ownership metadata require manual review. Off/uninstall remove only recognized command invocations, preserving separate unrelated hooks. Claude's standalone skill disables automatic model invocation in off; other hosts rely on explicit-only descriptions and the mode check. Explicit standalone methods remain available. Release the TicketFlow status requirement after merging the off configuration (see [WORKFLOW.md](WORKFLOW.md#modes)). Ordinary GitHub rules and independent repository instructions remain in force. Release checks effective branch rules, including inherited requirements, without editing organization rules. Explicit plan unavailability with no readable remaining gate is a reported no-write transition; arbitrary access failures are not proof that protection is absent. No agent should claim complete disablement when a remote rule, an unreadable protection state or stale user-owned instruction remains.

## Local efficiency data

Adaptive efficiency is opt-in. The learner reads only explicitly selected captures or an owner-approved curated directory; it does not scan all host history or launch model calls. The state contains hashes (including worktree identity), completion and timestamp metadata, fixed command observations, tool names and optional source directory metadata, not transcript text. Incomplete observations can veto recommendations but do not establish positive evidence. Contradictions from resumed captures are retained conservatively; the learner retains a bounded recent evidence window. It lives in the Git common directory, outside tracked code, shared by linked worktrees. Capture refuses direct protected operations recognized by the enabled guard, including those that need a host approval; run them directly. It is not a shell sandbox and cannot inspect arbitrary child scripts. Local file permissions and atomic replacement are not a defense against a user or process already able to modify Git metadata. Captures are untrusted; do not execute their content or treat a learned suggestion as a policy. Tool pruning remains an optional owner-reviewed fresh-session flag, never an automatic settings edit. Private temporary check logs and local verification logs can contain sensitive command output; raw local verification output is never automatically posted to a PR; protect and remove them when no longer needed. See [Token budget](TOKEN-BUDGET.md) for limits and cleanup, and [Uninstall](UNINSTALL.md) for the learned-state removal step.
