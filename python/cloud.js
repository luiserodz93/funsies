/* Cloud save: each player signs in with their own Google account and their progress is kept in the
   Firebase project halloween-party-85bff (its Realtime Database, /pysaves/<their uid>), which only they can read or write.
   No Firebase SDK is loaded. Sign-in is a full-page redirect to Google (works in Safari, Chrome and
   Home Screen mode, where popups don't), the Google ID token comes back in the URL fragment, and
   Firebase Auth's REST API turns it into a Firebase session. Everything else goes through REST. */
(function () {
  "use strict";
  /* Public client values (safe to ship: security comes from the database rules). */
  var DB = "https://halloween-party-85bff-default-rtdb.firebaseio.com";
  var API_KEY = "AIzaSyB7TSxl8j75TcEVOdn6xSfThGdqxt9zmSs";      /* Firebase project settings > General > Web API key */
  var CLIENT_ID = "591794869126-nciecs5an2j71e078fq8hs6ib9sc2a7a.apps.googleusercontent.com";    /* Authentication > Sign-in method > Google > Web SDK configuration > Web client ID */

  var AUTH_KEY = "learn-python-cloud";
  var FLOW_KEY = "learn-python-signin";
  var MAX = 2000000;
  var user = null, idTok = null, idExp = 0;

  function readJSON(k, store) { try { return JSON.parse((store || localStorage).getItem(k) || "null"); } catch (e) { return null; } }
  function writeJSON(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function clip(s, n) { return typeof s === "string" ? s.slice(0, n) : ""; }

  (function () {
    var a = readJSON(AUTH_KEY);
    if (a && typeof a.rt === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(a.uid || "")) user = { rt: a.rt, uid: a.uid, name: clip(a.name, 80), email: clip(a.email, 120) };
  })();

  function randomId(n) {
    var b = new Uint8Array(n); crypto.getRandomValues(b);
    return Array.prototype.map.call(b, function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
  }
  /* The page's own address with no file name, query or fragment, e.g. https://luiserodz93.github.io/funsies/python/ */
  function home() { return location.origin + location.pathname.replace(/index\.html$/, ""); }
  function jwtBody(t) {
    try { var p = t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"); return JSON.parse(decodeURIComponent(escape(atob(p)))); } catch (e) { return null; }
  }

  function post(url, body, form) {
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": form ? "application/x-www-form-urlencoded" : "application/json" },
      body: form ? body : JSON.stringify(body)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var e = new Error((j && j.error && (j.error.message || j.error)) || ("HTTP " + r.status)); e.status = r.status; throw e; }
        return j;
      });
    });
  }

  function signIn() {
    var state = randomId(16), nonce = randomId(16);
    writeJSON(FLOW_KEY, { state: state, nonce: nonce, at: Date.now() });
    var q = {
      client_id: CLIENT_ID, redirect_uri: home(), response_type: "id_token",
      scope: "openid email profile", nonce: nonce, state: state, prompt: "select_account"
    };
    location.assign("https://accounts.google.com/o/oauth2/v2/auth?" + Object.keys(q).map(function (k) { return k + "=" + encodeURIComponent(q[k]); }).join("&"));
  }

  /* Called once at start-up: finishes a sign-in when Google has just sent the player back.
     Resolves to "signed-in", "cancelled", "error" or null (nothing to finish). */
  function finishRedirect() {
    var h = location.hash;
    if (!/(^#|&)(id_token|error)=/.test(h)) return Promise.resolve(null);
    var p = {}; h.slice(1).split("&").forEach(function (kv) { var i = kv.indexOf("="); if (i > 0) p[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, " ")); });
    try { history.replaceState(null, "", home()); } catch (e) {}
    var flow = readJSON(FLOW_KEY); writeJSON(FLOW_KEY, null);
    if (!flow || flow.state !== p.state || Date.now() - flow.at > 15 * 60000) return Promise.resolve("error");
    if (p.error) return Promise.resolve(p.error === "access_denied" ? "cancelled" : "error");
    var claims = jwtBody(p.id_token || "");
    if (!claims || claims.nonce !== flow.nonce || claims.aud !== CLIENT_ID) return Promise.resolve("error");
    return post("https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=" + API_KEY, {
      postBody: "id_token=" + encodeURIComponent(p.id_token) + "&providerId=google.com",
      requestUri: home(), returnSecureToken: true, returnIdpCredential: false
    }).then(function (j) {
      user = { rt: j.refreshToken, uid: j.localId, name: clip(j.displayName || j.fullName || claims.name, 80), email: clip(j.email || claims.email, 120) };
      idTok = j.idToken; idExp = Date.now() + (parseInt(j.expiresIn, 10) || 3600) * 1000 - 60000;
      writeJSON(AUTH_KEY, user);
      return "signed-in";
    }).catch(function () { return "error"; });
  }

  function token() {
    if (!user) return Promise.reject(new Error("signed out"));
    if (idTok && Date.now() < idExp) return Promise.resolve(idTok);
    return post("https://securetoken.googleapis.com/v1/token?key=" + API_KEY,
      "grant_type=refresh_token&refresh_token=" + encodeURIComponent(user.rt), true).then(function (j) {
      idTok = j.id_token; idExp = Date.now() + (parseInt(j.expires_in, 10) || 3600) * 1000 - 60000;
      if (j.refresh_token && j.refresh_token !== user.rt) { user.rt = j.refresh_token; writeJSON(AUTH_KEY, user); }
      return idTok;
    }, function (e) {
      /* A refused refresh token (account removed, password change, revoked) means signing in again. */
      if (e.status === 400) { signOut(); e.signedOut = true; }
      throw e;
    });
  }
  function url(t) { return DB + "/pysaves/" + user.uid + ".json?auth=" + encodeURIComponent(t); }

  /* The cloud copy as a string, or null when this player has none yet. */
  function pull() {
    return token().then(function (t) { return fetch(url(t), { cache: "no-store" }); }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (v) { return v && typeof v.d === "string" ? v.d : null; });
  }
  function push(text, keepalive) {
    if (text.length > MAX) return Promise.reject(new Error("too big"));
    return token().then(function (t) {
      return fetch(url(t), { method: "PUT", keepalive: !!keepalive && text.length < 60000, body: JSON.stringify({ d: text, at: { ".sv": "timestamp" } }) });
    }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); });
  }
  function remove() {
    return token().then(function (t) { return fetch(url(t), { method: "DELETE" }); }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); });
  }
  function signOut() { user = null; idTok = null; idExp = 0; writeJSON(AUTH_KEY, null); }

  window.Cloud = {
    ready: !!(API_KEY && CLIENT_ID && window.fetch && window.crypto && crypto.getRandomValues),
    user: function () { return user ? { uid: user.uid, name: user.name, email: user.email } : null; },
    signIn: signIn, signOut: signOut, finishRedirect: finishRedirect,
    pull: pull, push: push, remove: remove
  };
})();
