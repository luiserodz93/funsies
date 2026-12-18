/* Offline support: keep the game, its lessons and Python itself in the cache, refresh in the background. */
const CACHE = "learn-python-v13";
const FILES = [
  "./", "../update.js", "./index.html", "./lessons.js", "./extras.js", "./projects.js", "./project.js", "./cloud.js", "./py-worker.js", "./manifest.webmanifest", "./icon-180.png", "./icon-512.png",
  "./vendor/editor.js",
  "./vendor/pyodide/pyodide.mjs", "./vendor/pyodide/pyodide.asm.mjs", "./vendor/pyodide/pyodide.asm.wasm",
  "./vendor/pyodide/python_stdlib.zip", "./vendor/pyodide/pyodide-lock.json",
];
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
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("learn-python-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  if (url.origin !== self.location.origin && !FONT_HOSTS.includes(url.hostname)) return;
  const big = url.pathname.includes("/vendor/pyodide/");
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit && big) return hit; /* Python itself never changes for a given version, so skip the refresh. */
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
