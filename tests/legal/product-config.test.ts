import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  APP_ROUTES,
  DEVELOPER_LINKS,
  INFORMATION_NAV_ITEMS,
  PRODUCT_CONFIG,
  SOCIAL_IMAGE_PATH,
} from "../../lib/config/product";
import { buildStructuredData, serializeStructuredData } from "../../lib/config/structured-data";

test("centralizes versioned product identity, routes, and official developer links", async () => {
  const packageManifest = JSON.parse(
    await readFile(new URL("../../package.json", import.meta.url), "utf8"),
  ) as { readonly version: string };

  assert.equal(PRODUCT_CONFIG.name, "Car Loan Finance Estimator");
  assert.equal(PRODUCT_CONFIG.version, packageManifest.version);
  assert.equal(PRODUCT_CONFIG.socialImage.src, "/og.png");
  assert.equal(PRODUCT_CONFIG.socialImage.width, 1200);
  assert.equal(PRODUCT_CONFIG.socialImage.height, 630);
  assert.match(PRODUCT_CONFIG.socialImage.alt, /Car Loan Finance Estimator/);
  assert.equal(PRODUCT_CONFIG.developer.name, "Ramon Logan Jr.");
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

test("publishes the social image under a revision token that matches the file on disk", async () => {
  const bytes = await readFile(new URL("../../public/og.png", import.meta.url));
  const digest = createHash("sha256").update(bytes).digest("hex").slice(0, 8);

  // The guard that makes a same-filename republish safe: if the artwork changes without a new
  // token, every cached preview keeps serving the previous image.
  assert.equal(
    PRODUCT_CONFIG.socialImage.revision,
    digest,
    "public/og.png changed: set socialImage.revision to the new hash so caches refetch it.",
  );
  assert.equal(SOCIAL_IMAGE_PATH, `/og.png?v=${digest}`);

  // Declared dimensions must match the real PNG header, or crawlers size the preview wrongly.
  assert.equal(bytes.readUInt32BE(16), PRODUCT_CONFIG.socialImage.width);
  assert.equal(bytes.readUInt32BE(20), PRODUCT_CONFIG.socialImage.height);
});

test("describes one author across the structured-data graph", () => {
  const origin = new URL("https://kotse.cc");
  const graph = buildStructuredData(origin)["@graph"];
  const people = graph.filter((node) => node["@type"] === "Person");

  // One Person node, referenced by @id everywhere else: no consumer has to reconcile two
  // definitions of the same author.
  assert.equal(people.length, 1);
  assert.equal(people[0].name, PRODUCT_CONFIG.developer.name);
  assert.equal(people[0]["@id"], "https://kotse.cc/#author");
  assert.deepEqual(people[0].sameAs, [
    PRODUCT_CONFIG.developer.website,
    PRODUCT_CONFIG.developer.linkedin,
    PRODUCT_CONFIG.developer.github,
  ]);

  const authored = graph.filter((node) => node["@type"] !== "Person");
  assert.ok(authored.length >= 2);
  for (const node of authored) {
    assert.deepEqual(node.author, { "@id": "https://kotse.cc/#author" }, String(node["@type"]));
    assert.deepEqual(node.publisher, { "@id": "https://kotse.cc/#author" }, String(node["@type"]));
  }

  const ids = graph.map((node) => node["@id"]);
  assert.equal(new Set(ids).size, ids.length, "every graph node needs a distinct @id");
  for (const node of graph) {
    if (typeof node.image === "string") {
      assert.equal(node.image, `https://kotse.cc${SOCIAL_IMAGE_PATH}`);
    }
  }
});

test("escapes markup that would close the structured-data script early", () => {
  assert.doesNotMatch(serializeStructuredData(buildStructuredData(new URL("https://kotse.cc"))), /</);
});
