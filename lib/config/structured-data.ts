import { APP_ROUTES, PRODUCT_CONFIG, SOCIAL_IMAGE_PATH } from "./product";

/**
 * Schema.org description of the application and its author.
 *
 * Everything is emitted as one `@graph` with stable `@id` values so the author exists exactly
 * once and the site, application, and page nodes reference that single node. Repeating the
 * Person inline on each node would give consumers several definitions of the same author to
 * reconcile, which is the duplication this shape is designed to avoid.
 */
export function buildStructuredData(origin: URL, page?: { readonly name: string; readonly path: string }) {
  const absolute = (path: string) => new URL(path, origin).toString();
  const personId = absolute("/#author");
  const siteId = absolute("/#website");
  const applicationId = absolute("/#application");

  const graph: readonly Record<string, unknown>[] = [
    {
      "@type": "Person",
      "@id": personId,
      name: PRODUCT_CONFIG.developer.name,
      url: PRODUCT_CONFIG.developer.website,
      sameAs: [
        PRODUCT_CONFIG.developer.website,
        PRODUCT_CONFIG.developer.linkedin,
        PRODUCT_CONFIG.developer.github,
      ],
    },
    {
      "@type": "WebSite",
      "@id": siteId,
      url: absolute(APP_ROUTES.home),
      name: PRODUCT_CONFIG.name,
      description: PRODUCT_CONFIG.description,
      inLanguage: "en",
      author: { "@id": personId },
      creator: { "@id": personId },
      publisher: { "@id": personId },
      copyrightHolder: { "@id": personId },
      image: absolute(SOCIAL_IMAGE_PATH),
    },
    {
      "@type": "WebApplication",
      "@id": applicationId,
      url: absolute(APP_ROUTES.home),
      name: PRODUCT_CONFIG.name,
      description: PRODUCT_CONFIG.description,
      applicationCategory: "FinanceApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires a modern browser with JavaScript enabled.",
      softwareVersion: PRODUCT_CONFIG.version,
      inLanguage: "en",
      isPartOf: { "@id": siteId },
      author: { "@id": personId },
      creator: { "@id": personId },
      publisher: { "@id": personId },
      image: absolute(SOCIAL_IMAGE_PATH),
      license: PRODUCT_CONFIG.openSource.software.href,
    },
    ...(page
      ? [{
          "@type": "WebPage",
          "@id": `${absolute(page.path)}#page`,
          url: absolute(page.path),
          name: page.name,
          isPartOf: { "@id": siteId },
          author: { "@id": personId },
          publisher: { "@id": personId },
          primaryImageOfPage: absolute(SOCIAL_IMAGE_PATH),
        }]
      : []),
  ];

  return { "@context": "https://schema.org", "@graph": graph };
}

/**
 * Serialized for a `<script type="application/ld+json">` body. `<` is escaped so a value can
 * never close the script element early.
 */
export function serializeStructuredData(data: ReturnType<typeof buildStructuredData>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
