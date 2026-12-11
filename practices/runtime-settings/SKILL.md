---
name: runtime-settings
description: Use when introducing or changing an operational setting, settings schema, seed, runtime store, cache, migration, administrator edit or setting reader.
---

# Runtime Settings

Read `.ticketflow/custom/runtime-settings.md` first if it exists; it adds to and overrides this file. It names the store, seed, schema and readers of this repo.

Operational values that need authorized updates without a deployment belong in a runtime store. File-based config remains suitable for release-bound values; use config-driven guidance if selected. No mandatory database, storage engine or admin UI.

## Model and Authority

- One definition per key: stable name, typed value, description, unit, default and bounds where relevant. Validate individual values and applicable cross-setting rules. Unknown keys must be rejected or reported, not silently dropped.
- An idempotent seed inserts missing keys without overwriting operator changes. Changing existing defaults requires an explicit migration or operator update.
- Store secrets in env/secret storage, never settings; true invariants stay in code and per-user preferences in profile data.
- Use one authoritative runtime reader, not direct store/env access from features. Choose a safe default only where safe; invalid/unavailable critical settings (authorization, billing, entitlements, etc.) fail closed rather than silently reverting to file defaults.

## Read and Update

Read per call/job through the runtime context; a bounded TTL cache may avoid repeated storage reads. Define freshness, invalidation after edits, and behavior on outage. Boot-only settings declare restart requirements. Expose only an authorized public subset to clients, not the raw settings store.

For admin edits, authorize the operator, validate the entire proposed merged set, then atomically apply related changes and invalidate cache. Use audit history (actor, time, changed keys, redacted values) where operational risk warrants it; never log secrets. For reproducible long-lived results, validate and activate an immutable definition snapshot, and persist the version/hash with the result.

## Add, Change or Remove a Key

1. Update the canonical definition, validation, accessor, and generated artifacts/docs where used.
2. Plan an additive seed/migration before dependent deployment, without overriding existing values; apply to shared environments only through the authorized rollout process, and record pending steps.
3. Test that features consume the runtime value and reject invalid configuration; check cross-field and cache behavior where relevant.
4. A rename is add, switch readers, then remove once no deployed consumer uses the old key. Include admin editors and docs.

## Stack Notes

Postgres JSONB, a KV store, database records, spreadsheet or existing configuration service can all work. Use the existing stack. Schema-driven administration may generate controls and validation from the same definitions instead of maintaining duplicate UI rules.

## Done When

- [ ] One runtime authority, schema/seed/accessor and relevant behavior tests; no duplicated fallback literal.
- [ ] Safe failure, update/cache semantics and any pending rollout steps are explicit.
- [ ] No secrets or unauthorized settings changes.
