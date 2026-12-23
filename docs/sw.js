// Guarda la app en el móvil para que abra aunque no haya cobertura.
const CACHE = "ruta-2026-v4";
const ARCHIVOS = ["./", "estilo.css", "app.js", "datos.js", "config.js", "firebase-sdk.js", "caprasimo.woff2", "figtree.woff2", "manifest.webmanifest", "icono-192.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // Abre al instante con lo guardado y se actualiza por detrás.
  e.respondWith(caches.open(CACHE).then(async c => {
    const guardado = await c.match(e.request, { ignoreSearch: true });
    const red = fetch(e.request, { cache: "no-cache" }).then(r => { if (r.ok) c.put(url.pathname, r.clone()); return r; });
    if (guardado) { e.waitUntil(red.catch(() => {})); return guardado; }
    return red;
  }));
});
