# Security and accessibility

## Security controls

- All draft fields cross a bounded schema before reaching the financial domain.
- Numeric input rejects signs, exponent notation, `NaN`, `Infinity`, markup, and values above one trillion major units. Unexpected characters are reported rather than stripped, so cleaning can never turn one number into a different one.
- Currency values must be from the supported ISO allowlist; terms are limited to 1–360 months and rates to 0–100%.
- Fee identifiers and names are unique, length-bounded, and markup/control-character restricted.
- Stored scenarios are length-capped, parsed as `unknown`, structurally checked, and revalidated before calculation.
- Report exports use fixed templates, text-only canvas drawing, PDF escaping, and DOM `textContent`; user input is never written as executable markup.
- The browser receives no secret or credential. CSP, HSTS, anti-framing, MIME-sniffing, referrer, opener, and permissions headers are configured.
- `script-src` still allows `'unsafe-inline'`: the framework emits inline bootstrap scripts, and the theme is applied from an inline head script to avoid a flash of the wrong palette. Moving to a nonce requires framework support and is tracked as follow-up work.
- There is no third-party analytics, remote font, FX call, or sensitive Cache Storage entry.
- PWA dismissal storage contains only a timestamp and dismissal count. It contains no calculator values, currency choices, scenarios, or device fingerprint.
- The service worker caches only public navigation routes and static destinations. Arbitrary same-origin GET responses are not cached by default. Offline, an unknown path returns a 404 rather than the application shell.
- Versioned legal pages accurately disclose local storage, session diagnostics, offline caching, possible infrastructure logs, retention limits, user choices, and current third-party behavior without asserting universal legal compliance.

Dependency findings must be evaluated against the deployed dependency graph and reachable code. Do not apply forced major upgrades solely to clear an audit count.

## Accessibility target

The UI targets WCAG 2.2 AA with semantic sections, fieldsets, labels, captions, a visible focus ring, a skip link, and a 44 px minimum on every interactive control. Result updates are announced through a small dedicated status region rather than by making the whole result panel live, so typing does not re-announce the full breakdown. Muted body copy uses a text-safe ink token that clears 4.5:1 in both themes, and no text renders below 11 px. Charts include text alternatives and sit beside complete numerical values.

Material role colors are centralized for light and dark themes. Responsive layouts prioritize inputs, payment, key results, comparison, then detailed breakdown on compact screens. CSS logical properties make the layout RTL-ready. Reduced-motion and forced-colors preferences are honored. Tables scroll without removing headers or row labels, and text can zoom without a fixed application viewport.

Legal pages use semantic headings, landmark navigation, current-page state, a keyboard-accessible table of contents, descriptive metadata, visible focus, responsive reading widths, and print styles. Policy content is kept separate from the rendering component so wording and version changes remain reviewable.

The About page uses semantic sections, visible text alternatives for product capabilities, keyboard-operable internal links, and 44 px or larger developer-link targets. External developer destinations have descriptive accessible names, native hover tooltips, visible focus treatment, safe new-tab targets, and `noopener noreferrer` relationship controls.

Installation controls are capability-gated and have 44 px minimum touch targets. The automatic suggestion is a non-live contextual footer region, so it does not interrupt a screen-reader calculation flow or cover active controls. Every modal dialog in the application, including the calculation explanation, the save and rename dialogs, and the installation instructions, shares one implementation providing initial focus, Escape handling, contained Tab navigation, background scroll locking, and focus restoration to the invoking control. Menus built on `details` close on outside pointer, Escape, and selection. Installed and unsupported environments render no unnecessary installation controls.

## Resilience and navigation

The calculator is wrapped in an error boundary, so a configuration the financial domain cannot model produces a recoverable message rather than a blank document.

Each workspace has its own address (`#compare`, `#schedule`, `#scenarios`), so views are linkable, the browser Back button moves between them, and focus is moved to the panel on every change.

## Manual release checks

Before release, verify keyboard order and dialog focus, 200% zoom, narrow and wide breakpoints, both themes, a screen-reader calculation flow, forced colors, reduced motion, print output, PDF/image legibility, offline reload and the offline page, native install acceptance and dismissal, Apple manual instructions, standalone suppression, cooldown behavior, and service-worker update messaging.
