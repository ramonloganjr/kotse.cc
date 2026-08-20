# Architecture

## Boundaries

The codebase enforces four directional layers:

1. **Presentation** (`app/`) renders semantic, responsive React components and translates user gestures into draft changes.
2. **Application** (`lib/application/`) owns the external draft schema, sanitization, field-level validation, and conversion to domain terms.
3. **Financial domain** (`lib/domain/`) owns money, rates, loan contracts, flat/reducing calculations, amortization, term comparison, and affordability solvers. It imports no React or browser module.
4. **Infrastructure** (`lib/infrastructure/`) owns local persistence, diagnostics, platform and browser capability detection, PWA installation policy, service-worker integration, and structured exports.

Dependencies point inward. The domain is reusable from an HTTP API, GraphQL resolver, worker, mobile bridge, or test runner without UI changes.

## Multi-audience workspace

`lib/application/financing-workspace.ts` defines two user-facing modes: Car Buyer and Dealership. The default buyer profile exposes only the core calculator. Dealership mode serves sales agents, dealership teams, and automotive professionals by progressively revealing bounded, optional customer-reference, vehicle, organization, representative, and market fields. This context never enters a financial-domain type or formula.

Saved scenarios and branded reports accept the workspace context as a separate application-layer object. Legacy Sales Agent and Automotive Company preferences migrate to Dealership mode. The composition point provides an extension seam for future organization policies, dealership identity, vehicle catalogs, market terminology, quotation workflows, and tenant settings without adding unnecessary user-facing audience choices or coupling those concerns to money, rate, loan, or amortization code. Official Kotse branding remains the only supported report theme in the current release.

## State and privacy

The active financial draft and optional workspace context are ephemeral React state. Named scenarios use the versioned `kotse-car-loan:scenarios:v1` local-storage key and are capped at 12 records and 200 KB on read. The audience preference uses a separate bounded key. A previous `*-car-loan:` namespace is migrated once on read so a product rename does not discard local scenarios or theme preference. There is no account, telemetry endpoint, server persistence, or FX provider. Currency conversion is deliberately outside the financial calculation boundary.

## Rendering and performance

The product uses a server-rendered calculator route, a server-rendered About route, three server-rendered legal routes, and a focused client application. The financial engine is dependency-free. Charts use accessible HTML/CSS and retain numerical tables. Export code runs only after user interaction. Roboto is the single site-wide typeface and is self-hosted from the application bundle, so typography remains available offline without third-party requests. Interface icons use tree-shaken Hugeicons React SVG components through presentation-layer wrappers for consistent sizing, stroke weight, color inheritance, and accessibility. The service worker caches the public shell, About and legal routes, and static assets, not scenario data.

`lib/infrastructure/pwa-install.ts` contains deterministic platform, device, browser, installed-state, and cooldown policy functions with no React dependency. `app/pwa/PwaInstallProvider.tsx` adapts those policies to browser events and presentation state. It captures Chromium's one-use `beforeinstallprompt` event, listens for `appinstalled` and standalone display changes, exposes the manual header action, waits for meaningful calculator interaction before enabling the contextual footer card, and owns Apple installation instructions. The calculation engine has no dependency on this installation layer.

Service-worker updates remain in the waiting state until the user selects Update now from the footer. The provider then sends an explicit `SKIP_WAITING` message and reloads after `controllerchange`. Cache version changes delete previous application caches during activation. Fetch caching is restricted to public navigations and static destinations so future same-origin data endpoints are not cached by default.

Product name, version, internal information routes, and official developer URLs are centralized in `lib/config/product.ts`. `app/InformationHeader.tsx`, `app/DeveloperLinks.tsx`, the About page, and the shared footer consume this configuration so public identity and external-link security attributes remain consistent.

Open source metadata and the official license destinations are also centralized in `lib/config/product.ts`. The software is released under MIT through the repository `LICENSE` file. Documentation and original informational content are released under CC BY 4.0 through `LICENSE-CONTENT.md`. The About page explains the scopes and the footer links to that explanation.

Legal content is structured and versioned in `lib/legal/policies.ts`. `app/legal/LegalPage.tsx` provides one semantic renderer with page metadata, a table of contents, current-page navigation, related policies, responsive layouts, and print behavior. The shared application footer and privacy-related user flows link directly to the legal routes. See `docs/LEGAL-POLICIES.md` for the revision and deployment checklist.

## Structured export architecture

All export formats originate from one immutable `BrandedReport` model created from the authoritative `LoanCalculation` and optional workspace context. The model centralizes the Kotse wordmark reference, product name, Roboto typography contract, #0165E1/#17A9FD brand colors, estimate status, audience and consultation metadata, financial metrics, formula audits, annual amortization rows, methodology note, and disclaimer.

- PDF pages and PNG/JPEG images share the same high-resolution canvas page renderer. The PDF encoder packages those structured report pages as A4 pages with explicit metadata; it does not capture the application UI.
- PNG and JPEG exports concatenate the complete branded page set into a high-resolution digital-sharing document without dropping breakdown or disclaimer content.
- Print uses a semantic, text-selectable HTML document generated with safe DOM APIs from the same report model and A4 print styles.
- Export failures are reported through bounded diagnostics and a user-visible status message. No export sends financial data to a remote service.

## Failure model and observability

Validation failures are returned as field errors. Domain invariant violations throw explicit `Error` or `RangeError` values. The UI catches unexpected calculation, export, and service-worker failures without retaining user inputs in diagnostics. Bounded, non-sensitive client diagnostics are stored in session storage for the current browser session.

## Technology decisions

- **BigInt integer arithmetic:** preserves monetary precision without a runtime decimal dependency.
- **Vinext + React:** server-rendered delivery with progressive enhancement. The default build targets Cloudflare Workers, while the Vercel build uses Nitro to emit the Vercel Build Output API structure without changing application or financial-domain code.
- **Local-first scenarios:** meets the no-account privacy requirement and keeps offline behavior deterministic.
- **No charting/export dependency:** reduces supply-chain and bundle risk; branded reports are generated locally from the authoritative calculation object.
