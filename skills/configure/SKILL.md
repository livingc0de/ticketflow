---
name: configure
description: Use when asked to discover, explain, recommend, add or remove TicketFlow practices or reconfigure an installed repository's engineering conventions.
---

# Configure TicketFlow practices

Read START.md's rules first. Do not change application architecture, mode, permissions or GitHub state merely to choose practices.

1. For a repository without a manifest, use `skills/init/SKILL.md` and its guided interview. For the TicketFlow source checkout, explain the source layout and do not install/sync it.
2. In an installed repo read `.ticketflow/config.json` and `.ticketflow/manifest.json`. Explain the current selections and mode. Use `node .ticketflow/scripts/practices.mjs status --json` and `recommend --json` only if the installed release ships that script. The version-matched `.ticketflow/docs/PRACTICES.md` explains each benefit. A request to explain or recommend is read-only.
3. To change selections, use `skills/sync/SKILL.md` with the installed tag as the explicit target. If the installed release predates guided configuration or lacks a desired practice, explain the gap and use a newer release only with owner approval. Do not install untagged code as a workaround.
4. In sync section 4 follow the Practices section of the matching interview: keep existing selections unless explicitly changed, give repo-specific reasons and trade-offs, ask about unknown direction only when relevant, then confirm one add/remove/keep list. Keep custom extensions and unrelated config.
5. The existing sync conflict handling, generated stubs, runtime manifest, review and owner-approved landing remain the only apply mechanism. Report changed selections, any deferred migration/verification, and restart the agent after landing. Do not start a new delivery workflow or refactor application code as part of this configuration.
