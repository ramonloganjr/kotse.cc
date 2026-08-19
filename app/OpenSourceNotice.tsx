import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowUpRight01Icon, SourceCodeIcon } from "@hugeicons/core-free-icons";
import { APP_ROUTES, PRODUCT_CONFIG } from "@/lib/config/product";

const licenses = [
  PRODUCT_CONFIG.openSource.software,
  PRODUCT_CONFIG.openSource.content,
] as const;

function SourceIcon({ size = 20 }: { readonly size?: number }) {
  return (
    <HugeiconsIcon
      className="app-icon"
      icon={SourceCodeIcon}
      size={size}
      strokeWidth={1.8}
      aria-hidden="true"
      focusable="false"
    />
  );
}

export function OpenSourceNotice({
  presentation = "compact",
}: {
  readonly presentation?: "compact" | "detailed";
}) {
  if (presentation === "compact") {
    return (
      <Link
        className="footer-open-source"
        href={`${APP_ROUTES.about}#open-source`}
        aria-label="Open source initiative, MIT and CC BY 4.0"
      >
        <SourceIcon />
        <span>{PRODUCT_CONFIG.openSource.label}</span>
        <strong>
          {PRODUCT_CONFIG.openSource.software.shortName}
          <span aria-hidden="true"> | </span>
          {PRODUCT_CONFIG.openSource.content.shortName}
        </strong>
      </Link>
    );
  }

  return (
    <section className="about-open-source" id="open-source" aria-labelledby="open-source-title">
      <span className="about-open-source-icon" aria-hidden="true"><SourceIcon size={24} /></span>
      <div className="about-open-source-copy">
        <p className="overline">{PRODUCT_CONFIG.openSource.label}</p>
        <h3 id="open-source-title">Built for inspection, learning, and contribution.</h3>
        <p>
          Kotse software is available under MIT. Documentation and original informational content
          are available under CC BY 4.0. Third-party materials remain subject to their own terms.
        </p>
      </div>
      <nav className="open-source-license-links" aria-label="Open source licenses">
        {licenses.map((license, index) => (
          <span className="open-source-license-item" key={license.shortName}>
            {index > 0 && <span className="open-source-license-separator" aria-hidden="true">|</span>}
            <a
              href={license.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${license.name}, opens in a new tab`}
            >
              <span>
                <strong>{license.shortName}</strong>
                <small>{license.scope}</small>
              </span>
              <HugeiconsIcon
                className="app-icon"
                icon={ArrowUpRight01Icon}
                size={16}
                strokeWidth={1.8}
                aria-hidden="true"
                focusable="false"
              />
            </a>
          </span>
        ))}
      </nav>
    </section>
  );
}
