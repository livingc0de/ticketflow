# Context architecture (ICM-inspired)

Inspired by [icm-architect](https://github.com/RinDig/icm-architect) and [Interpretable Context Methodology](https://arxiv.org/abs/2603.16021). TicketFlow uses structure to route context; GitHub remains the lifecycle/state authority and risk-based orchestration remains useful. This is not a requirement to rearrange application code.

## Catalog, contracts, shelves

- Keep AGENTS.md as a small entry and route map (aim for 60 lines or fewer, including project rules). Vendor-specific entry points import it; do not copy it. Put content in one canonical place.
- Use path-scoped domain guides in docs/agents/ (the existing domain-guides practice). A guide names its paths and responsibility, authoritative inputs, entry points/callers, outputs/invariants, checks and downstream impact. Link to the schema, source code and tests instead of duplicating facts. Update the guide when its contract changes.
- For repeatable sequential work, number stages only where order matters. Each stage has a defined input, artifact and acceptance check. Stable references/templates and run-specific plans/evidence stay separate; GitHub links to the latter. No duplicate workflow ledger alongside GitHub.
- For a new subsystem, sketch responsibilities, data flows, interfaces and dependencies before selecting files. One folder or module should have one coherent job. Fit this to the existing framework; do not add a directory or CONTEXT.md to every folder.
- For architecture audits, map the repository before restructuring: paths, ownership, consumers, and any external dependency. Identify duplicated facts, dead references and unnecessarily broad context. Propose moves and check all callers, scripts, imports, deployment and links before changing them. Do not move unrelated code or add speculative layers.

## Walk test for architecture or documentation changes

From a clean context, the entry plus at most two further reads should route the requested task to the relevant files and checks. A scoped guide plus necessary references should aim below 8,000 tokens, not a hard correctness cap. Check:

1. Can a fresh agent identify the exact code, inputs, outputs, constraints and verification without reading the whole repo?
2. Are links and references valid, with one authoritative home per decision?
3. Can it resume from GitHub status, the plan, commit/PR and check evidence, without the prior chat?
4. Are changed contracts, their callers and verification updated together?

Record only the failed points and smallest corrective changes. Do not run a separate agent or full-repo audit on every ticket. Use the planner for significant architecture changes and independent reviewer for risk-based gates as before.
