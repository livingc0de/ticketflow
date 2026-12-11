# Token Budget

Every word an agent loads costs time and money, and crowds out the code it should be thinking about. So TicketFlow keeps the always-loaded text small and puts detail in files read on demand.

## What Is Always Loaded

- The **AGENTS block** between `ticketflow:begin agents` and `ticketflow:end agents`: about a dozen lines, plus one or two lines per
  enabled practice. Keep it at about 25 lines or fewer.
- The **name and description** of every skill and role stub. A description is a "Use when..." trigger of at most 300 characters
  (`gen-stubs` rejects a longer one), never a workflow summary.
- With `mode: off`, the entry block is a short notice. Stub names and descriptions remain discoverable for explicit standalone use; no lifecycle skill should run automatically.
- Your own AGENTS.md, CLAUDE.md and rules: yours to keep short ([EXTENDING.md](EXTENDING.md)).

## What Is Loaded on Demand

- The body of a skill or role, when it runs (the stub only points at it). `implement-ticket` routes to focused parts: advanced review cycle, `pr-wait` results, post-merge, resume and planner details. Read only the part needed at that stage; Quick never loads the advanced review cycle.
- `engineering-method`: the method for any code change, review or audit, with or without a ticket. It is read when code is written or reviewed, so a ticket loads it once, at step 3; a plain request loads only it.
- `orchestrate-tickets` (optional, [WORKFLOW.md](WORKFLOW.md)): its stub description is one more always-loaded line per agent; its body is read only when you ask for several tickets. The orchestrator holds only the
  queue output and each lead's `Result` line; every ticket's context lives in its own fresh lead, not in the orchestrator.
- `custom/<name>.md`, only with its skill or role.
- `.ticketflow/docs/` (these files) is reference: never auto-loaded, read only when someone opens it.

## Rules That Keep It Small

- One home per rule: the protocol lives in the skills and these docs, not repeated in AGENTS.md.
- Briefs to sub-agents are compact: a ticket number, the files and the report wanted, never a transcript.
- Model and effort defaults sit in generated stubs; use the selected model and proportionate effort rather than raising it automatically.
- Plan in proportion to the tier: the strong planner only on a trigger, otherwise a short inline plan ([WORKFLOW.md](WORKFLOW.md)).

## What a Quick Ticket Loads

The quick flow adds one on-demand file, `implement-ticket/quick.md` (read at step 1 when the effective flow is quick; only the differences from the shared flow). In return the ticket is read once, there is no repeat `queue` call, current coordinator queue rows can be reused (the coordinator refreshes tracker state after handoff), the claim and handoff comments are short, an adequate external review is reused or the review is one pass on the diff, with a default one fix round, and `claim --label` and `verify-route --ready` replace two separate GitHub calls in every flow.

## What a Ticket Loads

A stub's description is loaded at the start of every session; the rest of the stub and the skill only when it runs. A ticket loads
`implement-ticket` and, at step 3, the method as a second file, in return for the same method being available to every plain request.
Adding a tool (Cursor, Gemini CLI and so on) adds its own stubs for that tool only. No skill, role or action map is above the
20,000-byte ceiling a test enforces.

## Reduce Real Context Cost, Not Just Tool Count

- A command's returned text and repeated conversation context consume input tokens; command execution itself is not model tokens. Batch independent short reads and use deterministic scripts to combine calls. Never replace a complete error, security evidence, user comment or diff with a misleading truncation.
- Read file paths and relevant ranges before full files; do not echo a plan or patch back into the parent prompt. Pass immutable paths, head/base SHAs, known decisions and the checkable result to helpers. Same-shaped small tasks share one implementation/fix context.
- Use `node .ticketflow/scripts/capture.mjs -- <command> [args...]` for noisy deterministic checks: retain the full log outside the repo, report exit status and bounded failure output. Read the log on demand if the excerpt is insufficient. Use `--show-output` if a successful check's warnings matter. Never capture secrets intentionally or wrap protected GitHub/Git operations. Explicit `capture.mjs --prune` removes recognized completed logs older than seven days; active logs and directories with other files are skipped. Active markers record the wrapper PID; markers with a missing or unrecorded process are reported for manual inspection, not automatically deleted (a child could outlive the wrapper). Keep evidence needed for ongoing review. On Windows, standard npm/npx use their Node CLI entrypoints; run other batch shims directly if no real executable is available.
- Keep the one durable claim and one final handoff; avoid intermediary GitHub comments unless a decision/blocker, changed scope, dependency or recovery state genuinely requires it. Record fix-round details in the PR and final handoff, not in repeated copies.
- Context cache reuse depends on provider/harness; avoid changing models or large static instructions mid-run for minor tasks. Prefer one session for routine work, and isolate genuinely high-risk reviews.
- After repeated identical failures, stop blind retries, inspect the full error, compare evidence and escalate diagnosis. Borrowed ideas: [Anthropic's session guidance](https://claude.com/resources/articles/maximizing-the-value-of-your-claude-code-sessions) and [TokenEconomizer](https://github.com/microsoft/TokenEconomizer) (bounded output, narrow tool selection, reusable task knowledge, failure-loop intervention). Do not install a second orchestrator or silently prune evidence.

## Measuring

- The size of the always-loaded files: `wc -c` on the stubs, and `wc -l` between the AGENTS block markers.
- In Claude Code, `/context` shows what a session loaded.
- A useful **Run line** records known tier, models, review rounds, CI runs and fallback, so a
  trend (more rounds, more reruns, inline plans that grew) shows in the tickets themselves.
- Usage per ticket comes from your agent's own usage tooling; TicketFlow ships no independent provider counter. With an existing Claude Code or Codex session capture, `node .ticketflow/scripts/efficiency.mjs <capture> [--wait-log <pr-wait.log>]` generates an optional post-merge `Efficiency:` line from observed duration, input/output/cache tokens and cost. Delegated-agent coverage remains unknown. Unknown values must not become estimates. Compare review rounds, CI reruns and time waited before adding more review passes.

## Optional Adaptive Efficiency (No Added Model Calls)

Enable the `adaptive-efficiency` practice through init or sync with owner consent. It is off by default. From the repository root:

- Import explicitly selected **completed** captures in oldest-first order: `node .ticketflow/scripts/adaptive-efficiency.mjs import old.jsonl newer.jsonl`. Claude Code native JSONL or stream-json logs and Codex exec JSONL with a stable session ID are supported. Up to 100 files per call, 32 MiB each and 64 MiB aggregate, a rolling window of up to 1000 distinct sessions (and a 16 MiB state cap); old evidence expires automatically, not the original captures. A Claude stream or Codex capture must end in a supported successful completion event; a native Claude log without that marker needs explicit `--confirm-complete` for positive learning. Incomplete captures can veto unsafe suggestions, not establish them. Reimports of the same retained session ID do not count twice; resumed captures refresh observations and preserve contradictions even when shorter. No global scanning or hooks; a new session can be imported when its complete capture is available.
- Optional automatic refresh: the owner can run `node .ticketflow/scripts/adaptive-efficiency.mjs history-source <absolute-directory> --yes` to authorize one curated directory containing **only completed captures**. Use `--confirm-repo` only if all captures without working-directory metadata are known to belong to this repository. Enabled reports inspect new/changed regular JSON or JSONL files directly in that directory, no recursion, oldest first, at most 20 files and 64 MiB per report; they skip files changed within two minutes and advance a compact modification-time/hash cursor past processed files. Use `report --rescan` to restart the bounded scan from the oldest eligible file when files were backdated or copied behind the cursor; subsequent reports continue from the reset cursor. Explicit import is also supported. Session IDs remain deduplicated. Two minutes is not proof of completion; do not nominate a live agent log directory unless you maintain closed captures there. Disable refresh with `history-source none --yes`; existing observations remain. Standalone reports never refresh automatically.
- Recorded working directories must resolve to this repository's Git common directory, including linked worktrees. If the format lacks working directories, verify the provenance yourself and explicitly pass `--confirm-repo`. Mixed, missing or foreign recorded checkouts are refused. Do not mix repositories or import incomplete captures.
- Read `node .ticketflow/scripts/adaptive-efficiency.mjs report` once per engineering session. It suggests only a fixed vocabulary of observed command repairs (pytest, tsc, eslint, ruff). Three successful sessions after a known failure/repair in the same recorded worktree are required; known timestamps take precedence over import order. An undated contradiction withholds the suggestion. Captures without working-directory evidence are kept in a separate advisory group, never pooled with verified worktrees. These are local hypotheses, not rules: verify the current environment and never replace repository-required checks. No transcript text is injected or persisted.
- For optional tool pruning, the report considers NotebookEdit only by default; nominate an optional MCP tool with `report --candidate mcp__example__optional_tool`. A tool observed used in retained evidence is protected; it must appear loaded but unused in five complete Claude stream-json sessions. Native transcripts without complete catalogs and Codex captures do not support pruning evidence. Review the recommendation against the next task. The report prints an optional fresh-session launch command using Claude Code's native bare-name `--disallowedTools` flag, which removes named tools from the model context ([CLI reference](https://code.claude.com/docs/en/cli-reference)). Omit the flag for an ordinary session to restore them. No persisted settings, capabilities, permissions or MCP server configuration changes; never run the launch command automatically.
- For repeated noisy checks in a single prompt-turn, choose one fresh ID, then run `node .ticketflow/scripts/capture.mjs --turn <unique-id> -- <command> [args...]` with the same ID for its checks. Two consecutive identical command/failure fingerprints trigger at most one advisory warning per turn; success resets the streak. The fingerprint uses bounded output, not a diagnosis. It neither blocks nor kills a command. Do not reuse the ID for a different turn. Full logs and required checks remain available.
- State is a private `ticketflow-efficiency.json` in the Git common directory, shared across linked worktrees and not committed or uploaded. It stores hashed session IDs, hashed worktree identity, completion and timestamp metadata, fixed command observations, tool names, hashes of recent check evidence, and, only if configured, the approved directory and processed-file fingerprints. Writes use a repository lock and atomic replacement; a busy or unavailable guard leaves the check exit status unchanged. If a lock is abandoned, stop writers before inspecting/removing it.
- Disable the practice by removing it from config and syncing, or switch mode off; no automatic use in off. Explicit standalone use requires `--standalone` (for capture, after `--turn <id>`). Clear learned state with `node .ticketflow/scripts/adaptive-efficiency.mjs clear --standalone --yes` after stopping writers. Original captures and temporary full check logs are not deleted by this command.

This is deliberately narrower than TokenEconomizer: no paid fact proposer, global automatic history discovery, host hook installation, automatic denylist, Codex capability pruning, adaptive per-repo turn envelope or model-based loop judge. Upstream's optional ranked repository map uses aider and a repeating context prefix; TicketFlow keeps its existing ICM-style on-demand context routing instead of adding that dependency and prefix. Use the existing `efficiency.mjs` to compare observed input/output/cache tokens and cost across comparable sessions; no savings are assumed. In particular, pruning advice does not save tokens until the owner actually applies a supported host configuration.
