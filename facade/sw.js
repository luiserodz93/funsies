/* Offline support. The page itself comes from the network first, so a new version shows on the next open (the cached copy
   is used when offline or the network is slow); icons and fonts come from cache and refresh in the background. */
const CACHE = "brick-blueprint-v46";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-180.png", "./icon-512.png"];
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("brick-blueprint-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  if (url.origin !== self.location.origin && !FONT_HOSTS.includes(url.hostname)) return;
  const page = req.mode === "navigate" || /\/(index\.html)?$/.test(url.pathname);
  if (page && url.origin === self.location.origin) {
    e.respondWith(caches.open(CACHE).then(async c => {
      const net = fetch(req, { cache: "no-cache" }).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; });
      const slow = new Promise(res => setTimeout(res, 4000));
      try { const r = await Promise.race([net, slow.then(() => null)]); if (r) return r; } catch (err) {}
      return (await c.match(req, { ignoreSearch: true })) || net;
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === "opaque")) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
