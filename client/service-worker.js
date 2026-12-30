// Keeps the app's own files in the browser, so it opens without a connection.
// The build fills in the two constants below (see vite.config.ts) and saves
// this as /sw.js. Saved games are not here: they are in IndexedDB.
const VERSION = "__VERSION__";
const FILES = ["__FILES__"];

const CACHE_PREFIX = "app-";
const CACHE = CACHE_PREFIX + VERSION;
// On a slow connection, open the saved copy instead of waiting longer
const PAGE_TIMEOUT_MS = 4000;

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE).then(cache =>
      cache.addAll(
        FILES.map(
          // Names in assets/ change with their content; check the rest
          url =>
            new Request(url, {
              cache: url.startsWith("/assets/") ? "default" : "no-cache",
            })
        )
      )
    )
  );
});

// There is no skipWaiting() on purpose: a page that is open keeps the files of
// its version, and this one takes over once all of them are closed.
self.addEventListener("activate", event => {
  event.waitUntil(
    caches
      .keys()
      .then(names =>
        Promise.all(
          names
            .filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE)
            .map(name => caches.delete(name))
        )
      )
  );
});

async function fromCache(request, url) {
  const cache = await caches.open(CACHE);
  return (await cache.match(url)) ?? fetch(request);
}

/** The page comes from the server if possible, so new versions show at once */
async function getPage(request) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match("/");
  if (!saved) return fetch(request);
  try {
    const response = await fetch(request, {
      signal: AbortSignal.timeout(PAGE_TIMEOUT_MS),
    });
    return response.status < 500 ? response : saved;
  } catch {
    return saved;
  }
}

self.addEventListener("fetch", event => {
  const { request } = event;
  const url = new URL(request.url);
  // Everything else goes straight to the network: Chess.com and Stockfish
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    if (!url.pathname.startsWith("/api/")) event.respondWith(getPage(request));
  } else if (FILES.includes(url.pathname)) {
    event.respondWith(fromCache(request, url.pathname));
  }
});
