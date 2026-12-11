# The Quick Flow

`.ticketflow/custom/quick.md` adds to and overrides this file when the step 1 call listed it. Only the changes below override `SKILL.md`; all other steps, gates and floors stand.

**When it applies:** step 1's effective flow is quick; never for a `Tier: Critical` ticket or `Flow: Advanced`. Record a user-requested override with the claim as step 1 says; `risk` prints the PR's effective flow.

## Changes to Steps 1 and 2 (Claim, Plan)
- Read the ticket once (reuse verified facts); refresh only when the facts change. Claim in about 4 lines: tier, `Flow: quick`, `Planning:`. Keep any inline plan in context, not the comment; planner triggers are unchanged.
## Changes to Step 5 (Pull Request and Review)
- No `queue.mjs` call in step 5.2. Create the PR as in step 5, with a short body instead of the template: `Ticket #<N>`, `Flow: quick`, `Planning:`, 2-4 summary bullets, `Verification:`. Step 4's verification route still applies; `verify.quick_command` selects tests by filename or falls back to full verification.
- One `pr-wait`; if review activity or a gate error needs handling, use `review-wait.md`. Reuse an adequate external review (High needs risk coverage); otherwise `Lane: self-check` for Low/Normal, or dispatch `pr-reviewer` once at the suggested class. Brief it with the verified head, criteria and decisions; read more only as needed.
- **Default budget: one fix round.** Batch every finding of the review and of any external result, fix, push once (draft first in `tiered` mode), answer each listed thread with `thread.mjs`. The fixed head's record: `merge --self-checked` when it accepts the delta, otherwise one `pr-reviewer` delta review.
- A small actionable blocker may justify one extra round; report why. Stop if stalled or scope grows; never merge with a blocker. Defer useful non-blocking work to one follow-up issue, not speculative nits.

## Step 6 (Merge)
Use `node .ticketflow/scripts/merge.mjs <PR>` as in step 6. Read its `Full run:` line: `started` needs nothing; `not started (...)`: run the printed command.

## Step 7 (Handoff)
One handoff comment of about 8 lines; keep the rest of step 7.
