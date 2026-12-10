# The quick flow

`.ticketflow/custom/quick.md` adds to and overrides this file when the step 1 call listed it. It replaces the parts of `SKILL.md` it names; every other step, gate and floor of `SKILL.md` stands (merge only through `merge.mjs`, no admin bypass, always-review paths get a real review, the exact-head gate).

**When it applies:** the `mode` printed by the step 1 call is `quick`, or the ticket has a `Flow: Quick` label; never for a `Tier: Critical` ticket or a `Flow: Advanced` label (`risk` prints `Flow:` for the pull request). The user saying "do this one quick" or "advanced" adds that label with the claim (`claim <N> --label 'Flow: Quick'`); the label is what CI, `local-verify` and `merge` read.

## Replaces steps 1 and 2 (claim, plan)
- Read the ticket once (reuse verified facts); refresh only when the facts change. Claim with about 4 lines: the tier, `Flow: quick`, one `Planning:` line (planner triggers are unchanged: a `high` ticket still gets the planner; a `normal` or `low` one a 3-8 line inline plan kept in your own context, not in the comment).
- No `queue.mjs` call in step 5.2.

## Replaces step 5 (pull request and review)
1. Short PR body, not the template: `Ticket #<N>`, `Flow: quick`, the `Planning:` line, 2-4 summary bullets, `Verification:`.
2. Verify as step 4 says; with `verify.quick_command` the gate runs a filename-selected subset or the full fallback.
3. One `pr-wait`; if review activity or a gate error needs handling, use `review-wait.md`. Reuse an adequate external review (High needs risk coverage); otherwise `Lane: self-check` for Low/Normal, or dispatch `pr-reviewer` once at the suggested class. Brief it with the verified head, criteria and decisions; read more only as needed.
4. **Default budget: one fix round.** Batch every finding of the review and of any external result, fix, push once (draft first in `tiered` mode), answer each listed thread with `thread.mjs`. The fixed head's record: `merge --self-checked` when it accepts the delta, otherwise one `pr-reviewer` delta review.
5. A small actionable blocker may justify one extra round; report why. Stop if stalled or scope grows; never merge with a blocker. Defer useful non-blocking work to one follow-up issue, not speculative nits.

## Replaces step 6 (merge)
`node .ticketflow/scripts/merge.mjs <PR>` as soon as the gate is green and the review is done, using step 6's review flags and owner-confirmation exception for inline-only review. Read its `Full run:` line: `started` needs nothing; `not started (...)`: run the printed command.

## Replaces step 7 (handoff)
One handoff comment of about 8 lines; optional Run line as in step 7 (`flow quick`, actual rounds, reason for any extra round).
