# Context Architecture (ICM-Inspired)

Inspired by [icm-architect](https://github.com/RinDig/icm-architect) and [Interpretable Context Methodology](https://arxiv.org/abs/2603.16021). TicketFlow uses structure to route context; GitHub remains the lifecycle/state authority and risk-based orchestration remains useful. This is not a requirement to rearrange application code.

## Adoption in Existing Repositories

Preserve the framework's conventions, package boundaries and existing context structure. Inspect the root and relevant nested instructions, package/workspace manifests, architecture documents, ADRs, domain rules, build/test and deployment entry points. Reuse useful existing contracts and catalogs wherever they are; `docs/agents/` is an optional adapter, not a mandatory second home for the same facts. Do not rename `src/`, apps, packages, or framework directories to numbered stages. Prefer a small link or missing contract over a move.

Choose keep (default), context-only improvements with approval, or a separately approved restructuring. Setup and sync never trigger a wholesale architecture migration. For a requested restructure:

1. Inventory the affected paths read-only; classify context/workflow assets by role: routing/catalog, contract, stable reference, run artifact, or obsolete candidate. Do not mechanically classify application files as workflow stages.
2. Identify existing module responsibilities, dependencies, referrers (imports, links, aliases, symlinks, CI, deployment, tests, docs and external consumers). Ask the owner only about material external consumers you cannot inspect. No apparent unused file is proof of safe removal.
3. Propose a target tree and migration table with old/new paths, role, reason, affected consumers and verification. Include unresolved references and rollback. Wait for explicit approval of the migration, separate from installation.
4. Work on a clean tracked branch; check destination collisions including case-insensitive names. Move or copy and verify parity before deleting an original, update all affected references together, and keep uncertain/obsolete candidates in place or archive only with approval.
5. Run the cold-start walk below, check links/imports and the relevant build, test and deploy contracts. Record the evidence and what could not be checked. Keep existing project conventions wherever they already work.

## Catalog, Contracts, Shelves

- Keep AGENTS.md as a small entry and route map (aim for 60 lines or fewer, including project rules). Vendor-specific entry points link to it where supported; preserve any unique host-specific requirements. Do not duplicate its content. Put content in one canonical place.
- Use path-scoped domain guides in docs/agents/ (the existing domain-guides practice). A guide names its paths and responsibility, authoritative inputs, entry points/callers, outputs/invariants, checks and downstream impact. Link to the schema, source code and tests instead of duplicating facts. Update the guide when its contract changes.
- For repeatable sequential work, describe the order in a catalog, workflow or stage contract. TicketFlow does not require numbered or underscore-prefixed folders; prefer existing conventions and dot-prefixed directories for internal tooling when a dedicated directory is useful. Each stage has a defined input, artifact and acceptance check. Stable references/templates and run-specific plans/evidence stay separate; GitHub links to the latter. No duplicate workflow ledger alongside GitHub.
- For a new subsystem, sketch responsibilities, data flows, interfaces and dependencies before selecting files. One folder or module should have one coherent job. Fit this to the existing framework; do not add a directory or CONTEXT.md to every folder.
- For architecture audits, map the repository before restructuring: paths, ownership, consumers, and any external dependency. Identify duplicated facts, dead references and unnecessarily broad context. Propose moves and check all callers, scripts, imports, deployment and links before changing them. Do not move unrelated code or add speculative layers.

## Example: Existing Application, Without a Restructure

```text
AGENTS.md                  Small routing catalog
src/                       Existing implementation
docs/
  architecture.md          Canonical architecture
  agents/
    billing.md             Optional scoped contract
    media.md               Optional scoped contract
.ticketflow/               Internal workflow runtime
```

A media task reads the entry, the media guide and its referenced implementation/test entry points, not the billing guide. An existing architecture or module README can serve as the contract without creating another file. Keep stable reference facts separate from task-specific plans and evidence. TicketFlow's lifecycle stages are skills, not new application folders.

## Walk Test for Architecture or Documentation Changes

From a clean context, the entry plus at most two further reads should route the requested task to the relevant files and checks. A scoped guide plus necessary references should aim below 8,000 tokens, not a hard correctness cap. Check:

1. Can a fresh agent identify the exact code, inputs, outputs, constraints and verification without reading the whole repo?
2. Are links and references valid, with one authoritative home per decision?
3. Can it resume from GitHub status, the plan, commit/PR and check evidence, without the prior chat?
4. Are changed contracts, their callers and verification updated together?

Record only the failed points and smallest corrective changes. Do not run a separate agent or full-repo audit on every ticket. Use the planner for significant architecture changes and independent reviewer for risk-based gates as before.
