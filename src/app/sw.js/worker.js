/*
 * Keeps pages that were opened before available without a connection. Pages always come
 * from the network first, so nobody is stuck on an old version. Data of the user is not
 * touched here, and nothing outside this site is cached.
 */
const VERSION = "__VERSION__";
const PAGES = `algoscope-pages-${VERSION}`;
/* File names of these contain a hash, so they can be shared between versions. */
const FILES = "algoscope-files";
const LIMIT = 500;
const PAGE_LIMIT = 150;
const KEPT = ["/offline", "/", "/playground"];
const TIMEOUT = 5000;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(PAGES).then((cache) => cache.addAll(KEPT)));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith("algoscope-") && name !== PAGES && name !== FILES)
          await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});
/* The page asks for this after the user has agreed to reload. */
self.addEventListener("message", (event) => {
  if (event.data === "activate") self.skipWaiting();
});

/* The oldest entries go first. The pages that are always available stay. */
async function trim(cache, limit) {
  const keys = (await cache.keys()).filter(
    (k) => !KEPT.includes(new URL(k.url).pathname + new URL(k.url).search),
  );
  for (const old of keys.slice(0, Math.max(0, keys.length - limit))) await cache.delete(old);
}
async function page(request) {
  const cache = await caches.open(PAGES);
  /* The server renders the algorithm named in the search part. Shared inputs are never in it. */
  const key = request.url.split("#")[0];
  const abort = new AbortController();
  const cached = await cache.match(key);
  const timer = cached && setTimeout(() => abort.abort(), TIMEOUT);
  try {
    const response = await fetch(request, { signal: abort.signal });
    if (response.ok && !response.redirected) {
      await cache.put(key, response.clone());
      await trim(cache, PAGE_LIMIT);
    }
    return response;
  } catch {
    return cached ?? (await cache.match("/offline")) ?? Response.error();
  } finally {
    clearTimeout(timer);
  }
}
async function file(request) {
  const cache = await caches.open(FILES);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    await cache.put(request, response.clone());
    await trim(cache, LIMIT);
  }
  return response;
}
async function data(request) {
  const cache = await caches.open(PAGES);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch {
    return (await cache.match(request)) ?? Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") event.respondWith(page(request));
  else if (url.pathname.startsWith("/_next/static/")) event.respondWith(file(request));
  else if (url.pathname === "/search-index.json" || url.pathname.startsWith("/icons/"))
    event.respondWith(data(request));
});
