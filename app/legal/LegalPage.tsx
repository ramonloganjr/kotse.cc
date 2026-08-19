import Link from "next/link";
import type { PolicyDocument } from "@/lib/legal/policies";
import {
  POLICY_LAST_UPDATED,
  POLICY_LAST_UPDATED_ISO,
  POLICY_VERSION,
} from "@/lib/legal/policies";
import { INFORMATION_NAV_ITEMS } from "@/lib/config/product";
import { AppFooter } from "../AppFooter";
import { InformationHeader } from "../InformationHeader";

const policyLinks = INFORMATION_NAV_ITEMS.filter((item) => item.id !== "about");

export function LegalPage({ policy }: { readonly policy: PolicyDocument }) {
  return (
    <div className="app-frame legal-frame">
      <a className="skip-link" href="#policy-content">Skip to policy content</a>
      <InformationHeader currentPage={policy.slug} />

      <main className="legal-main" id="policy-content">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Kotse</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{policy.title}</span>
        </nav>

        <header className="legal-hero">
          <div className="legal-hero-copy">
            <p className="overline">{policy.eyebrow}</p>
            <h1>{policy.title}</h1>
            <p>{policy.summary}</p>
          </div>
          <dl className="policy-metadata" aria-label="Policy publication details">
            <div><dt>Version</dt><dd>{POLICY_VERSION}</dd></div>
            <div><dt>Last Updated</dt><dd><time dateTime={POLICY_LAST_UPDATED_ISO}>{POLICY_LAST_UPDATED}</time></dd></div>
            <div><dt>Status</dt><dd>Current published policy</dd></div>
          </dl>
        </header>

        <aside className="legal-notice" aria-label="Important policy notice">
          <span aria-hidden="true">i</span>
          <p>{policy.effectiveNotice}</p>
        </aside>

        <div className="legal-layout">
          <aside className="legal-toc">
            <nav aria-label={`On this ${policy.title} page`}>
              <p>On this page</p>
              <ol>
                {policy.sections.map((section, index) => (
                  <li key={section.id}>
                    <a href={`#${section.id}`}>
                      <span>{String(index + 1).padStart(2, "0")}</span>
                      {section.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>

          <article className="policy-document" aria-label={policy.title}>
            {policy.sections.map((section, index) => (
              <section id={section.id} className="policy-section" key={section.id}>
                <div className="policy-section-number" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </div>
                <div>
                  <h2>{section.title}</h2>
                  {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                  {section.bullets && (
                    <ul>
                      {section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
                    </ul>
                  )}
                  {section.note && <aside className="policy-note"><strong>Important</strong><p>{section.note}</p></aside>}
                </div>
              </section>
            ))}
          </article>
        </div>

        <section className="related-policies" aria-labelledby="related-policies-title">
          <div>
            <p className="overline">Related policies</p>
            <h2 id="related-policies-title">Read the complete legal framework</h2>
          </div>
          <div className="related-policy-grid">
            {policyLinks.filter((item) => item.id !== policy.slug).map((item) => (
              <Link href={item.href} key={item.id}>
                <span>{item.label}</span>
                <strong>Read policy <span aria-hidden="true">→</span></strong>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <AppFooter />
    </div>
  );
}
