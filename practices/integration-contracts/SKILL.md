---
name: integration-contracts
description: Use when changing a contract between independently changing systems, repositories, services, SDKs, events, callbacks or shared artifacts.
---

# Integration Contracts

Read `.ticketflow/custom/integration-contracts.md` first if it exists; it adds to and overrides this file.

## Map the Boundary

Name producer, consumers, data owner, contract authority, version and supported compatibility window; identify affected repos, deploy order and test entry points. Use an existing schema or documented typed interface; generate clients/fixtures where useful, never independently edit duplicated schemas. Do not assume repositories share a checkout, secrets, database or release schedule.

## Change a Contract

Prefer additive compatibility. Define supported versions, invalid/unknown input behavior, stable identifiers and error semantics. For breaking changes coordinate a versioned rollout (expand, migrate consumers, contract), or document an explicitly agreed simultaneous release. Pin compatible artifact versions or make a moving channel an explicit trust/compatibility choice; verify integrity when needed. Never silently change an external consumer or publish a release without authorization.

For network boundaries authenticate both directions as needed; credentials remain server-side, scoped, revocable and distinct per environment/consumer. Validate authorization against authoritative state, not browser claims. Set timeouts; retry only safe operations, use idempotency for side effects, and handle stale responses, partial failure and replay. Restrict callback destinations and redirects to mitigate SSRF. Choose fail-closed behavior for authorization, money and sensitive state.

## Verify the Boundary

Test the producer and consumer against the same contract/fixtures, including unsupported versions, malformed messages and relevant failure paths. A fake or local transport can prove behavior without live infrastructure; verify a real round trip when warranted. If another repository is unavailable, state the gap and link the required follow-up; do not pretend it passed.

## Stack Notes

OpenAPI, JSON Schema, protobuf, typed packages and simple documented function/event interfaces are all valid; use the least tooling that preserves compatibility.

## Done When

- [ ] Ownership, affected consumers and compatibility/rollout are explicit.
- [ ] Relevant positive and negative contract checks pass; unverified consumers are named.
