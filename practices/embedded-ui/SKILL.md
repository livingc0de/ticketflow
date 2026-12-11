---
name: embedded-ui
description: Use when adding or changing embeddable UI, web components, iframe wrappers, host-controlled theme or locale, embed events or lifecycle contracts.
---

# Embeddable Applications

Read `.ticketflow/custom/embedded-ui.md` first if it exists; it adds to and overrides this file.

## Choose the Embedding Mode

Use a custom element or SDK for tight trusted integration, an iframe for origin isolation or legacy hosts, or both only if consumers need both. Share core behavior and a validated host contract. Standalone mode owns its chrome; embedded mode inherits supported brand, locale, theme and navigation, hiding controls only when the host supplies them. Define mount, update/unmount, loading/error, events, sizing and accessibility; do not force focus on mount.

## Trust Boundaries

Treat all host input as untrusted. Validate supported properties, versions, URLs, colors and events; never render arbitrary HTML or executable configuration. Custom-element script runs with host privileges; document trust, compatible bundle versions and integrity policy. For iframes use a narrow sandbox/CSP and explicit allowed frame ancestors. Verify message origin, source, type, version and payload; use an exact target origin for private messages. Keep secrets server-side, avoid credentials or personal data in URLs, and scope sessions/storage to the correct consumer. Enforce capabilities and authorization on the server.

## Verify Both Contexts

Check standalone and supported embedded modes at narrow and wide sizes, relevant locales/themes, contrast, keyboard focus, resize and cleanup. Test two contrasting profiles, rejected origins and malformed messages where applicable. Do not build an unused integration mode.

## Stack Notes

Web Components may isolate styles with Shadow DOM; iframes may use a versioned message handshake; native SDKs can use the same host interface.

## Done When

- [ ] Host contract and standalone/embedded behavior verified.
- [ ] Relevant origin, message and access-control negative tests pass.
