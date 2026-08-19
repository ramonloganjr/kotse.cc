const CACHE_VERSION = "kotse-shell-v6";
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
    const route = NAVIGATION_ROUTES.includes(url.pathname) ? url.pathname : "/";
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && NAVIGATION_ROUTES.includes(url.pathname)) {
            return caches.open(CACHE_VERSION)
              .then((cache) => cache.put(route, response.clone()))
              .then(() => response);
          }
          return response;
        })
        .catch(() => caches.match(route).then((cached) => cached || new Response("Offline", { status: 503 }))),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request).then((response) => {
        if (
          response.ok &&
          (CACHEABLE_DESTINATIONS.has(request.destination) || CORE_ASSETS.includes(url.pathname))
        ) {
          return caches.open(CACHE_VERSION)
            .then((cache) => cache.put(request, response.clone()))
            .then(() => response);
        }
        return response;
      });
      return cached || network.catch(() => new Response("Offline", { status: 503 }));
    }),
  );
});
