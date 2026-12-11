# CI Gate

The gate answers one question: *may this pull request merge?* Instead of many required checks that drift over time, TicketFlow
asks for exactly one green status on the pull request's latest commit. Your CI posts it after your normal checks pass; docs-only
changes get it without the heavy work; and when GitHub Actions can't run at all, a careful local fallback can post it instead.

The merge gate is one commit status on the pull request's head commit, named by `gate.context` (default `CI / Gate`).
The verdict is that status alone; `merge` and `pr-wait` always read it, and native branch rulesets can require it where supported. Free private repositories and intentionally unprotected repositories retain all TicketFlow merge checks but have no independent native enforcement. Config keys: [CONFIG.md](CONFIG.md).

With `mode: off` ([WORKFLOW.md](WORKFLOW.md#modes)) every pull request takes the Actions route whatever `verify.mode` says, and the local-only scope step is skipped (it reads the base side of the pull request's config, like the scripts read the default branch's), so ordinary verification runs through Actions (the existing docs-only optimization can still apply). The retained CI may still post the TicketFlow status, but it is no longer a required TicketFlow gate after the approved remote release. Automatic quick follow-up failure tickets are disabled in off mode. The local gate publisher refuses off mode, including the refused-Actions fallback; run ordinary repository checks instead. A transition PR still uses its enabled base checkout until merged.

## Releasing the Gate (TicketFlow Fully Off)

With `mode: off`, `protect.mjs --release-gate` (plan: prints the change and exits 1) and `protect.mjs --apply --release-gate` remove only `gate.context` from the required status checks of the one repository ruleset that covers the default branch; the whole rule goes when the gate was its only context. The pull request, no-deletion and no-force-push rules, other required checks and the bypass actors stay, and so do classic protection (warned about, to remove by hand) and organization rulesets. `--apply` prints the current ruleset as a rollback copy, writes it, and exits 1 unless the read-back no longer requires the gate. The flag is refused unless `mode` is `off` and cannot be combined with another `protect` flag. Without a repo ruleset gate, it prints `nothing to release`; a classic protection still requiring the context returns 1 for manual resolution. The effective branch-rules endpoint is checked after repository-level release (or when there is no repository gate); any remaining inherited gate returns 1, and an API error or unreadable effective rules returns 2. Organization rules are never modified. Explicit GitHub plan restrictions on otherwise unavailable native protection permit a no-write off transition, provided no readable classic or inherited gate remains. Ambiguous permissions and API failures still block verification. Switching back on: `mode.mjs set advanced`, merge, then `protect.mjs` (plan) and `--apply`, which adds the gate to the ruleset again. `doctor` reports a protection difference as a warning while the mode is `off`.

## Status, Not Check

- The verdict is the **status** `gate.context`. The job that runs the work is a **check** named `gate.check` (default `Verify`).
  The two names must differ: a check and a status with one name would both be required.
- A status can be posted by the CI job, by the normal local-only run, or, when Actions refuses to run the job, by `local-verify`. `pr-wait` reads the
  Actions workflow-runs and jobs APIs only to tell a run that never reached a runner or step from a real red one; for a
  pull request it also resolves workflows that ran on GitHub's temporary merge SHA through the exact PR head association.
  The commit status remains the verdict.
- The rendered workflow posts the status in the last step of the job, on the head commit (never the test merge commit), with
  `if: always()`, so a timeout or a cancel posts a failure too. That step is skipped when the scope step selects the local route
  (`route=local`: a tiered Low/Normal run, or a same-repository pull request in `verify.mode: local`); there `local-verify` posts the gate instead.
- Every run, docs-only or not, first checks the agent stubs (`gen-stubs --check`, the checked-out copy): a stale or hand-edited stub
  fails the gate. The local fallback does the same before its inherited or docs-only result or its verify command.
- Verify mode (`ci`, `tiered` or `local`) is described in [WORKFLOW.md](WORKFLOW.md).

## Description Contract

Whatever posts the status writes one of these descriptions; `inherit` and `pr-wait` read them.

- `Actions run #<run id>`: a full run by Actions. A failure with this description is final.
- `Actions run #<run id>, docs only`: Actions, docs-only diff.
- `Local run on <host> (<arch>, Node <version>)`: a full local run (explicit `local` mode, routine tiered Low/Normal, or fallback). A failure whose description starts with `Local ` can be re-run
  locally while Actions still refuses the job.
- `Local check on <host>, docs only`: local, docs-only diff.
- `Local fallback run on <host> (<arch>, Node <version>)`: an Actions-refusal fallback in tiered CI route.
- `Local fallback check on <host>, docs only`: a docs-only tiered CI fallback.
- `Actions quick run #<run id>`, `Local quick run on <host> (...)`, `Local fallback quick run on <host> (...)`: the quick gate, a subset of the tests ([below](#the-quick-gate)). It is valid only while the pull request's flow is quick, and it is never inherited.
- `Inherited from <sha7>: only docs merged from <default_branch>`: the result of the full run at `<sha7>`.
- `Local check on <host>, agent stubs out of date`: a failure the local fallback posts when `gen-stubs --check` fails; no verify command ran. Run `gen-stubs`, push, and the next run replaces it.

Only `Actions run` and `Local run` count as a full run to inherit from. Tiered CI-route runs do not inherit a local result. These descriptions are generated by TicketFlow scripts, unlike human review comments, and are only route-consistency hints, **not cryptographic proof of who ran the tests**. GitHub branch permissions and required checks provide actual access controls. GitHub shows at most 140 characters. An unrecognized
description is safe: `inherit` finds no full run (the pull request gets a normal one), and `pr-wait` reads a failure with it as final.

## The Quick Gate

With `verify.quick_command` set, a pull request whose flow is quick ([WORKFLOW.md](WORKFLOW.md#modes)) runs a filename-based subset of tests that may cover its change, as the same required gate status. The selection (`core/lib/quick.mjs`) takes the changed test files and, for a changed code file, the tracked test files with the same stem; it runs the full `verify.command` instead whenever it cannot tell: a deleted test, a changed test helper or fixture, nothing selected, nothing tracked, more than 200 tests, an unsafe path, an unreadable ticket, or any read error. Where it runs follows `verify.mode`: `ci` and a tiered High pull request on Actions (`Actions quick run`; the scope step reads the **base** side's config, so `verify.quick_command` and `docs_only` come from the base, while the selection follows the pull request's own tree and its named tickets, and review controls the rest), a tiered Low/Normal or `local` pull request through `local-verify` (`Local quick run`), forks on Actions. The ci.yml `Verify` step of an existing repo gets `&& steps.scope.outputs.quick != 'true'` in its `if:` (`doctor` warns when it is missing); without it both commands run. `merge` and `pr-wait` refuse a quick gate when the flow is not quick (a Critical ticket, a `Flow: Advanced` label, another mode), and `local-verify` posts nothing when it changed during the run.

For repositories that deploy from the default branch, set `verify.full_before_merge: true` to run the full suite before merging whenever the same full-run reasons apply. A small, covered change can still use the quick gate. Both `pr-wait` and `merge` revalidate quick evidence against the current policy; a quick status cannot authorize a merge when full verification is required. This is provider-neutral and does not change deployment settings.

After a quick merge, `merge` decides from facts whether the default branch also needs the full suite: a High tier ticket, an always-review path, a dependency file, migration, shared config, CI or verification file (`gate.ci_files` too), more changed code lines than `review.self_check_max_lines`, code with no matching test, an undeterminable selection or an unreadable file list. If so it starts one `workflow_dispatch` run of `ci.yml` on the default branch for the merge commit (`Full run: started ...`; a failed start prints the exact `gh workflow run` command and the merge stays merged), and a red result opens one issue naming the commit (the `report` job, the only one with `issues: write`, has no checkout; it also reports a red push run on the default branch). With `deploy_branch` or a push run on every push the push run is the full run. Code covered only by tests the pull request itself adds, and an incomplete file list, count as reasons. A dispatched run never deploys. The agent or the user can start a full run any time with `gh workflow run ci.yml --ref <default_branch> -f sha=<sha>`.

## Docs-Only Pull Requests

`docs_only.docs` lists regexes for documentation paths, `docs_only.code` regexes for paths that are code even if they match.
A pull request is docs-only when every changed path matches `docs` and no code pattern. Anything unlisted, an empty list, a control
character in a name, or a config error is code: a doubt runs everything. Built-in floors (always code): [CONFIG.md](CONFIG.md).

In the workflow, the `scope` step decides this on the test merge commit. For a docs-only pull request it sets `skip=true` and a
description; the repo section's steps (every one carries `if: steps.scope.outputs.skip != 'true'`) are skipped, and the last step posts
`success` with the docs-only description. A failed scope step means a full run.

## Inheritance

With `gate.inherit: true`, a pull request that is only updated with the default branch (`gh pr update-branch`: one merge, parents
`[previous head, default branch]`) keeps its green result when everything merged in is docs-only, instead of a new full run. The
previous head (or the full run an earlier `Inherited from` status points to) must hold a full-run `success`, and every change since
must be docs-only. Never inherited: a pull request that changes a CI file (the built-in floor in [CONFIG.md](CONFIG.md) plus
`gate.ci_files`), more than 20 incoming default-branch commits, or 300 or more files in a diff. Any failed read, or a head or base
that moved while reading, is a normal run. The check reads only through `gh api`, as data, and nothing from the
pull request is installed or run for it.

## Tiered Verification

With `verify.mode: tiered`, the PR's ticket labels and changed paths choose the route: Low/Normal, safe paths and complete metadata use a clean local full verification; High/Critical, Security, changes to verification infrastructure, missing tickets (unless `ticketless_policy: risk-based`) or unreadable metadata require Actions. Application-specific paths remain advisory for agent tier assessment, not implicit CI-routing rules. A draft PR skips the Actions job until marked ready. For local routes, `local-verify <PR>` posts the existing status before the PR becomes ready; the later lightweight Actions job confirms it and skips expensive checks without replacing the locally posted gate. This still consumes a small amount of runner time, rather than zero Actions minutes. On every PR head, `pr-wait` and `merge` reject a green status from the wrong route (so changing a tier after a local green status cannot authorize a High/Critical merge). `verify-route <PR>` prints the route before verification.

Use `verify.ci_only_paths` for paths that require checks unavailable locally (for example platform-specific integration tests). In enabled modes these paths require a real full Actions run, including renamed paths, and cannot use docs-only, inheritance, quick selection or local fallback. The policy also applies in `local` mode; route with `verify-route`. Configure actual CI test steps in the repository-owned workflow. A failed or refused Actions run on these paths must be resolved rather than bypassed.

With `verify.mode: local`, `local-verify <PR>` is the only full verification for a same-repository pull request. It posts the exact-head `Local run` or `Local check` status and then marks a draft pull request ready, so the run that "ready for review" starts finds the gate (a ready pull request on the local route with no local gate gets a `Local gate:` note from `pr-wait` instead of a wait); the generated pull-request workflow skips the install and verify steps for that route, so GitHub does not rerun the configured command. Fork pull requests use Actions because local verification refuses fork heads. `pr-wait` and `merge` accept the matching local or Actions source on the exact head.

## Local Fallback

When Actions refuses the job (a workflow ends before a runner or step, or a job is queued 20 minutes without a runner or step), `pr-wait`
exits 3 and prints `Fallback: allowed`. Then, by hand and never by a timer, `local-verify <pr | sha>` runs `verify.command` in a
clean worktree of the exact, up-to-date head and posts the result as the status (and one comment on a pull request).

The recovery sequence is:

```sh
node .ticketflow/scripts/pr-wait.mjs <PR> --once --ci-only   # exit 3: Fallback: allowed
node .ticketflow/scripts/local-verify.mjs <PR>                # posts CI / Gate
node .ticketflow/scripts/pr-wait.mjs <PR>                    # confirm the gate and reviews
node .ticketflow/scripts/merge.mjs <PR>
```

A pull request that changes `.github/workflows/` never gets the fallback. GitHub runs a pull request's workflow from its merge
commit, so a broken workflow fails at startup exactly like a refusal; `pr-wait` exits 1 and the pull request needs a real Actions
run. A failed or incomplete read of its file list allows nothing. A run waiting for approval (`action_required`) is not a
refusal: approve it.

The local command is intentionally separate from `pr-wait` and `merge`: it runs tests and posts a gate only after two fail-closed
refusal checks. A billing or spending-limit refusal is therefore not a reason to stop (Free users may also choose tiered or local verification before running out of included Actions minutes), but neither is it an automatic permission to
merge without local verification.

- Fail-closed: nothing is posted unless `pr-wait <target> --once --ci-only` exits 3 both before and right after the run, on the same
  head. A timeout, a moved head, a head behind the default branch (it runs `gh pr update-branch` and stops) or any doubt posts nothing.
- Exit 3 (refused): the fallback is not allowed, a fork, another base, or the runtime in the checkout differs from
  `origin/<default_branch>` (scripts, lib and `.ticketflow/config.json`, untracked files included), so a pull request cannot widen
  or neuter its own fallback. Run the default branch's copy of the script.
- A failure is posted too, so the gate is red at once. Raw output stays in a private local log; the PR receives only a concise failure summary. Concurrent verification of the same head refuses to disturb the active checkout. If a process was killed and left a `.lock` directory, inspect the active processes before manually clearing it. A red that got a runner or ran a step on Actions is never replaced.
- For a pull request it first tries to inherit (with `gate.inherit`), then a docs-only `Local check`, otherwise it runs the verify. A bare sha always gets a full run.
- A passing default-branch commit moves `deploy_branch` (when set) with a plain push, never forced. A push rejected as
  non-fast-forward leaves the branch where it is; any other push error exits 1. The workflow's `Advance Deploy Branch` job does the
  same when Actions runs. `ci.push_paths` must be `null` or `[]` while `deploy_branch` is set.

## Renaming the Gate Context

Without a flag, `protect` only ever adds required contexts. To move an existing repository from an old context to `gate.context`,
change `gate.context` on a branch (or sync to a release that renames it), render, and open the pull request. Then, on the owner's yes:

- **CI runs the job:** its gate is posted under the new name, which the ruleset does not require yet. From that branch's checkout run
  `protect.mjs --apply --replace-context <old>`, then merge with `merge.mjs` right after.
- **Actions refuses the job:** the local fallback runs the default branch's runtime, so it posts the old name. Merge first with
  `merge.mjs` from the default branch's checkout, then, right after, pull it and run `protect.mjs --apply --replace-context <old>` there.

Show the plan first (the same command without `--apply`: `[<old>] -> [<new>]`). Add `--migrate-classic` when a classic protection
requires `<old>`; `--apply` refuses without it, since it would still block every pull request. Undo: `--replace-context <new>` after
setting `gate.context` back. Other open pull requests post the new name once they update. `<old>` must not be `gate.context`, and
an org-level ruleset is never touched.

## Security Notes

- The workflow checks out with `persist-credentials: false`; only the scope step and the last step get a token, so no install script
  or test can post the gate itself. A pull request that edits the workflow or the runtime runs its own copy of the scope step: review
  is the control.
- `local-verify` runs the code under test as you, in a clean environment (`HOME`, `PATH` and `CI=true` only) with a shared `.git`:
  it is not a sandbox. Run only branches you would run anyway.
- A hand-posted status forges the gate: the agent guard asks or blocks it ([SECURITY.md](SECURITY.md)).
