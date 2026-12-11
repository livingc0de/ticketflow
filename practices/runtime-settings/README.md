---
name: runtime-settings
summary: Operational values change without deployment through a validated runtime store, with explicit defaults or fail-closed behavior.
question: Change operational settings without deploying code?
detect: A settings table or loader, dynamic configuration service, admin settings UI or planned operator-managed values.
---

# Practice: Runtime Settings

For limits, flags, prices, retention, provider order and other values operators need to change without redeploying. This is complementary to file-based application configuration, not a requirement to store everything in a database.

## What Enabling It Adds

- A skill for safe seeds, typed definitions, cross-setting validation, readers, cache freshness and rollout.
- Optional atomic admin edits, audit history and versioned snapshots where the project needs them.
- One AGENTS line and one relevant PR checklist line; optional drift tests.

## Extend It

Describe the store, seed, validation, safe fallback policy, public projection and approved rollout in `.ticketflow/custom/runtime-settings.md`.

## Origin

Distilled from operational settings implementations.
