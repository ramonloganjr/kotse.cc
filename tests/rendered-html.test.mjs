import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render(pathname = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(
    new Request(`http://localhost${pathname}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

function assertUsesDefaultSocialImage(html) {
  assert.match(html, /<meta property="og:image" content="http:\/\/localhost(?::3000)?\/og\.png"\s*\/?>/i);
  assert.match(html, /<meta property="og:image:width" content="1200"\s*\/?>/i);
  assert.match(html, /<meta property="og:image:height" content="630"\s*\/?>/i);
  assert.match(html, /<meta name="twitter:image" content="http:\/\/localhost(?::3000)?\/og\.png"\s*\/?>/i);
}

test("server-renders the complete financial application shell", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /<title>Kotse Car Loan Calculator<\/title>/i);
  assert.match(html, /Know the real cost/);
  // A first visit is served empty: the friendly starting state, no result, and no seeded
  // financing figures anywhere in the markup.
  assert.match(html, /Ready for a new calculation/i);
  assert.doesNotMatch(html, /How was this calculated/i);
  assert.doesNotMatch(html, /class="estimate-amount"/);
  assert.doesNotMatch(html, /value="55365"/);
  assert.doesNotMatch(html, /value="11073"/);
  assert.doesNotMatch(html, /value="3\.59"/);
  assert.doesNotMatch(html, /value="900"/);
  assert.match(html, /Flat rate is not APR/i);
  assert.match(html, /Build your estimate/i);
  assert.match(html, /Clear form/i);
  assert.match(html, /informational and comparison purposes only/i);
  assert.match(html, /href="\/about"/i);
  assert.match(html, /href="https:\/\/www\.linkedin\.com\/in\/ramon-logan-jr\/"/i);
  assert.match(html, /href="https:\/\/ramonloganjr\.com\/"/i);
  assert.match(html, /href="https:\/\/github\.com\/ramonloganjr\/kotse\.cc"/i);
  assert.match(html, /Open source initiative/i);
  assert.match(html, /MIT/);
  assert.match(html, /CC BY 4\.0/);
  assert.match(html, /href="\/about#open-source"/i);
  assert.doesNotMatch(html, /Developed by/i);
  assert.match(html, /site\.webmanifest/i);
  assert.match(html, /favicon\.ico/i);
  assert.match(html, /apple-touch-icon\.png/i);
  assert.match(html, /safari-pinned-tab\.svg/i);
  assertUsesDefaultSocialImage(html);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton|Your site is taking shape/i);
});

test("server-renders versioned legal pages with complete cross-navigation", async () => {
  const pages = await Promise.all([
    ["/terms", "Terms of Use", /informational and educational purposes only/i],
    ["/privacy", "Privacy Policy", /processed in browser memory/i],
    ["/disclaimer", "Financial Disclaimer", /Independent verification required/i],
  ].map(async ([pathname, title, expected]) => {
    const response = await render(pathname);
    return { pathname, title, expected, response, html: await response.text() };
  }));

  for (const { pathname, title, expected, response, html } of pages) {
    assert.equal(response.status, 200, `${pathname} should render successfully.`);
    assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
    assert.match(html, new RegExp(`<h1[^>]*>${title}<\\/h1>`, "i"));
    assert.match(html, expected);
    assert.match(html, /Version<\/dt><dd>1\.2\.0/i);
    assert.match(html, /Last Updated<\/dt><dd><time datetime="2026-08-20">20 August 2026/i);
    assert.match(html, /href="\/terms"/i);
    assert.match(html, /href="\/privacy"/i);
    assert.match(html, /href="\/disclaimer"/i);
    assert.match(html, /href="\/about"/i);
    assertUsesDefaultSocialImage(html);
  }
});

test("server-renders the About experience with safe developer links and complete product facts", async () => {
  const response = await render("/about");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();

  assert.match(html, /<h1[^>]*>Understand the full cost before you commit\.<\/h1>/i);
  assert.match(html, /Ramon Logan Jr\./i);
  assert.doesNotMatch(html, /Developed by/i);
  assert.match(html, /Version<\/dt><dd>1\.0\.0/i);
  assert.match(html, /Supported ISO 4217 currencies/i);
  assert.match(html, /AED/);
  assert.match(html, /BHD/);
  assert.match(html, /PDF, PNG, JPEG, and print-ready reports/i);
  assert.match(html, /Built for inspection, learning, and contribution/i);
  assert.match(html, /href="https:\/\/opensource\.org\/license\/mit"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/i);
  assert.match(html, /href="https:\/\/creativecommons\.org\/licenses\/by\/4\.0\/"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/i);
  assert.match(html, /href="\/terms"/i);
  assert.match(html, /href="\/privacy"/i);
  assert.match(html, /href="\/disclaimer"/i);
  assertUsesDefaultSocialImage(html);

  for (const href of [
    "https://www.linkedin.com/in/ramon-logan-jr/",
    "https://ramonloganjr.com/",
    "https://github.com/ramonloganjr/kotse.cc",
  ]) {
    const escapedHref = href.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    assert.match(
      html,
      new RegExp(`href="${escapedHref}"[^>]*target="_blank"[^>]*rel="noopener noreferrer"`, "i"),
    );
  }
  assert.doesNotMatch(html, /\u2014/);
});

test("ships installable offline metadata, adaptive branding, and a versioned service worker", async () => {
  const [manifestRaw, serviceWorker, page, layout, styles, installProvider, installDomain] = await Promise.all([
    readFile(new URL("../public/site.webmanifest", import.meta.url), "utf8"),
    readFile(new URL("../public/sw.js", import.meta.url), "utf8"),
    readFile(new URL("../app/KotseCalculator.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    readFile(new URL("../app/pwa/PwaInstallProvider.tsx", import.meta.url), "utf8"),
    readFile(new URL("../lib/infrastructure/pwa-install.ts", import.meta.url), "utf8"),
  ]);
  await Promise.all([
    "favicon.ico",
    "favicon.svg",
    "favicon-16x16.png",
    "favicon-32x32.png",
    "apple-touch-icon.png",
    "android-chrome-192x192.png",
    "android-chrome-512x512.png",
    "maskable-icon.svg",
    "maskable-icon-512x512.png",
    "screenshot-wide.png",
    "screenshot-narrow.png",
    "safari-pinned-tab.svg",
    "kotse-logo-light-background.svg",
    "kotse-logo-dark-background.svg",
    "kotse-logo-footer.svg",
  ].map((asset) => readFile(new URL(`../public/${asset}`, import.meta.url))));
  const manifest = JSON.parse(manifestRaw);
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.name, "Kotse Car Loan Calculator");
  // Assert the contract rather than an exact list, so adding a format does not fail the suite.
  assert.ok(manifest.icons.some(({ sizes, purpose }) => sizes === "192x192" && purpose === "any"));
  assert.ok(manifest.icons.some(({ sizes, purpose }) => sizes === "512x512" && purpose === "any"));
  // Android needs a raster maskable source; an SVG alone is handled inconsistently.
  assert.ok(manifest.icons.some(({ purpose, type }) => purpose === "maskable" && type === "image/png"));
  // Chrome only shows its richer install prompt when both form factors are declared.
  assert.ok(manifest.screenshots?.some(({ form_factor }) => form_factor === "wide"));
  assert.ok(manifest.screenshots?.some(({ form_factor }) => form_factor === "narrow"));
  assert.equal(manifest.prefer_related_applications, false);
  assert.match(serviceWorker, /CACHE_VERSION/);
  assert.match(serviceWorker, /"\/terms"/);
  assert.match(serviceWorker, /"\/about"/);
  assert.match(serviceWorker, /"\/privacy"/);
  assert.match(serviceWorker, /"\/disclaimer"/);
  assert.match(serviceWorker, /caches\.open/);
  assert.match(serviceWorker, /SKIP_WAITING/);
  assert.match(serviceWorker, /CACHEABLE_DESTINATIONS/);
  assert.doesNotMatch(page, /navigator\.serviceWorker\.register/);
  assert.match(installProvider, /navigator\.serviceWorker\.register/);
  assert.match(installProvider, /beforeinstallprompt/);
  assert.match(installProvider, /appinstalled/);
  assert.match(installProvider, /display-mode: standalone/);
  assert.match(installDomain, /FIRST_DISMISSAL_COOLDOWN_MS/);
  assert.doesNotMatch(installProvider, /\u2014/);
  assert.doesNotMatch(installDomain, /\u2014/);
  assert.match(layout, /manifest:\s*"\/site\.webmanifest"/);
  assert.match(layout, /favicon\.ico/);
  assert.match(layout, /apple-touch-icon\.png/);
  assert.match(layout, /safari-pinned-tab\.svg/);
  assert.match(styles, /kotse-logo-light-background\.svg/);
  assert.match(styles, /kotse-logo-dark-background\.svg/);
  assert.match(styles, /kotse-logo-footer\.svg/);
  assert.match(styles, /prefers-color-scheme:\s*dark/);
  assert.match(styles, /data-theme="dark"/);
  assert.doesNotMatch(page, /dangerouslySetInnerHTML|eval\(|console\./);
});
