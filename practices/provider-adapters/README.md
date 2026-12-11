---
name: provider-adapters
summary: External providers are strictly isolated behind neutral interfaces; switching uses an adapter and config, never feature changes.
question: Isolate external services so providers can be swapped without rewriting features?
detect: Any external SDK, API integration, provider/adapter directory or planned external service; recommend even for one real provider when a seam is useful.
---

# Practice: Provider Adapters

For email, payments, AI, storage, analytics and other external services. You can change vendors without rewriting the features that use them. A small project can have one interface and one adapter; no second implementation or mock is required unless useful.

## What Enabling It Adds

- The skill defines strict vendor isolation, safe selection, discovery/registry alternatives, contract checks and safe fallback.
- One AGENTS line and one relevant PR checklist line.
- Optional lint/import and behavior tests catch vendor coupling outside the boundary.

## Extend It

Record the adapters, config, composition strategy, credentials and verification in `.ticketflow/custom/provider-adapters.md`. A registry or generated manifest belongs to the boundary, not the features.

## Origin

Distilled from production modular service integrations.
