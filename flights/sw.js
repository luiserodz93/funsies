/* Offline support: the app's own files from cache, refreshed in the background. Map tiles and your data always come from the network. */
const CACHE = "flight-log-v36";
const FILES = ["./", "./index.html", "./style.css", "./app.js", "./airports.json", "./land.json", "./manifest.webmanifest", "./icon-180.png", "./icon-512.png",
  "./vendor/maplibre-gl-csp.js", "./vendor/maplibre-gl-csp-worker.js", "./vendor/maplibre-gl.css"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("flight-log-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  /* The page and its code: network first so updates show on the next launch; cache when offline. */
  e.respondWith(caches.open(CACHE).then(c => fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; })
    .catch(() => c.match(req, { ignoreSearch: true }).then(h => h || c.match("./index.html")))));
});

/* Notifications from the helper: the message arrives encrypted for this device; tapping it opens the flight. */
self.addEventListener("push", e => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch (err) { m = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(m.title || "Flight Log", {
    body: m.body || "Something changed with your flight.", tag: m.tag || undefined, data: { url: m.url || "./" },
    icon: "icon-512.png", badge: "icon-180.png"
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    const w = list.find(c => c.url.startsWith(self.registration.scope));
    if (w) { w.postMessage({ open: url }); return w.focus(); }
    return self.clients.openWindow(url);
  }));
});
