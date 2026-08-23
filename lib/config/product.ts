export const PRODUCT_CONFIG = {
  name: "Car Loan Finance Estimator",
  shortName: "Kotse",
  version: "1.0.0",
  description:
    "A precise, transparent car financing calculator for comparing costs before speaking with a lender or dealer.",
  socialImage: {
    src: "/og.png",
    /**
     * Social networks, link unfurlers, and CDNs cache a preview against its URL, and the
     * artwork is republished under the same filename. This token is the first eight hex
     * characters of the file's SHA-256; recompute it whenever public/og.png changes so every
     * consumer requests a URL none of those caches has seen.
     *   shasum -a 256 public/og.png
     */
    revision: "44caa731",
    width: 1200,
    height: 630,
    alt: "Your personal Car Loan Finance Estimator, shown on a laptop, tablet, and phone beside a car.",
  },
  developer: {
    name: "Ramon Logan Jr.",
    website: "https://ramonloganjr.com/",
    linkedin: "https://www.linkedin.com/in/ramon-logan-jr/",
    github: "https://github.com/ramonloganjr/kotse.cc",
  },
  openSource: {
    label: "Open source initiative",
    software: {
      shortName: "MIT",
      name: "MIT License",
      scope: "Software",
      href: "https://opensource.org/license/mit",
    },
    content: {
      shortName: "CC BY 4.0",
      name: "Creative Commons Attribution 4.0 International",
      scope: "Documentation and original informational content",
      href: "https://creativecommons.org/licenses/by/4.0/",
    },
  },
} as const;

/** The social image path every surface must publish, carrying the cache-busting revision. */
export const SOCIAL_IMAGE_PATH = `${PRODUCT_CONFIG.socialImage.src}?v=${PRODUCT_CONFIG.socialImage.revision}`;

export const APP_ROUTES = {
  home: "/",
  about: "/about",
  terms: "/terms",
  privacy: "/privacy",
  disclaimer: "/disclaimer",
} as const;

export type InformationPageId = "about" | "terms" | "privacy" | "disclaimer";

export const INFORMATION_NAV_ITEMS: readonly {
  readonly id: InformationPageId;
  readonly label: string;
  readonly href: string;
}[] = [
  { id: "about", label: "About", href: APP_ROUTES.about },
  { id: "terms", label: "Terms of Use", href: APP_ROUTES.terms },
  { id: "privacy", label: "Privacy Policy", href: APP_ROUTES.privacy },
  { id: "disclaimer", label: "Disclaimer", href: APP_ROUTES.disclaimer },
];

export type DeveloperLinkId = "linkedin" | "website" | "github";

export const DEVELOPER_LINKS: readonly {
  readonly id: DeveloperLinkId;
  readonly label: string;
  readonly description: string;
  readonly href: string;
  readonly accessibleLabel: string;
}[] = [
  {
    id: "linkedin",
    label: "LinkedIn",
    description: "Professional profile",
    href: PRODUCT_CONFIG.developer.linkedin,
    accessibleLabel: "Ramon Logan Jr. on LinkedIn, opens in a new tab",
  },
  {
    id: "website",
    label: "Personal website",
    description: "Developer portfolio",
    href: PRODUCT_CONFIG.developer.website,
    accessibleLabel: "Ramon Logan Jr. personal website, opens in a new tab",
  },
  {
    id: "github",
    label: "GitHub repository",
    description: "View the source repository",
    href: PRODUCT_CONFIG.developer.github,
    accessibleLabel: "Kotse GitHub repository, opens in a new tab",
  },
];
