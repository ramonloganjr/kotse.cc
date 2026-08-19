export const PRODUCT_CONFIG = {
  name: "Kotse Car Loan Calculator",
  shortName: "Kotse",
  version: "1.0.0",
  description:
    "A precise, transparent car financing calculator for comparing costs before speaking with a lender or dealer.",
  socialImage: {
    src: "/og.png",
    width: 1200,
    height: 630,
    alt: "Kotse Car Loan Calculator. Know the real cost before you commit.",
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
