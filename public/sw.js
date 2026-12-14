const CACHE_NAME = "banksampah-v2";

const CORE_ASSETS = [
  "/offline.html",
  "/manifest.json",
  "/web-app-manifest-192x192.png",
  "/web-app-manifest-512x512.png",
];

// Install — pre-cache aset inti dengan aman (tidak menggagalkan seluruh SW jika 1 file terlambat)
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        CORE_ASSETS.map((asset) =>
          fetch(asset, { cache: "no-store" })
            .then((res) => (res.ok ? cache.put(asset, res) : null))
            .catch(() => null)
        )
      )
    )
  );
  self.skipWaiting();
});

// Activate — bersihkan seluruh cache versi lama secara otomatis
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

  // 1. Abaikan semua non-GET (POST, PUT, PATCH, DELETE, HEAD termasuk /ping.txt)
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // 2. Abaikan cross-origin & seluruh endpoint /api/* maupun /ping.txt
  // Data API wajib langsung ke server agar error jaringan akurat terdeteksi TanStack Query
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/") ||
    url.pathname === "/ping.txt"
  ) {
    return;
  }

  // 3. Cache-First untuk aset statis hashed Next.js (/_next/static/*) & media lokal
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

  // 4. Network-First untuk navigasi halaman & rute Next.js lainnya
  event.respondWith(
    fetch(request)
      .then((response) => {
        // Hanya simpan ke cache jika respon valid (200 OK) dan bukan opaque/error
        if (response.ok && response.type === "basic") {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(() =>
        caches.match(request).then((cached) => {
          if (cached) return cached;

          // Rute dashboard tetap dibiarkan gagal alami agar state UI offline lokal bekerja
          if (url.pathname.startsWith("/dashboard/")) {
            return Response.error();
          }

          // Navigasi halaman luar saat offline diarahkan ke halaman fallback
          if (request.mode === "navigate") {
            return caches.match("/offline.html").then((res) => res || Response.error());
          }

          return Response.error();
        })
      )
  );
});
