---
name: provider-adapters
description: Use when introducing or changing an external service, provider adapter, interface, selection, fallback, credentials, SDK, vendor API or webhook.
---

# Provider Adapters

Read `.ticketflow/custom/provider-adapters.md` first if it exists; it adds to and overrides this file.

## Strict Isolation, Small Seams

One narrow, provider-neutral interface per actual service category. Features call that interface only. **No vendor-specific code outside the adapter boundary:** no SDK import, direct vendor HTTP call, URL, credential lookup, provider ID literal, provider-specific data type, error, conditional, webhook parser or fallback branch in feature logic. Normalize capabilities, inputs, outputs and errors at the boundary. A user-facing provider picker may render provider metadata supplied as data, never hardcode a vendor branch.

A new provider should require only its adapter file and configuration (plus its dependencies, credentials, adapter tests and docs). Prefer build-time discovery by filename or a generated/allowlisted manifest where safe. Existing explicit registries or dependency-injection composition roots are valid; one registration at that boundary is the only acceptable wiring exception, never a caller change. Avoid arbitrary dynamic imports based on untrusted input. Never create a framework or unused adapters to satisfy this practice.

Provider IDs, selection/order and vendor-specific options belong to validated config (or runtime settings). Credentials belong to env/secret storage, scoped to each provider and environment; never log or ship them. Only adapters, boundary wiring, configuration, dependency manifests, adapter tests and integration documentation may name a concrete vendor for that integration. Internal ports are not external providers.

## Implement or Switch

1. Implement the category interface in the adapter; keep SDK imports and API version, transport, vendor payload and mapping there. Lazy-load heavy dependencies where supported.
2. Select through validated config; register centrally only if the existing composition strategy requires it. Unknown or unsupported providers are explicit errors. Missing production credentials fail closed for that provider; never silently use a mock.
3. Check current provider documentation for auth, API versions, limits and callbacks. Verify signatures at the adapter before parsing trusted events; use idempotent handling.
4. Test interface behavior, mapping/error normalization and the switch with unchanged callers. Reuse shared contract tests across implementations; add a fake/mock where it makes deterministic testing useful, not as unused scaffolding.
5. Update the environment example and provider docs. Report owner-side keys, approvals and unverified live round trips, never fake them.

## Selection and Fallback

A single configured provider is sufficient. Add ordered fallback only when required. Model capabilities explicitly, so unsupported operations fail predictably; do not make callers know provider names. Classify errors; retry/fail over only when safe, use bounded timeouts and idempotency/reconciliation for writes with uncertain outcomes. Never duplicate a payment, message or job by blindly retrying another provider. Keep provider observability at the boundary.

## Stack Notes

Use the project's smallest safe mechanism: static imports in an allowlisted/generated registry, filename discovery constrained by build tooling, or dependency injection. Add scoped lint/import or dependency tests and direct-vendor-call checks where practical; they should cover actual code paths, not ban ordinary vendor words in documentation. Run a real round trip for changed integrations when warranted and authorized; a green health page is not proof of working keys.

## Done When

- [ ] No vendor coupling in feature code; adding/switching an implementation leaves callers unchanged.
- [ ] Configuration, credential handling, relevant contract/negative tests and boundary checks pass.
- [ ] Required live evidence is recorded, or the gap and owner action are named.
