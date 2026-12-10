---
name: adaptive-efficiency
summary: Optional local session learning, bounded loop warnings and evidence-based tool pruning suggestions without extra model calls.
question: Enable optional local adaptive efficiency?
detect: Recommend no by default; enable only with owner consent to explicit local capture import and local check tracking.
---

# Practice: adaptive-efficiency

A small deterministic adaptation of TokenEconomizer, independent of tickets and orchestration. No unapproved or background scans, external dependencies, session hooks, automatic model calls or settings edits.

## What enabling it adds

- One AGENTS line. Read the compact local report once per active engineering session, not per ticket or tool call.
- Learn from completed, explicitly selected Claude Code native JSONL / stream-json and Codex exec JSONL captures using the core script. A narrow allowlist of command repairs avoids injecting instructions from untrusted logs. Three completed sessions in the same worktree are needed; dated contradictions reset evidence and undated contradictions withhold advice. Native logs need explicit completion confirmation. Optionally authorize a directory of completed captures for bounded foreground refresh on later reports. Recent evidence rolls forward (up to 1000 sessions); contradictions from resumed logs are preserved. Backdated captures can be imported explicitly.
- Optional repeated-failure warning for captured checks; pruning is a recommendation, not automatic denial.
- Instructions, commands, limitations and cleanup: [TOKEN-BUDGET.md](../../core/docs/TOKEN-BUDGET.md) in the source; installed at `.ticketflow/docs/TOKEN-BUDGET.md`.

## Extend it

Document local workflow choices in `.ticketflow/custom/adaptive-efficiency.md`. This is not a place to copy transcript content or secrets. No extra PR checkbox or mandatory review.

## Origin

Inspired by [TokenEconomizer](https://github.com/microsoft/TokenEconomizer), especially evidence-gated micro-skills, history import and bounded loop intervention. Independently implemented; no upstream code copied.
