---
name: engineering-method
description: Use when writing, fixing, debugging, refactoring or reviewing code ("fix this bug", "build X", "review this diff", "audit the repo", "list the shortcuts"), and before saying work is done.
---

# Engineering method

Read mode first. In `off`, use this only on explicit request, without ticket, branch, PR, forced review or merge policy. Follow repository and user instructions.

- Read `.ticketflow/custom/engineering-method.md` if it exists (it overrides this file). Use your stub's action map or `.ticketflow/agents-map/generic.md`.
- While TicketFlow is enabled, a request to ship a change (fix a bug, build, refactor) is ticket work: find or create its ticket (`create-ticket` searches first), then `implement-ticket`. Without a ticket (mode off and explicitly requested, the user says so, or nothing ships: an investigation, a diff review, an audit, a local experiment), apply only relevant techniques. No branch, commit, PR or merge unless requested. No other plugin's planning, approval, branching, review or merge process runs on top.
- Ask only about material decisions (product, data, security, money); state reasonable assumptions for the rest.

For nuanced cases only, read the matching section of `engineering-reference.md` in this skill directory (planning, design, debugging/delegation, verification or reviews). Do not preload it for routine work.

## 1. Understand and plan

Read the relevant code and scoped docs. Clear request: proceed. If intent or a consequential choice is unclear, ask the one question that matters, with a recommended default or 2-3 real alternatives. Do not reopen settled decisions.

**Plan in proportion.** Dispatch `ticket-planner` with the request, relevant paths and decisions when: (1) high or critical risk; (2) a consequential design choice remains; (3) the change is cross-cutting (subsystems or files with materially coupled behaviour, not just file count); (4) root cause unclear after reproduction and a trace; (5) two failed attempts at the same failure; (6) the user asks. Escalate if scope grows. Otherwise a short inline plan is enough; a trivial change needs no separate plan. Record decisions in the ticket or final report. Standalone work can plan inline if delegation adds no value; ask or escalate on genuine risk.

## 2. Smallest complete change

Prefer not adding a speculative feature, then reuse existing code, standard library, native platform feature, existing dependency, and finally new code. Count maintenance, not just lines. Cover callers, config, tests and validation; preserve security, data-loss protection and accessibility. A deliberate limitation gets `shortcut: <limit>, <when to revisit>`, never for a required behaviour or safety gap.

Keep changeable values in one authority and isolate real external dependencies behind small seams; modular by default, never speculative. Apply only enabled practices relevant to the request/diff; load their procedure or reference on demand, not the entire catalog. Treat inapplicable practice checks as not applicable, without extra work.

For structural changes consult `.ticketflow/docs/ARCHITECTURE.md` and use its walk test only when useful. Preserve existing layout unless migration is justified and approved.

## 3. Test and debug

- Bug: reproduce and identify the root cause from the full error, recent changes and code trace. Fix the shared cause.
- Non-trivial logic: see a test fail for the right reason, then pass. For trivial/docs/generated changes verify the effect instead. Test behaviour and trust-boundary negatives.
- After repeated failed fixes, seek a different diagnosis rather than blind retries; consult the planner if needed.
- Work in one context. Delegate broad read-only research or genuinely hard independent work; never edit a helper's files concurrently. A high-risk plan's `review: task` is reviewed in diff mode before dependent work. Ticket leads keep one specialist slot; respect host and user limits.
- Never delegate a deterministic command, lookup or small task. Batch related edits and review fixes. Share relevant paths, verified SHAs and compact facts, not transcripts or pasted diffs.

## 4. Verify

Run the checks that prove the change. For noisy deterministic checks, optionally use `node .ticketflow/scripts/capture.mjs -- <command> [args...]`; inspect full logs or use `--show-output` when needed. Do not wrap protected operations. Sweep the diff for violated invariants; verify a helper's claims yourself. Every success claim names the check and result after the last relevant change. List unavailable evidence as "Not checked".

## 5. Reviews

- Receiving: verify each finding against code, fix it or explain why not. Decline unrelated features (YAGNI).
- PR while enabled: a requested PR review uses `pr-reviewer` (one posted review); own PRs use implement-ticket steps 5-6. In off, report locally unless posting is requested.
- No PR: use diff mode for a diff or plan task, audit mode for a repository audit. Delegate a strong reviewer when warranted, otherwise review in the current context; no posting.
- Shortcut debt: `node .ticketflow/scripts/debt.mjs [path]` lists limitations and missing revisit triggers.

## 6. Report

What changed, evidence, Not checked, material decisions and shortcuts. Without a ticket, finish with the report; commit, push or open a PR only on request. Enabled PRs follow implement-ticket steps 5-6 without ticket references; off uses normal repository rules. A merge request is not a review.

For run-cost or incident analysis, consult the ticket Run line, PR timeline, commits and available usage records. Report repeated, ignored or missing steps with evidence; do not infer usage or change files.
