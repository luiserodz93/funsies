/* Offline support: serve the game's own files (and its fonts) from cache, refresh in the background.
   Everything else, including live-play connections, goes straight to the network. */
const CACHE = "arbor-arch-v13";
const FILES = ["./", "../update.js", "./index.html", "./manifest.webmanifest", "./icon-180.png", "./icon-512.png"];
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];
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
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  if (url.origin !== self.location.origin && !FONT_HOSTS.includes(url.hostname)) return;
  if ((req.headers.get("accept") || "").includes("text/event-stream")) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const was = hit && isCode(url) ? hit.clone() : null; /* the page reads hit, so compare a copy */
    const net = fetch(req).then(async r => {
      if (r && (r.ok || r.type === "opaque")) {
        const newer = was && r.ok && await differs(was, r);
        await c.put(req, r.clone());
        if (newer) await tellPages(e.resultingClientId || e.clientId);
      }
      return r;
    }).catch(() => hit);
    if (hit) e.waitUntil(net);
    return hit || net;
  }));
});
