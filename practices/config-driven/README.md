---
name: config-driven
summary: Changeable values and declarative definitions have one typed, validated source; choose files, runtime stores or both.
question: Separate changeable values from implementation?
detect: Config files/loaders, configurable product rules or planned application settings; recommend for new configurable applications.
---

# Practice: Configuration-Driven Architecture

Avoid changing feature code to adjust a price, limit, brand, rule or locale. A small project may need one file; larger applications can split by ownership and use a runtime store only where useful.

## What Enabling It Adds

- A focused skill, a short routing rule and a relevant PR check. No application scaffolding or mandatory new tooling.

## Extend It

Record existing paths, decisions and verification in `.ticketflow/custom/config-driven.md`. Link to authoritative project documents instead of copying them.

## Origin

Distilled from modular application and reusable platform designs.
