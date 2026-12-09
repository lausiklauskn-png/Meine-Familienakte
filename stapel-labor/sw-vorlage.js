/* Stapel-Labor Service Worker – erzeugt aus stapel-labor/sw-vorlage.js beim Bau, nicht von Hand ändern. */
const VORRAT = "__VORRAT__";
const DATEIEN = /*__DATEIEN__*/[];
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VORRAT).then((cache) => cache.addAll(DATEIEN)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith("stapel-labor-") && name !== VORRAT) await caches.delete(name);
    await self.clients.claim();
  })());
});
// Eigener Ursprung: erst aus dem Vorrat, sonst aus dem Netz (und für später merken – z. B. pdf.js und die Texterkennung der Akte).
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(VORRAT);
    const da = await cache.match(event.request, { ignoreSearch: true });
    if (da) return da;
    try {
      const antwort = await fetch(event.request);
      if (antwort.status === 200 && !event.request.headers.get("range")) cache.put(event.request, antwort.clone()).catch(() => {});
      return antwort;
    } catch (fehler) {
      // Ohne Netz: Aufruf des Ordners (…/stapel-labor/) bekommt die Seite aus dem Vorrat.
      const seite = event.request.mode === "navigate" ? await cache.match(new URL("./index.html", self.registration.scope).href) : null;
      if (seite) return seite;
      throw fehler;
    }
  })());
});
