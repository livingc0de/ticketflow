# Modular architecture patterns

This is an optional technical reference for the architecture practices. Read the applicable section only. The practices themselves are the focused procedures. The goal is to make the next real change easy, not to maximize abstraction.

## Configuration: one authority per value

Start with the questions **who changes it, when must it take effect, and does it affect reproducibility?**

| Value | Typical authority | Why |
|---|---|---|
| API protocol invariant | Code | Part of the implementation contract |
| Supported locales, product catalog, layout options | Validated file or release configuration | Changes with a release; easy review |
| Operational limits, feature flags, routing order | Authorized runtime settings | Can change without a release |
| Provider credentials | Secret store or environment | Never public or stored as ordinary settings |
| Customer preferences, branding | User/tenant profile | Scope and authorization differ from global settings |
| Translations, design tokens | Content and style sources | Reuse in screens, reports and communications |

File-only, runtime-only and hybrid are valid choices. For hybrid, a versioned file defines keys, bounds, defaults and seed values; the store owns live values. Do not silently use the seed when a required runtime value is missing. A harmless display preference can fall back; an unavailable billing or permission limit should refuse the affected operation. Test both. A configuration snapshot and hash are useful when old results must be reproducible, not for every toggle.

Use one validated access layer. Where practical derive types and exported schemas from the same definitions, instead of independently maintaining validation and types. Make override precedence explicit (for example default → environment → authorized tenant overrides); restrict which fields can be overridden. Never evaluate arbitrary configuration as code. Avoid relocating unrelated constants.

## Providers: the caller must not know the vendor

A feature calls a narrow neutral interface. A service factory or composition root chooses the implementation from validated configuration. The adapter handles SDK, request format, credential access, vendor endpoints, webhook verification and normalization. A provider ID belongs in configuration or boundary wiring, not a feature conditional.

Illustrative structure, not a required directory layout:

```text
email/
  types.ts           # neutral Mailer interface
  index.ts           # selects configured implementation
  providers/
    example-a.ts     # SDK/API details here
    example-b.ts     # another implementation, only if needed
config.json          # selected provider and options
```

Adding an implementation changes the adapter file, config, dependency/credential declarations and relevant tests/docs. Prefer safe build-time discovery or generated allowlists; an existing explicit registry may require one boundary entry. No caller edits. Avoid unrestricted dynamic imports. Vendor names may appear in boundary metadata and integration documentation; a provider picker renders metadata as data. A provider-specific capability should be normalized through the interface, not a vendor branch in the product.

A mock is useful to exercise the interface deterministically but not required for every trivial service. A contract test can invoke each implementation through the interface. An import/dependency rule can reject vendor SDKs outside the boundary; a scoped test can also catch direct vendor HTTP calls or vendor IDs in feature code. Do not use a blanket word ban as a substitute for dependency analysis. Add fallback only when needed: timeout after a payment or email send may mean success, so reconcile or use an idempotency key before retrying. Never silently use a mock in production.

## Cross-system integration: ownership before endpoints

An independently deployed service or reusable package needs an explicit contract with its consumers. Record the canonical schema or typed interface, owning system, supported versions, authentication, required data, error semantics and compatibility strategy. The producer owns its contract; do not copy it into consumers as independently edited definitions. Reuse shared fixtures or generated clients where practical.

For a new field: add compatibly, release the producer, migrate the consumer, then remove the obsolete field after all deployed consumers have switched. For a breaking change, agree a version and rollout, not a blind simultaneous deployment. Test both sides against the same fixtures, including unsupported versions, timeouts and malformed responses. Do not assume both repos are accessible or authorize editing another repository automatically.

Callbacks need their own scoped credentials or authenticated mechanism, validated destination/origin, timeout, replay protection where applicable and safe retry semantics. A public browser-supplied plan, tenant or entitlement is not authorization. Prefer opaque IDs and server-side authorization over trusting client claims. Do not log secrets or unnecessary personal data.

## Reusable engines: business-independent capabilities

A library or service may supply generic processing, while each consumer owns its own product policy, price, entitlements, branding and presentation. The engine should not import its consumers, hardcode their names or fork its behavior on consumer ID. Start with one real consumer and a narrow contract.

```text
Consumer A ─┐
Consumer B ─┼─> validated profile / interface ─> shared engine
Consumer C ─┘                                  ├─> standalone UI
                                                ├─> embedded UI (optional)
                                                └─> reports / messages (if applicable)
```

An example consumer profile might contain a stable ID, version, brand name/colors, allowed locales, capabilities and sender/template identifiers. Validate it and resolve the allowed overrides once. Render all relevant outputs from the resolved context rather than branching by customer. Validate any supplied logo/URL and verify allowed sender domains. Capabilities still require server-side authorization.

If multiple tenants share deployment, enforce isolation in every resource access, cache key, queue and storage namespace. If only a local library is needed, do not build a tenant subsystem. A portable deterministic core is a technique for real requirements: calculations that must be reproducible or run in different runtimes can be pure functions, with ports for clock, persistence or network effects. It is not a requirement for ordinary applications. Local and remote implementations of the same transport may be useful for previews, offline operation or tests; only build them where demanded.

## Embedding: share behavior, not a duplicated UI

A custom element or SDK gives tighter integration but executes trusted code in the host context. An iframe isolates origins and may be easier for external or older hosts. Support one or both according to actual consumer needs. Keep common behavior in one implementation.

A small host contract can specify branding, locale, theme, navigation ownership, callbacks/events, public configuration and mount/unmount. In standalone mode the application owns its language/theme controls. In embedded mode, hide only controls the host actually supplies; define safe defaults and allow updates where required. Test mobile/narrow embeds, focus, contrast and loading/error states.

For iframe messages, validate exact origin, source, type/version and payload before handling; send private events only to the exact target origin. Restrict frame ancestors and sandbox permissions, avoid secrets or personal data in URLs and public events, and scope sessions to the correct consumer. For script bundles, define compatible versions, integrity/pinning or the explicit moving-channel trust policy. A browser host is not authoritative for permissions.

## Adoption and verification

Use the smallest relevant seam; retain existing architecture unless migration has a separate owner-approved scope. A configuration edit should change observable behavior. A provider switch should leave feature code untouched. A contract change should test compatibility. An engine change should work with contrasting consumer profiles when needed. An embed change should exercise its supported hosts and negative trust-boundary cases.

See the [practice catalog](PRACTICES.md), [engineering and delivery workflow](WORKFLOW.md), and [context architecture](ARCHITECTURE.md). These examples do not impose extra checks on unrelated tickets.
