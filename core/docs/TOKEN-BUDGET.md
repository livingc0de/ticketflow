# Token budget

Every word an agent loads costs time and money, and crowds out the code it should be thinking about. So TicketFlow keeps the always-loaded text small and puts detail in files read on demand.

## What is always loaded

- The **AGENTS block** between `ticketflow:begin agents` and `ticketflow:end agents`: about a dozen lines, plus one or two lines per
  enabled practice. Keep it at about 25 lines or fewer.
- The **name and description** of every skill and role stub. A description is a "Use when..." trigger of at most 300 characters
  (`gen-stubs` rejects a longer one), never a workflow summary.
- With `mode: off`, the entry block is a short notice. Stub names and descriptions remain discoverable for explicit standalone use; no lifecycle skill should run automatically.
- Your own AGENTS.md, CLAUDE.md and rules: yours to keep short ([EXTENDING.md](EXTENDING.md)).

## What is loaded on demand

- The body of a skill or role, when it runs (the stub only points at it). `implement-ticket` is the largest; its after-merge steps,
  the reading of `pr-wait` results, resuming a started ticket and dispatching the planner each sit in a separate file read only when that case comes up.
- `engineering-method`: the method for any code change, review or audit, with or without a ticket. It is read when code is written or reviewed, so a ticket loads it once, at step 3; a plain request loads only it.
- `orchestrate-tickets` (optional, [WORKFLOW.md](WORKFLOW.md)): its stub description is one more always-loaded line per agent; its body is read only when you ask for several tickets. The orchestrator holds only the
  queue output and each lead's `Result` line; every ticket's context lives in its own fresh lead, not in the orchestrator.
- `custom/<name>.md`, only with its skill or role.
- `.ticketflow/docs/` (these files) is reference: never auto-loaded, read only when someone opens it.

## Rules that keep it small

- One home per rule: the protocol lives in the skills and these docs, not repeated in AGENTS.md.
- Briefs to sub-agents are compact: a ticket number, the files and the report wanted, never a transcript.
- Model and effort sit in the generated stubs, so a role runs at its class and effort without being told.
- Plan in proportion to the tier: the strong planner only on a trigger, otherwise a short inline plan ([WORKFLOW.md](WORKFLOW.md)).

## What a quick ticket loads

The quick flow adds one on-demand file, `implement-ticket/quick.md` (read at step 1 when `mode` is `quick` or the ticket has a `Flow: Quick` label; about 2.7 KB). In return the ticket is read once, there is no `queue` call, the claim and handoff comments are short, the review is one pass on the diff with at most one fix round, and `claim --label` and `verify-route --ready` replace two separate GitHub calls in every flow.

## What a ticket loads

A stub's description is loaded at the start of every session; the rest of the stub and the skill only when it runs. A ticket loads
`implement-ticket` and, at step 3, the method as a second file, in return for the same method being available to every plain request.
Adding a tool (Cursor, Gemini CLI and so on) adds its own stubs for that tool only. No skill, role or action map is above the
20,000-byte ceiling a test enforces.

## Reduce real context cost, not just tool count

- A command's returned text and repeated conversation context consume input tokens; command execution itself is not model tokens. Batch independent short reads and use deterministic scripts to combine calls. Never replace a complete error, security evidence, user comment or diff with a misleading truncation.
- Read file paths and relevant ranges before full files; do not echo a plan or patch back into the parent prompt. Pass immutable paths, head/base SHAs, known decisions and the checkable result to helpers. Same-shaped small tasks share one implementation/fix context.
- Use `node .ticketflow/scripts/capture.mjs -- <command> [args...]` for noisy deterministic checks: retain the full log outside the repo, report exit status and bounded failure output. Read the log on demand if the excerpt is insufficient. Never capture secrets intentionally.
- Keep the one durable claim and one final handoff; avoid intermediary GitHub comments unless a decision/blocker, changed scope, dependency or recovery state genuinely requires it. Record fix-round details in the PR and final handoff, not in repeated copies.
- Context cache reuse depends on provider/harness; avoid changing models or large static instructions mid-run for minor tasks. Prefer one session for routine work, and isolate genuinely high-risk reviews.
- After repeated identical failures, stop blind retries, inspect the full error, compare evidence and escalate diagnosis. Borrowed ideas: [Anthropic's session guidance](https://claude.com/resources/articles/maximizing-the-value-of-your-claude-code-sessions) and [TokenEconomizer](https://github.com/microsoft/TokenEconomizer) (bounded output, narrow tool selection, reusable task knowledge, failure-loop intervention). Do not install a second orchestrator or silently prune evidence.

## Measuring

- The size of the always-loaded files: `wc -c` on the stubs, and `wc -l` between the AGENTS block markers.
- In Claude Code, `/context` shows what a session loaded.
- The **Run line** on every ticket's summary comment records tier, models, review rounds, CI runs and whether the fallback ran, so a
  trend (more rounds, more reruns, inline plans that grew) shows in the tickets themselves.
- Usage per ticket comes from your agent's own usage tooling; TicketFlow ships no counter. With an existing Claude Code or Codex session capture, `node .ticketflow/scripts/efficiency.mjs <capture> [--wait-log <pr-wait.log>]` generates an optional post-merge `Efficiency:` line from observed duration, input/output/cache tokens and cost. Delegated-agent coverage remains unknown. Unknown values must not become estimates. Compare review rounds, CI reruns and time waited before adding more review passes.
