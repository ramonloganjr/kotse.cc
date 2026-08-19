import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  APP_ROUTES,
  DEVELOPER_LINKS,
  INFORMATION_NAV_ITEMS,
  PRODUCT_CONFIG,
} from "../../lib/config/product";

test("centralizes versioned product identity, routes, and official developer links", async () => {
  const packageManifest = JSON.parse(
    await readFile(new URL("../../package.json", import.meta.url), "utf8"),
  ) as { readonly version: string };

  assert.equal(PRODUCT_CONFIG.name, "Kotse Car Loan Calculator");
  assert.equal(PRODUCT_CONFIG.version, packageManifest.version);
  assert.deepEqual(PRODUCT_CONFIG.socialImage, {
    src: "/og.png",
    width: 1200,
    height: 630,
    alt: "Kotse Car Loan Calculator. Know the real cost before you commit.",
  });
  assert.equal(PRODUCT_CONFIG.openSource.software.shortName, "MIT");
  assert.equal(PRODUCT_CONFIG.openSource.content.shortName, "CC BY 4.0");
  assert.equal(PRODUCT_CONFIG.openSource.software.href, "https://opensource.org/license/mit");
  assert.equal(
    PRODUCT_CONFIG.openSource.content.href,
    "https://creativecommons.org/licenses/by/4.0/",
  );
  assert.equal(APP_ROUTES.about, "/about");
  assert.deepEqual(
    INFORMATION_NAV_ITEMS.map(({ id }) => id),
    ["about", "terms", "privacy", "disclaimer"],
  );
  assert.deepEqual(
    Object.fromEntries(DEVELOPER_LINKS.map(({ id, href }) => [id, href])),
    {
      linkedin: "https://www.linkedin.com/in/ramon-logan-jr/",
      website: "https://ramonloganjr.com/",
      github: "https://github.com/ramonloganjr/kotse.cc",
    },
  );

  for (const link of DEVELOPER_LINKS) {
    assert.equal(new URL(link.href).protocol, "https:");
    assert.match(link.accessibleLabel, /opens in a new tab$/);
  }
});

test("About configuration and UI copy contain no em dashes", async () => {
  const [aboutPage, developerLinks, informationHeader] = await Promise.all([
    readFile(new URL("../../app/about/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../../app/DeveloperLinks.tsx", import.meta.url), "utf8"),
    readFile(new URL("../../app/InformationHeader.tsx", import.meta.url), "utf8"),
  ]);

  assert.doesNotMatch(JSON.stringify({ PRODUCT_CONFIG, DEVELOPER_LINKS }), /\u2014/);
  assert.doesNotMatch(aboutPage, /\u2014/);
  assert.doesNotMatch(developerLinks, /\u2014/);
  assert.doesNotMatch(informationHeader, /\u2014/);
});

test("publishes the declared software and content license notices", async () => {
  const [softwareLicense, contentLicense] = await Promise.all([
    readFile(new URL("../../LICENSE", import.meta.url), "utf8"),
    readFile(new URL("../../LICENSE-CONTENT.md", import.meta.url), "utf8"),
  ]);

  assert.match(softwareLicense, /^MIT License/);
  assert.match(softwareLicense, /Copyright \(c\) 2026 Ramon Logan Jr\./);
  assert.match(contentLicense, /Creative Commons Attribution 4\.0 International License/);
  assert.match(contentLicense, /documentation and original informational content/i);
});
