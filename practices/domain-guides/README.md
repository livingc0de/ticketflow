---
name: domain-guides
summary: Product rules live in short path-scoped guides under docs/agents/, read before touching matching files and updated in the same PR.
question: Split domain rules into path-scoped guides?
detect: An existing docs/agents/ or .claude/rules/ folder, or an AGENTS.md longer than 200 lines. Recommend yes on any of them.
---

# Practice: domain-guides

A long AGENTS.md hides the rule that matters. Aim for a root entry map of about 60 lines when practical; link to canonical contracts rather than repeating them. Domain guides keep rules next to the area they govern and load only when relevant.

## What enabling it adds

- No skill. The guides are product content, so they live in your repo at a fixed path, `docs/agents/<name>.md`, and never in ticketflow.
- For Claude (`claude` in `agents`): a generated rule file `.claude/rules/<name>.md` per guide, with the guide's frontmatter and body inlined, so Claude loads it for matching paths.
- For Codex and other agents: one AGENTS line telling them to read each guide whose `paths` match the file at hand.
- One PR checklist line.

## Guide format

```markdown
---
paths:
  - "src/billing/**"
  - "docs/billing.md"
---
# Billing

Purpose and boundary; canonical inputs and callers; outputs and invariants; relevant implementation paths; checks and expected evidence.
```

- Frontmatter is a `paths:` list of globs, nothing else; it is required.
- File name: lowercase letters, digits and dashes.
- Size: about 100 lines. Split a guide that grows past it.
- Keep one canonical home for each fact. Name purpose, inputs, outputs, invariants, paths and checks. Link shared contracts instead of copying them.
- When the structure changes, perform a cold-start walk: starting from AGENTS.md, locate the relevant guide, code and check within two further reads. Fix missing routing, not every directory.
- A change in the area updates its guide in the same PR. A repo may keep its own guide table outside the managed AGENTS block.

## Extend it

List the guides and their owners in `.ticketflow/custom/domain-guides.md`. It adds to and overrides this file.

## Origin

Distilled from two production monorepos; contract and walk-test ideas inspired by [ICM Architect](https://github.com/RinDig/icm-architect).
