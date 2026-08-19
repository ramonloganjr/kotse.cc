import Link from "next/link";
import { DISCLAIMER } from "@/lib/infrastructure/report-model";
import {
  INFORMATION_NAV_ITEMS,
  PRODUCT_CONFIG,
} from "@/lib/config/product";
import {
  POLICY_LAST_UPDATED,
  POLICY_LAST_UPDATED_ISO,
  POLICY_VERSION,
} from "@/lib/legal/policies";
import { DeveloperLinks } from "./DeveloperLinks";
import { OpenSourceNotice } from "./OpenSourceNotice";
import { PwaInstallCard, PwaUpdateNotice } from "./pwa/PwaInstallProvider";

export function AppFooter() {
  return (
    <footer className="site-footer">
      <PwaInstallCard />
      <PwaUpdateNotice />
      <div className="footer-identity">
        <div className="footer-brand">
          <span className="footer-brand-logo" aria-hidden="true" />
          <div>
            <strong>{PRODUCT_CONFIG.name}</strong>
            <small>Precision for better financing conversations.</small>
          </div>
        </div>
        <DeveloperLinks />
        <OpenSourceNotice />
      </div>
      <div className="footer-disclosure">
        <p>{DISCLAIMER}</p>
        <nav className="footer-legal-links" aria-label="Application and legal information">
          {INFORMATION_NAV_ITEMS.map((item) => (
            <Link href={item.href} key={item.id}>{item.label}</Link>
          ))}
        </nav>
      </div>
      <div className="footer-meta">
        <span>App v{PRODUCT_CONFIG.version}</span>
        <span>Core calculations work offline</span>
        <span>ISO 4217 currencies</span>
        <span>Legal policies v{POLICY_VERSION}</span>
        <time dateTime={POLICY_LAST_UPDATED_ISO}>Updated {POLICY_LAST_UPDATED}</time>
      </div>
    </footer>
  );
}
