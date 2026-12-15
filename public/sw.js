const CACHE_NAME = "banksampah-v3";

const CORE_ASSETS = [
  "/offline.html",
  "/manifest.json",
  "/web-app-manifest-192x192.png",
  "/web-app-manifest-512x512.png",
];

const DASHBOARD_ROUTES = [
  "/dashboard/admin/dashboard",
  "/dashboard/admin/daftar-petugas",
  "/dashboard/admin/master-sampah",
  "/dashboard/admin/unit-bank-sampah",
  "/dashboard/nasabah/dashboard",
  "/dashboard/nasabah/riwayat",
  "/dashboard/nasabah/saldo-adjustments",
  "/dashboard/petugas/dashboard",
  "/dashboard/petugas/daftar-nasabah",
  "/dashboard/petugas/harga-lokal",
  "/dashboard/petugas/saldo-adjustments",
  "/dashboard/petugas/transaksi",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled([
        ...CORE_ASSETS.map((asset) =>
          fetch(asset, { cache: "no-store" })
            .then((res) => (res.ok ? cache.put(asset, res) : null))
            .catch(() => null)
        ),
        ...DASHBOARD_ROUTES.map((route) =>
          fetch(route, { credentials: "same-origin" })
            .then((res) => (res.ok && res.type === "basic" ? cache.put(route, res) : null))
            .catch(() => null)
        ),
      ])
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/") ||
    url.pathname === "/ping.txt"
  ) {
    return;
  }

  // Cache-First untuk aset statis hashed Next.js (/_next/static/*) & media lokal
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/logos/") ||
    /\.(?:png|jpg|jpeg|webp|avif|svg|ico|woff2?)$/i.test(url.pathname)
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        });
      })
    );
    return;
  }

  // Network-First dengan fallback cache menyeluruh untuk /dashboard/* (termasuk rute dinamis [id])
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && response.type === "basic") {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(async () => {
        const cachedExact = await caches.match(request, { ignoreSearch: true });
        if (cachedExact) return cachedExact;

        if (url.pathname.startsWith("/dashboard/")) {
          // Fallback ke parent route atau shell dashboard agar rute dinamis [id] tetap terbuka offline
          const segments = url.pathname.split("/").filter(Boolean);
          while (segments.length > 1) {
            segments.pop();
            const parentMatch = await caches.match("/" + segments.join("/"));
            if (parentMatch) return parentMatch;
          }
          const fallbackDashboard =
            (await caches.match("/dashboard/petugas/dashboard")) ||
            (await caches.match("/dashboard/nasabah/dashboard")) ||
            (await caches.match("/dashboard/admin/dashboard"));
          if (fallbackDashboard) return fallbackDashboard;
        }

        if (request.mode === "navigate") {
          return (await caches.match("/offline.html")) || Response.error();
        }

        return Response.error();
      })
  );
});
