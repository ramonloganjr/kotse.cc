# Legal policy maintenance

Kotse publishes first-class Terms of Use, Privacy Policy, and Financial Disclaimer routes. The current release is version `1.1.0`, last updated 20 August 2026. Policy source content is centralized in `lib/legal/policies.ts`, and all pages use the shared accessible renderer in `app/legal/LegalPage.tsx`.

## Product facts reflected in the policies

- Core calculations run in the browser and require no account.
- Up to 12 user-saved scenarios and the theme preference are retained in browser local storage.
- Up to 10 bounded client diagnostic records can be retained in session storage.
- The service worker caches the public application shell, legal routes, fonts, and static assets. It does not cache saved scenarios.
- The current application code has no third-party analytics, advertising tracker, remote export service, FX request, or lender integration.
- Kotse software is released under MIT, while project documentation and original informational content are released under CC BY 4.0. Third-party materials and product-identifying brand elements remain subject to their stated terms.
- Normal hosting and security infrastructure may process request and security logs. The deployed operator must document its actual providers and configured retention.

## Revision process

For each policy revision:

1. Audit the deployed data flows, vendors, cookies, analytics, storage, exports, and user-facing claims.
2. Update `POLICY_VERSION` using semantic versioning and set `POLICY_LAST_UPDATED` to the publication date.
3. Describe changes in release notes and provide any notice required by applicable law.
4. Update the policy content, related product copy, report disclaimers, and tests together.
5. Verify that the content contains no em dash characters.
6. Run type checking, linting, unit tests, integration tests, E2E tests, responsive checks, keyboard checks, and the production build.
7. Obtain review from qualified legal counsel for the operator, deployment jurisdiction, audience, and business model before public release.

## Deployment responsibilities

These policies deliberately avoid inventing an operator identity, email address, hosting provider, log-retention period, or universal compliance claim. Before a public deployment, its operator should publish accurate operator and contact information through the website, app store, organization, or distribution channel and confirm any deployment-specific disclosures.

Legal text is not a substitute for advice from qualified counsel. Product behavior and policy wording must remain aligned. If analytics, accounts, cloud sync, lender integrations, currency conversion, support forms, or non-essential cookies are introduced, privacy review and policy updates are required before launch.
