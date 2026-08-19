import type { Metadata } from "next";
import Link from "next/link";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  Calculator01Icon,
  ChartLineData01Icon,
  Coins01Icon,
  FileExportIcon,
  Building03Icon,
  Car01Icon,
  ShieldKeyIcon,
  Task01Icon,
  UserCircle02Icon,
} from "@hugeicons/core-free-icons";
import {
  APP_ROUTES,
  INFORMATION_NAV_ITEMS,
  PRODUCT_CONFIG,
} from "@/lib/config/product";
import { CURRENCIES } from "@/lib/domain/currency";
import { AppFooter } from "../AppFooter";
import { DeveloperLinks } from "../DeveloperLinks";
import { InformationHeader } from "../InformationHeader";
import { OpenSourceNotice } from "../OpenSourceNotice";

export const metadata: Metadata = {
  title: `About | ${PRODUCT_CONFIG.name}`,
  description:
    "Learn how Kotse supports car buyers and dealership teams with precise financing estimates, private scenarios, and professional reports.",
};

const capabilities: readonly {
  readonly title: string;
  readonly description: string;
  readonly icon: IconSvgElement;
}[] = [
  {
    title: "Precise calculations",
    description:
      "Compare flat-rate and reducing-balance financing with explicit currency precision and deterministic rounding.",
    icon: Calculator01Icon,
  },
  {
    title: "Auditable estimates",
    description:
      "Review formulas, substituted values, intermediate results, and the rounding method behind major outputs.",
    icon: Task01Icon,
  },
  {
    title: "Decision support",
    description:
      "Compare loan terms, financing scenarios, affordability targets, dealer quotations, and early payments.",
    icon: ChartLineData01Icon,
  },
  {
    title: "Currency aware",
    description:
      "Use 16 supported ISO 4217 currencies with the correct two-digit or three-digit minor-unit precision.",
    icon: Coins01Icon,
  },
  {
    title: "Structured exports",
    description:
      "Create branded PDF, PNG, JPEG, and print-ready reports from structured financial data.",
    icon: FileExportIcon,
  },
  {
    title: "Private by design",
    description:
      "Calculate without an account. Saved scenarios stay in local browser storage and exports are created on your device.",
    icon: ShieldKeyIcon,
  },
];

const legalCards = [
  {
    id: "terms",
    title: "Terms of Use",
    description: "Understand acceptable use, responsibilities, intellectual property, and service limitations.",
  },
  {
    id: "privacy",
    title: "Privacy Policy",
    description: "Review current browser storage, security practices, retention, and user choices.",
  },
  {
    id: "disclaimer",
    title: "Financial Disclaimer",
    description: "Review the assumptions and limits that apply to estimates and generated reports.",
  },
] as const;

const audiences: readonly {
  readonly title: string;
  readonly description: string;
  readonly icon: IconSvgElement;
}[] = [
  {
    title: "Car buyers",
    description: "Estimate affordability, monthly payments, interest, fees, and total repayment without specialist terminology.",
    icon: Car01Icon,
  },
  {
    title: "Dealership teams",
    description: "Sales agents and automotive professionals can prepare, compare, present, and export vehicle-specific customer estimates.",
    icon: Building03Icon,
  },
];

const legalRoutes = Object.fromEntries(
  INFORMATION_NAV_ITEMS.filter((item) => item.id !== "about").map((item) => [item.id, item.href]),
) as Readonly<Record<(typeof legalCards)[number]["id"], string>>;

function FeatureIcon({ icon }: { readonly icon: IconSvgElement }) {
  return (
    <span className="about-feature-icon" aria-hidden="true">
      <HugeiconsIcon
        className="app-icon"
        icon={icon}
        size={24}
        strokeWidth={1.8}
        focusable="false"
      />
    </span>
  );
}

export default function AboutPage() {
  return (
    <div className="app-frame legal-frame">
      <a className="skip-link" href="#about-content">Skip to About content</a>
      <InformationHeader currentPage="about" />

      <main className="about-main" id="about-content">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link href={APP_ROUTES.home}>Kotse</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">About</span>
        </nav>

        <header className="about-hero">
          <div className="about-hero-copy">
            <p className="overline">About the app</p>
            <h1>Understand the full cost before you commit.</h1>
            <p>
              {PRODUCT_CONFIG.name} gives car buyers and dealership teams a shared, transparent
              way to build, compare, and present vehicle financing estimates.
            </p>
          </div>
          <dl className="about-product-facts" aria-label="Application details">
            <div><dt>Version</dt><dd>{PRODUCT_CONFIG.version}</dd></div>
            <div><dt>Calculation mode</dt><dd>Local and offline ready</dd></div>
            <div><dt>Currency system</dt><dd>ISO 4217 precision</dd></div>
          </dl>
        </header>

        <aside className="about-estimate-note" aria-label="Estimate notice">
          <strong>Estimates, not financial advice.</strong>
          <p>
            Calculations and exported reports are for informational and comparison purposes only.
            Verify actual rates, fees, eligibility, repayment terms, and contracts with the relevant
            financial institution or authorized provider.
          </p>
          <Link href={APP_ROUTES.disclaimer}>Read the financial disclaimer</Link>
        </aside>

        <section className="about-section" aria-labelledby="capabilities-title">
          <div className="about-section-heading">
            <div>
              <p className="overline">What Kotse does</p>
              <h2 id="capabilities-title">Clear tools for better financing conversations</h2>
            </div>
            <p>
              Each feature is designed to keep the underlying numbers visible and independently
              reviewable.
            </p>
          </div>
          <div className="about-feature-grid">
            {capabilities.map((capability) => (
              <article className="about-feature-card" key={capability.title}>
                <FeatureIcon icon={capability.icon} />
                <h3>{capability.title}</h3>
                <p>{capability.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="about-section" aria-labelledby="audiences-title">
          <div className="about-section-heading">
            <div>
              <p className="overline">Built for every conversation</p>
              <h2 id="audiences-title">Simple for buyers, structured for dealership teams</h2>
            </div>
            <p>
              Dealership mode serves sales agents, dealership teams, and automotive professionals.
              It stays neutral across lenders, countries, currencies, and financing methods.
            </p>
          </div>
          <div className="about-feature-grid about-audience-grid">
            {audiences.map((audience) => (
              <article className="about-feature-card" key={audience.title}>
                <FeatureIcon icon={audience.icon} />
                <h3>{audience.title}</h3>
                <p>{audience.description}</p>
              </article>
            ))}
          </div>
        </section>

        <div className="about-detail-grid">
          <section className="about-detail-card" aria-labelledby="currencies-title">
            <p className="overline">Supported currencies</p>
            <h2 id="currencies-title">Localized amounts with explicit precision</h2>
            <p>
              Currency selection changes formatting and minor-unit rules. Kotse does not convert
              currencies or introduce an exchange rate into the financing calculation.
            </p>
            <ul className="about-currency-list" aria-label="Supported ISO 4217 currencies">
              {Object.values(CURRENCIES).map((currency) => (
                <li key={currency.code}>
                  <strong>{currency.code}</strong>
                  <span>{currency.name}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="about-detail-card about-trust-card" aria-labelledby="trust-title">
            <p className="overline">Privacy and security</p>
            <h2 id="trust-title">Useful without an account</h2>
            <p>
              Core calculations run locally in the browser. Saved scenarios remain in versioned
              local storage, including any optional consultation context, and report files are
              generated on the device.
            </p>
            <ul>
              <li>Bounded validation for financial and text inputs</li>
              <li>No third-party analytics or advertising trackers in the current application</li>
              <li>No remote export service or currency conversion request</li>
              <li>No browser-exposed API secrets or private configuration</li>
            </ul>
            <Link href={APP_ROUTES.privacy}>Review the Privacy Policy</Link>
          </section>
        </div>

        <section className="about-developer" aria-labelledby="developer-title">
          <div className="about-developer-profile">
            <span className="about-developer-icon" aria-hidden="true">
              <HugeiconsIcon
                className="app-icon"
                icon={UserCircle02Icon}
                size={29}
                strokeWidth={1.8}
                focusable="false"
              />
            </span>
            <div>
              <p className="overline">Developer</p>
              <h2 id="developer-title">
                <a
                  href={PRODUCT_CONFIG.developer.website}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {PRODUCT_CONFIG.developer.name}
                  <span className="sr-only">, opens in a new tab</span>
                </a>
              </h2>
              <p>
                Product design and engineering focused on accurate, auditable, accessible financial
                tools.
              </p>
            </div>
          </div>
          <DeveloperLinks presentation="detailed" />
          <OpenSourceNotice presentation="detailed" />
        </section>

        <section className="about-legal" aria-labelledby="legal-title">
          <div className="about-section-heading">
            <div>
              <p className="overline">Policies and disclosures</p>
              <h2 id="legal-title">Know how the application should be used</h2>
            </div>
            <p>Review the current versioned policies before relying on an estimate or report.</p>
          </div>
          <div className="about-legal-grid">
            {legalCards.map((card) => (
              <Link href={legalRoutes[card.id]} key={card.id}>
                <span>
                  <strong>{card.title}</strong>
                  <small>{card.description}</small>
                </span>
                <HugeiconsIcon
                  className="app-icon"
                  icon={ArrowRight01Icon}
                  size={19}
                  strokeWidth={1.8}
                  aria-hidden="true"
                  focusable="false"
                />
              </Link>
            ))}
          </div>
        </section>
      </main>

      <AppFooter />
    </div>
  );
}
