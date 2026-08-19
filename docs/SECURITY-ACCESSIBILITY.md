# Security and accessibility

## Security controls

- All draft fields cross a bounded schema before reaching the financial domain.
- Numeric input rejects signs, exponent notation, `NaN`, `Infinity`, markup, and values above one trillion major units.
- Currency values must be from the supported ISO allowlist; terms are limited to 1–360 months and rates to 0–100%.
- Fee identifiers and names are unique, length-bounded, and markup/control-character restricted.
- Stored scenarios are length-capped, parsed as `unknown`, structurally checked, and revalidated before calculation.
- Report exports use fixed templates, text-only canvas drawing, PDF escaping, and DOM `textContent`; user input is never written as executable markup.
- The browser receives no secret or credential. CSP, anti-framing, MIME-sniffing, referrer, opener, and permissions headers are configured.
- There is no third-party analytics, remote font, FX call, or sensitive Cache Storage entry.
- PWA dismissal storage contains only a timestamp and dismissal count. It contains no calculator values, currency choices, scenarios, or device fingerprint.
- The service worker caches only public navigation routes and static destinations. Arbitrary same-origin GET responses are not cached by default.
- Versioned legal pages accurately disclose local storage, session diagnostics, offline caching, possible infrastructure logs, retention limits, user choices, and current third-party behavior without asserting universal legal compliance.

Dependency findings must be evaluated against the deployed dependency graph and reachable code. Do not apply forced major upgrades solely to clear an audit count.

## Accessibility target

The UI targets WCAG 2.2 AA with semantic sections, fieldsets, labels, captions, live result regions, visible focus, a skip link, 44 px controls, keyboard-operable disclosure/menu controls, and an Escape-close calculation dialog. Charts include text alternatives and sit beside complete numerical values.

Material role colors are centralized for light and dark themes. Responsive layouts prioritize inputs, payment, key results, comparison, then detailed breakdown on compact screens. CSS logical properties make the layout RTL-ready. Reduced-motion and forced-colors preferences are honored. Tables scroll without removing headers or row labels, and text can zoom without a fixed application viewport.

Legal pages use semantic headings, landmark navigation, current-page state, a keyboard-accessible table of contents, descriptive metadata, visible focus, responsive reading widths, and print styles. Policy content is kept separate from the rendering component so wording and version changes remain reviewable.

The About page uses semantic sections, visible text alternatives for product capabilities, keyboard-operable internal links, and 44 px or larger developer-link targets. External developer destinations have descriptive accessible names, native hover tooltips, visible focus treatment, safe new-tab targets, and `noopener noreferrer` relationship controls.

Installation controls are capability-gated and have 44 px minimum touch targets. The automatic suggestion is a non-live contextual footer region, so it does not interrupt a screen-reader calculation flow or cover active controls. Apple instructions use a labelled modal dialog with initial focus, Escape handling, contained Tab navigation, a visible dismiss action, and focus restoration to the invoking control. Installed and unsupported environments render no unnecessary installation controls.

## Manual release checks

Before release, verify keyboard order and dialog focus, 200% zoom, narrow and wide breakpoints, both themes, a screen-reader calculation flow, forced colors, reduced motion, print output, PDF/image legibility, offline reload, native install acceptance and dismissal, Apple manual instructions, standalone suppression, cooldown behavior, and service-worker update messaging.
