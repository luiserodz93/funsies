/* Tap to update, shared by every app in funsies.
   Each app's sw.js keeps its own files in a cache. When a newer copy of the app arrives (a new sw.js, or a changed
   page or script found while refreshing), a "New version ready. Tap to update" pill appears at the top; one tap
   reloads into the new version. Home Screen apps often resume without reloading, so it also checks when the app
   comes back to the front and every 10 minutes while it stays open. */
(function () {
  if (!("serviceWorker" in navigator) || location.protocol !== "https:" || /claude|claudeusercontent/.test(location.hostname)) return;
  var sw = navigator.serviceWorker, hadController = !!sw.controller, lastCheck = Date.now(); /* just loaded fresh */

  function show() {
    if (document.getElementById("updBar")) return;
    if (!document.getElementById("updBarCss")) {
      var s = document.createElement("style");
      s.id = "updBarCss";
      s.textContent = "#updBar{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 10px);" +
        "z-index:2147483000;border:0;border-radius:22px;padding:11px 18px;background:rgba(22,28,38,.94);color:#fff;" +
        "font:500 14px/1.2 -apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.3);" +
        "cursor:pointer;white-space:nowrap;max-width:calc(100vw - 24px);-webkit-tap-highlight-color:transparent;" +
        "-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);animation:updIn .25s ease-out}" +
        "#updBar b{font-weight:700}#updBar:disabled{opacity:.8}" +
        "@keyframes updIn{from{opacity:0;transform:translate(-50%,-8px)}to{opacity:1;transform:translate(-50%,0)}}";
      document.head.appendChild(s);
    }
    var b = document.createElement("button");
    b.id = "updBar"; b.type = "button";
    b.innerHTML = "<b>New version ready.</b> Tap to update";
    b.onclick = function () { b.disabled = true; b.innerHTML = "Updating…"; location.reload(); };
    (document.body || document.documentElement).appendChild(b);
  }
  function showSoon() { if (document.body) show(); else document.addEventListener("DOMContentLoaded", show); }

  /* A new sw.js took over. */
  sw.addEventListener("controllerchange", function () { if (hadController) showSoon(); hadController = true; });
  /* The current sw.js found a changed page or script. */
  sw.addEventListener("message", function (e) { if (e.data && e.data.type === "funsies-update") showSoon(); });
  if (sw.startMessages) sw.startMessages();

  function check() {
    if (document.hidden || Date.now() - lastCheck < 60000) return;
    lastCheck = Date.now();
    sw.getRegistration().then(function (reg) { if (reg) reg.update().catch(function () {}); }).catch(function () {});
    if (sw.controller) sw.controller.postMessage({ type: "funsies-check" });
  }
  document.addEventListener("visibilitychange", check);
  window.addEventListener("pageshow", function (e) { if (e.persisted) check(); });
  setInterval(check, 10 * 60000);
})();
