import Link from "next/link";
import {
  APP_ROUTES,
  INFORMATION_NAV_ITEMS,
  PRODUCT_CONFIG,
  type InformationPageId,
} from "@/lib/config/product";
import { en } from "@/lib/i18n/en";
import { ThemeToggle } from "./ThemeToggle";
import { InstallAppButton } from "./pwa/PwaInstallProvider";

export function InformationHeader({ currentPage }: { readonly currentPage: InformationPageId | "none" }) {
  return (
    <header className="legal-topbar">
      <Link
        className="brand legal-brand"
        href={APP_ROUTES.home}
        aria-label={`${PRODUCT_CONFIG.name} home`}
      >
        <span className="brand-logo" aria-hidden="true" />
        <span className="brand-copy">
          <strong>{en.productDescriptor}</strong>
          <small>Transparent financing estimates</small>
        </span>
      </Link>
      <nav className="legal-primary-nav" aria-label="Application information">
        {INFORMATION_NAV_ITEMS.map((item) => (
          <Link
            href={item.href}
            aria-current={item.id === currentPage ? "page" : undefined}
            key={item.id}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="top-actions">
        <InstallAppButton />
        <Link className="legal-back-link" href={APP_ROUTES.home}>Back to calculator</Link>
        <ThemeToggle />
      </div>
    </header>
  );
}
