/* Offline support: keep the game, its lessons and Python itself in the cache, refresh in the background. */
const CACHE = "learn-python-v5";
const FILES = [
  "./", "./index.html", "./lessons.js", "./projects.js", "./project.js", "./cloud.js", "./py-worker.js", "./manifest.webmanifest", "./icon-180.png", "./icon-512.png",
  "./vendor/editor.js",
  "./vendor/pyodide/pyodide.mjs", "./vendor/pyodide/pyodide.asm.mjs", "./vendor/pyodide/pyodide.asm.wasm",
  "./vendor/pyodide/python_stdlib.zip", "./vendor/pyodide/pyodide-lock.json",
];
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];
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
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === "opaque")) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
