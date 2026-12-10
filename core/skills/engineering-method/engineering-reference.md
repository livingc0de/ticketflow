# Engineering reference (load only the relevant section)

Use this alongside [the engineering method](SKILL.md) when a routine rule is insufficient. Read `.ticketflow/custom/engineering-reference.md` if present. It adds detail, not another lifecycle, checklist or approval stage. The canonical skill and repository rules retain precedence; off permits explicit standalone methods only.

## Planning and decisions

- Read the touched code and docs before asking questions. For a vague or risky request, briefly restate the intended outcome and ask the question that most changes the solution; explain why. Offer 2–3 defensible options with consequences and a recommendation only for a real choice. "Go" or "your call" accepts the stated defaults.
- Judge risk from the actual change, not request length or arbitrary file counts. Access control, money, migration, concurrency, legal obligations, production configuration and coupled subsystems deserve special care. A handful of tightly coupled files can be high risk; many mechanical edits may not be.
- Use the planner triggers in SKILL.md. Give a plain brief: outcome, relevant paths, observed facts, decisions, risks and expected checks. Relay only material open decisions. For ordinary changes, a short inline plan (files, approach, tests, risks) is usually enough; for trivial changes no separate plan. Escalate when the evidence or scope changes, not because a plan exists.
- Record durable decisions in the ticket acceptance criteria or final report. Do not copy the same plan into several places or layer another plugin's approval workflow on top.

## Design and implementation

- Prefer the first sufficient option: no speculative feature, reuse existing code, standard library, native platform feature, existing dependency, small local change, then least new code. Compare the long-term ownership cost of options, config, dependencies, tests, compatibility and docs; fewer lines alone do not prove simplicity.
- A complete change covers affected callers, tests, config, migration, validation and documentation. Moved code keeps its checks. At comparable cost prefer correctness on edge cases. Do not trade away required behavior, security, accessibility, validation or data-loss protection.
- A deliberate limitation is documented as `shortcut: <limit>, <when to revisit>`, never for a required safety or correctness gap. Use the existing debt utility to identify missing revisit triggers. No speculative generalized abstraction for an isolated need.
- For structural work, follow the scoped contract and cold-start walk in `.ticketflow/docs/ARCHITECTURE.md`; preserve useful existing layout and use a migration plan only when justified. Do not require numbered directories or a repository-wide map.

## Debugging, tests and delegation

- Reproduce a bug before fixing it when possible; inspect the full error, recent changes, trace the first bad value back to its source, compare a working path, and fix the shared cause rather than each symptom. If reproduction is unavailable, state the missing evidence and what would falsify the hypothesis.
- For non-trivial behavior (branches, loops, parsers, money, security, writes, concurrency), prove the test fails for the right reason before making it pass where practical. Assert observable behavior rather than internal wiring; cover a negative trust-boundary case. For trivial/generated/docs edits verify the effect instead of manufacturing tests.
- After two failed attempts, use a genuinely different diagnosis or the planner, with the failing evidence rather than a transcript. After a third failure, question the design instead of repeating the same patch. A useful diagnosis changes the hypothesis, not merely the command.
- Delegate broad read-only research to a light helper, difficult isolated problems (lock ordering, money state machines, migration) to a strong specialist with a compact brief, and independent failures only when their state/files do not overlap. Keep one specialist slot per ticket lead; parallelize plain-request helpers only within host and user limits. Never edit a helper's files concurrently.
- High-risk plan tasks marked `review: task` receive diff review before dependent work; fix blockers first. Deterministic commands, lookups and small tasks are never delegated. Send relevant file paths, exact HEAD and test evidence, not full transcripts. Preserve cache locality and batch related fixes.

## Verification and reviews

- Convert material requirements into invariant questions and sweep the entire affected diff (for example: can any allocation exceed its budget?). Verify claims and helper output independently, on the final relevant change; record the actual command, outcome and any missing evidence under Not checked.
- Capture noisy deterministic checks only when useful; keep the full log available and inspect it when the excerpt is inadequate. A successful exit alone is not evidence that a required behavior was tested. Do not wrap protected operations, suppress warnings that matter, or substitute learned advice for repository-required checks.
- Verify findings against the code, distinguish defect from optional improvement, and fix or reject with evidence. No agreement for politeness, no unrelated speculative features. A standalone diff, range, branch or plan uses diff review; repository audit uses audit review; delegate a strong reviewer only if the task warrants independent context. Standalone reports never substitute for required PR review evidence.
- Report what changed, verified checks, Not checked, material decisions and shortcuts with revisit triggers. No tour of every changed line. For incident/cost analysis read the Run line, PR timeline, commits and available usage records; cite what was repeated or skipped, do not infer missing usage or change files.

## Borrowed principles, adapted rather than duplicated

Superpowers: intent-first questions, proportional planning, reproducible debugging and evidence-based verification. Ponytail: smallest complete change, explicit shortcuts and restrained delegation. ICM Architect: bounded context routes and cold-start checks, not a prescribed folder layout. TokenEconomizer: compact deterministic output, scoped evidence, cache locality and optional learning, not mandatory hooks, model calls or a second agent workflow. See [token budget](../../docs/TOKEN-BUDGET.md) and [architecture](../../docs/ARCHITECTURE.md) for the corresponding details.
