/* Offline support: the app's own files from cache, refreshed in the background. Map tiles and your data always come from the network. */
const CACHE = "flight-log-v49";
const FILES = ["./", "../update.js", "./index.html", "./style.css", "./app.js", "./airports.json", "./land.json", "./manifest.webmanifest", "./icon-180.png", "./icon-512.png",
  "./vendor/maplibre-gl-csp.js", "./vendor/maplibre-gl-csp-worker.js", "./vendor/maplibre-gl.css"];
/* Tap to update (shared with ../update.js): when a newer copy of the app's own code turns up, tell the open pages,
   which show "New version ready. Tap to update". Pages also ask for a check when they come back to the front. */
const isCode = u => u.origin === self.location.origin && !u.pathname.includes("/vendor/") && /(\/|\.html|\.js|\.css|\.json)$/.test(u.pathname);
async function differs(a, b) { try { return !!a && !!b && (await a.clone().text()) !== (await b.clone().text()); } catch (err) { return false; } }
/* A page that is still opening isn't listed yet, so wait for it by id (up to 10 s). */
async function tellPages(id) {
  const msg = { type: "funsies-update" };
  (await self.clients.matchAll({ type: "window" })).forEach(w => w.postMessage(msg));
  for (let i = 0; id && i < 40; i++) { const w = await self.clients.get(id); if (w) return w.postMessage(msg); await new Promise(r => setTimeout(r, 250)); }
}
async function checkForUpdate() {
  const c = await caches.open(CACHE); let changed = false;
  await Promise.all(FILES.map(async f => {
    const u = new URL(f, self.location.href); if (!isCode(u)) return;
    try {
      const old = await c.match(u.href, { ignoreSearch: true }), r = await fetch(u.href, { cache: "no-cache" });
      if (!r.ok) return;
      if (await differs(old, r)) changed = true;
      await c.put(u.href, r);
    } catch (err) {}
  }));
  if (changed) await tellPages();
}
self.addEventListener("message", e => { if (e.data && e.data.type === "funsies-check") e.waitUntil(checkForUpdate()); });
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
