---
name: config-driven
description: Use when introducing or changing application configuration, tunable values, declarative rules, defaults, configuration schemas or overrides.
---

# Configuration-Driven Architecture

Read `.ticketflow/custom/config-driven.md` first if it exists; it adds to and overrides this file.

## Choose Storage Deliberately

- Files for build/deploy inputs, stable catalogs, defaults and values that change with releases; a single file is fine for small projects.
- Runtime store for authorized operational changes without deployment; use runtime-settings guidance if selected. Both can coexist: definitions and seeds in files, live values in the store. A seed is not a second runtime authority.
- Secrets in environment/secret stores; user preferences and tenant data in their respective records. Protocol invariants and normal algorithm constants remain code. Content and design tokens have their own canonical sources.
- Choose with the owner if materially unclear: file-only, runtime-only, or hybrid. Do not introduce a database, DSL, admin UI or configuration layer merely to conform.

## Make Changes Safe and Local

Define stable keys, types, units, defaults/bounds and ownership. Validate at the trust boundary (including unknown fields and cross-field references where appropriate); derive types/docs/schema from one definition where feasible. Feature code consumes typed accessors, not scattered file/env/DB reads. One authority per value, explicit override precedence, deterministic merge semantics (arrays, null and missing), and only a public projection to clients.

For declarative rules use an allowlisted interpreter, not executable configuration. For version-sensitive results record the active definition/version or hash; stage, validate and activate an immutable snapshot when reproducibility matters. Choose safe defaults only when genuinely safe; reject invalid or missing critical values. Test changes through the real reader and invalid input, not a duplicated constant. Avoid sweeping unrelated hardcoded values into this ticket.

## Stack Notes

JSON/TOML/YAML or native typed config, schema libraries and existing build validation are all valid. A small CLI can use flags and one config file; a platform may use versioned definitions with runtime overrides.

## Done When

- [ ] Changed values have one authority and are read through it; validation and relevant behavior tests pass.
- [ ] Secrets and private configuration stay private; precedence and failure behavior are explicit.
