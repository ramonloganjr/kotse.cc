const CACHE_VERSION = "kotse-shell-v7";
const NAVIGATION_ROUTES = ["/", "/about", "/terms", "/privacy", "/disclaimer"];
const CORE_ASSETS = [
  ...NAVIGATION_ROUTES,
  "/site.webmanifest",
  "/favicon.ico",
  "/favicon.svg",
  "/favicon-16x16.png",
  "/favicon-32x32.png",
  "/apple-touch-icon.png",
  "/android-chrome-192x192.png",
  "/android-chrome-512x512.png",
  "/maskable-icon.svg",
  "/safari-pinned-tab.svg",
  "/kotse-logo-light-background.svg",
  "/kotse-logo-dark-background.svg",
  "/kotse-logo-footer.svg",
];
const CACHEABLE_DESTINATIONS = new Set(["font", "image", "manifest", "script", "style"]);

/** A branded, themed offline page rather than a bare "Offline" string with no content type. */
function offlineResponse(status) {
  const isMissing = status === 404;
  const body = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${isMissing ? "Page not found" : "You are offline"} - Kotse</title>
<style>
:root{color-scheme:light dark;--bg:#f0f2f5;--fg:#050505;--muted:#5f6368;--card:#fff;--line:#ced0d4;--brand:#0165e1}
@media (prefers-color-scheme:dark){:root{--bg:#18191a;--fg:#e4e6eb;--muted:#b0b3b8;--card:#242526;--line:#3e4042;--brand:#17a9fd}}
*{box-sizing:border-box}
body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:24px;background:var(--bg);color:var(--fg);
font:16px/1.5 "Roboto Variable",Roboto,system-ui,-apple-system,sans-serif}
main{max-width:460px;padding:32px;border:1px solid var(--line);border-radius:12px;background:var(--card)}
p.eyebrow{margin:0 0 10px;color:var(--brand);font-size:11px;font-weight:850;letter-spacing:1.6px;text-transform:uppercase}
h1{margin:0 0 12px;font-size:26px;letter-spacing:-.6px}
p{margin:0 0 12px;color:var(--muted);font-size:14px}
a{display:inline-flex;align-items:center;min-height:44px;margin-top:8px;padding:0 20px;border-radius:8px;
background:var(--brand);color:#fff;font-weight:700;text-decoration:none}
a:focus-visible{outline:3px solid var(--brand);outline-offset:3px}
</style></head><body><main>
<p class="eyebrow">Kotse</p>
<h1>${isMissing ? "This page is not part of Kotse" : "You are offline"}</h1>
<p>${isMissing
  ? "The address you followed does not exist. Open the calculator to continue."
  : "This page has not been saved for offline use yet. The calculator itself works without a connection."}</p>
<p>Your saved scenarios are stored in this browser and are unaffected.</p>
<a href="/">Open the calculator</a>
</main></body></html>`;
  return new Response(body, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_VERSION).then((cache) => cache.addAll(CORE_ASSETS)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))),
    ).then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    const isKnownRoute = NAVIGATION_ROUTES.includes(url.pathname);
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && isKnownRoute) {
            return caches.open(CACHE_VERSION)
              .then((cache) => cache.put(url.pathname, response.clone()))
              .then(() => response);
          }
          return response;
        })
        .catch(() =>
          // Only a route the app actually has is served from the shell. Mapping every unknown
          // path onto "/" would answer a typo with a 200 and the calculator.
          (isKnownRoute ? caches.match(url.pathname) : Promise.resolve(undefined)).then(
            (cached) => cached || offlineResponse(isKnownRoute ? 503 : 404),
          ),
        ),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (
            response.ok &&
            (CACHEABLE_DESTINATIONS.has(request.destination) || CORE_ASSETS.includes(url.pathname))
          ) {
            return caches.open(CACHE_VERSION)
              .then((cache) => cache.put(request, response.clone()))
              .then(() => response);
          }
          return response;
        })
        // Attached before the short-circuit below: when a cache hit wins the race, the
        // in-flight request still settles, and an unhandled rejection per asset while offline
        // is noisy enough to hide real service worker failures. Sub-resources get an empty
        // 503, not the offline page, so an image request is never answered with HTML.
        .catch(() => new Response(null, { status: 503, statusText: "Offline" }));
      return cached || network;
    }),
  );
});
