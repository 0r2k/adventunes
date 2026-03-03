const SHELL_CACHE = "hymn-shell-v2";
const DYNAMIC_CACHE = "hymn-dynamic-v2";
const AUDIO_CACHE = "hymn-audio-v2";

const SHELL_ASSETS = ["/", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => ![SHELL_CACHE, DYNAMIC_CACHE, AUDIO_CACHE].includes(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isAudioRequest(request) {
  const url = new URL(request.url);
  return url.pathname.startsWith("/api/audio/") || request.destination === "audio" || /\.mp3($|\?)/i.test(url.pathname);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Ignore non-GET requests
  if (request.method !== "GET") {
    return;
  }

  // Ignore Next.js internals, RSC, Clerk, and Admin routes
  if (
    url.pathname.startsWith("/_next") ||
    url.searchParams.has("_rsc") ||
    url.searchParams.has("__clerk_db_jwt") ||
    url.pathname.startsWith("/admin") ||
    url.pathname.startsWith("/sign-in") ||
    url.pathname.startsWith("/api/auth")
  ) {
    return;
  }

  if (isAudioRequest(request)) {
    event.respondWith(
      caches.open(AUDIO_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) {
          return cached;
        }

        const network = await fetch(request);
        if (network.ok || network.type === "opaque") {
          const cloned = network.clone();
          cache.put(request, cloned);
        }
        return network;
      }),
    );
    return;
  }

  if (request.destination === "document") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const cloned = response.clone();
          caches.open(DYNAMIC_CACHE).then((cache) => cache.put(request, cloned));
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(DYNAMIC_CACHE);
          return (await cache.match(request)) || (await caches.match("/"));
        }),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response.ok || response.type === "opaque") {
            const cloned = response.clone();
            caches.open(DYNAMIC_CACHE).then((cache) => cache.put(request, cloned));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    }),
  );
});
