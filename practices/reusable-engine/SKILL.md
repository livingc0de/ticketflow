---
name: reusable-engine
description: Use when designing or changing a reusable engine, consumer profile, white-label capability, tenant boundary, portable core or declarative engine extension.
---

# Reusable Engines

Read `.ticketflow/custom/reusable-engine.md` first if it exists; it adds to and overrides this file.

## Own the Right Responsibilities

The engine owns generic capabilities, validation and invariants; consumers own their commercial policies, presentation choices and application-specific decisions. Keep dependencies directed inward. Where cross-runtime execution or repeatability matters, pure functions and injected ports for effects (storage, clock, transport, randomness, crypto) can keep the core portable and deterministic. Do not require portability, a DSL, AI or tenancy in unrelated projects. Avoid speculative modules; start with one working consumer and a narrow seam.

Use stable IDs and versioned, validated consumer profiles. Separate definition, localized copy, presentation and runtime state. Resolve defaults and allowed overrides once into a typed context used by UI, report, email and other outputs; do not branch on particular consumer IDs. Validate logos/URLs, templates and sender authorization. Declarative modules use safe operators, not executable strings.

## Isolation and Policy

If multi-tenant, bind tenant identity to authenticated server context, authorize every resource access, partition storage/cache/jobs/credentials, and enforce capabilities server-side. Browser brand/entitlement input is not authority. Keep data minimization, retention, audit and verified sender domains explicit. A single-tenant library does not need a tenancy system.

## Verification

Use generic fixtures and a second contrasting profile or consumer when meaningful; verify no code fork, cross-tenant access or brand leakage. Test optional modules absent and present, reproducible output with pinned definition versions where required, and legacy parity during migrations. Prefer dependency/import rules over brittle global word bans; a scoped forbidden-reference check can supplement them.

## Stack Notes

A library, monorepo package, service or separate repository can be the engine. A local implementation and remote transport may implement the same contract when needed; choose deployment topology separately.

## Done When

- [ ] Generic core stays independent; consumer policy and profiles are validated at the boundary.
- [ ] Relevant profile, isolation and compatibility checks pass; portability/reproducibility only where required.
