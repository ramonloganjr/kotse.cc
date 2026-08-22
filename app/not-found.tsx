import type { Metadata } from "next";
import Link from "next/link";
import { APP_ROUTES, INFORMATION_NAV_ITEMS, PRODUCT_CONFIG } from "@/lib/config/product";
import { AppFooter } from "./AppFooter";
import { InformationHeader } from "./InformationHeader";

export const metadata: Metadata = {
  title: `Page not found | ${PRODUCT_CONFIG.name}`,
  description: "The page you followed is not part of Kotse. Return to the car loan calculator.",
};

export default function NotFound() {
  return (
    <div className="app-frame legal-frame">
      <a className="skip-link" href="#not-found-content">Skip to content</a>
      <InformationHeader currentPage="none" />

      <main className="legal-main" id="not-found-content">
        <section className="not-found">
          <p className="overline">404</p>
          <h1>This page is not part of Kotse</h1>
          <p>
            The address you followed does not exist here. Your saved scenarios are stored in this
            browser and are unaffected.
          </p>
          <div className="not-found-actions">
            <Link className="filled-button" href={APP_ROUTES.home}>Back to the calculator</Link>
            <Link className="outlined-button" href={APP_ROUTES.about}>About Kotse</Link>
          </div>
          <nav className="not-found-links" aria-label="Application and legal information">
            {INFORMATION_NAV_ITEMS.map((item) => (
              <Link href={item.href} key={item.id}>{item.label}</Link>
            ))}
          </nav>
        </section>
      </main>

      <AppFooter />
    </div>
  );
}
