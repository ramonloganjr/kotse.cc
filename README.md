<p align="center">
  <img src="./public/og.png" width="1200" alt="Your personal Car Loan Finance Estimator, shown on a laptop, tablet, and phone beside a car.">
</p>

<h1 align="center">Car Loan Finance Estimator</h1>

<p align="center">
  A precise, transparent, privacy-conscious automotive financing platform for car buyers and dealership teams.
</p>

<p align="center">
  <a href="./LICENSE"><img alt="Source code license: MIT" src="https://img.shields.io/badge/source%20code-MIT-0165E1?style=flat-square"></a>
  <a href="./LICENSE-CONTENT.md"><img alt="Content license: CC BY 4.0" src="https://img.shields.io/badge/content-CC%20BY%204.0-17A9FD?style=flat-square"></a>
  <img alt="TypeScript 5.9" src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react&logoColor=61DAFB">
  <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white">
  <img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare-Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white">
  <img alt="Progressive Web App" src="https://img.shields.io/badge/PWA-offline%20ready-5A0FC8?style=flat-square&logo=pwa&logoColor=white">
</p>

## Overview

Kotse helps people understand the real cost of vehicle financing before they commit. It combines a streamlined Car Buyer workspace with a professional Dealership workspace for preparing, comparing, saving, and exporting financing estimates during customer consultations.

Financial calculations are implemented as deterministic TypeScript domain functions that are independent from React and browser APIs. Monetary values use integer minor-unit arithmetic with explicit half-up rounding, while currency behavior is driven by ISO 4217 metadata. The result is a calculation engine designed for auditability, reuse, and regression testing.

Kotse does not provide financing approval, lender quotations, or financial advice. Every result is an estimate that users must verify with the relevant bank, lender, dealership, or authorized provider.

## Core capabilities

### Financial calculation engine

- Flat-rate and reducing-balance financing with explicit formulas.
- Correct handling for zero-percent financing and decimal interest rates.
- Fixed or percentage-based down payments and 100 percent financing.
- Financed, upfront, recurring, bank, processing, insurance, registration, and configurable fees.
- Balloon payments, additional monthly payments, and early-settlement simulations.
- Complete monthly amortization schedules with annual summaries and zero-residual reconciliation.
- Principal, total interest, total repayment, effective financing cost, and loan-to-value results.
- Independently inspectable calculation explanations with inputs, substituted formulas, intermediate values, rounding rules, and final results.

### Comparison and decision support

- Instant 12, 24, 36, 48, and 60-month comparisons plus custom terms.
- Multiple named scenarios that can be created, duplicated, edited, compared, and removed.
- Maximum affordable vehicle price and target monthly-payment tools.
- Down-payment, extra-payment, early-payment, and dealer-quotation comparisons.
- Accessible numerical tables alongside charts and visual summaries.

### Buyer and dealership workflows

- A focused Car Buyer mode that avoids unnecessary professional fields.
- A Dealership mode with optional customer, vehicle, market, inventory, organization, and representative context.
- Professional context remains separate from financial inputs and never changes a calculation formula.
- Country-neutral defaults and support for localized financing terminology in future deployments.

### Currency, export, and offline support

- AED, PHP, INR, PKR, BDT, NPR, LKR, EGP, USD, EUR, GBP, SAR, QAR, OMR, KWD, and BHD.
- Number, percentage, currency, and date formatting that follows the visitor's own locale, with a fixed default so server and client rendering always agree.
- Branded PDF, PNG, JPEG, and print-ready reports. PDFs carry a searchable, selectable text layer over the rendered page, and long reports are split across several images so no single canvas exceeds the size mobile browsers will rasterize.
- Installable Progressive Web App with platform-aware installation guidance.
- Versioned offline application shell and update handling.
- Local scenario persistence with defensive parsing and no account requirement.

### Product quality

- Strict TypeScript and domain-oriented module boundaries.
- Material 3 design tokens, light and dark themes that follow the operating system preference, responsive layouts with safe-area insets, and RTL-ready logical properties.
- Keyboard navigation, semantic HTML, visible focus states, focus-trapped dialogs, reduced-motion support, and accessible validation.
- Bounded and schema-validated inputs, safe local serialization, and secure export text handling.
- Versioned Terms of Use, Privacy Policy, Financial Disclaimer, and About experiences.

## Architecture

The application maintains a one-way dependency flow:

```text
Presentation  ->  Application  ->  Financial Domain  ->  Infrastructure
 React UI          Validation       Money and rates       Storage
 Material 3        Workspaces       Loan models           Reports
 Accessibility     Use cases        Amortization          Observability
                                    Affordability         PWA integration
```

The financial domain does not import UI components, React, storage, or export rendering. This keeps the calculation engine suitable for future REST, GraphQL, native mobile, dealership, or organization-level products without rewriting its core formulas.

See the detailed [architecture documentation](./docs/ARCHITECTURE.md) and [financial methodology](./docs/FINANCIAL-METHODOLOGY.md).

## Tech stack

<p>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white">
  <img alt="React" src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white">
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white">
  <img alt="Cloudflare" src="https://img.shields.io/badge/Cloudflare-F38020?style=for-the-badge&logo=cloudflare&logoColor=white">
  <img alt="Playwright" src="https://img.shields.io/badge/Playwright-2EAD33?style=for-the-badge&logo=playwright&logoColor=white">
  <img alt="ESLint" src="https://img.shields.io/badge/ESLint-4B32C3?style=for-the-badge&logo=eslint&logoColor=white">
</p>

| Area | Technologies and tools |
| --- | --- |
| Language and runtime | TypeScript 5.9, JavaScript ESM, Node.js 22.13 or newer |
| Application | React 19, React DOM 19, React Server Components, `react-server-dom-webpack`, Vinext |
| UI and styling | Semantic HTML, CSS, Material 3 design tokens, Tailwind CSS 4, PostCSS, `@tailwindcss/postcss` |
| Icons and typography | Hugeicons Core Free Icons, Hugeicons React, Fontsource Roboto Variable |
| Build system | Vite 8, Vinext, Nitro, `@vitejs/plugin-react`, `@vitejs/plugin-rsc`, Cloudflare Vite Plugin, OpenAI Sites Vite Plugin |
| Browser platform | Web App Manifest, Service Worker, Cache Storage, Local Storage, Canvas, Print, `Intl`, View Transitions |
| Testing | Node.js test runner, Playwright, Google Chrome, `tsx` |
| Type definitions | `@types/node`, `@types/react`, `@types/react-dom` |
| Code quality | ESLint 9, `@eslint/js`, TypeScript ESLint, React ESLint, React Hooks ESLint, JSX Accessibility ESLint, Next.js ESLint, Globals |
| Deployment | Vercel Build Output API, Nitro Vercel preset, Cloudflare Workers-compatible ESM, Wrangler 4, Vinext production server |

The calculation engine intentionally avoids a third-party decimal dependency. It uses bounded integer minor units, currency-specific precision, and explicit rounding implemented within the financial domain.

## Getting started

### Prerequisites

- Node.js 22.13 or newer
- npm
- Google Chrome for the configured end-to-end test projects

### Install and run

```bash
git clone https://github.com/ramonloganjr/kotse.cc.git
cd kotse.cc
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

No environment variables, databases, external APIs, or remote services are required for local development. Core calculations work offline after the application shell has been cached.

## Available commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local Vinext development server |
| `npm run build` | Create the production Cloudflare Worker-compatible build |
| `npm run build:vercel` | Create the Nitro-powered Vercel deployment bundle |
| `npm run start` | Start the production build locally |
| `npm run typecheck` | Run strict TypeScript checking without emitting files |
| `npm run lint` | Run the configured ESLint quality and accessibility rules |
| `npm run test:unit` | Run application, financial, legal, and PWA unit tests |
| `npm run test:integration` | Build the application and verify server-rendered routes and metadata |
| `npm run test:vercel` | Build and verify the Vercel routing function and platform output |
| `npm run test:e2e` | Run critical desktop and mobile browser journeys with Playwright |
| `npm test` | Run unit, integration, and Vercel deployment test suites |

Before submitting a change, run:

```bash
npm run typecheck
npm run lint
npm run test:unit
npm run test:integration
npm run test:vercel
npm run test:e2e
```

Financial formulas must never be changed solely to satisfy a failing test. Confirm whether the implementation or the independently verified fixture is incorrect before updating either one.

## Repository structure

```text
app/                    Presentation, routes, Material 3 UI, and PWA lifecycle
lib/application/        Validation, workspaces, and application use cases
lib/config/             Central product identity and maintained URLs
lib/domain/             Money, rates, loans, amortization, and affordability
lib/infrastructure/     Storage, reports, PWA detection, and observability
lib/legal/              Versioned legal policy content
public/                 Brand, social, favicon, manifest, and offline assets
tests/                  Unit, integration, regression, and end-to-end suites
docs/                   Architecture, finance, security, accessibility, and legal guides
worker/                 Cloudflare Worker entry point
```

## Privacy, security, and accessibility

Kotse performs calculations in the browser and does not require an account. Saved scenarios use versioned local browser storage. Export files are generated from structured data on the user's device, and calculation inputs are not intentionally placed in service-worker Cache Storage.

Input values are bounded and validated before entering the financial domain. Persisted data is parsed defensively, external links use safe navigation attributes, and export content is inserted as text rather than executable markup.

Accessibility is implemented as a component responsibility. The interface uses semantic controls, descriptive labels, keyboard-operable interactions, logical focus management, responsive touch targets, visible focus styles, accessible validation, reduced-motion behavior, and numerical alternatives for visualizations.

For implementation details, see [Security and accessibility](./docs/SECURITY-ACCESSIBILITY.md).

## Documentation

- [Architecture](./docs/ARCHITECTURE.md)
- [Financial methodology and rounding rules](./docs/FINANCIAL-METHODOLOGY.md)
- [Security and accessibility](./docs/SECURITY-ACCESSIBILITY.md)
- [Legal policy maintenance](./docs/LEGAL-POLICIES.md)
- [Licensing guide](./LICENSING.md)

Product identity, application routes, version metadata, the Open Graph image, the author of record, and official developer URLs are centralized in [`lib/config/product.ts`](./lib/config/product.ts). The site-wide Schema.org graph in [`lib/config/structured-data.ts`](./lib/config/structured-data.ts) reads from that same configuration, so the author is defined once and referenced by `@id` everywhere else.

The social preview at [`public/og.png`](./public/og.png) is republished under a stable filename, so `socialImage.revision` carries the first eight characters of the file's SHA-256 (`44caa731`) and is appended to the published URL as `?v=`. Recompute it with `shasum -a 256 public/og.png` whenever the artwork changes, and bump `CACHE_VERSION` in [`public/sw.js`](./public/sw.js) so installed service workers discard their cached copy.

The end-to-end suite runs against the dev server by default. Point it at a production preview to exercise the built client bundle, which is where a dev-only difference can hide a defect:

```bash
npm run build
PORT=3100 npm start &
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test
```

## Deployment

The repository supports two explicit production targets. The default build creates a Cloudflare Worker-compatible ESM bundle through Vinext, Vite, Wrangler, and the Cloudflare and OpenAI Sites Vite integrations. Vercel builds use Vinext with Nitro's Vercel preset and emit the platform's Build Output API structure.

```bash
npm run build
npm run start
```

To validate the Vercel target locally:

```bash
npm run build:vercel
```

The committed `vercel.json` selects Nitro, runs the Vercel-specific build, and applies the application's production security headers. Git-connected Vercel projects redeploy this target automatically after the configuration is pushed.

The current application does not require secrets, databases, object storage, or server-side customer records. Review hosting, analytics, telemetry, and privacy disclosures before adding any external service.

## Author

**Author: [Ramon Logan Jr.](https://ramonloganjr.com/)**

- [LinkedIn](https://www.linkedin.com/in/ramon-logan-jr/)
- [GitHub repository](https://github.com/ramonloganjr/kotse.cc)

## Open-source licensing

This repository uses two licenses with distinct scopes:

| Material | License | Scope |
| --- | --- | --- |
| Software source code | [MIT License](./LICENSE) | Application code, tests, configuration, build scripts, stylesheets, and other software implementation files |
| Documentation and original non-code content | [CC BY 4.0](./LICENSE-CONTENT.md) | README content, project documentation, original educational text, explanatory materials, and applicable original non-code content |

Third-party packages, fonts, icons, and other third-party materials remain subject to their respective licenses. The Kotse name, logos, and source-identifying brand elements are not licensed for use as another product's identity unless a specific asset notice or written permission states otherwise.

Read [LICENSING.md](./LICENSING.md) for the complete scope guide and attribution example.

## Disclaimer

Car Loan Finance Estimator provides estimates for informational and comparison purposes only. Actual financing rates, APR, fees, insurance, repayment amounts, early-settlement charges, and approval conditions may vary by bank, lender, dealership, jurisdiction, and borrower eligibility. Always verify the final quotation and contractual terms with the financing institution.
