---
name: integration-contracts
summary: Independent components or repositories cooperate through explicit, versioned contracts, ownership and compatibility checks.
question: Manage contracts between independently changing systems?
detect: Multiple deployable packages, external consumer/producer, shared schemas, callbacks or documented cross-repository interfaces.
---

# Practice: Integration Contracts

Keep independently released consumers working when APIs, events, SDKs or shared data change. This complements API implementation conventions.

## What Enabling It Adds

- A focused skill, a short routing rule and a relevant PR check. No application scaffolding or mandatory new tooling.

## Extend It

Record existing paths, decisions and verification in `.ticketflow/custom/integration-contracts.md`. Link to authoritative project documents instead of copying them.

## Origin

Distilled from modular application and reusable platform designs.
