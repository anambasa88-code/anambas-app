const CACHE_NAME = "banksampah-v4";

const CORE_ASSETS = [
  "/offline.html",
  "/manifest.json",
  "/web-app-manifest-192x192.png",
  "/web-app-manifest-512x512.png",
  "/logos/anambas-logo.avif",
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

// Buat cache key terpisah antara dokumen HTML dan RSC payload Next.js
function buildCacheKey(request) {
  const url = new URL(request.url);
  const isRsc =
    request.headers.get("RSC") === "1" || url.searchParams.has("_rsc");
  return `${url.origin}${url.pathname}${isRsc ? "::rsc" : "::html"}`;
}

async function precacheRoutes(routes) {
  const cache = await caches.open(CACHE_NAME);
  await Promise.allSettled(
    routes.map(async (route) => {
      try {
        // 1. Unduh versi dokumen HTML penuh
        const htmlRes = await fetch(route, { credentials: "same-origin" });
        if (htmlRes.ok && !htmlRes.redirected && htmlRes.type === "basic") {
          await cache.put(`${self.location.origin}${route}::html`, htmlRes);
        }

        // 2. Unduh versi RSC payload untuk navigasi client-side <Link>
        const rscRes = await fetch(route, {
          credentials: "same-origin",
          headers: { RSC: "1" },
        });
        if (rscRes.ok && !rscRes.redirected && rscRes.type === "basic") {
          await cache.put(`${self.location.origin}${route}::rsc`, rscRes);
        }
      } catch {
        // Abaikan jika gagal saat koneksi terputus
      }
    })
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled([
        ...CORE_ASSETS.map((asset) =>
          fetch(asset, { cache: "no-store" })
            .then((res) => (res.ok ? cache.put(asset, res) : null))
            .catch(() => null)
        ),
        precacheRoutes(DASHBOARD_ROUTES),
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

// Terima sinyal dari client setelah login / saat sesi online aktif untuk warmup semua rute
self.addEventListener("message", (event) => {
  if (event.data?.type === "WARMUP_DASHBOARD") {
    const customRoutes = Array.isArray(event.data.routes)
      ? event.data.routes
      : DASHBOARD_ROUTES;
    event.waitUntil(precacheRoutes(customRoutes));
  }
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

  const isRsc =
    request.headers.get("RSC") === "1" || url.searchParams.has("_rsc");
  const cacheKey = buildCacheKey(request);

  // Network-First dengan pemisahan HTML vs RSC & fallback parent-route untuk [id]
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && !response.redirected && response.type === "basic") {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, clone));
        }
        return response;
      })
      .catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        const cachedExact = await cache.match(cacheKey);
        if (cachedExact) return cachedExact;

        if (url.pathname.startsWith("/dashboard/")) {
          const suffix = isRsc ? "::rsc" : "::html";
          const segments = url.pathname.split("/").filter(Boolean);
          while (segments.length > 1) {
            segments.pop();
            const parentKey = `${url.origin}/${segments.join("/")}${suffix}`;
            const parentMatch = await cache.match(parentKey);
            if (parentMatch) return parentMatch;
          }

          const fallbackPaths = [
            "/dashboard/petugas/dashboard",
            "/dashboard/nasabah/dashboard",
            "/dashboard/admin/dashboard",
          ];
          for (const path of fallbackPaths) {
            const fallbackMatch = await cache.match(`${url.origin}${path}${suffix}`);
            if (fallbackMatch) return fallbackMatch;
          }
        }

        if (request.mode === "navigate") {
          return (await cache.match("/offline.html")) || Response.error();
        }

        return Response.error();
      })
  );
});
