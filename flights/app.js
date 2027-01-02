/* Flight Log: your flights from Gmail, on a map. No build step. */
(function () {
  'use strict';

  /* ------------------------------------------------------------ basics */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem('fl.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('fl.' + k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem('fl.' + k); } catch (e) {} }
  };
  var HOUR = 3600e3, DAY = 864e5, EARTH_MI = 24901;
  var MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron', MAP_STYLE_DARK = 'https://tiles.openfreemap.org/styles/dark';
  var TAGS = ['Window seat', 'Aisle seat', 'Smooth ride', 'Turbulence', 'Slept', 'Good food', 'Great crew', 'Upgrade', 'Delayed', 'Lost bag', 'Amazing view', 'Red-eye'];

  var state = {
    conn: LS.get('conn', null),          // { url, token }
    data: LS.get('data', null),          // { flights, review, settings, at }
    demo: LS.get('demo', false),
    who: LS.get('who', 'all'),
    airports: null,
    view: 'home'
  };

  /* Light or dark: follows the phone unless Settings picks one. */
  var THEME = LS.get('theme', 'auto');
  var darkMQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function isNight() { return THEME === 'dark' || (THEME === 'auto' && !!(darkMQ && darkMQ.matches)); }
  function applyTheme() {
    var n = isNight();
    document.documentElement.classList.toggle('night', n);
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', n ? '#0B1420' : '#F4F6F8');
    if (map && mapNight !== n) restyleMap();
  }
  applyTheme();
  if (darkMQ) { if (darkMQ.addEventListener) darkMQ.addEventListener('change', applyTheme); else if (darkMQ.addListener) darkMQ.addListener(applyTheme); }

  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('show'); }, 2800);
  }

  /* The last problems this phone saw, for Send logs. */
  function note(m) { var a = LS.get('applog', []); a.push(new Date().toISOString().slice(0, 16) + ' ' + String(m).slice(0, 200)); LS.set('applog', a.slice(-40)); }
  window.addEventListener('error', function (e) { note('Error: ' + (e.message || 'unknown') + ' at ' + String(e.filename || '').split('/').pop() + ':' + (e.lineno || 0)); });
  window.addEventListener('unhandledrejection', function (e) { note('Error: ' + (e.reason && e.reason.message || e.reason)); });

  /* ------------------------------------------------------------ server */
  function api(a, params) {
    if (!state.conn) return Promise.reject(new Error('Not connected'));
    var q = '?t=' + encodeURIComponent(state.conn.token) + '&a=' + a;
    try { q += '&tz=' + encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone || ''); } catch (e) {}
    Object.keys(params || {}).forEach(function (k) { q += '&' + k + '=' + encodeURIComponent(params[k]); });
    return fetch(state.conn.url + q, { redirect: 'follow' }).then(readJson).catch(function (e) { note(a + ': ' + e.message); throw e; });
  }
  function post(body) {
    if (!state.conn) return Promise.reject(new Error('Not connected'));
    body.t = state.conn.token;
    return fetch(state.conn.url, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }).then(readJson).catch(function (e) { note(body.a + ': ' + e.message); throw e; });
  }
  function readJson(r) {
    return r.text().then(function (t) {
      var j; try { j = JSON.parse(t); } catch (e) { throw new Error('The helper did not answer. Check that it is deployed for "Anyone".'); }
      if (j && j.ok === false) throw new Error(j.error === 'bad token' ? 'The link or token is wrong.' : (j.error || 'Something went wrong.'));
      return j;
    });
  }

  /* Reminders, delay notices and offers aren't bookings, so they never need a look. An email whose flights are
     already in, or a second copy of the same email, is left out too. */
  var NOT_REVIEW = /delay|retras|reminder|recordatorio|ready for your trip|what to know|know before|personaliza|options available|wanderlog|check.?in|boarding pass|tarjeta de embarque|upgrade|seat|asiento|\bbags?\b|equipaje|cancel|survey|encuesta|how was|rate your|time change|schedule change|gate change|priority boarding|offer|oferta|deal|sale\b|what.s needed for your trip|travel options|bundle purchase|purchase is confirmed/i;
  var MON3 = { JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06', JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12' };
  /* An email whose booking already came in through another email (same confirmation code, or a receipt for a
     day you already have a flight) doesn't need a look either. */
  function reviewCovered(r, confs, days) {
    var sub = String(r.subject || ''), g = r.guess || {};
    if (g.conf && confs[String(g.conf).toUpperCase()]) return true;
    var codes = sub.toUpperCase().match(/\b(?=[A-Z0-9]*[A-Z])(?=[A-Z0-9]*\d)[A-Z0-9]{6}\b/g) || [];
    if (codes.some(function (c) { return confs[c]; })) return true;
    var m = /\b(\d{2})(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)(\d{2})\b/.exec(sub.toUpperCase());
    return !!(m && days['20' + m[3] + '-' + MON3[m[2]] + '-' + m[1]]);
  }
  function reviewList() {
    var have = {}, seen = {}, confs = {}, days = {};
    allFlights().forEach(function (f) {
      if (f.source && f.source.msgId) have[f.source.msgId] = 1;
      if (f.conf) confs[String(f.conf).toUpperCase()] = 1;
      if (f.date) days[f.date] = 1;
    });
    return ((state.data && state.data.review) || []).slice().sort(function (a, b) { return a.when < b.when ? 1 : -1; }).filter(function (r) {
      var key = String(r.subject || '').replace(/^(fwd?|re):\s*/i, '').trim().toLowerCase();
      if (have[r.id] || seen[r.id] || (key && seen['s:' + key]) || NOT_REVIEW.test(r.subject || '') || reviewCovered(r, confs, days)) return false;
      seen[r.id] = 1; if (key) seen['s:' + key] = 1;
      return true;
    });
  }

  function allFlights() {
    if (state.demo || !state.conn) return LS.get('localFlights', []);
    return (state.data && state.data.flights) || [];
  }
  /* People: the helper notes the passenger names on each flight (f.names). Spellings of one person are grouped
     (Luis Rodriguez, Luis E Rodriguez and Luis Eduardo Rodriguez Rodriguez), and Settings has a tick box per person.
     The choice is saved in the helper (settings.prefs.show) so every device agrees. */
  var peopleCache = { at: -1 };
  function foldN(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z' -]/g, ' ').split(/[\s-]+/).filter(String); }
  function restFits(a, b) {   // every token of a (initials too) is in b
    return a.every(function (t) { return b.some(function (u) { return u === t || (t.length === 1 && u.charAt(0) === t); }); });
  }
  /* Ticket fine print, fare rules and weather that a name reader can pick up; a real passenger name has none of these words. */
  var NOT_NAME = ('non nonref nonrefundable refundable ref changes change chgs nochgs permitted penalty penalties applies apply standby req ' +
    'nontransferable transferable outbound inbound return board boarding first only nonend endorsement rwd award incabin cabin pet pets ' +
    'pre purchased prepurchased airport agent assistance special services service fare fees fee valid travel ticket seat seats bag bags ' +
    'mostly partly cloudy sunny showers rain clear storms thunderstorms snow windy pm am ua aa dl priority economy basic main class ' +
    'total price summary taxes adult child infant passenger passengers traveler travelers guest guests no not none').split(' ');
  /* Headings of Spanish tickets, fare rules and airline names (same list as NAME_STOP2_ in the helper). */
  var NOT_NAME2 = /\b(codigo|tarifas?|fecha|itinerario|saliendo|llegando|salida|llegada|vuelos?|asientos?|equipaje|clase|cabina|boleto|billete|reserva|reservacion|confirmacion|precio|impuestos?|cargos?|operado|viaje|regreso|vuelta|destino|origen|duracion|terminal|puerta|estado|numero|detalles?|adulto|resumen|pago|tarjeta|collection|collected|express|airways|air|aerolineas?|connection|nonstop|stops?|layover|departing|arriving|returning|departures?|arrivals?|nonref\w*|noref\w*|nochg\w*|nrf|endorsements?|restrictions?|bundled?|savings|quote|prepared|refundable|nonrefundable|ref|non|nonend|rwd|incabin|pets?|assistance|special|services|purchased|prepurchased|airport|agent|outbound|inbound|board|changes|mostly|partly|cloudy|sunny|showers|thunderstorms?)\b/;
  /* "San Juan", "SJU San Juan" or "San Juan PR": a place an older helper took for a passenger. */
  var cityNames = null;
  function isPlace(n) {
    if (!state.airports) return false;
    if (!cityNames) {
      cityNames = { 'panama city': 1, 'mexico city': 1, 'new york': 1, 'punta cana': 1, 'santo domingo': 1, 'kansas city': 1 };
      Object.keys(state.airports).forEach(function (c) { var a = state.airports[c]; if (/^[A-Z]{4}$/.test(a[6] || '')) cityNames[foldN(a[0]).join(' ')] = 1; });
      ['diego garcia', 'john day', 'francisco beltrao'].forEach(function (x) { delete cityNames[x]; });   // airports that read like people
    }
    var w = foldN(n), city = function (a) { return a.length > 0 && a.join('').length >= 4 && cityNames[a.join(' ')] === 1; };
    /* the code has to be that city's own: "Ana Santiago" is a person, though ANA is an airport somewhere */
    var own = function (code, a) { var ap = code.length === 3 && a.length && state.airports[code.toUpperCase()]; return !!ap && foldN(ap[0]).join(' ') === a.join(' '); };
    return city(w) || own(w[0], w.slice(1)) || own(w[w.length - 1], w.slice(0, -1)) ||
      (w.length > 2 && w[w.length - 1].length === 2 && city(w.slice(0, -1)));
  }
  var TITLES = /^(mr|mrs|ms|miss|mstr|dr|jr|sr|sra|srta|ii|iii|iv)$/;
  /* A name as letters: titles dropped (also glued on, as tickets print them: JOHNPAULMR, SMITHJR). */
  function nameToks(n) {
    var t = foldN(n).map(function (x) { return x.replace(/'/g, ''); }).filter(function (x) { return x && !TITLES.test(x); });
    if (t.length) t[0] = t[0].replace(/(mrs|mr|miss|mstr|srta|sr)$/, function (m, g, i) { return i >= 3 ? '' : m; });
    if (t.length > 1) t[t.length - 1] = t[t.length - 1].replace(/jr$/, function (m, i) { return i >= 4 ? '' : m; });
    return t.filter(String);
  }
  function isName(t) {
    if (t.length < 2 || t.length > 6) return false;
    if (t.some(function (x) { return NOT_NAME.indexOf(x) >= 0; })) return false;
    if (t.every(function (x) { return x === t[0]; })) return false;   // "Smith Smith": surnames only
    return t.every(function (x) { return /^[a-z]+$/.test(x); }) && t.some(function (x) { return x.length > 2; });
  }
  /* Same person, spelled another way? a's parts appear in order in b's letters, so tickets that run names together
     (Johnpaul, Smithjones), drop a middle name or cut it short (Pa) still match. The first name must
     start b, and a longer first name in b must go on as a middle name of a (Johnmark is not John Paul). */
  function nameFits(a, b) {
    if (b.length > 1 && a[0] !== b[0] && a[0] === b[0] + b[1]) a = [b[0], b[1]].concat(a.slice(1));   // a ran them together
    if (b.length > 2 && a[0] === b[0] + b[1].charAt(0)) a = [b[0], b[1].charAt(0)].concat(a.slice(1));   // a middle initial glued on (Johnp)
    var s = b.join(''), first = b[0];
    if (first.indexOf(a[0]) !== 0) return false;
    var rest = first.slice(a[0].length), pos = a[0].length, i = 1;
    if (rest) {   // b ran first and middle names together: a's middle name (or initial) starts the rest, or a has none
      if (a[1] && rest.indexOf(a[1]) === 0) { pos += a[1].length; i = 2; }
      else if (rest.length >= 3) pos = first.length;
      else return false;
    }
    var starts = {}, at = 0;
    b.forEach(function (x) { starts[at] = 1; at += x.length; });
    for (; i < a.length; i++) {   // each part starts one of b's names, or carries on right where the last part ended (Smithjones)
      var k = pos;
      while ((k = s.indexOf(a[i], k)) >= 0 && !(starts[k] || k === pos)) k++;
      if (k < 0) return false;
      pos = k + a[i].length;
    }
    return true;
  }
  function people() {
    var data = state.data || {};
    if (peopleCache.data === data && peopleCache.at === data.at && peopleCache.ap === !!state.airports) return peopleCache.list;
    var count = {};
    allFlights().forEach(function (f) { (f.names || []).forEach(function (n) { count[n] = (count[n] || 0) + 1; }); });
    var names = Object.keys(count).map(function (n) { var t = nameToks(n); return { name: n, t: t, first: t[0], rest: t.slice(1), n: count[n] }; })
      .filter(function (x) { return isName(x.t) && !NOT_NAME2.test(foldN(x.name).join(' ')) && !isPlace(x.name); });
    /* The fullest spelling names the person: most names first (an initial counts less than a name), then the most used. */
    var full = function (x) { return x.t.filter(function (y) { return y.length > 1; }).length; };
    names.sort(function (a, b) { return b.t.length - a.t.length || full(b) - full(a) || b.n - a.n; });
    var groups = [];
    names.forEach(function (x) {
      var fit = groups.filter(function (g) { return nameFits(x.t, g.t) || nameFits(g.t, x.t); })
        .sort(function (a, b) { return b.n - a.n; })[0];
      if (fit) { fit.names.push(x.name); fit.n += x.n; }
      else groups.push({ label: x.name, first: x.first, rest: x.rest, t: x.t, names: [x.name], n: x.n });
    });
    var by = {};
    groups.forEach(function (g) { g.names.forEach(function (n) { by[n] = g; }); g.flights = 0; });
    allFlights().forEach(function (f) { var seen = {}; (f.names || []).forEach(function (n) { var g = by[n]; if (g && !seen[g.label]) { seen[g.label] = 1; g.flights++; } }); });
    groups.sort(function (a, b) { return b.flights - a.flights; });
    peopleCache = { at: data.at, data: data, ap: !!state.airports, list: groups, by: by };
    return groups;
  }
  function personOf(n) { people(); return peopleCache.by[n]; }
  /* Whose flights are shown: the saved choice, else the names typed in an older version, else the person on most flights. */
  function shownPeople() {
    var st = (state.data && state.data.settings) || {}, ppl = people();
    var show = st.prefs && st.prefs.show;
    if (show) return ppl.filter(function (g) { return g.names.some(function (n) { return show.indexOf(n) >= 0; }); });
    if (st.passenger) {
      var typed = String(st.passenger).split(/[,;\n]/).map(foldN).filter(function (t) { return t.length > 1; });
      typed = typed.filter(function (t) { return !typed.some(function (u) { return u !== t && u[0] === t[0] && u.length > t.length; }); });   // the fullest spelling per person
      var hit = ppl.filter(function (g) { return typed.some(function (t) { return t[0] === g.first && (restFits(t.slice(1), g.rest) || restFits(g.rest, t.slice(1))); }); });
      if (hit.length) return hit;
    }
    return ppl.slice(0, 1);
  }
  /* Ticket words an older helper read as airports (check-in SEQuence, DBA...). Hidden here so it is fixed without a helper update. */
  var NOT_AIRPORTS = 'SEQ DBA PNR ETD LOC TKT DOB RES DEP ARR OPS INF ADT SSR GRP CXL REQ ATD ATA STD STA OUT PAX SVC NUM INC LTD EXT BKG SRC DOM'.split(' ');
  /* An arrival that can't be right (a 3-hour trip showing 23 hours, or landing before take-off) is swapped
     for an estimate from the distance. Older helpers stored some from status emails that list old and new times. */
  function okSpan(mi, d) { var h = d / HOUR; return h > 0 && h <= mi / 300 + 3 && (mi <= 200 || h >= mi / 650); }
  function fixTimes(f) {
    if (f._tchk || !f.dep || !f.arr) return;
    var mi = miles(AP(f.from), AP(f.to)); if (!mi) return;
    f._tchk = 1;
    var d0 = ms(f.dep.sched), a0 = ms(f.arr.sched);
    if (d0 && a0 && !okSpan(mi, a0 - d0)) { f.arr = { sched: new Date(d0 + (mi / 480 + 0.5) * HOUR).toISOString() }; f.arrGuessed = true; return; }
    var d1 = ms(f.dep.act || f.dep.rev || f.dep.sched), a1 = ms(f.arr.act || f.arr.rev);
    if (d1 && a1 && !okSpan(mi, a1 - d1)) { f.arr = { sched: f.arr.sched, terminal: f.arr.terminal, gate: f.arr.gate }; a1 = 0; }
    /* An estimate (not a landing) can't beat the plan by much: a late departure lands late. Same rule as the helper. */
    if (!f.arr.act && d0 && a0 > d0 && d1) {
      var plan = a0 - d0;
      if ((a1 && a1 - d1 < 0.85 * plan) || (!a1 && d1 - d0 >= 15 * 60000)) f.arr = Object.assign({}, f.arr, { rev: new Date(d1 + plan).toISOString() });
    }
  }
  function flights() {
    var all = allFlights().filter(function (f) { return !(f.source && f.source.type === 'gmail' && (NOT_AIRPORTS.indexOf(f.from) >= 0 || NOT_AIRPORTS.indexOf(f.to) >= 0)); });
    if (state.airports) all.forEach(fixTimes);
    if (state.demo || !state.conn || !people().length) return all;
    var shown = shownPeople(), pick = shown.filter(function (g) { return g.label === state.who; })[0];
    var allow = {}; (pick ? [pick] : shown).forEach(function (g) { allow[g.label] = 1; });
    /* flights whose email lists no real names show for everyone: check-in notices, flights added by hand, and
       emails where only a surname or a greeting was read ("Dear Mr Smith Smith"), which belong to no one in the list */
    return all.filter(function (f) {
      var gs = (f.names || []).map(personOf).filter(Boolean);
      return !gs.length || gs.some(function (g) { return allow[g.label]; });
    });
  }
  function setFlights(list) {
    if (state.demo || !state.conn) { LS.set('localFlights', list); return; }
    state.data = state.data || {}; state.data.flights = list; LS.set('data', state.data);
  }
  function upsert(f) {
    var list = allFlights().filter(function (x) { return x.id !== f.id; });
    list.push(f); setFlights(list);
  }

  /* While the helper is reading older emails, the open app asks it to keep going (one run at a time).
     Google's own timer does the same, but it can be late or skip runs. */
  var importBusy = false;
  function pushImport() {
    if (importBusy || !state.conn || state.demo) return;
    importBusy = true;
    api('import').then(function (j) {
      if (j && j.flights) { state.data = { flights: j.flights, review: j.review || [], settings: j.settings || {}, at: Date.now() }; LS.set('data', state.data); if (state.view === 'home' || state.view === 'list' || state.view === 'year' || state.view === 'countries') render(); }
    }).catch(function () {}).then(function () { importBusy = false; });
  }
  var HELPER_VERSION = 31;   // the newest Code.gs; older helpers get a banner asking for an update
  function sync(quiet) {
    if (!state.conn) return Promise.resolve();
    return api('list').then(function (j) {
      state.data = { flights: j.flights || [], review: j.review || [], settings: j.settings || {}, at: Date.now() };
      LS.set('data', state.data);
      render();
      if (j.settings && j.settings.importing) pushImport();
      /* a newer helper is on GitHub: ask the helper to install it now (helpers from version 13 know how) */
      var hv = j.settings && j.settings.version;
      /* From version 15 the helper runs the newest code from GitHub; 'update' makes it drop its cached copy, and the
         next request then runs the new version. Older helpers try their own install (at most hourly). */
      var loader = hv >= 15 || (j.settings && j.settings.update && j.settings.update.pasted >= 15);
      if (hv >= 13 && hv < HELPER_VERSION && Date.now() - LS.get('updPing', 0) > (loader ? 10 * 60e3 : 3600e3)) {
        LS.set('updPing', Date.now());
        api('update').then(function () { if (loader) setTimeout(function () { sync(true); }, 2000); }).catch(function () {});
      }
      var last = j.settings && j.settings.lastScan ? new Date(j.settings.lastScan).getTime() : 0;
      if (!scanTried && Date.now() - last > 12 * 3600e3) {
        scanTried = true;
        return api('scan').then(function (k) {
          state.data = { flights: k.flights || [], review: k.review || [], settings: k.settings || {}, at: Date.now() };
          LS.set('data', state.data); render();
        });
      }
    }).catch(function (e) { if (!quiet) toast(e.message); });
  }
  var scanTried = false;

  /* ------------------------------------------------------------ airports + geo */
  function loadAirports() {
    return fetch('airports.json').then(function (r) { return r.json(); }).then(function (j) { state.airports = j; });
  }
  function AP(code) {
    var a = state.airports && state.airports[code];
    if (!a) return null;
    return { code: code, city: a[0], name: a[1], country: a[2], lat: a[3], lon: a[4], tz: a[5] || 'UTC', icao: a[6] };
  }
  var R = Math.PI / 180;
  function miles(a, b) {
    if (!a || !b) return 0;
    var dLat = (b.lat - a.lat) * R, dLon = (b.lon - a.lon) * R;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * R) * Math.cos(b.lat * R) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * 3958.8 * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  function flightMiles(f) { return f.miles || Math.round(miles(AP(f.from), AP(f.to))); }
  /** Points along the great circle (the real shortest path a plane flies). */
  function geodesic(a, b, n) {
    n = n || 96;
    var p1 = [a.lat * R, a.lon * R], p2 = [b.lat * R, b.lon * R];
    var d = 2 * Math.asin(Math.sqrt(Math.pow(Math.sin((p2[0] - p1[0]) / 2), 2) + Math.cos(p1[0]) * Math.cos(p2[0]) * Math.pow(Math.sin((p2[1] - p1[1]) / 2), 2)));
    var out = [], prev = null;
    for (var i = 0; i <= n; i++) {
      var f = i / n, lon, lat;
      if (d < 1e-9) { lat = a.lat; lon = a.lon; } else {
        var A = Math.sin((1 - f) * d) / Math.sin(d), B = Math.sin(f * d) / Math.sin(d);
        var x = A * Math.cos(p1[0]) * Math.cos(p1[1]) + B * Math.cos(p2[0]) * Math.cos(p2[1]);
        var y = A * Math.cos(p1[0]) * Math.sin(p1[1]) + B * Math.cos(p2[0]) * Math.sin(p2[1]);
        var z = A * Math.sin(p1[0]) + B * Math.sin(p2[0]);
        lat = Math.atan2(z, Math.sqrt(x * x + y * y)) / R; lon = Math.atan2(y, x) / R;
      }
      if (prev != null) { while (lon - prev > 180) lon -= 360; while (lon - prev < -180) lon += 360; }
      prev = lon; out.push([lon, lat]);
    }
    return out;
  }
  function bearing(p, q) {
    var y = Math.sin((q[0] - p[0]) * R) * Math.cos(q[1] * R);
    var x = Math.cos(p[1] * R) * Math.sin(q[1] * R) - Math.sin(p[1] * R) * Math.cos(q[1] * R) * Math.cos((q[0] - p[0]) * R);
    return (Math.atan2(y, x) / R + 360) % 360;
  }

  /* ------------------------------------------------------------ time */
  function ms(iso) { return iso ? new Date(iso).getTime() : NaN; }
  function depT(f) { return ms(f.dep && (f.dep.act || f.dep.rev || f.dep.sched)) || ms(f.date + 'T12:00:00Z'); }
  function arrT(f) { return ms(f.arr && (f.arr.act || f.arr.rev || f.arr.sched)) || depT(f) + 3 * HOUR; }
  function isCancelled(f) { return /cancel/i.test(f.status || ''); }
  function isFlown(f) { return !isCancelled(f) && (arrT(f) < Date.now() || /arrived|landed/i.test(f.status || '')); }
  function isLive(f) {
    if (isCancelled(f) || isFlown(f)) return false;
    if (/enroute|departed|approaching/i.test(f.status || '')) return true;
    var now = Date.now(); return now >= depT(f) && now <= arrT(f);
  }
  function isUpcoming(f) { return !isCancelled(f) && !isFlown(f); }
  function tzOf(code) { var a = AP(code); return a ? a.tz : 'UTC'; }
  function fmt(iso, tz, opts) {
    if (!iso) return '';
    try { return new Intl.DateTimeFormat('en-US', Object.assign({ timeZone: tz || 'UTC' }, opts)).format(new Date(iso)); }
    catch (e) { return new Date(iso).toLocaleString(); }
  }
  /* Time to leave: latest departure, minus time at the airport (2 h, 3 h leaving the country; US and its territories
     count as one), minus the trip there. The same rule runs in the helper for the Lock Screen nudge. */
  var HOME_SET = ['US', 'PR', 'VI', 'GU', 'AS', 'MP'];
  function leavePrefs() { var st = (state.data && state.data.settings) || {}; return (st.prefs && st.prefs.leave) || {}; }
  function leaveAt(f) {
    var dep = f.dep && (f.dep.rev || f.dep.sched); if (!dep) return null;
    var a = AP(f.from) || {}, b = AP(f.to) || {}, pr = leavePrefs();
    var intl = a.country && b.country && a.country !== b.country && !(HOME_SET.indexOf(a.country) >= 0 && HOME_SET.indexOf(b.country) >= 0);
    var at = Number(pr.airport) || (intl ? 180 : 120), trip = pr.travel != null ? Number(pr.travel) : 30;
    return { t: ms(dep) - (at + trip) * 60e3, at: at, trip: trip };
  }
  /* ---- connections. The same rules run in the helper (connPairs_, connInfo_) for the alerts. */
  var SCHENGEN = 'AT BE BG HR CZ DK EE FI FR DE GR HU IS IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE CH'.split(' ');
  function border(a, b) { return !!a && !!b && a !== b && ![HOME_SET, SCHENGEN].some(function (s) { return s.indexOf(a) >= 0 && s.indexOf(b) >= 0; }); }
  function sameTraveler(a, b) {
    if (a.conf && a.conf === b.conf) return true;
    var x = (a.names || []).map(personOf).filter(Boolean), y = (b.names || []).map(personOf).filter(Boolean);
    return !x.length || !y.length || x.some(function (g) { return y.some(function (k) { return k.label === g.label; }); });
  }
  /* The flight this one connects to: it leaves from where this one lands within 24 hours and isn't the trip back. */
  function connNext(a) {
    if (!a || isCancelled(a) || !a.arr || !a.arr.sched) return null;
    return sortUp(flights().filter(function (b) {
      var gap = b.dep && ms(b.dep.sched) - ms(a.arr.sched);
      return b.id !== a.id && !isCancelled(b) && b.from === a.to && b.to !== a.from && gap >= 0 && gap <= DAY && sameTraveler(a, b);
    }))[0] || null;
  }
  function connPrev(b) { return flights().filter(function (a) { if (a.id === b.id || a.to !== b.from) return false; var n = connNext(a); return n && n.id === b.id; })[0] || null; }
  function connInfo(a, b) {
    var min = Math.round((ms(b.dep.act || b.dep.rev || b.dep.sched) - arrT(a)) / 60000), plan = Math.round((ms(b.dep.sched) - ms(a.arr.sched)) / 60000);
    var c0 = (AP(a.from) || {}).country, c1 = (AP(a.to) || {}).country, c2 = (AP(b.to) || {}).country;
    var entry = border(c0, c1) && (!border(c1, c2) || c1 === 'CA' || HOME_SET.indexOf(c1) >= 0);
    var need = entry ? [120, 75] : border(c0, c1) || border(c1, c2) ? [60, 35] : [45, 25], apart = !!(a.conf && b.conf && a.conf !== b.conf);
    if (apart) need = [need[0] + 45, need[1] + 30];
    var level = min < need[1] ? 'risk' : min < need[0] ? 'tight' : 'ok';
    if (level === 'risk' && !apart && min > 0 && min >= plan - 5) level = 'tight';
    return { min: min, plan: plan, apart: apart, entry: entry, level: level };
  }
  function layText(m) { return m < 60 ? m + ' min' : dur(m * 60000).replace(/ 00m$/, ''); }
  /* The layover strip: how long, how it feels, and the walk between gates. */
  function connStrip(a, b, link) {
    var c = connInfo(a, b), past = isFlown(b) || !!b.dep.act, lv = past ? 'ok' : c.level;
    var head = c.min <= 0 ? 'This connection no longer works' : layText(c.min) + ' in ' + cityName(a.to) + (lv === 'tight' ? ': tight connection' : lv === 'risk' ? ': you may miss it' : '');
    var diff = c.min - c.plan, bits = [];
    if (c.min <= 0) bits.push(a.number + ' lands ' + hm(a.arr.act || a.arr.rev || a.arr.sched, a.to) + ', ' + b.number + ' leaves ' + hm(b.dep.rev || b.dep.sched, b.from));
    else if (Math.abs(diff) >= 10) bits.push(layText(Math.abs(diff)) + (diff < 0 ? ' less' : ' more') + ' than planned');
    var ag = [a.arr.terminal ? 'Terminal ' + a.arr.terminal : '', a.arr.gate ? 'Gate ' + a.arr.gate : ''].filter(Boolean).join(' '), bg = [b.dep.terminal ? 'Terminal ' + b.dep.terminal : '', b.dep.gate ? 'Gate ' + b.dep.gate : ''].filter(Boolean).join(' ');
    if (ag || bg) bits.push(ag && bg ? 'Arrive ' + ag + ', leave ' + bg : ag ? 'Arrive ' + ag : 'Leave from ' + bg);
    if (!past && c.entry) bits.push('Passport control' + (c.min < 1440 ? ' and bags before the next flight' : ''));
    if (!past && c.apart) bits.push('Separate bookings, so the airlines won\'t wait or rebook you');
    if (link) bits.unshift((link === b ? 'Then ' : 'After ') + link.number + (link === b ? ' to ' + cityName(link.to) : ' from ' + cityName(link.from)));
    return detailLine('link', head, bits.join(' · '), { href: '#f=' + encodeURIComponent((link || b).id), level: lv });
  }

  /* ---- where your plane is coming from. Same rule as the helper (inboundDep_): about 45 minutes on the ground,
     75 for a wide-body, and only when the plane itself is running late. */
  function inboundDep(f) {
    var b = f.inbound, dep = ms(f.dep.rev || f.dep.sched); if (!b || !b.number || !dep || f.dep.act) return 0;
    var land = ms(b.arr.act || b.arr.rev || b.arr.sched), due = ms(b.arr.sched); if (!land || (due && land - due < 600000)) return 0;
    var can = land + (/330|340|350|380|747|767|777|787/.test(f.aircraft && f.aircraft.model || '') ? 75 : 45) * 60000;
    return can - dep >= 600000 ? can : 0;
  }
  function inboundLine(f) {
    var st = (state.data && state.data.settings) || {}, a = f.aircraft || {}, plane = [a.model, a.reg].filter(Boolean).join(' · ');
    var card = planeCard(f, 'Your plane for this flight.');
    if (isLive(f) || isFlown(f) || isCancelled(f) || depT(f) - Date.now() > DAY || !(state.conn && st.statusService) || !(st.version >= 29)) return card ? detailLine('plane', 'Your plane', plane, { more: card }) : '';
    var b = f.inbound;
    if (!b || !b.number) {
      return detailLine('plane', 'Where\'s my plane', plane || 'Not announced yet', { more: '<div class="sub">' + (b ? 'No earlier flight found for ' + esc(b.reg) + '. It may already be at ' + esc(f.from) + '.'
        : a.reg ? 'Your plane is ' + esc(a.reg) + '. Its earlier flight shows up here from 5 hours before departure.'
        : 'The airline hasn\'t said which plane yet. This usually shows up a few hours before departure.') + '</div>' + card });
    }
    var late = minsLate(b.arr.sched, b.arr.act || b.arr.rev), at = hm(b.arr.act || b.arr.rev || b.arr.sched, f.from), can = inboundDep(f), here = !!b.arr.act || /arrived|landed/i.test(b.status || '');
    var gone = here || b.dep.act || /enroute|departed|approaching/i.test(b.status || '');
    return detailLine('plane', here ? 'Your plane is at ' + cityName(f.from) + ' already' : gone ? 'Your plane is on its way from ' + cityName(b.from) : 'Your plane is still in ' + cityName(b.from),
      (here ? 'Landed ' : 'Lands ') + at + (late >= 15 ? ' · ' + layText(late) + ' late' : ' · on time'), { level: can ? 'tight' : '', more:
        '<div class="sub">' + esc(b.number + ', ' + cityName(b.from) + ' to ' + cityName(b.to) + (b.reg ? ' · ' + b.reg : '')) + '<span id="inbPos"></span></div>' +
        (can ? '<div class="sub"><b>Your flight may leave about ' + esc(hm(new Date(can).toISOString(), f.from)) + '.</b> Our estimate from when the plane lands. Go by the airline\'s time, and don\'t arrive later because of it.</div>' : '') + card });
  }
  function loadInboundPos(f) {
    var b = f.inbound, el = $('#inbPos'); if (!el || !b || !b.number || b.arr.act || !(b.dep.act || /enroute|departed|approaching/i.test(b.status || ''))) return;
    api('pos', { id: f.id, w: 'in' }).then(function (p) {
      if (!p || !p.live || p.onGround || !$('#inbPos')) return;
      var mi = Math.round(miles({ lat: p.lat, lon: p.lon }, AP(f.from)));
      if (mi > 0) $('#inbPos').textContent = ' · ' + mi.toLocaleString() + ' mi away now' + (p.altFt ? ', at ' + p.altFt.toLocaleString() + ' ft' : '');
    }).catch(function () {});
  }

  function durText(m) { return m >= 60 ? (m / 60) + ' h' : m + ' min'; }
  function hm(iso, code) { return fmt(iso, tzOf(code), { hour: 'numeric', minute: '2-digit' }); }
  function dayLabel(f) { return fmt(f.dep && f.dep.sched || f.date + 'T12:00:00Z', tzOf(f.from), { weekday: 'short', month: 'short', day: 'numeric' }); }
  function longDate(f) { return fmt(f.dep && f.dep.sched || f.date + 'T12:00:00Z', tzOf(f.from), { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }); }
  function monDay(f) {
    var iso = f.dep && f.dep.sched || f.date + 'T12:00:00Z', tz = tzOf(f.from);
    return { m: fmt(iso, tz, { month: 'short' }).toUpperCase(), d: fmt(iso, tz, { day: 'numeric' }) };
  }
  function yearOf(f) { return Number(fmt(f.dep && f.dep.sched || f.date + 'T12:00:00Z', tzOf(f.from), { year: 'numeric' })); }
  function dur(msv) {
    if (!(msv > 0)) return '';
    var m = Math.round(msv / 60000), h = Math.floor(m / 60);
    return (h ? h + 'h ' : '') + (m % 60 < 10 && h ? '0' : '') + (m % 60) + 'm';
  }
  function inDays(t) {
    var d = Math.round((t - Date.now()) / DAY);
    if (t - Date.now() < 20 * HOUR) { var h = Math.max(1, Math.round((t - Date.now()) / HOUR)); return 'in ' + h + ' hour' + (h === 1 ? '' : 's'); }
    if (d <= 1) return 'tomorrow';
    return 'in ' + d + ' days';
  }
  function minsLate(sched, actual) { if (!sched || !actual) return null; return Math.round((ms(actual) - ms(sched)) / 60000); }
  function tzOffsetMin(tz, at) {
    try {
      var p = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
        .formatToParts(new Date(at)).forEach(function (x) { p[x.type] = x.value; });
      return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(at / 60000) * 60000) / 60000);
    } catch (e) { return 0; }
  }
  function cityName(code) { var a = AP(code); return a ? a.city : code; }
  /* One name per airline code, so "Frontier" and "Frontier Airlines" (status service vs email) count as the same airline. */
  function airlineCode(f) { return (f.airline && f.airline.iata) || String(f.number || '').split(' ')[0]; }
  function airlineName(f) { return AIRLINE_NAMES[airlineCode(f)] || (f.airline && f.airline.name) || ''; }
  var AIRLINE_NAMES = { B6: 'JetBlue', AA: 'American', NK: 'Spirit', DL: 'Delta', UA: 'United', WN: 'Southwest', F9: 'Frontier', AS: 'Alaska', IB: 'Iberia', UX: 'Air Europa',
    AV: 'Avianca', CM: 'Copa', AM: 'Aeroméxico', AC: 'Air Canada', BA: 'British Airways', LH: 'Lufthansa', AF: 'Air France', KL: 'KLM', VY: 'Vueling', DM: 'Arajet', '9K': 'Cape Air', G4: 'Allegiant', SY: 'Sun Country', Y4: 'Volaris', TP: 'TAP', LA: 'LATAM' };

  /* ------------------------------------------------------------ map */
  var map, mapReady = false, markers = [], planeMarker = null, mapNight = null, fellBack = false;
  function fallbackStyle() {
    var n = isNight();
    return { version: 8, sources: { land: { type: 'geojson', data: 'land.json' } },
      layers: [{ id: 'sea', type: 'background', paint: { 'background-color': n ? '#12263F' : '#C5D8E4' } },
        { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': n ? '#2B4360' : '#F8F7F2', 'fill-antialias': false } }] };
  }
  function restyleMap() {
    mapNight = isNight(); mapReady = false;
    map.setStyle(fellBack ? fallbackStyle() : (mapNight ? MAP_STYLE_DARK : MAP_STYLE), { diff: false });
  }
  function initMap() {
    try { maplibregl.setWorkerUrl('vendor/maplibre-gl-csp-worker.js'); } catch (e) {}
    map = new maplibregl.Map({
      container: 'map', style: isNight() ? MAP_STYLE_DARK : MAP_STYLE, center: [-66, 22], zoom: 1.6, minZoom: 0.4, maxZoom: 14,
      attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, renderWorldCopies: true, fadeDuration: 0
    });
    map.touchZoomRotate.disableRotation();
    window.flightLogMap = map; mapNight = isNight();
    var realLoaded = false;
    var fallback = setTimeout(useFallback, 12000);
    function useFallback() {
      if (fellBack || realLoaded) return;
      fellBack = true;
      mapReady = false;
      mapNight = isNight();
      map.setStyle(fallbackStyle(), { diff: false });
    }
    map.on('error', function (e) { if (!mapReady && e && e.error && /style|Failed to fetch|NetworkError/i.test(String(e.error.message || e.error))) useFallback(); });
    map.on('moveend', placeLabels);
    map.on('style.load', function () { if (!fellBack) realLoaded = true; clearTimeout(fallback); globeLook(); addRouteLayers(); mapReady = true; drawMap(); });
  }
  /* The Earth as a globe, in the app's colors. City names come from our own labels while the globe is in view, so the
     map's city names wait until you zoom in and never print on top of them. */
  function globeLook() {
    var n = isNight();
    try { map.setProjection({ type: 'globe' }); } catch (e) {}
    try { map.setSky({ 'atmosphere-blend': 0 }); } catch (e) {}
    (map.getStyle().layers || []).forEach(function (l) {
      var src = l['source-layer'];
      try {
        if (l.type === 'background') map.setPaintProperty(l.id, 'background-color', fellBack ? (n ? '#12263F' : '#C5D8E4') : (n ? '#2B4360' : '#F8F7F2'));
        else if (src === 'water' && l.type === 'fill') map.setPaintProperty(l.id, 'fill-color', n ? '#12263F' : '#C5D8E4');
        else if (src === 'waterway' && l.type === 'line') map.setPaintProperty(l.id, 'line-color', n ? '#12263F' : '#C5D8E4');
        else if (n && l.type === 'fill' && /^(landcover|landuse)$/.test(src || '')) map.setPaintProperty(l.id, 'fill-color', '#304A69');
        else if (n && src === 'boundary') map.setPaintProperty(l.id, 'line-color', '#4A6484');
        else if (src === 'place' && !/country/.test(l.id)) map.setLayerZoomRange(l.id, Math.max(l.minzoom || 0, 5.5), l.maxzoom || 24);
        else if (src === 'water_name') map.setLayerZoomRange(l.id, Math.max(l.minzoom || 0, 4), l.maxzoom || 24);
      } catch (e) {}
    });
  }
  function addRouteLayers() {
    var empty = { type: 'FeatureCollection', features: [] };
    ['flown', 'upcoming', 'focus', 'focusRest', 'track', 'visited'].forEach(function (id) { if (!map.getSource(id)) map.addSource(id, { type: 'geojson', data: empty }); });
    var add = function (l) { if (!map.getLayer(l.id)) map.addLayer(l); };
    var n = isNight(), edge = n ? '#0B1420' : '#FFFFFF';
    /* Countries you've flown to sit under the map's labels, so place names stay readable. */
    var firstLabel = (map.getStyle().layers || []).filter(function (l) { return l.type === 'symbol'; })[0];
    if (!map.getLayer('visited')) {
      map.addLayer({ id: 'visited', type: 'fill', source: 'visited', paint: { 'fill-color': '#F08C00', 'fill-opacity': n ? 0.32 : 0.28 } }, firstLabel && firstLabel.id);
      map.addLayer({ id: 'visited-edge', type: 'line', source: 'visited', paint: { 'line-color': '#F08C00', 'line-width': 1, 'line-opacity': 0.7 } }, firstLabel && firstLabel.id);
    }
    add({ id: 'flown', type: 'line', source: 'flown', layout: { 'line-cap': 'round' }, paint: { 'line-color': n ? '#8D9DB2' : '#6E7F93', 'line-width': 2, 'line-dasharray': [2, 2.5] } });
    add({ id: 'upcoming-casing', type: 'line', source: 'upcoming', layout: { 'line-cap': 'round' }, paint: { 'line-color': edge, 'line-width': 6, 'line-opacity': 0.9 } });
    add({ id: 'upcoming', type: 'line', source: 'upcoming', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#F08C00', 'line-width': 3 } });
    add({ id: 'focus-rest', type: 'line', source: 'focusRest', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#F08C00', 'line-width': 3, 'line-dasharray': [0.6, 2] } });
    add({ id: 'focus-casing', type: 'line', source: 'focus', layout: { 'line-cap': 'round' }, paint: { 'line-color': edge, 'line-width': 7.5 } });
    add({ id: 'focus', type: 'line', source: 'focus', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#F08C00', 'line-width': 4.5 } });
    add({ id: 'track', type: 'line', source: 'track', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': n ? '#5BA4F0' : '#0B5CAD', 'line-width': 2.5, 'line-opacity': 0.85 } });
  }
  function lines(list) {
    return { type: 'FeatureCollection', features: list.map(function (f) {
      var a = AP(f.from), b = AP(f.to); if (!a || !b) return null;
      return { type: 'Feature', properties: { id: f.id }, geometry: { type: 'LineString', coordinates: geodesic(a, b) } };
    }).filter(Boolean) };
  }
  function setSrc(id, data) { var s = map.getSource(id); if (s) s.setData(data); }
  function clearMarkers() { stopFly(); markers.forEach(function (m) { m.remove(); }); markers = []; labels = []; if (planeMarker) { planeMarker.remove(); planeMarker = null; } }
  /* Airports: a dot and the city's name. Each name goes on the side where it covers no other name or dot; the busiest
     airports choose first, and a name with no room waits until you zoom in. */
  var labels = [];
  function addAirport(code) {
    var a = AP(code); if (!a) return;
    var el = document.createElement('div'); el.className = 'dot';
    el.innerHTML = '<span class="city">' + esc(a.city) + '</span>';
    markers.push(new maplibregl.Marker({ element: el, opacityWhenCovered: '0' }).setLngLat([a.lon, a.lat]).addTo(map));
    labels.push({ at: [a.lon, a.lat], el: el.firstChild, w: 0 });
  }
  function placeLabels() {
    if (!labels.length) return;
    var pts = labels.map(function (l) { return map.project(l.at); });
    var boxes = pts.map(function (p) { return [p.x - 9, p.y - 9, 18, 18]; });
    var right = map.getContainer().clientWidth, cx = 0, cy = 0;
    pts.forEach(function (p) { cx += p.x / pts.length; cy += p.y / pts.length; });   // names point away from the middle, off the routes
    labels.forEach(function (l, i) {
      if (!l.w) l.w = l.el.offsetWidth;
      var p = pts[i], w = l.w, tries = { t: [p.x - w / 2, p.y - 31, w, 20], b: [p.x - w / 2, p.y + 11, w, 20], r: [p.x + 12, p.y - 10, w, 20], l: [p.x - 12 - w, p.y - 10, w, 20] }, up = p.y < cy, left = p.x < cx;
      var side = [up ? 't' : 'b', left ? 'l' : 'r', up ? 'b' : 't', left ? 'r' : 'l'].filter(function (k) {
        var b = tries[k];
        return b[0] >= 4 && b[0] + b[2] <= right - 4 && !boxes.some(function (o, j) { return j !== i && b[0] < o[0] + o[2] && o[0] < b[0] + b[2] && b[1] < o[1] + o[3] && o[1] < b[1] + b[3]; });
      })[0];
      l.el.className = 'city ' + (side || 'none');
      if (side) boxes.push(tries[side]);
    });
  }
  function padding() {
    var w = window.innerWidth, h = window.innerHeight, side = w >= 900;
    var panel = $('#panel'), top = 70;
    if (side) return { top: 90, bottom: 90, left: 90, right: 90 };
    if (state.view === 'home' || state.view === 'flight' || state.view === 'year' || state.view === 'countries') {
      var shown = Math.max(60, h - panel.getBoundingClientRect().top);
      return { top: 100, bottom: Math.min(h * 0.75, shown) + 24, left: 56, right: 56 };
    }
    return { top: top, bottom: 40, left: 40, right: 40 };
  }
  /* Turns the globe so the routes face you, in the space the tickets leave free. It never goes so close that the
     Earth looks flat. */
  function fitTo(coords) {
    if (!coords.length) return;
    var pad = padding(), box = map.getContainer(), W = box.clientWidth, H = box.clientHeight;
    var w = Math.max(80, W - pad.left - pad.right), h = Math.max(80, H - pad.top - pad.bottom);
    var v = coords.map(function (c) { var o = c[0] * R, a = c[1] * R; return [Math.cos(a) * Math.cos(o), Math.cos(a) * Math.sin(o), Math.sin(a)]; });
    var m = v.reduce(function (t, p) { return [t[0] + p[0], t[1] + p[1], t[2] + p[2]]; }, [0, 0, 0]);
    var lon = Math.atan2(m[1], m[0]), lat = Math.atan2(m[2], Math.hypot(m[0], m[1])), hx = 0, hy = 0;
    for (var n = 0; n < 4; n++) {   // seen from above lon/lat: how far the routes reach each way, then move to their middle
      var x0 = 1, x1 = -1, y0 = 1, y1 = -1;
      v.forEach(function (p) {
        var e = -Math.sin(lon) * p[0] + Math.cos(lon) * p[1], f = Math.cos(lon) * p[0] + Math.sin(lon) * p[1];
        var u = Math.cos(lat) * p[2] - Math.sin(lat) * f;
        x0 = Math.min(x0, e); x1 = Math.max(x1, e); y0 = Math.min(y0, u); y1 = Math.max(y1, u);
      });
      hx = Math.max(Math.abs(x0), Math.abs(x1)); hy = Math.max(Math.abs(y0), Math.abs(y1));
      if (n < 3) { lat = Math.max(-1.1, Math.min(1.1, lat + Math.asin(Math.max(-0.9, Math.min(0.9, (y0 + y1) / 2))))); lon += Math.asin(Math.max(-0.9, Math.min(0.9, (x0 + x1) / 2))) / Math.cos(lat); }
    }
    var side = window.innerWidth >= 900, most = side ? Math.min(W, H) * 0.75 : W * (state.view === 'flight' ? 0.8 : 0.56);
    var rad = Math.max(Math.min(w, h) * 0.45, Math.min(most, w / 2 / Math.max(hx, 0.01), h / 2 / Math.max(hy, 0.01)));
    var zoom = Math.log(rad * 2 * Math.PI * Math.cos(lat) / 512) / Math.LN2;
    try { map.easeTo({ center: [lon / R, lat / R], zoom: zoom, padding: pad, duration: reduceMotion() || !map.loaded() ? 0 : 700 }); } catch (e) {}
    placeLabels();
  }
  function homeList() { return flights().filter(isUpcoming); }
  function inYear(f, y) { return isFlown(f) && (y === 'all' || yearOf(f) === y); }
  function drawMap() {
    if (!mapReady || !state.airports) return;
    clearMarkers();
    ['flown', 'upcoming', 'focus', 'focusRest', 'track', 'visited'].forEach(function (id) { setSrc(id, { type: 'FeatureCollection', features: [] }); });
    var v = state.view, coords = [];
    if (v === 'countries') {
      var cl = countryFlights(state.cyear), cs = countryStats(cl), nAt = {};
      setSrc('flown', lines(cl));
      visitedShapes(cs).then(function (fc) { if (state.view === 'countries') setSrc('visited', fc); });
      cl.forEach(function (f) { nAt[f.from] = (nAt[f.from] || 0) + 1; nAt[f.to] = (nAt[f.to] || 0) + 1; });
      Object.keys(nAt).sort(function (a, b) { return nAt[b] - nAt[a]; }).forEach(function (c) { var a = AP(c); if (!a) return; coords.push([a.lon, a.lat]); addAirport(c); });
      fitTo(coords);
      return;
    }
    if (v === 'flight') {
      var f = currentFlight(); if (!f) return;
      var a = AP(f.from), b = AP(f.to); if (!a || !b) return;
      var g = geodesic(a, b);
      if (isLive(f)) {
        var k = Math.round(progress(f) * (g.length - 1));
        setSrc('focus', { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: g.slice(0, Math.max(2, k + 1)) } }] });
        setSrc('focusRest', { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: g.slice(k) } }] });
      } else if (!isCancelled(f) && !reduceMotion()) {
        flyRoute(f, a, b);
      } else {
        setSrc('focus', { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: g } }] });
      }
      var tr = (f.track && f.track.length > 3) ? f.track : LS.get('track.' + f.id, []);
      if (tr.length > 3) setSrc('track', { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: tr.map(function (p) { return [p[1], p[2]]; }) } }] });
      addAirport(f.from); addAirport(f.to);
      coords = g;
      if (isLive(f)) placePlane(f);
    } else {
      fly = null;
      var list = v === 'year' ? flights().filter(function (x) { return inYear(x, state.year); }) : v === 'list' ? flights().filter(isFlown) : homeList();
      var gray = v === 'list' || (v === 'home' && !list.length);   // nothing booked: the globe shows where you've been
      if (v === 'home' && !list.length) list = flights().filter(isFlown);
      setSrc('upcoming', lines(gray ? [] : list));
      setSrc('flown', lines(gray ? list : []));
      if (v === 'year') visitedShapes(countryStats(list)).then(function (fc) { if (state.view === 'year') setSrc('visited', fc); });
      var codes = {};
      list.forEach(function (f) { codes[f.from] = (codes[f.from] || 0) + 1; codes[f.to] = (codes[f.to] || 0) + 1; });
      Object.keys(codes).sort(function (a, b) { return codes[b] - codes[a]; }).forEach(function (c) { var a = AP(c); if (!a) return; coords.push([a.lon, a.lat]); addAirport(c); });
      lines(list).features.forEach(function (ft) { coords = coords.concat(ft.geometry.coordinates); });
    }
    fitTo(coords);
  }
  function progress(f) {
    var t0 = ms(f.dep.act || f.dep.rev || f.dep.sched), t1 = ms(f.arr.rev || f.arr.sched);
    if (!(t1 > t0)) return 0;
    return Math.max(0, Math.min(1, (Date.now() - t0) / (t1 - t0)));
  }
  var planeSvg = '<svg viewBox="-14 -14 28 28" aria-hidden="true"><path d="M0,-11 L2.2,-4 L11,1.5 L11,4 L2.2,2 L1.6,8 L4.5,10.5 L4.5,12 L0,11 L-4.5,12 L-4.5,10.5 L-1.6,8 L-2.2,2 L-11,4 L-11,1.5 L-2.2,-4 Z" style="fill:var(--plane);stroke:var(--plane-edge)" stroke-width="1.2" stroke-linejoin="round"/></svg>';
  function placePlane(f, pos) {
    var a = AP(f.from), b = AP(f.to); if (!a || !b) return;
    var lon, lat, hd;
    if (pos && pos.live) { lon = pos.lon; lat = pos.lat; hd = pos.heading; }
    else {
      var g = geodesic(a, b, 200), k = Math.min(199, Math.round(progress(f) * 200));
      lon = g[k][0]; lat = g[k][1]; hd = bearing(g[k], g[k + 1]);
    }
    if (!planeMarker) {
      var el = document.createElement('div'); el.className = 'plane'; el.innerHTML = planeSvg;
      planeMarker = new maplibregl.Marker({ element: el, rotationAlignment: 'map' }).setLngLat([lon, lat]).addTo(map);
    }
    planeMarker.setLngLat([lon, lat]);
    if (hd != null) planeMarker.setRotation(hd);
  }

  /* A little plane flies the route when a (not live) flight is opened.
     The trip keeps its start time across redraws, so a resize or a data
     refresh doesn't restart it. Tap the plane to fly it again. */
  var fly = null, flyRaf = null;
  function reduceMotion() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function stopFly() { if (flyRaf) cancelAnimationFrame(flyRaf); flyRaf = null; }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function flyRoute(f, a, b) {
    if (!fly || fly.id !== f.id) {
      var mi = miles(a, b) || 0;
      fly = { id: f.id, start: performance.now() + 750, dur: Math.max(2600, Math.min(6000, 2200 + mi * 0.8)) };
    }
    var g = geodesic(a, b, 300), n = g.length - 1;
    var el = document.createElement('div'); el.className = 'plane flying'; el.innerHTML = planeSvg;
    el.title = 'Fly it again';
    el.addEventListener('click', function (e) { e.stopPropagation(); fly.start = performance.now(); stopFly(); flyRaf = requestAnimationFrame(step); });
    planeMarker = new maplibregl.Marker({ element: el, rotationAlignment: 'map' }).setLngLat(g[0]).setRotation(bearing(g[0], g[1])).addTo(map);
    function frame(t) {
      var x = ease(Math.max(0, Math.min(1, t))) * n, k = Math.min(n - 1, Math.floor(x)), r = x - k;
      var pos = [g[k][0] + (g[k + 1][0] - g[k][0]) * r, g[k][1] + (g[k + 1][1] - g[k][1]) * r];
      var done = g.slice(0, k + 1).concat([pos]);
      setSrc('focus', { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: done.length > 1 ? done : [g[0], g[0]] } }] });
      setSrc('focusRest', { type: 'FeatureCollection', features: t >= 1 ? [] : [{ type: 'Feature', geometry: { type: 'LineString', coordinates: [pos].concat(g.slice(k + 1)) } }] });
      planeMarker.setLngLat(pos).setRotation(bearing(g[k], g[k + 1]));
      el.classList.toggle('landed', t >= 1);
    }
    function step(now) {
      if (!planeMarker || !fly || fly.id !== f.id) return;
      var t = (now - fly.start) / fly.dur;
      frame(t);
      flyRaf = t < 1 ? requestAnimationFrame(step) : null;
    }
    flyRaf = requestAnimationFrame(step);
  }

  /* ------------------------------------------------------------ routing */
  function route() {
    var h = decodeURIComponent(location.hash.slice(1));
    if (h.indexOf('connect=') === 0) { connectFrom(h.slice(8)); history.replaceState(null, '', location.pathname); h = 'settings'; }
    if (h.indexOf('f=') === 0) { state.view = 'flight'; state.fid = h.slice(2); }
    else if (h.indexOf('countries') === 0) { state.view = 'countries'; state.cyear = h.split('=')[1] || 'all'; }
    else if (h.indexOf('q=') === 0) { state.view = 'list'; state.q = h.slice(2); }
    else if (h.indexOf('year') === 0) { state.view = 'year'; state.year = h === 'year=all' ? 'all' : Number(h.split('=')[1]) || state.year || new Date().getFullYear(); }
    else if (h.indexOf('mail=') === 0) { state.view = 'mail'; state.mailId = h.slice(5); }
    else if (h === 'list' || h === 'settings' || h === 'add') state.view = h;
    else state.view = 'home';
    if (/^(home|list|year|countries)$/.test(state.view)) state.from = '#' + h;   // where Back goes from a flight
    if (state.view !== 'flight' || state.openFor !== state.fid) { state.open = {}; state.openFor = state.view === 'flight' ? state.fid : null; }
    stopLive(); if (state.view !== 'flight') fly = null;
    render();
    $('#panel').scrollTop = 0;
  }
  /* ---- the bottom sheet on phones: drag the handle to see more map or more list */
  var sheet = { home: null, half: null };   // chosen top edge, as a share of the screen height; null = default
  function sheetLayout() { var c = $('#panel').className; return /\bhome\b/.test(c) ? 'home' : /\bhalf\b/.test(c) ? 'half' : 'full'; }
  function sheetSnaps(layout) {
    var h = window.innerHeight;
    return [Math.max(h * 0.12, 120), layout === 'home' ? h - Math.min(h * 0.64, 610) : h * (state.view === 'flight' ? 0.3 : 0.4), h - (layout === 'home' ? 170 : 96)];
  }
  function applySheet(p, layout) {
    var t = sheet[layout];
    if (window.innerWidth >= 900 || layout === 'full' || t == null) { p.style.top = ''; p.style.maxHeight = ''; return; }
    p.style.top = Math.round(t * window.innerHeight) + 'px'; p.style.maxHeight = 'none';
  }
  /* Home Screen app on iPhone: iOS can report a viewport shorter than the screen, which left a strip under the
     sheet. --gapB is that difference; the sheet and map reach down over it. */
  function screenFit() {
    /* Same fix as the games: iOS paints nothing below the short viewport unless the page itself is screen-tall. */
    var de = document.documentElement, ih = window.innerHeight, h = Math.max(ih, de.clientHeight);
    var standalone = navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
    de.classList.toggle('standalone', !!standalone);
    if (standalone && window.screen) {
      var sw = Math.min(screen.width, screen.height), sh = Math.max(screen.width, screen.height);
      var full = window.innerWidth > ih ? sw : sh;
      if (full > h && full - h <= 160) h = full;
    }
    de.style.setProperty('--appH', h + 'px');
    de.style.setProperty('--gapB', Math.max(0, h - ih) + 'px');
  }
  screenFit();
  window.addEventListener('resize', screenFit);
  function mapBottom() {
    var p = $('#panel'), layout = sheetLayout();
    var hidden = window.innerWidth >= 900 || layout !== 'home' ? 0 : Math.max(0, window.innerHeight - p.getBoundingClientRect().top);
    document.documentElement.style.setProperty('--map-bottom', hidden + 'px');
  }
  function bindSheet(p) {
    var z = $('.grab-zone', p);
    if (!z) return;
    var startY = 0, startTop = 0, moved = 0, dragging = false, lastY = 0, lastT = 0, vel = 0;
    function begin(y) { dragging = true; moved = 0; startY = lastY = y; lastT = Date.now(); vel = 0; startTop = p.getBoundingClientRect().top; p.classList.add('dragging'); }
    function move(y) {
      var dy = y - startY, h = window.innerHeight, now = Date.now();
      moved = Math.max(moved, Math.abs(dy));
      if (now > lastT) { vel = (y - lastY) / (now - lastT); lastY = y; lastT = now; }
      p.style.top = Math.max(h * 0.06, Math.min(h - 72, startTop + dy)) + 'px'; p.style.maxHeight = 'none';
    }
    function end() {
      if (!dragging) return;
      dragging = false; p.classList.remove('dragging');
      var layout = sheetLayout(), snaps = sheetSnaps(layout), h = window.innerHeight, top = p.getBoundingClientRect().top, pick;
      if (moved < 6) pick = top > snaps[1] + 20 ? snaps[1] : snaps[2];   // a tap on the handle: peek, or back to normal
      else if (Math.abs(vel) > 0.4) {   // a flick goes to the next stop in that direction
        var order = snaps.slice().sort(function (a, b) { return a - b; });
        pick = vel > 0 ? (order.filter(function (s) { return s > top + 4; })[0] || order[order.length - 1])
                       : (order.filter(function (s) { return s < top - 4; }).pop() || order[0]);
      } else pick = snaps.reduce(function (a, b) { return Math.abs(b - top) < Math.abs(a - top) ? b : a; });
      sheet[layout] = pick === snaps[1] ? null : pick / h;
      applySheet(p, layout);
      setTimeout(function () { mapBottom(); drawMap(); }, 220);
    }
    /* the handle: mouse and touch */
    z.addEventListener('pointerdown', function (e) {
      if (window.innerWidth >= 900) return;
      begin(e.clientY);
      try { z.setPointerCapture(e.pointerId); } catch (er) {}
      e.preventDefault();
    });
    z.addEventListener('pointermove', function (e) { if (dragging) move(e.clientY); });
    z.addEventListener('pointerup', end);
    z.addEventListener('pointercancel', end);
    /* the rest of the sheet, like a maps app: pull down when the list is at its top, push up until the sheet is
       fully open; otherwise the list scrolls as usual */
    var ty = 0, mode = '';
    p.addEventListener('touchstart', function (e) {
      if (window.innerWidth >= 900 || e.touches.length !== 1 || z.contains(e.target)) { mode = 'none'; return; }
      ty = e.touches[0].clientY; mode = '';
    }, { passive: true });
    p.addEventListener('touchmove', function (e) {
      if (mode === 'none' || window.innerWidth >= 900) return;
      var y = e.touches[0].clientY, dy = y - ty;
      if (!mode) {
        if (Math.abs(dy) < 6) return;
        var top = p.getBoundingClientRect().top, snaps = sheetSnaps(sheetLayout()), highest = Math.min.apply(null, snaps);
        mode = (dy > 0 && p.scrollTop <= 0) || (dy < 0 && top > highest + 2) ? 'drag' : 'none';
        if (mode === 'drag') begin(ty);
      }
      if (mode === 'drag') { e.preventDefault(); move(y); }
    }, { passive: false });
    p.addEventListener('touchend', function () { if (mode === 'drag') end(); mode = ''; });
    p.addEventListener('touchcancel', function () { if (mode === 'drag') end(); mode = ''; });
  }


  function currentFlight() { var id = state.fid, f = allFlights().filter(function (x) { return x.id === id; })[0]; if (f && state.airports) fixTimes(f); return f; }

  function render() {
    var v = state.view, p = $('#panel');
    var layout = v === 'home' ? 'home' : (v === 'flight' || v === 'year' || v === 'countries') ? 'half' : 'full';
    var tab = { home: 'home', list: 'past', year: 'stats', countries: 'stats' }[v] || '';
    p.className = 'panel ' + layout + (v === 'flight' ? ' flight' : '');
    document.body.className = 'v-' + layout + (tab ? ' tabbed' : '');
    $$('#tabs a').forEach(function (a) { if (a.getAttribute('data-tab') === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    applySheet(p, layout);
    $('#back').setAttribute('href', v === 'flight' ? (state.from || '#') : '#year' + (state.cyear && state.cyear !== 'all' ? '=' + state.cyear : '=all'));
    $('#back').hidden = v === 'year';
    var html = '';
    if (v === 'home') html = viewHome();
    else if (v === 'list') html = viewList();
    else if (v === 'flight') html = viewFlight();
    else if (v === 'year') html = viewYear();
    else if (v === 'countries') html = viewCountries();
    else if (v === 'settings') html = viewSettings();
    else if (v === 'add') html = viewAdd();
    else if (v === 'mail') html = viewMail();
    p.innerHTML = html;
    $('#who').innerHTML = v === 'home' ? whoPicker() : '';
    bindView();
    requestAnimationFrame(function () { mapBottom(); drawMap(); });
    if (v === 'flight') afterFlight();
    clearInterval(homeTimer); homeTimer = null;
    if (v === 'home' && $('#todayCount')) { loadArrivalWx(); homeTimer = setInterval(homeTick, 20000); }
  }

  /* Whose flights, when more than one person is shown. On every tab, since it changes the lists and the numbers. */
  function whoPicker() {
    var ppl = state.conn && !state.demo ? shownPeople().map(function (g) { return g.label; }) : [];
    if (ppl.length < 2) return '';
    if (state.who !== 'all' && ppl.indexOf(state.who) < 0) { state.who = 'all'; LS.set('who', 'all'); }
    var short = function (n) { var t = n.split(' '); return t[0] + ' ' + t.slice(-1)[0]; };
    return '<label class="whosel"><select data-who aria-label="Whose flights">' + [['all', 'Everyone']].concat(ppl.map(function (n) {
      return [n, ppl.filter(function (m) { return short(m) === short(n); }).length > 1 ? n : short(n)];
    })).map(function (o) { return '<option value="' + esc(o[0]) + '"' + (state.who === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>';
  }

  /* ------------------------------------------------------------ views */
  /* "Open email" shows the email inside the app, read by the helper (Gmail stays read-only).
     "Open in Gmail": Gmail on the web opens the exact message. The Gmail iPhone app has no link to a single
     message, so on iPhone/iPad the subject is copied and the app opens, ready to paste into its search. */
  var IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function mailWeb(id) { return id ? 'https://mail.google.com/mail/u/0/#all/' + encodeURIComponent(id) : 'https://mail.google.com/mail/u/0/'; }
  function mailAttrs(id) { return 'href="#mail=' + encodeURIComponent(id || '') + '"'; }
  function gmailAttrs(thread, subject) { return 'href="' + esc(mailWeb(thread)) + '" target="_blank" rel="noopener" data-gmail="1" data-subject="' + esc(subject || '') + '"'; }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-gmail]');
    if (!a || !IOS) return;
    var subject = a.getAttribute('data-subject');
    if (!subject) return;   // nothing to search for: let the web link open
    e.preventDefault();
    var go = function () { location.href = 'googlegmail://'; };
    var copied = navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(subject) : Promise.reject();
    copied.then(function () { toast('Subject copied. Paste it in Gmail\'s search.'); setTimeout(go, 900); },
      function () { window.open(a.href, '_blank'); });
  });

  /* the email text, fetched once per email from the helper */
  var mails = {};
  function loadMail(id) {
    if (!id || mails[id]) return;
    mails[id] = { loading: true };
    api('mail', { id: id }).then(function (j) { mails[id] = j; }).catch(function (e) {
      mails[id] = { error: /unknown action/.test(e.message) ? 'Reading emails here needs the newer helper. Paste the new Code.gs and deploy a new version (see "When the helper code changes" in the setup guide).' : e.message };
    }).then(function () { if (state.view === 'mail' || state.view === 'add') { var y = $('#panel').scrollTop; render(); $('#panel').scrollTop = y; } });
  }
  function mailBody(m) {
    if (!m || m.loading) return '<div class="small">Loading the email…</div>';
    if (m.error) return '<div class="small" role="alert">' + esc(m.error) + '</div>';
    var t = String(m.text || '').replace(/\n{3,}/g, '\n\n').trim();
    return '<div class="mailtext">' + esc(t) + '</div>';
  }
  function viewMail() {
    var id = state.mailId, m = mails[id];
    if (!m) loadMail(id), m = mails[id];
    var rv = ((state.data && state.data.review) || []).filter(function (r) { return r.id === id; })[0];
    var fl = allFlights().filter(function (f) { return f.source && f.source.msgId === id; })[0];
    var back = rv ? '#settings' : fl ? '#f=' + encodeURIComponent(fl.id) : '#';
    var h = '<div class="stack"><div class="head"><a class="round" href="' + back + '" aria-label="Back"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4l-6 6 6 6"/></svg></a><h2 style="flex:1;min-width:0">Email</h2></div>';
    h += '<div class="card stack"><div style="font-weight:600">' + esc((m && m.subject) || (rv && rv.subject) || '') + '</div>';
    if (m && m.from) h += '<div class="small">' + esc(m.from) + (m.date ? ' · ' + esc(fmt(m.date, undefined, { month: 'short', day: 'numeric', year: 'numeric' })) : '') + '</div>';
    h += '<div class="btns">' + (rv ? '<button class="btn solid" data-fix="' + esc(rv.id) + '">Add this flight</button>' : '') +
      '<a class="btn" ' + gmailAttrs((m && m.thread) || (rv && rv.thread) || id, (m && m.subject) || (rv && rv.subject)) + '>Open in Gmail</a></div></div>';
    return h + '<div class="card">' + mailBody(m) + '</div></div>';
  }

  var IC = {
    back: '<path d="M13.5 5l-6 6 6 6"/>', chev: '<path d="M8.500 5l6 6-6 6"/>', clock: '<circle cx="11" cy="11" r="8"/><path d="M11 6.500V11l3 2"/>',
    share: '<path d="M11 14V3.500M7 7l4-3.800L15 7M5 11v6.500h12V11"/>', note: '<path d="M4 18l1-4L14.500 4.500l3 3L8 17z"/>', mail: '<rect x="3" y="5" width="16" height="12" rx="2"/><path d="M3.500 6l7.500 6 7.500-6"/>',
    link: '<path d="M5 6v4a4 4 0 0 0 4 4h8M13.500 10.500L17 14l-3.500 3.500"/>', sun: '<circle cx="11" cy="11" r="3.800"/><path d="M11 3v1.500M11 17.500V19M3 11h1.500M17.500 11H19M5.300 5.300l1 1M15.700 15.700l1 1M5.300 16.700l1-1M15.700 6.300l1-1"/>',
    info: '<circle cx="11" cy="11" r="8"/><path d="M11 10.500v4M11 7.500v.2"/>'
  };
  IC.plane = '<path d="M2.500 13.200l2.200-.5 2 1.600 4-1.200-5-6.600 2-.5 6.600 5 3.600-1c1.300-.4 2.400 0 2.600.8.2.8-.7 1.500-1.900 1.800L5.500 16.200z"/>';
  function icon(n) { return '<svg class="ic" viewBox="0 0 22 22" aria-hidden="true">' + IC[n] + '</svg>'; }
  /* One line of a flight's details: icon, what it is, a quieter second line. A link, or opens to show more. */
  function detailLine(ic, t, sub, opt) {
    opt = opt || {};
    var body = icon(ic) + '<span class="lt"><b>' + esc(t) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</span>';
    var cls = 'line' + (opt.level === 'risk' ? ' risk' : opt.level === 'tight' ? ' tight' : '');
    if (opt.href) return '<a class="' + cls + '" href="' + esc(opt.href) + '">' + body + icon('chev') + '</a>';
    if (opt.more) return '<details class="' + cls + '-d"><summary class="' + cls + '">' + body + icon('chev') + '</summary><div class="more">' + opt.more + '</div></details>';
    return '<div class="' + cls + '"' + (opt.id ? ' id="' + opt.id + '" hidden' : '') + (opt.data ? ' data-id="' + esc(opt.data) + '"' : '') + '>' + body + '</div>';
  }

  var ICON_MAIL = '<svg viewBox="0 0 22 22" aria-hidden="true"><rect x="2" y="5" width="18" height="13" rx="2"/><path d="M2.5 6l8.5 6 8.5-6"/></svg>';

  function sortUp(list) { return list.slice().sort(function (a, b) { return depT(a) - depT(b); }); }
  function sortDown(list) { return list.slice().sort(function (a, b) { return depT(b) - depT(a); }); }

  function sampleBanner() {
    if (state.conn && !state.demo) return '';
    return '<div class="card stack" style="gap:10px"><div><b>Connect your Gmail helper</b></div>' +
      '<div class="sub">Paste the link that showLink gave you. Your flights load from your Google account. A Home Screen app keeps its own storage, so paste it there too.</div>' +
      '<label class="f">Connect link<input type="text" inputmode="url" autocapitalize="off" spellcheck="false" id="connIn" placeholder="https://luiserodz93.github.io/funsies/flights/#connect=…" autocomplete="off"></label>' +
      '<button class="btn solid" data-act="connect">Connect</button><div class="small" id="connMsg" role="alert"></div></div>';
  }

  /* The helper on the phone's link is older than this app expects (it can't update itself: Google blocks that for scripts). */
  function helperStale(st) {
    var upd = st.update || {};
    if (helperCatchingUp(st)) return false;
    return !!(st.version && st.version < HELPER_VERSION) || ((upd.state === 'error' || upd.state === 'needs-paste') && !!upd.error && !(st.version >= HELPER_VERSION));
  }
  /* A helper from version 15 on picks up new code by itself (within the hour); nothing to paste unless it reports a problem. */
  function helperCatchingUp(st) {
    var upd = st.update || {};
    return st.version >= 15 && st.version < HELPER_VERSION && upd.state !== 'error' && upd.state !== 'needs-paste';
  }
  function viewHome() {
    var all = flights().filter(function (f) { return !isCancelled(f); });
    var up = sortUp(all.filter(isUpcoming)), live = all.filter(isLive)[0];
    var h = '';
    var rev = state.conn && !state.demo && reviewList().length;
    var st0 = (state.data && state.data.settings) || {};
    var upd = st0.update || {};
    /* Everything the helper wants to tell you, in one card instead of a stack of them. */
    var notes = [], act = false, live0 = state.conn && !state.demo;
    if (live0 && helperCatchingUp(st0)) notes.push('<b>Helper updating to version ' + HELPER_VERSION + '.</b> It picks up the new code by itself, usually within the hour.');
    if (live0 && helperStale(st0)) {
      notes.push('<b>Helper update ready' + (st0.version ? ' (version ' + st0.version + ' to ' + HELPER_VERSION + ')' : '') + '.</b> ' + (upd.error ? esc(upd.error) + ' ' : 'It can\'t install itself, so paste the new Code.gs once. ') + 'Tap for the steps.'); act = true;
    }
    if (live0 && st0.version >= 7 && !(st0.prefs && st0.prefs.show) && people().length > 1) { notes.push('<b>Choose whose flights to show.</b> Showing ' + esc(shownPeople().map(function (g) { return g.label; }).join(', ')) + ' for now.'); act = true; }
    if (rev) { notes.push('<b>' + rev + ' email' + (rev > 1 ? 's need' : ' needs') + ' a look.</b>' + (notes.length ? '' : ' The helper couldn\'t read a flight fully.')); act = true; }
    if (live0 && st0.importing) notes.push('<b>Reading your older emails.</b>' + (notes.length ? '' : ' Flights from past years appear here as it goes.'));
    if (notes.length) h += '<a class="banner notes' + (act ? '' : ' info') + '" href="#settings">' + ICON_MAIL + '<div>' + notes.map(function (n) { return '<div>' + n + '</div>'; }).join('') + '</div></a>';
    var fresh = sortDown(all.filter(function (f) { return f.source && f.source.type === 'gmail' && f.added && Date.now() - ms(f.added) < 3 * DAY && isUpcoming(f); }))[0];
    if (fresh && (!up[0] || fresh.id !== up[0].id)) h += '<a class="banner" href="#f=' + esc(fresh.id) + '">' + ICON_MAIL + '<div><b>Added from Gmail:</b> ' + esc(fresh.number) + ', ' + esc(cityName(fresh.from)) + ' to ' + esc(cityName(fresh.to)) + ', ' + esc(dayLabel(fresh)) + '</div></a>';
    var f = live || up[0], top = '<div class="grab-zone" title="Drag to resize"><div class="grab"></div></div><div class="stack">' + sampleBanner();
    if ((!state.conn || state.demo) && !all.length) return top + h + '</div>';
    if (f) {
      var near = live || depT(f) - Date.now() < 24 * HOUR;
      top += '<a class="tk-a" href="#f=' + esc(f.id) + '">' + ticket(f, true) + '</a>';
      var can = !live && inboundDep(f), nx = connNext(f), ci = nx && connInfo(f, nx), lines = '';
      if (can) lines += detailLine('plane', 'Your plane is running late', 'You may leave about ' + hm(new Date(can).toISOString(), f.from) + ' (our estimate)', { href: '#f=' + encodeURIComponent(f.id), level: 'tight' });
      if (nx && ci.level !== 'ok') lines += connStrip(f, nx);
      if (near) lines += detailLine('sun', '', '', { id: 'todayWx', data: f.id });
      if (lines) top += '<div class="card lines"' + (near && !can && !(nx && ci.level !== 'ok') ? ' id="wxCard" hidden' : '') + '>' + lines + '</div>';
    } else top += '<div class="card empty">No upcoming flights yet. When a booking email lands in Gmail, the flight shows up here.</div>';
    /* Everything after the ticket, in order; a cancelled flight stays listed until its day has passed. */
    var rest = sortUp(flights().filter(function (x) { return x !== f && (isUpcoming(x) || (isCancelled(x) && depT(x) > Date.now())); }));
    return top + h + (rest.length ? '<div class="rows">' + upRows(f ? [f].concat(rest) : rest, f ? 1 : 0) + '</div>' : '') + '</div>';
  }
  /* Tickets in order, with the time between two connecting flights. */
  function upRows(list, from) {
    return list.map(function (f, i) {
      var n = connNext(f), c = n && list[i + 1] === n && connInfo(f, n);
      return (i < from ? '' : rowHtml(f)) + (c ? '<div class="lay ' + c.level + '">' + esc(c.min > 0 ? layText(c.min) + ' in ' + cityName(n.from) + (c.level === 'ok' ? '' : c.level === 'tight' ? ' · tight' : ' · you may miss it') : 'Connection no longer works') + '</div>' : '');
    }).join('');
  }

  /* Travel day: from 24 hours before departure until landing, the home screen shows everything for this flight. */
  function sameLocalDay(a, b, tz) { var o = { year: 'numeric', month: 'numeric', day: 'numeric' }; return fmt(new Date(a).toISOString(), tz, o) === fmt(new Date(b).toISOString(), tz, o); }
  function countText(f, live) {
    var now = Date.now();
    if (live) return { lead: 'Lands in ', t: arrT(f) };
    return { lead: depT(f) > now ? 'Departs in ' : 'Departing', t: depT(f) };
  }
  /* How the flight is doing, in a word or two. */
  function flightState(f) {
    if (isCancelled(f)) return ['Cancelled', 'bad'];
    if (isLive(f)) return ['In the air', 'good'];
    if (isFlown(f)) return ['Flown', ''];
    var late = minsLate(f.dep.sched, f.dep.rev);
    if (late >= 5) return ['Delayed ' + layText(late), 'late'];
    if (depT(f) - Date.now() < DAY && (f.dep.rev || /scheduled|expected|boarding|check/i.test(f.status || ''))) return ['On time', 'good'];
    return ['', ''];
  }
  /* The boarding pass: route, times, gate, seat and code, with what matters next on the strip at the bottom. */
  function ticket(f, home) {
    var now = Date.now(), live = isLive(f), flown = isFlown(f), off = isCancelled(f), fs = flightState(f);
    var dep = f.dep.act || f.dep.rev || f.dep.sched, arr = f.arr.act || f.arr.rev || f.arr.sched;
    var when = flown || off ? dayLabel(f) + ', ' + yearOf(f) : sameLocalDay(now, depT(f), tzOf(f.from)) ? 'Today' : sameLocalDay(now + DAY, depT(f), tzOf(f.from)) ? 'Tomorrow' : dayLabel(f);
    var nights = Math.round((Date.parse(fmt(new Date(arrT(f)).toISOString(), tzOf(f.to), { year: 'numeric', month: 'numeric', day: 'numeric' })) - Date.parse(fmt(new Date(depT(f)).toISOString(), tzOf(f.from), { year: 'numeric', month: 'numeric', day: 'numeric' }))) / DAY);
    var was = function (e, code) { var m = minsLate(e.sched, e.act || e.rev); return m != null && Math.abs(m) >= 5 ? '<s>' + esc(hm(e.sched, code)) + '</s>' : ''; };
    var place = function (e, gate) { return [e.terminal ? 'Terminal ' + e.terminal : '', gate && e.gate ? 'Gate ' + e.gate : ''].filter(Boolean).join(' · '); };
    var pa = place(f.dep, live), pb = place(f.arr, !live), col = function (k, v) { return '<div><div class="k">' + esc(k) + '</div><div class="v">' + esc(v || '—') + '</div></div>'; };
    var h = '<div class="tk"><div class="tk-top"><div class="tl"><span class="k">' + esc([[airlineName(f), f.number].filter(Boolean).join(' '), when].join(' · ')) + '</span>' + (fs[0] ? '<span class="st ' + fs[1] + '">' + esc(fs[0]) + '</span>' : '') + '</div>' +
      '<div class="codes"><span>' + esc(f.from) + '</span><div class="fly' + (live ? ' live' : '') + '"><i' + (live ? ' id="' + (home ? 'todayBar' : 'prog') + '"' : '') + ' style="width:' + (live ? Math.round(progress(f) * 100) : 50) + '%">' + planeSide + '</i></div><span>' + esc(f.to) + '</span></div>' +
      '<div class="ends k"><span>' + esc(cityName(f.from)) + '</span><span class="nw">' + esc(dur(arrT(f) - depT(f)).replace(/ 00m$/, '')) + '</span><span>' + esc(cityName(f.to)) + '</span></div>' +
      '<div class="ends t"><span>' + esc(hm(dep, f.from)) + was(f.dep, f.from) + '</span><span>' + was(f.arr, f.to) + esc(hm(arr, f.to)) + (nights ? '<sup>' + (nights > 0 ? '+' : '−') + Math.abs(nights) + '</sup>' : '') + '</span></div>' +
      (pa || pb ? '<div class="ends k"><span>' + esc(pa) + '</span><span>' + esc(pb) + '</span></div>' : '') + '</div><div class="perf"></div>' +
      '<div class="cols">' + (live && f.arr.belt ? col('Bag belt', f.arr.belt) : live ? col('Arrival gate', f.arr.gate) : col('Gate', f.dep.gate)) + col('Seat', f.seat) + col('Confirmation', f.conf) + '</div>';
    var a = '', b = '', cls = '';
    if (off) { a = 'This flight was cancelled'; cls = ' off'; }
    else if (flown) {
      var m = f.arr.act ? minsLate(f.arr.sched, f.arr.act) : null;
      a = flightMiles(f).toLocaleString() + ' miles'; b = m == null ? '' : m >= 5 ? 'Landed ' + layText(m) + ' late' : m <= -5 ? 'Landed ' + layText(-m) + ' early' : 'Landed on time';
    } else {
      var c = countText(f, live), left = c.t - now, lv = !live && leaveAt(f), soon = lv && lv.t - now < 36 * HOUR && ms(dep) > now;
      var count = left < DAY ? '<span' + (home ? ' id="todayCount" data-t="' + c.t + '" data-lead="' + esc(c.lead) + '"' : '') + '>' + esc(c.lead + (left > 0 ? dur(left) : '')) + '</span>' : '';
      if (live) { a = count; b = flightMiles(f) ? flightMiles(f).toLocaleString() + ' miles' : ''; }
      else if (soon) { a = now >= lv.t ? 'Time to leave' : 'Leave by ' + esc((lv.t - now > DAY || !sameLocalDay(now, lv.t, tzOf(f.from)) ? fmt(new Date(lv.t).toISOString(), tzOf(f.from), { weekday: 'short' }) + ' ' : '') + hm(new Date(lv.t).toISOString(), f.from)); b = count || esc(cap(inDays(depT(f)))); }
      else { a = count || esc(cap(inDays(depT(f)))); b = flightMiles(f) ? flightMiles(f).toLocaleString() + ' miles' : ''; }
    }
    return h + '<div class="strip' + cls + '">' + (off || flown ? '' : icon('clock')) + '<span>' + a + '</span><span>' + b + '</span></div></div>';
  }
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  var planeSide = '<svg viewBox="-14 -14 28 28" aria-hidden="true"><path transform="rotate(90)" d="M0,-11 L2.2,-4 L11,1.5 L11,4 L2.2,2 L1.6,8 L4.5,10.5 L4.5,12 L0,11 L-4.5,12 L-4.5,10.5 L-1.6,8 L-2.2,2 L-11,4 L-11,1.5 L-2.2,-4 Z"/></svg>';
  /* The weather forecast at the destination for the hour you land (Open-Meteo, no key), kept for 2 hours. */
  function loadArrivalWx() {
    var el = $('#todayWx'); if (!el) return;
    var f = allFlights().filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; if (!f) return;
    var key = 'wxa.' + f.id, hit = LS.get(key, null);
    var show = function (w) { el.hidden = false; $('.lt', el).innerHTML = '<b>' + w.t + '°F and ' + (WX[w.c] || 'cloudy') + '</b><span>' + esc(cityName(f.to)) + ' when you land</span>'; var wc = $('#wxCard'); if (wc) wc.hidden = false; };
    if (hit && Date.now() - hit.at < 2 * HOUR) return show(hit);
    var a = AP(f.to); if (!a) return;
    var t = arrT(f), day = new Date(t).toISOString().slice(0, 10);
    fetch('https://api.open-meteo.com/v1/forecast?latitude=' + a.lat + '&longitude=' + a.lon + '&hourly=temperature_2m,weather_code&temperature_unit=fahrenheit&timezone=GMT&start_date=' + day + '&end_date=' + day)
      .then(function (r) { return r.json(); }).then(function (j) {
        var hr = new Date(t).getUTCHours(), temp = j.hourly && j.hourly.temperature_2m && j.hourly.temperature_2m[hr];
        if (temp == null) return;
        var w = { t: Math.round(temp), c: j.hourly.weather_code[hr], at: Date.now() };
        LS.set(key, w); if ($('#todayWx') === el) show(w);
      }).catch(function () {});
  }
  /* Keeps the countdown current; a quiet refresh from the helper every 5 minutes picks up gates and delays. */
  var homeTimer = null, homeSyncAt = 0;
  function homeTick() {
    var el = $('#todayCount');
    if (!el || state.view !== 'home' || document.hidden) return;
    var t = Number(el.getAttribute('data-t')), left = t - Date.now();
    if (left <= 0) { render(); return; }
    el.firstChild.textContent = el.getAttribute('data-lead') + dur(left);
    var f = allFlights().filter(function (x) { return x.id === ($('#todayWx') || el).getAttribute('data-id'); })[0];
    var bar = $('#todayBar'); if (bar && f) bar.style.width = Math.round(progress(f) * 100) + '%';
    if (state.conn && !state.demo && Date.now() - homeSyncAt > 5 * 60e3 && Date.now() - ((state.data && state.data.at) || 0) > 5 * 60e3) { homeSyncAt = Date.now(); sync(true); }
  }

  function tile(k, v, raw, n, cls) {
    return '<div class="tile' + (cls ? ' ' + cls : '') + '"><div class="k">' + esc(k) + '</div><div class="v">' + (raw ? v : esc(v)) + '</div>' + (n ? '<div class="n">' + esc(n) + '</div>' : '') + '</div>';
  }

  function rowHtml(f, withYear) {
    var md = monDay(f), past = isFlown(f), cancel = isCancelled(f), late = past ? 0 : minsLate(f.dep.sched, f.dep.rev);
    var isNew = f.source && f.source.type === 'gmail' && f.added && Date.now() - ms(f.added) < 3 * DAY && !past;
    var stars = past && f.notes && f.notes.rating ? '<span class="amber"> ' + '★'.repeat(f.notes.rating) + '</span>' : '';
    var end = cancel ? '<span class="pill bad">Cancelled</span>' : past ? esc(flightMiles(f).toLocaleString() + ' mi') : '<b>' + esc(hm(f.dep.rev || f.dep.sched, f.from)) + '</b>' + (late >= 5 ? '<div class="late">' + esc(layText(late)) + ' late</div>' : f.seat ? '<div>Seat ' + esc(f.seat) + '</div>' : '');
    return '<a class="row" href="#f=' + esc(f.id) + '"><div class="when">' + esc(md.m.charAt(0) + md.m.slice(1).toLowerCase()) + '<b>' + esc(md.d) + '</b></div>' +
      '<div class="mid"><div class="r"><b>' + esc(cityName(f.from)) + ' to ' + esc(cityName(f.to)) + '</b>' + (isNew ? '<span class="badge">New</span>' : '') + (isLive(f) ? '<span class="pill live">In the air</span>' : '') + '</div>' +
      '<div class="s">' + esc([withYear === true ? yearOf(f) : '', [airlineName(f), f.number].filter(Boolean).join(' ')].filter(Boolean).join(' · ')) + stars + '</div></div><div class="end">' + end + '</div></a>';
  }

  /* ---------------------------------------------------------- countries you've flown to */
  /* One small file per country (Natural Earth 1:50m), fetched only for countries you've been to. Only the parts of a
     country that hold one of your airports are shaded: flying to Paris lights up mainland France, not Corsica or
     French Guiana. */
  var countryParts = {};
  function loadCountry(cc) {
    if (!countryParts[cc]) countryParts[cc] = fetch('countries/' + cc + '.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function () { delete countryParts[cc]; return []; });
    return countryParts[cc];
  }
  function inRing(pt, ring) {
    var x = pt[0], y = pt[1], inside = false;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  function ringDist(pt, ring) {
    var best = Infinity;
    for (var i = 0; i < ring.length; i++) best = Math.min(best, Math.max(Math.abs(ring[i][0] - pt[0]), Math.abs(ring[i][1] - pt[1])));
    return best;
  }
  function visitedShapes(cs) {
    var codes = Object.keys(cs);
    return Promise.all(codes.map(loadCountry)).then(function (all) {
      var feats = [];
      codes.forEach(function (cc, k) {
        var parts = all[k] || [], pts = cs[cc].pts;
        var pick = parts.filter(function (poly) { return pts.some(function (p) { return inRing(p, poly[0]); }); });
        /* an airport on a small island can sit just off the simplified coastline */
        pts.forEach(function (p) {
          if (pick.some(function (poly) { return inRing(p, poly[0]); })) return;
          var near = null, d = 0.35;
          parts.forEach(function (poly) { var x = ringDist(p, poly[0]); if (x < d) { d = x; near = poly; } });
          if (near && pick.indexOf(near) < 0) pick.push(near);
        });
        if (pick.length) feats.push({ type: 'Feature', properties: { c: cc }, geometry: { type: 'MultiPolygon', coordinates: pick } });
      });
      return { type: 'FeatureCollection', features: feats };
    });
  }
  var regionNames = null;
  try { regionNames = new Intl.DisplayNames(['en'], { type: 'region' }); } catch (e) {}
  function countryName(cc) { try { return (regionNames && regionNames.of(cc)) || cc; } catch (e) { return cc; } }
  function flag(cc) { return /^[A-Z]{2}$/.test(cc || '') ? String.fromCodePoint(0x1F1E6 + cc.charCodeAt(0) - 65, 0x1F1E6 + cc.charCodeAt(1) - 65) : ''; }
  function countryFlights(y) { return flights().filter(function (f) { return isFlown(f) && (y === 'all' || yearOf(f) === Number(y)); }); }
  /* Per country: how many flights touched it, and the first and last time. */
  function countryStats(list) {
    var out = {};
    list.forEach(function (f) {
      var seen = {};
      [f.from, f.to].forEach(function (c) {
        var a = AP(c); if (!a || !a.country) return;
        var o = out[a.country] || (out[a.country] = { n: 0, first: Infinity, last: 0, cities: {}, pts: [] });
        o.pts.push([a.lon, a.lat]); o.cities[a.city] = 1;
        if (seen[a.country]) return; seen[a.country] = 1;
        o.n++; o.first = Math.min(o.first, depT(f)); o.last = Math.max(o.last, depT(f)); o.cities[a.city] = 1;
      });
    });
    return out;
  }
  function viewCountries() {
    var yrs = {}; flights().filter(isFlown).forEach(function (f) { yrs[yearOf(f)] = 1; });
    var years = Object.keys(yrs).map(Number).sort(function (a, b) { return b - a; });
    var y = state.cyear === 'all' || yrs[state.cyear] ? state.cyear : 'all';
    var cs = countryStats(countryFlights(y)), codes = Object.keys(cs).sort(function (a, b) { return cs[b].n - cs[a].n || countryName(a).localeCompare(countryName(b)); });
    var h = '<div class="grab-zone" title="Drag to resize"><div class="grab"></div></div><div class="stack"><div class="tk stats"><div class="head"><h2>Countries</h2>' + whoPicker() + '</div>';
    h += yearTabs('#countries=', y, years);
    if (!codes.length) return h + '<div class="k" style="margin-top:14px">No flown flights ' + (y === 'all' ? 'yet' : 'in ' + esc(y)) + '.</div></div></div>';
    var cities = 0; codes.forEach(function (c) { cities += Object.keys(cs[c].cities).length; });
    h += '<div class="k" style="margin-top:14px">' + codes.length + (codes.length === 1 ? ' country' : ' countries') + ', ' + cities + (cities === 1 ? ' city' : ' cities') + '. That\'s ' + Math.round(codes.length / 195 * 100) + '% of the world\'s countries.</div></div>';
    var md = function (t) { return new Date(t).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }); };
    h += '<div class="rows">' + codes.map(function (c) {
      var o = cs[c], cn = countryName(c), cl = Object.keys(o.cities);
      return '<a class="row" href="#q=' + encodeURIComponent(cn) + '"><div class="when flag" aria-hidden="true">' + flag(c) + '</div>' +
        '<div class="mid"><div class="r"><b>' + esc(cn) + '</b></div><div class="s">' + esc(cl.slice(0, 3).join(', ') + (cl.length > 3 ? ' +' + (cl.length - 3) : '')) + '</div></div>' +
        '<div class="end">' + o.n + ' flight' + (o.n === 1 ? '' : 's') + '<div class="small" style="font-weight:400">' + esc(o.n > 1 && md(o.first) !== md(o.last) ? md(o.first) + ' – ' + md(o.last) : md(o.last)) + '</div></div></a>';
    }).join('') + '</div>';
    return h + '</div>';
  }

  /* ---------------------------------------------------------- search */
  function fold(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function hayOf(f) {
    var a = AP(f.from) || {}, b = AP(f.to) || {}, n = f.notes || {};
    var d = f.dep && f.dep.sched || f.date + 'T12:00:00Z', tz = tzOf(f.from);
    return ' ' + fold([f.from, f.to, a.city, b.city, a.name, b.name, a.country && countryName(a.country), b.country && countryName(b.country),
      airlineName(f), airlineCode(f), f.number, String(f.number || '').replace(/\s+/g, ''), yearOf(f), fmt(d, tz, { month: 'long' }), f.conf, f.seat && 'seat ' + f.seat,
      isCancelled(f) ? 'cancelled' : '', (n.tags || []).join(' '), n.text].filter(Boolean).join(' ')).replace(/[^a-z0-9]+/g, ' ') + ' ';
  }
  function searchFlights(q) {
    var toks = fold(q).split(/[^a-z0-9]+/).filter(Boolean);
    if (!toks.length) return null;
    return flights().filter(function (f) {
      var hay = hayOf(f);
      return toks.every(function (t) { return t.length <= 2 ? hay.indexOf(' ' + t + ' ') >= 0 : hay.indexOf(t) >= 0; });
    });
  }

  function yearStats(y) {
    var list = flights().filter(function (f) { return inYear(f, y); });
    var mi = 0, aps = {}, ctry = {}, airl = {}, mins = 0;
    list.forEach(function (f) {
      mi += flightMiles(f); aps[f.from] = 1; aps[f.to] = 1;
      [f.from, f.to].forEach(function (c) { var a = AP(c); if (a) ctry[a.country] = 1; });
      var al = airlineName(f) || f.number.split(' ')[0]; airl[al] = (airl[al] || 0) + 1;
      mins += (arrT(f) - depT(f)) / 60000;
    });
    return { list: list, miles: mi, airports: Object.keys(aps).length, countries: Object.keys(ctry).length, airlines: airl, hours: Math.round(mins / 60) };
  }

  /* ---------------------------------------------------------- year card (share image) */
  /* A 1080×1350 picture of one year: the routes on a map, the numbers and the places. Drawn on a canvas, so it
     works offline and nothing leaves the phone until it is shared. */
  var landGeo = null;
  function loadLand() {
    if (landGeo) return Promise.resolve(landGeo);
    return fetch('land.json').then(function (r) { return r.json(); }).then(function (j) { landGeo = j; return j; }).catch(function () { return null; });
  }
  function yearFacts(y) {
    var s = yearStats(y), list = s.list;
    var routes = {}, places = {}, ctry = {};
    list.forEach(function (f) {
      var k = [f.from, f.to].sort().join(' – '); routes[k] = (routes[k] || 0) + 1;
      places[cityName(f.to)] = (places[cityName(f.to)] || 0) + 1;
      [f.from, f.to].forEach(function (c) { var a = AP(c); if (a && a.country) ctry[a.country] = 1; });
    });
    var byMi = list.slice().sort(function (a, b) { return flightMiles(b) - flightMiles(a); });
    var topR = Object.keys(routes).sort(function (a, b) { return routes[b] - routes[a]; })[0];
    var topAl = Object.keys(s.airlines).sort(function (a, b) { return s.airlines[b] - s.airlines[a]; })[0];
    var placeList = Object.keys(places).sort(function (a, b) { return places[b] - places[a] || a.localeCompare(b); });
    return { s: s, longest: byMi[0], topRoute: topR, topRouteN: routes[topR], topAirline: topAl, topAirlineN: s.airlines[topAl], places: placeList, countries: Object.keys(ctry) };
  }
  /* The dark map on the share pictures (year and flight): land, the routes and airport codes, faded into the page. */
  var CARD = { NAVY: '#10223A', INK2: '#0B1A2E', LAND: '#1E3756', AMBER: '#F08C00', MUTE: '#9FB0C4', WHITE: '#FFFFFF', font: 'Inter, -apple-system, system-ui, sans-serif', mono: 'Inter, -apple-system, system-ui, sans-serif' };
  function cardMap(g, land, list, my, mh) {
    var W = 1080, mx = 0, mw = W, NAVY = CARD.NAVY, INK2 = CARD.INK2, LAND = CARD.LAND, AMBER = CARD.AMBER, WHITE = CARD.WHITE, mono = CARD.mono;
    var arcs = [], pts = [];
    list.forEach(function (f) { var a = AP(f.from), b = AP(f.to); if (!a || !b) return; var gc = geodesic(a, b, 64); arcs.push(gc); pts = pts.concat(gc); });
    var merc = function (lat) { lat = Math.max(-80, Math.min(80, lat)); return Math.log(Math.tan(Math.PI / 4 + lat * R / 2)) / R; };
    var lons = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return merc(p[1]); });
    var x0 = Math.min.apply(null, lons), x1 = Math.max.apply(null, lons), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, sw = Math.max(x1 - x0, 24) * 1.35, sh = Math.max(y1 - y0, 14) * 1.45;
    if (sw / sh < mw / mh) sw = sh * mw / mh; else sh = sw * mh / mw;
    var k = mw / sw;
    var px = function (lon) { return mx + mw / 2 + (lon - cx) * k; }, py = function (lat) { return my + mh / 2 - (merc(lat) - cy) * k; };
    g.save(); g.beginPath(); g.rect(mx, my, mw, mh); g.clip();
    g.fillStyle = INK2; g.fillRect(mx, my, mw, mh);
    if (land && land.geometry) {
      g.fillStyle = LAND;
      var polys = land.geometry.type === 'Polygon' ? [land.geometry.coordinates] : land.geometry.coordinates;
      [-360, 0, 360].forEach(function (off) {
        g.beginPath();
        polys.forEach(function (poly) { poly.forEach(function (ring) { ring.forEach(function (p, i) { var X = px(p[0] + off), Y = py(p[1]); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.closePath(); }); });
        g.fill('evenodd');
      });
    }
    g.lineCap = 'round'; g.strokeStyle = AMBER; g.lineWidth = 4; g.globalAlpha = 0.9;
    arcs.forEach(function (gc) { g.beginPath(); gc.forEach(function (p, i) { var X = px(p[0]), Y = py(p[1]); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.stroke(); });
    g.globalAlpha = 1;
    var codes = {}; list.forEach(function (f) { codes[f.from] = (codes[f.from] || 0) + 1; codes[f.to] = (codes[f.to] || 0) + 1; });
    var order = Object.keys(codes).sort(function (a, b) { return codes[b] - codes[a]; });
    var spots = order.map(function (code) {
      var a = AP(code); if (!a) return null;
      var lon = a.lon; while (lon - cx > 180) lon -= 360; while (lon - cx < -180) lon += 360;
      return { code: code, X: px(lon), Y: py(a.lat) };
    }).filter(Boolean);
    spots.forEach(function (p) {
      g.fillStyle = WHITE; g.beginPath(); g.arc(p.X, p.Y, 8, 0, 7); g.fill();
      g.fillStyle = AMBER; g.beginPath(); g.arc(p.X, p.Y, 4.5, 0, 7); g.fill();
    });
    /* labels: busiest airports first, each placed where it doesn't cover another label or a dot */
    g.font = '700 26px ' + mono;
    var boxes = spots.map(function (p) { return [p.X - 9, p.Y - 9, 18, 18]; }), hit = function (b) {
      return b[0] < mx + 4 || b[1] < my + 4 || b[0] + b[2] > mx + mw - 4 || b[1] + b[3] > my + mh - 4 ||
        boxes.some(function (o) { return b[0] < o[0] + o[2] && o[0] < b[0] + b[2] && b[1] < o[1] + o[3] && o[1] < b[1] + b[3]; });
    };
    spots.slice(0, 12).forEach(function (p) {
      var tw = g.measureText(p.code).width, th = 24;
      var tries = [[12, -30], [12, 6], [-12 - tw, -30], [-12 - tw, 6], [-tw / 2, -44], [-tw / 2, 14]];
      for (var i = 0; i < tries.length; i++) {
        var b = [p.X + tries[i][0], p.Y + tries[i][1], tw, th];
        if (!hit(b)) { boxes.push(b); g.fillStyle = WHITE; g.fillText(p.code, b[0], b[1] + 21); break; }
      }
    });
    g.restore();
    /* fade the map into the page */
    var gr = g.createLinearGradient(0, my + mh - 120, 0, my + mh); gr.addColorStop(0, 'rgba(16,34,58,0)'); gr.addColorStop(1, NAVY);
    g.fillStyle = gr; g.fillRect(0, my + mh - 120, W, 120);
    var gt = g.createLinearGradient(0, my, 0, my + 110); gt.addColorStop(0, NAVY); gt.addColorStop(1, 'rgba(16,34,58,0)');
    g.fillStyle = gt; g.fillRect(0, my, W, 110);
  }
  function drawYearCard(y) {
    return Promise.all([loadLand(), document.fonts && document.fonts.ready ? document.fonts.ready.catch(function () {}) : null]).then(function (res) {
      var land = res[0], F = yearFacts(y), s = F.s;
      var W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
      var g = c.getContext('2d'), font = CARD.font, NAVY = CARD.NAVY, AMBER = CARD.AMBER, MUTE = CARD.MUTE, WHITE = CARD.WHITE;
      g.fillStyle = NAVY; g.fillRect(0, 0, W, H);
      var my = 120, mh = 560;
      cardMap(g, land, s.list, my, mh);
      /* title */
      g.fillStyle = AMBER; g.font = '700 30px ' + font; g.fillText(y === 'all' ? 'MY FLIGHTS' : 'MY YEAR IN THE AIR', 72, 92);
      g.fillStyle = WHITE; g.font = (y === 'all' ? '700 72px ' : '700 84px ') + font; g.fillText(y === 'all' ? 'All time' : String(y), 72, 160);
      /* big number */
      var top = my + mh - 10;
      g.fillStyle = WHITE; g.font = '700 120px ' + font; g.fillText(s.miles.toLocaleString(), 72, top + 100);
      var mw2 = g.measureText(s.miles.toLocaleString()).width;
      g.fillStyle = MUTE; g.font = '600 40px ' + font; g.fillText('miles', 72 + mw2 + 18, top + 100);
      var laps = s.miles / EARTH_MI;
      g.fillStyle = AMBER; g.font = '600 32px ' + font;
      g.fillText(laps >= 1 ? laps.toFixed(1) + '× around the Earth' : Math.round(laps * 100) + '% of the way around the Earth', 72, top + 150);
      /* stat row */
      var stats = [[String(s.list.length), s.list.length === 1 ? 'flight' : 'flights'], [s.hours + 'h', 'in the air'], [String(s.airports), 'airports'], [String(F.countries.length), F.countries.length === 1 ? 'country' : 'countries']];
      var colW = (W - 144) / 4;
      stats.forEach(function (st, i) {
        var X = 72 + i * colW;
        g.fillStyle = WHITE; g.font = '700 60px ' + font; g.fillText(st[0], X, top + 250);
        g.fillStyle = MUTE; g.font = '500 28px ' + font; g.fillText(st[1], X, top + 290);
      });
      /* facts */
      var fy = top + 360, line = function (k2, v) {
        g.fillStyle = MUTE; g.font = '500 28px ' + font; g.fillText(k2, 72, fy);
        g.fillStyle = WHITE; g.font = '600 32px ' + font; fit(v, 360, W - 72 - 360); fy += 52;
      };
      var fit = function (t, x, max) { var str = String(t); while (str.length > 3 && g.measureText(str).width > max) str = str.slice(0, -2); if (str !== String(t)) str = str.replace(/.$/, '…'); g.fillText(str, x, fy); };
      if (F.longest) line('Longest flight', F.longest.from + ' → ' + F.longest.to + ' · ' + flightMiles(F.longest).toLocaleString() + ' mi');
      if (F.topRoute) line('Top route', F.topRoute + (F.topRouteN > 1 ? ' · ' + F.topRouteN + ' times' : ''));
      if (F.topAirline) line('Favorite airline', F.topAirline + ' · ' + F.topAirlineN + ' flight' + (F.topAirlineN > 1 ? 's' : ''));
      if (F.places.length) {
        /* places can be long: wrap onto up to two lines, then "and N more" */
        g.fillStyle = MUTE; g.font = '500 28px ' + font; g.fillText('Places', 72, fy);
        g.font = '600 32px ' + font;
        var maxW = W - 72 - 360, rows = [''], shown = 0;
        for (var pi = 0; pi < F.places.length; pi++) {
          var word = F.places[pi] + (pi < F.places.length - 1 ? ', ' : ''), cur = rows[rows.length - 1];
          if (g.measureText(cur + word).width > maxW) { if (rows.length === 2) break; rows.push(''); cur = ''; }
          rows[rows.length - 1] = cur + word; shown++;
        }
        if (shown < F.places.length) {
          var more = 'and ' + (F.places.length - shown) + ' more', last = rows[1] || rows[0];
          while (last && g.measureText(last + more).width > maxW) { last = last.replace(/[^,]*,\s*$/, ''); shown--; more = 'and ' + (F.places.length - shown) + ' more'; }
          rows[rows.length - 1] = last.replace(/,?\s*$/, ', ') + more;
        }
        g.fillStyle = WHITE;
        rows.forEach(function (r, i) { g.fillText(i === rows.length - 1 ? r.replace(/,\s*$/, '') : r.replace(/\s+$/, ''), 360, fy + i * 44); });
      }
      /* footer */
      g.fillStyle = MUTE; g.font = '600 24px ' + font; g.fillText('Flight Log', 72, H - 40);
      return c;
    });
  }
  function shareYearCard(y, btn) { sharePicture(drawYearCard(y), y === 'all' ? 'my-flights.png' : 'my-' + y + '-in-the-air.png', y === 'all' ? 'My flights' : 'My ' + y + ' in the air', '#yearCardImg', btn, y === 'all' ? 'Share my flights' : 'Share my ' + y); }

  /* ---- share one flight with family: a picture or a message. Never includes the confirmation code or seat, since a
     code and a last name are enough to change a booking. Connecting flights go along. */
  function shareLegs(f) {
    var legs = [f], p, n, i;
    for (i = 0; i < 4 && (p = connPrev(legs[0])); i++) legs.unshift(p);
    for (i = 0; i < 4 && (n = connNext(legs[legs.length - 1])); i++) legs.push(n);
    return legs;
  }
  function endPlace(e) { return [e.terminal ? 'Terminal ' + e.terminal : '', e.gate ? 'Gate ' + e.gate : ''].filter(Boolean).join(', '); }
  function legState(f) {
    if (isLive(f)) return 'In the air';
    if (isFlown(f)) return f.arr.act || /arrived|landed/i.test(f.status || '') ? 'Landed' : 'Flown';
    var late = minsLate(f.dep.sched, f.dep.rev);
    return late >= 15 ? 'Delayed ' + layText(late) : f.statusAt && depT(f) - Date.now() < DAY ? 'On time' : '';
  }
  function trackUrl(f) { var ic = f.airline && f.airline.icao, n = (/(\d{1,4})\s*$/.exec(f.number || '') || [])[1]; return ic && n ? 'https://www.flightaware.com/live/flight/' + ic + Number(n) : ''; }
  function legDay(f, end) { return fmt(end === 'arr' ? f.arr.act || f.arr.rev || f.arr.sched : f.dep.act || f.dep.rev || f.dep.sched, tzOf(end === 'arr' ? f.to : f.from), { weekday: 'short', month: 'short', day: 'numeric' }); }
  function shareText(f) {
    var legs = shareLegs(f), last = legs[legs.length - 1], out = [(isFlown(last) ? 'My flight: ' : 'My flight plan: ') + cityName(legs[0].from) + ' to ' + cityName(last.to)];
    legs.forEach(function (x) {
      var st = legState(x), to = endPlace(x.arr), url = !isFlown(x) && depT(x) - Date.now() < 2 * DAY ? trackUrl(x) : '', dd = legDay(x), ad = legDay(x, 'arr');
      out.push('', [airlineName(x), x.number].filter(Boolean).join(' ') + (st ? ' (' + st.toLowerCase() + ')' : ''),
        (x.dep.act ? 'Left ' : 'Leaves ') + cityName(x.from) + ' (' + x.from + ') ' + dd + ', ' + hm(x.dep.act || x.dep.rev || x.dep.sched, x.from) + (endPlace(x.dep) ? ', ' + endPlace(x.dep) : ''),
        (x.arr.act ? 'Landed ' : 'Lands ') + cityName(x.to) + ' (' + x.to + ') ' + (ad !== dd ? ad + ', ' : '') + hm(x.arr.act || x.arr.rev || x.arr.sched, x.to) + (to ? ', ' + to : '') + (x.arr.belt ? ', bags at belt ' + x.arr.belt : ''));
      if (url) out.push('Follow it: ' + url);
    });
    out.push('', 'Times are local to each airport.');
    return out.join('\n');
  }
  function shareCard(f) {
    return '<div class="card stack"><div class="sub">Route, times' + (isFlown(f) ? '' : ' and gate') + (shareLegs(f).length > 1 ? ', with your connecting flights' : '') + '. Your confirmation code and seat stay out of it.</div>' +
      '<div class="btns"><button class="btn solid" data-act="sharepic">Share picture</button><button class="btn" data-act="sharetext">Share message</button></div><img id="flightCardImg" class="yearcard" alt="The picture of your flight" hidden></div>';
  }
  function drawFlightCard(f) {
    return Promise.all([loadLand(), document.fonts && document.fonts.ready ? document.fonts.ready.catch(function () {}) : null]).then(function (res) {
      var legs = shareLegs(f), one = legs.length === 1, last = legs[legs.length - 1];
      var shown = legs.slice(0, 4), legH = one ? 330 : 190, my = 250, mh = one ? 560 : 480, W = 1080, H = my + mh + 40 + shown.length * legH + 90;
      var c = document.createElement('canvas'); c.width = W; c.height = H;
      var g = c.getContext('2d'), T = CARD;
      g.fillStyle = T.NAVY; g.fillRect(0, 0, W, H);
      cardMap(g, res[0], legs, my, mh);
      var text = function (t, x, y, font, color, max, right) {
        t = String(t); g.font = font; g.fillStyle = color;
        if (max && g.measureText(t).width > max) { while (t.length > 2 && g.measureText(t + '…').width > max) t = t.slice(0, -1); t = t.replace(/\s+$/, '') + '…'; }
        g.textAlign = right ? 'right' : 'left'; g.fillText(t, x, y); g.textAlign = 'left'; return g.measureText(t).width;
      };
      var B = function (n) { return '700 ' + n + 'px ' + T.font; }, M = function (n) { return '500 ' + n + 'px ' + T.font; };
      var col = function (s) { return /^Delayed/.test(s) ? '#FFB066' : '#7FD6A3'; };
      text(isFlown(last) ? 'MY FLIGHT' : isLive(f) ? 'IN THE AIR' : 'MY FLIGHT', 72, 92, B(30), T.AMBER);
      text(legDay(legs[0]), W - 72, 92, '600 30px ' + T.font, T.MUTE, 0, true);
      text(legs[0].from + ' → ' + last.to, 72, 178, '700 84px ' + T.mono, T.WHITE);
      text(cityName(legs[0].from) + ' to ' + cityName(last.to), 72, 232, '600 36px ' + T.font, T.MUTE, W - 144);
      shown.forEach(function (x, i) {
        var y = my + mh + 40 + i * legH, st = legState(x), dt = hm(x.dep.act || x.dep.rev || x.dep.sched, x.from), at = hm(x.arr.act || x.arr.rev || x.arr.sched, x.to), ad = legDay(x, 'arr');
        var name = [airlineName(x), x.number].filter(Boolean).join(' '), big = one ? 76 : 48;
        if (i) { g.fillStyle = 'rgba(159,176,196,.25)'; g.fillRect(72, y - 26, W - 144, 2); }
        text(name + (one ? '' : '  ' + x.from + ' → ' + x.to), 72, y + 20, B(32), T.WHITE, 640);
        if (st) text(st, W - 72, y + 20, B(32), col(st), 0, true);
        var ty = y + (one ? 130 : 84), from = [legDay(x) !== legDay(legs[0]) ? legDay(x) : '', endPlace(x.dep)].filter(Boolean).join(', '), to = [ad !== legDay(x) ? ad : '', endPlace(x.arr)].filter(Boolean).join(', ');
        if (one) { text((x.dep.act ? 'Left ' : 'Leaves ') + cityName(x.from), 72, y + 58, M(28), T.MUTE, 440); text((x.arr.act ? 'Landed ' : 'Lands ') + cityName(x.to), W - 72, y + 58, M(28), T.MUTE, 440, true); }
        text(dt, 72, ty, B(big), T.WHITE); text(at, W - 72, ty, B(big), T.WHITE, 0, true);
        text('→', W / 2 - 18, ty - (one ? 10 : 4), B(40), T.AMBER);
        text(from, 72, ty + 42, M(28), T.MUTE, 440); text(to, W - 72, ty + 42, M(28), T.MUTE, 440, true);
        if (one) text([dur(arrT(x) - depT(x)) + ' flight', flightMiles(x).toLocaleString() + ' miles', x.arr.belt ? 'Bags at belt ' + x.arr.belt : ''].filter(Boolean).join('  ·  '), 72, ty + 110, '600 30px ' + T.font, T.WHITE, W - 144);
      });
      text('Flight Log  ·  Times are local to each airport' + (isFlown(last) ? '' : '  ·  As of ' + fmt(f.statusAt && legState(f) ? f.statusAt : new Date().toISOString(), undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })), 72, H - 40, '600 24px ' + T.font, T.MUTE, W - 144);
      return c;
    });
  }
  /* Opens the phone's share sheet with a picture, or saves the picture where there is none. */
  function sharePicture(drawn, name, title, prevSel, btn, label) {
    if (btn) { btn.disabled = true; btn.textContent = 'Making your image…'; }
    var reset = function () { if (btn) { btn.disabled = false; btn.textContent = label; } };
    drawn.then(function (c) {
      c.toBlob(function (blob) {
        reset();
        if (!blob) { toast('Could not make the image.'); return; }
        var file = null, url = URL.createObjectURL(blob), prev = $(prevSel);
        try { file = new File([blob], name, { type: 'image/png' }); } catch (e) {}
        if (prev) { prev.src = url; prev.hidden = false; }
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: title }).catch(function () {});
          return;
        }
        var a = document.createElement('a'); a.href = url; a.download = name;
        document.body.appendChild(a); a.click(); a.remove();
        toast('Image saved');
      }, 'image/png');
    }).catch(function () { reset(); toast('Could not make the image.'); });
  }
  function shareMessage(f) {
    var t = shareText(f), copy = function () {
      if (!navigator.clipboard) { toast('Could not copy the message.'); return; }
      navigator.clipboard.writeText(t).then(function () { toast('Message copied. Paste it in any chat.'); }).catch(function () { toast('Could not copy the message.'); });
    };
    if (navigator.share) navigator.share({ text: t }).catch(function (e) { if (!e || e.name !== 'AbortError') copy(); });
    else copy();
  }

  /* Send logs: the helper's state and this phone's, as a text file for the phone's share sheet. The person picks who gets
     it (Messages, Mail), so the helper needs no permission to send email. It works without the helper too. */
  function appVersion() {
    return (window.caches ? caches.keys() : Promise.resolve([])).then(function (k) {
      return k.map(function (x) { return Number((/^flight-log-v(\d+)$/.exec(x) || [])[1]) || 0; }).sort(function (a, b) { return b - a; })[0] || 0;
    }).catch(function () { return 0; });
  }
  function scrub(s) { return String(s).replace(/https?:\/\/\S+/g, '[link]').replace(/\S+@\S+/g, '[email]').replace(/[A-Za-z0-9_-]{24,}/g, '[hidden]'); }
  function makeLog() {
    var st = (state.data && state.data.settings) || {}, helper = !state.conn || state.demo ? Promise.resolve('Helper\nNot connected') :
      api('logs').then(function (j) { return j.report; }).catch(function (e) { return 'Helper\nNo report: ' + e.message + '\nLast known version ' + (st.version || 'unknown') + ', last Gmail check ' + (st.lastScan || 'unknown'); });
    return Promise.all([helper, appVersion()]).then(function (r) {
      var all = allFlights(), on = {}; shownPeople().forEach(function (g) { on[g.label] = 1; });
      var o = ['Flight Log report ' + new Date().toISOString(), '', 'App',
        'App version ' + (r[1] || 'unknown') + ', expects helper ' + HELPER_VERSION + ', ' + (navigator.onLine ? 'online' : 'offline'),
        navigator.userAgent, 'Screen ' + innerWidth + 'x' + innerHeight + ', ' + (matchMedia('(display-mode: standalone)').matches || navigator.standalone ? 'Home Screen app' : 'browser'),
        'Flights loaded ' + all.length + ', shown ' + flights().length + ', last refresh ' + (state.data && state.data.at ? new Date(state.data.at).toISOString() : 'never'),
        'People: ' + (people().map(function (g) { return g.label + ' (' + g.flights + (on[g.label] ? ', ticked' : '') + ')'; }).join(', ') || 'none'),
        '', 'Problems on this phone'].concat(LS.get('applog', []), ['']);
      return scrub(o.join('\n')) + '\n' + r[0];
    });
  }
  var logText = '';
  function shareLog() {
    var name = 'flight-log-report-' + new Date().toISOString().slice(0, 10) + '.txt', file = null;
    try { file = new File([logText], name, { type: 'text/plain' }); } catch (e) {}
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: 'Flight Log report' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([logText], { type: 'text/plain' })); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); toast('Report saved');
    return Promise.resolve();
  }

  function viewList() {
    var flown = sortDown(flights().filter(isFlown));
    return '<div class="stack"><div class="head"><h2>Past flights</h2>' + (whoPicker() || '<span class="small">' + flown.length + ' flight' + (flown.length === 1 ? '' : 's') + '</span>') + '</div>' + sampleBanner() +
      '<input type="search" id="q" class="search" placeholder="City, country, airline, flight or year" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="Search all your flights" value="' + esc(state.q || '') + '">' +
      '<div id="listBody" class="stack">' + listBody(flown) + '</div></div>';
  }
  /* Past flights by year. A search looks through the upcoming ones too. */
  function listBody(flown) {
    var hits = searchFlights(state.q || '');
    if (hits) {
      if (!hits.length) return '<div class="card empty">No flights match "' + esc(state.q) + '".</div>';
      var u = sortUp(hits.filter(function (f) { return !isFlown(f); })), d = sortDown(hits.filter(isFlown));
      return '<div class="label">' + hits.length + ' flight' + (hits.length === 1 ? '' : 's') + '</div><div class="rows">' + u.concat(d).map(function (f) { return rowHtml(f, true); }).join('') + '</div>';
    }
    if (!flown.length) return '<div class="card empty">Flights move here after they land.</div>';
    var by = {}; flown.forEach(function (f) { var y = yearOf(f); (by[y] = by[y] || []).push(f); });
    return Object.keys(by).sort().reverse().map(function (y) {
      return '<div class="label"><span>' + y + '</span><a href="#year=' + y + '">' + by[y].length + ' flight' + (by[y].length === 1 ? '' : 's') + ', see stats</a></div><div class="rows">' + by[y].map(function (f) { return rowHtml(f); }).join('') + '</div>';
    }).join('');
  }

  function viewFlight() {
    var f = currentFlight();
    if (!f) return '<div class="stack"><div class="card empty">That flight isn\'t here anymore.</div><a class="btn" href="#">Your flights</a></div>';
    var flown = isFlown(f), live = isLive(f), off = isCancelled(f), st = (state.data && state.data.settings) || {};
    var h = '<div class="grab-zone" title="Drag to resize"><div class="grab"></div></div><div class="stack">' + ticket(f);
    if (live) h += '<div class="small" id="livebits" style="text-align:center">' + esc(dur(arrT(f) - Date.now())) + ' left</div>';
    var lines = '', pv = connPrev(f), nx = connNext(f), lv = leaveAt(f);
    if (!off) {
      if (!flown && !live && lv && lv.t - Date.now() < 36 * HOUR && depT(f) > Date.now()) lines += detailLine('clock', durText(lv.at) + ' at the airport + ' + durText(lv.trip) + ' to get there', 'How your leave time adds up. Change it in Settings', { href: '#settings' });
      if (pv) lines += connStrip(pv, f, pv);
      if (nx) lines += connStrip(f, nx, nx);
    }
    if (!flown) {
      lines += inboundLine(f);
      if (!off && arrT(f) - Date.now() < 2 * DAY) lines += detailLine('sun', '', '', { id: 'todayWx', data: f.id });
      lines += detailLine('info', [longDate(f), flightMiles(f) ? flightMiles(f).toLocaleString() + ' miles' : ''].filter(Boolean).join(' · '), [planText(f) ? 'Cruise plan ' + planText(f) : '', f.arr.belt ? 'Bags at belt ' + f.arr.belt : '', f.statusAt ? 'Status from ' + fmt(f.statusAt, undefined, { hour: 'numeric', minute: '2-digit' }) : ''].filter(Boolean).join(' · '));
    }
    if (lines) h += '<div class="card lines">' + lines + '</div>';
    /* Share, notes and the email: three buttons, and the first two open right below. Notes start open on past flights. */
    var open = state.open || (state.open = {}); if (open.notes == null) open.notes = flown;
    var has = f.notes && (f.notes.text || (f.notes.tags || []).length || (f.notes.photos || []).length);
    var btn = function (k, ic, t) { return '<button data-open="' + k + '" aria-expanded="' + !!open[k] + '">' + icon(ic) + t + '</button>'; };
    h += '<div class="acts">' + (off ? '' : btn('share', 'share', 'Share')) + btn('notes', 'note', has || flown ? 'Notes' : 'Add a note') +
      (f.source && f.source.type === 'gmail' ? '<a ' + mailAttrs(f.source.msgId) + '>' + icon('mail') + 'Email</a>' : '') + '</div>';
    if (!off) h += '<div data-sec="share"' + (open.share ? '' : ' hidden') + '>' + shareCard(f) + '</div>';
    h += '<div data-sec="notes"' + (open.notes ? '' : ' hidden') + '>' + notesSection(f) + '</div>';
    if (flown) h += flownSection(f) + editSeatCard(f);
    h += '<div class="btns two">' + (!flown && state.conn && !state.demo && (st.statusService || st.skylink || st.gateService) ? '<button class="btn" data-act="refresh">Update status</button>' : '') + '<button class="btn danger" data-act="delete">Remove this flight</button></div>';
    return h + '</div>';
  }

  /* Past flights only: upcoming ones get seat and gate from emails and status lookups. */
  function editSeatCard(f) {
    var had = [f.seat ? 'Seat ' + f.seat : '', f.dep.gate ? 'Gate ' + f.dep.gate : ''].filter(Boolean).join(' · ');
    return '<details class="card edit-seat"><summary>' + (had ? esc(had) + ' · change' : 'Add your seat and gate') + '</summary>' +
      '<div class="small" style="margin:8px 0 10px">The seat, terminal and gate you had, from your boarding pass.</div>' +
      '<div class="grid3"><label class="f">Seat<input type="text" id="eSeat" maxlength="5" autocapitalize="characters" autocomplete="off" value="' + esc(f.seat || '') + '"></label>' +
      '<label class="f">Terminal<input type="text" id="eTerm" maxlength="6" autocapitalize="characters" autocomplete="off" value="' + esc(f.dep.terminal || '') + '"></label>' +
      '<label class="f">Gate<input type="text" id="eGate" maxlength="6" autocapitalize="characters" autocomplete="off" value="' + esc(f.dep.gate || '') + '"></label></div>' +
      '<div class="btns" style="margin-top:10px"><button class="btn solid" data-act="editsave">Save</button></div></details>';
  }

  /* ---- the fun part for past flights */
  function trackStats(f) {
    var t = (f.track && f.track.length > 3) ? f.track : LS.get('track.' + f.id, []);
    if (!t || t.length < 4) return null;
    var alt = 0, speeds = [];
    for (var i = 1; i < t.length; i++) {
      if (t[i][3] > alt) alt = t[i][3];
      var dt = t[i][0] - t[i - 1][0];
      if (dt >= 60 && dt < 1800) {
        var mi = miles({ lat: t[i - 1][2], lon: t[i - 1][1] }, { lat: t[i][2], lon: t[i][1] });
        speeds.push(mi / (dt / 3600));
      }
    }
    speeds.sort(function (a, b) { return a - b; });
    return { alt: alt, top: speeds.length ? Math.round(speeds[Math.floor(speeds.length * 0.95)]) : 0 };
  }

  function flownSection(f) {
    var mi = flightMiles(f), air = arrT(f) - depT(f), planned = ms(f.arr.sched) - ms(f.dep.sched);
    var ts = trackStats(f);
    var arrLate = minsLate(f.arr.sched, f.arr.act || f.arr.rev);
    var tzA = tzOffsetMin(tzOf(f.from), depT(f)), tzB = tzOffsetMin(tzOf(f.to), arrT(f)), dz = (tzB - tzA) / 60;
    var tiles = [];
    tiles.push(tile('Distance', mi.toLocaleString() + ' mi', false, Math.max(1, Math.round(mi / EARTH_MI * 100)) + '% of the way around Earth'));
    tiles.push(tile('In the air', dur(air), false, f.arrGuessed ? 'Estimated from the distance' : !f.arr.act ? 'Estimated, landing time not in yet' : planned > 0 && Math.abs(air - planned) >= 3 * 60000 ? dur(Math.abs(air - planned)) + (air < planned ? ' faster' : ' longer') + ' than planned' : 'Right on plan'));
    if (ts && ts.top) tiles.push(tile('Top speed', ts.top + ' mph', false, ts.top > 600 ? 'Big tailwind' : 'Over the ground'));
    else if (air > 0) tiles.push(tile('Average speed', Math.round(mi / (air / HOUR)) + ' mph', false, 'Over the ground'));
    if (ts && ts.alt) tiles.push(tile('Cruised at', ts.alt.toLocaleString() + ' ft', false, 'About ' + Math.round(ts.alt / 5280) + ' miles up'));
    else if (f.plan && f.plan.altFt) tiles.push(tile('Cruise plan', f.plan.altFt.toLocaleString() + ' ft', false, f.plan.mph ? 'At about ' + f.plan.mph + ' mph' : 'About ' + Math.round(f.plan.altFt / 5280) + ' miles up'));
    if (arrLate != null) tiles.push(tile('Landed', (f.arr.act ? '' : 'About ') + (Math.abs(arrLate) < 5 ? 'on time' : Math.abs(arrLate) + ' min ' + (arrLate < 0 ? 'early' : 'late')).replace(/^o/, f.arr.act ? 'O' : 'o'), false, (f.arr.act ? 'At ' : 'Estimated ') + hm(f.arr.act || f.arr.rev, f.to)));
    tiles.push(tile('Time zones', dz === 0 ? 'Same' : (dz > 0 ? '+' : '−') + Math.abs(dz) + ' h', false, dz === 0 ? 'No jet lag' : Math.abs(dz) >= 4 ? 'Jet lag ahead' : 'Clocks ' + (dz > 0 ? 'ahead' : 'back')));
    var h = '<div class="label">The flight in numbers</div><div class="card grid3 nums">' + tiles.join('') + '</div>';
    var facts = funFacts(f);
    h += '<div class="label">Good to know</div><div class="card facts">' + facts.map(function (x) { return '<div class="fact">' + esc(x) + '</div>'; }).join('') + '<div class="fact" id="weather" hidden></div></div>';
    if (f.aircraft && (f.aircraft.model || f.aircraft.reg)) {
      var before = flights().filter(function (x) { return x.id !== f.id && isFlown(x) && depT(x) < depT(f) && x.aircraft && x.aircraft.reg && x.aircraft.reg === f.aircraft.reg; });
      h += planeCard(f, before.length ? 'You flew this same plane before, on ' + longDate(before[before.length - 1]) + '.' : 'Your first time on this plane.');
    }
    return h;
  }

  function planText(f) {
    var p = f.plan; if (!p || !p.altFt) return '';
    return p.altFt.toLocaleString() + ' ft' + (p.mph ? ' · ' + p.mph + ' mph' : '');
  }

  function planeCard(f, note) {
    var a = f.aircraft; if (!a || !(a.model || a.reg)) return '';
    var ph = a.photo && /^https:/.test(a.photo.url) ? a.photo : null;
    var h = '<div class="card plane-card">';
    if (ph) h += '<img class="plane-photo" src="' + esc(ph.url) + '" alt="' + esc((a.model || 'The plane') + (ph.title ? ': ' + ph.title : '')) + '" loading="lazy" referrerpolicy="no-referrer">';
    h += '<div style="display:flex;gap:14px;align-items:center">' + (ph ? '' : '<div class="plane" style="background:var(--photo);border-radius:12px">' + planeSvg + '</div>') +
      '<div style="flex:1"><div style="font-weight:600">' + esc([a.model, a.reg].filter(Boolean).join(' · ')) + '</div><div class="small">' + esc(note) + '</div>' +
      (ph ? '<div class="small credit">Photo' + (ph.by ? ' by ' + esc(ph.by) : '') + (ph.license ? ' (' + esc(ph.license.replace(/^Attribution/, 'CC BY ').replace(/CC$/, '').trim()) + ')' : '') +
        (ph.web ? ' · <a href="' + esc(ph.web) + '" target="_blank" rel="noopener">source</a>' : '') + '</div>' : '') +
      '</div></div></div>';
    return h;
  }

  function ordinal(n) { var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }

  function funFacts(f) {
    var flown = flights().filter(isFlown), y = yearOf(f), out = [];
    var sameYear = flown.filter(function (x) { return yearOf(x) === y; });
    var mi = flightMiles(f);
    if (sameYear.length > 1) {
      var max = Math.max.apply(null, sameYear.map(flightMiles)), min = Math.min.apply(null, sameYear.map(flightMiles));
      if (mi === max) out.push('Your longest flight of ' + y + '.');
      else if (mi === min) out.push('Your shortest flight of ' + y + '.');
    }
    var route = flown.filter(function (x) { return x.from === f.from && x.to === f.to && depT(x) <= depT(f); }).length;
    out.push(route === 1 ? 'Your first time flying ' + cityName(f.from) + ' to ' + cityName(f.to) + ' in Flight Log.' : 'Your ' + ordinal(route) + ' time flying ' + cityName(f.from) + ' to ' + cityName(f.to) + '.');
    var al = airlineName(f);
    if (al) {
      var onAl = flown.filter(function (x) { return airlineCode(x) === airlineCode(f) && depT(x) <= depT(f); }).length;
      if (onAl === 1) out.push('Your first flight on ' + al + '.');
      else if (onAl % 5 === 0) out.push('Your ' + ordinal(onAl) + ' flight on ' + al + '.');
    }
    var dh = Number(fmt(new Date(depT(f)).toISOString(), tzOf(f.from), { hour: 'numeric', hourCycle: 'h23' }));
    var ah = Number(fmt(new Date(arrT(f)).toISOString(), tzOf(f.to), { hour: 'numeric', hourCycle: 'h23' }));
    if ((dh >= 19 || dh < 3) && ah >= 4 && ah <= 12) out.push('You flew overnight: left at ' + hm(new Date(depT(f)).toISOString(), f.from) + ' and landed at ' + hm(new Date(arrT(f)).toISOString(), f.to) + '.');
    var total = flown.filter(function (x) { return depT(x) <= depT(f); }).reduce(function (s, x) { return s + flightMiles(x); }, 0);
    var laps = total / EARTH_MI;
    if (laps >= 1) out.push('With this flight you\'ve flown ' + Math.floor(total).toLocaleString() + ' miles in Flight Log, ' + (laps >= 2 ? laps.toFixed(1) + ' times' : 'more than once') + ' around the Earth.');
    else out.push('All your flights so far add up to ' + Math.round(laps * 100) + '% of a trip around the Earth.');
    if (f.seat) { var s = String(f.seat).slice(-1).toUpperCase(); if (/[AFKL]/.test(s)) out.push('Window seat ' + f.seat + '.'); else if (/[CDGH]/.test(s)) out.push('Aisle seat ' + f.seat + '.'); }
    return out;
  }

  var WX = { 0: 'clear', 1: 'mostly clear', 2: 'partly cloudy', 3: 'cloudy', 45: 'foggy', 48: 'foggy', 51: 'drizzly', 53: 'drizzly', 55: 'drizzly', 61: 'rainy', 63: 'rainy', 65: 'pouring', 71: 'snowy', 73: 'snowy', 75: 'snowing hard', 80: 'showery', 81: 'showery', 82: 'stormy', 95: 'stormy', 96: 'stormy', 99: 'stormy' };
  function loadWeather(f) {
    var el = $('#weather'); if (!el) return;
    var key = 'wx.' + f.id, hit = LS.get(key, null);
    var show = function (w) { if (!w) return; el.hidden = false; el.textContent = cityName(f.to) + ' was ' + w.t + '°F and ' + (WX[w.c] || 'cloudy') + ' when you landed.'; };
    if (hit) return show(hit);
    var a = AP(f.to); if (!a) return;
    var t = arrT(f), day = new Date(t).toISOString().slice(0, 10), old = Date.now() - t > 6 * DAY;
    var base = old ? 'https://archive-api.open-meteo.com/v1/archive' : 'https://api.open-meteo.com/v1/forecast';
    var url = base + '?latitude=' + a.lat + '&longitude=' + a.lon + '&hourly=temperature_2m,weather_code&temperature_unit=fahrenheit&timezone=GMT&start_date=' + day + '&end_date=' + day;
    fetch(url).then(function (r) { return r.json(); }).then(function (j) {
      var hr = new Date(t).getUTCHours(), temp = j.hourly && j.hourly.temperature_2m && j.hourly.temperature_2m[hr];
      if (temp == null) return;
      var w = { t: Math.round(temp), c: j.hourly.weather_code[hr] };
      LS.set(key, w); show(w);
    }).catch(function () {});
  }

  function notesSection(f) {
    var n = f.notes || { rating: 0, tags: [], text: '', photos: [] };
    var flown = isFlown(f);
    var h = '<div class="card stack" id="notes">';
    if (flown) {
      h += '<div class="head" style="justify-content:space-between"><div style="font-weight:600;font-size:15px">How was it?</div><div class="stars" role="radiogroup" aria-label="Rating">';
      for (var i = 1; i <= 5; i++) h += '<button class="star" role="radio" aria-checked="' + (n.rating === i) + '" aria-label="' + i + ' star' + (i > 1 ? 's' : '') + '" data-star="' + i + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" style="fill:' + (i <= n.rating ? '#F08C00' : 'var(--star-off)') + '"/></svg></button>';
      h += '</div></div>';
    }
    var tags = TAGS.concat((n.tags || []).filter(function (t) { return TAGS.indexOf(t) < 0; }));
    var on = (n.tags || []).length;
    h += '<details class="tagbox"' + (on ? ' open' : '') + '><summary>Tags' + (on ? '' : '<span class="small"> window seat, slept, delayed…</span>') + '</summary><div class="tags">' + tags.map(function (t) { return '<button class="tag" data-tag="' + esc(t) + '" aria-pressed="' + ((n.tags || []).indexOf(t) >= 0) + '">' + esc(t) + '</button>'; }).join('') + '</div></details>';
    h += '<label class="f">Remarks<textarea id="remarks" rows="3" placeholder="' + (flown ? 'What do you want to remember about this flight?' : 'Anything to remember for this trip?') + '">' + esc(n.text || '') + '</textarea></label>';
    h += '<div class="photos" id="photos">' + (n.photos || []).map(function (p) { return '<button class="photo" data-photo="' + esc(p) + '" aria-label="Photo. Tap to remove"></button>'; }).join('') +
      '<label class="photo add"><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M10 4v12M4 10h12" stroke="#3B4C61" stroke-width="2" stroke-linecap="round"/></svg>Photo<input type="file" accept="image/*" id="photoIn" hidden></label></div>';
    h += '<div class="btns"><button class="btn solid" data-act="save">Save notes</button><span class="small" id="savedMsg" style="align-self:center"></span></div>';
    return h + '</div>';
  }

  function yearTabs(base, cur, years) {
    return '<nav class="seg" aria-label="Year">' + [['all', 'All time']].concat(years.map(function (x) { return [x, x]; })).map(function (o) {
      return '<a href="' + base + o[0] + '"' + (String(o[0]) === String(cur) ? ' aria-current="true"' : '') + '>' + o[1] + '</a>';
    }).join('') + '</nav>';
  }
  function viewYear() {
    var flownYears = {}; flights().filter(isFlown).forEach(function (f) { flownYears[yearOf(f)] = 1; });
    var years = Object.keys(flownYears).map(Number).sort(function (a, b) { return b - a; });
    if (state.year !== 'all' && !flownYears[state.year] && years.length) state.year = years[0];
    var y = state.year, s = yearStats(y), top = '<div class="grab-zone" title="Drag to resize"><div class="grab"></div></div><div class="stack">' + (whoPicker() ? '<div class="head"><h2>Stats</h2>' + whoPicker() + '</div>' : '');
    if (!s.list.length) return top + '<div class="card empty">No flown flights yet. Your miles, hours and countries add up here after your first one.</div></div>';
    var h = top + '<div class="tk stats">' + yearTabs('#year=', y, years);
    var laps = s.miles / EARTH_MI, num = function (k, v) { return '<div><div class="k">' + k + '</div><div class="v">' + v + '</div></div>'; };
    h += '<div class="big"><b>' + s.miles.toLocaleString() + '</b> miles</div><div class="k">' + (laps >= 1 ? laps.toFixed(1) + ' times around the Earth' : Math.round(laps * 100) + '% of the way around the Earth') + '</div>';
    var ontime = s.list.filter(function (f) { var m = minsLate(f.arr.sched, f.arr.act || f.arr.rev); return m != null; });
    var ot = ontime.length ? Math.round(ontime.filter(function (f) { return minsLate(f.arr.sched, f.arr.act || f.arr.rev) < 15; }).length / ontime.length * 100) + '%' : '—';
    h += '<div class="cols three">' + num('Flights', s.list.length) + num('In the air', s.hours + ' h') + num('Airports', s.airports) + num('Countries', s.countries) + num('Airlines', Object.keys(s.airlines).length) + num('On time', ot) + '</div></div>';
    var cst = countryStats(s.list), cc = Object.keys(cst).sort(function (a, b) { return cst[b].n - cst[a].n; });
    h += '<div class="btns two"><a class="btn" href="#countries=' + y + '">' + esc(cc.slice(0, 3).map(flag).join(' ')) + ' Countries</a><button class="btn solid" data-act="yearcard" data-year="' + y + '">' + (y === 'all' ? 'Share my flights' : 'Share my ' + y) + '</button></div><img id="yearCardImg" class="yearcard" alt="Your flights as a picture" hidden>';
    var routes = {}; s.list.forEach(function (f) { var k = [f.from, f.to].sort().join(' ⇄ '); routes[k] = (routes[k] || 0) + 1; });
    var topR = Object.keys(routes).sort(function (a, b) { return routes[b] - routes[a]; })[0];
    var byMi = s.list.slice().sort(function (a, b) { return flightMiles(b) - flightMiles(a); });
    var topAl = Object.keys(s.airlines).sort(function (a, b) { return s.airlines[b] - s.airlines[a]; })[0];
    var seats = { Window: 0, Aisle: 0, Middle: 0 }; s.list.forEach(function (f) { if (!f.seat) return; var c = String(f.seat).slice(-1).toUpperCase(); seats[/[AFKL]/.test(c) ? 'Window' : /[CDGH]/.test(c) ? 'Aisle' : 'Middle']++; });
    var topSeat = Object.keys(seats).sort(function (a, b) { return seats[b] - seats[a]; })[0];
    var worst = s.list.map(function (f) { return [f, minsLate(f.arr.sched, f.arr.act || f.arr.rev) || 0]; }).sort(function (a, b) { return b[1] - a[1]; })[0];
    var kv = function (k, v, n) { return '<div class="kv"><div class="k">' + esc(k) + '</div><div class="v">' + esc(v) + (n ? '<small>' + esc(n) + '</small>' : '') + '</div></div>'; };
    h += '<div class="card" style="padding:4px 18px">' +
      kv('Top route', topR, routes[topR] + ' time' + (routes[topR] > 1 ? 's' : '')) +
      kv('Longest flight', cityName(byMi[0].from) + ' to ' + cityName(byMi[0].to), flightMiles(byMi[0]).toLocaleString() + ' mi · ' + dur(arrT(byMi[0]) - depT(byMi[0]))) +
      (byMi.length > 1 ? kv('Shortest flight', cityName(byMi[byMi.length - 1].from) + ' to ' + cityName(byMi[byMi.length - 1].to), flightMiles(byMi[byMi.length - 1]).toLocaleString() + ' mi') : '') +
      kv('Favorite airline', topAl, s.airlines[topAl] + ' flight' + (s.airlines[topAl] > 1 ? 's' : '')) +
      (seats[topSeat] ? kv('Favorite seat', topSeat, seats[topSeat] + ' of ' + s.list.length + ' flights') : '') +
      (worst && worst[1] >= 15 ? kv('Worst delay', dur(worst[1] * 60000), worst[0].to + ', ' + dayLabel(worst[0])) : '') + '</div>';
    var best = s.list.filter(function (f) { return f.notes && f.notes.rating; }).sort(function (a, b) { return b.notes.rating - a.notes.rating || depT(b) - depT(a); })[0];
    if (best) h += '<a class="banner" href="#f=' + esc(best.id) + '"><div><b>Best-rated flight: ' + esc(cityName(best.from) + ' to ' + cityName(best.to)) + ', ' + esc(dayLabel(best)) + '</b>' + (best.notes.text ? '<br>"' + esc(best.notes.text.slice(0, 120)) + (best.notes.text.length > 120 ? '…' : '') + '"' : '') + '</div></a>';
    return h + '</div>';
  }

  function viewAdd(pre) {
    pre = pre || state.addPre || {};
    var h = '<div class="stack"><div class="head"><a class="round" href="#" aria-label="Back to map"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4l-6 6 6 6"/></svg></a><h2>Add a flight</h2></div>';
    if (pre.rid) {
      var rv = ((state.data && state.data.review) || []).filter(function (r) { return r.id === pre.rid; })[0] || {};
      if (!mails[pre.rid]) loadMail(pre.rid);
      h += '<p class="sub" style="margin:0">Fill in the flight from this email. It\'s below the form.</p>';
      h += '<div class="card stack" style="background:var(--amber-soft)"><div style="font-weight:600">' + esc(rv.subject || 'Email') + '</div>' + (pre.conf ? '<div class="small">Confirmation ' + esc(pre.conf) + '</div>' : '') + '</div>';
    } else {
      h += '<p class="sub" style="margin:0">Most flights add themselves from Gmail. Use this for ones that didn\'t' + (state.conn ? '' : ', or to try the app') + '.</p>';
    }
    h += '<div class="card stack"><div class="grid2"><label class="f">Flight number<input type="text" id="aNum" placeholder="B6 1104" autocapitalize="characters" autocomplete="off" value="' + esc(pre.number || '') + '"></label>' +
      '<label class="f">Date<input type="date" id="aDate" value="' + esc(pre.date || '') + '"></label></div>' +
      '<div class="grid2"><label class="f">From (airport code)<input type="text" id="aFrom" placeholder="SJU" maxlength="3" autocapitalize="characters" value="' + esc(pre.from || '') + '"></label>' +
      '<label class="f">To<input type="text" id="aTo" placeholder="MCO" maxlength="3" autocapitalize="characters" value="' + esc(pre.to || '') + '"></label></div>' +
      '<div class="grid2"><label class="f">Leaves (local time)<input type="time" id="aDep" value="' + esc(pre.dep || '') + '"></label><label class="f">Lands (local time)<input type="time" id="aArr" value="' + esc(pre.arr || '') + '"></label></div>' +
      '<label class="f">Seat<input type="text" id="aSeat" placeholder="12A" maxlength="4" autocapitalize="characters"></label>' +
      '<div class="small">' + (state.conn && state.data && state.data.settings && state.data.settings.statusService ? 'Airports and times fill in on their own from the flight number. Add them if the lookup misses.' : 'Add the airports. Times are optional.') + '</div>' +
      '<button class="btn solid" data-act="add">Add flight</button><div class="small" id="addMsg" role="alert"></div></div>';
    if (pre.rid) h += '<div class="label">The email</div><div class="card">' + mailBody(mails[pre.rid]) + '</div>';
    return h + '</div>';
  }

  function viewSettings() {
    var st = (state.data && state.data.settings) || {};
    var h = '<div class="stack"><div class="head"><a class="round" href="#" aria-label="Back to map"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4l-6 6 6 6"/></svg></a><h2>Settings</h2></div>';
    if (state.conn && !state.demo && helperStale(st)) {
      h += '<div class="label">Update the helper</div><div class="card stack"><div class="sub">Version ' + HELPER_VERSION + ' of the helper is ready' + (st.version ? ' (yours is ' + st.version + ')' : '') + '. It takes one paste, about two minutes on a computer. From version 15 on, the helper runs the newest code from GitHub on its own, so this is only needed again when Google asks for a new permission.' + (st.update && st.update.error ? ' <b>' + esc(st.update.error) + '</b>' : '') + '</div>' +
        '<ol class="sub" style="margin:0;padding-left:20px"><li>Open <a href="https://raw.githubusercontent.com/luiserodz93/funsies/main/flights/apps-script/Code.gs" target="_blank" rel="noopener">the new Code.gs</a>, select all and copy.</li>' +
        '<li>In <a href="https://script.google.com/home" target="_blank" rel="noopener">script.google.com</a>, open the Flight Log helper, select all in Code.gs, paste, and save.</li>' +
        '<li>Deploy, Manage deployments, the pencil, Version: New version, Deploy. Your link stays the same.</li></ol></div>';
    }
    h += '<div class="label">Auto-add from Gmail</div>';
    if (state.conn) {
      h += '<div class="card stack"><div class="head"><span style="width:10px;height:10px;border-radius:5px;background:#1F9D55;flex-shrink:0"></span><b style="flex:1">Connected</b><span class="small">' +
        (st.lastScan ? 'Checked ' + esc(ago(ms(st.lastScan))) : '') + '</span></div>' +
        '<div class="sub">The helper in your Google account checks Gmail once a day for booking, change and cancellation emails, and again when you open the app if it has been more than 12 hours.' + (st.importing ? ' It is also going through older emails now.' : '') + '</div>' +
        '<div class="btns"><button class="btn" data-act="scan">Check Gmail now</button><button class="btn ghost" data-act="disconnect">Disconnect this device</button></div></div>';
      if (st.version >= 7) {
        var ppl = people(), on = {}; shownPeople().forEach(function (g) { on[g.label] = 1; });
        h += '<div class="label">Whose flights to show</div><div class="card stack"><div class="sub">These are the passengers named in your flight emails. Tick the people whose flights you want on the map and in your stats. With more than one, a picker at the top shows one person at a time.' + (st.importing ? ' More names appear while older emails are read.' : '') + '</div>';
        h += ppl.length ? '<div style="padding:0 2px">' + ppl.map(function (g) {
          var other = g.names.filter(function (n) { return n !== g.label; });
          return '<label class="switch"><span>' + esc(g.label) + '<small style="display:block;font-weight:400;color:var(--mute)">' + g.flights + ' flight' + (g.flights === 1 ? '' : 's') + (other.length ? ' · also ' + esc(other.join(', ')) : '') + '</small></span><input type="checkbox" data-person="' + esc(g.label) + '"' + (on[g.label] ? ' checked' : '') + '></label>';
        }).join('') + '</div>' : '<div class="small">No names yet. They appear as the helper reads your emails.</div>';
        h += '</div>';
      }
      var rv = reviewList();
      if (rv.length) {
        h += '<div class="label">Emails that need a look</div>' + rv.map(function (r) {
          return '<div class="card stack" style="background:var(--amber-soft)"><div style="font-weight:600">' + esc(r.subject || 'Email') + '</div><div class="small">' + esc(r.when ? fmt(r.when, undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '') + ' · the helper couldn\'t read this flight fully.</div>' +
            '<div class="btns"><button class="btn solid" data-fix="' + esc(r.id) + '">Fix and add</button><a class="btn" ' + mailAttrs(r.id) + '>Open email</a><button class="btn ghost" data-ignore="' + esc(r.id) + '">Ignore</button></div></div>';
        }).join('');
      }
      h += '<div class="label">Alerts</div><div class="card" style="padding:4px 16px">';
      var al = st.alerts || {};
      [['added', 'New flight added'], ['gate', 'Gate change'], ['delay', 'Delay'], ['cancel', 'Cancellation'], ['dayBefore', 'Day-before reminder'], ['leave', 'Time to leave'], ['connect', 'Tight connection'], ['inbound', 'Your plane is running late'], ['landed', 'Landed and bag belt']].forEach(function (x) {
        h += '<label class="switch"><span>' + x[1] + '</span><input type="checkbox" data-alert="' + x[0] + '"' + ((/^(leave|connect|inbound)$/.test(x[0]) ? al[x[0]] !== false : al[x[0]]) ? ' checked' : '') + '></label>';
      });
      h += '</div>';
      var lp = (st.prefs && st.prefs.leave) || {};
      var opt = function (vals, cur, lab) { return vals.map(function (v) { return '<option value="' + v + '"' + (String(v) === String(cur) ? ' selected' : '') + '>' + lab(v) + '</option>'; }).join(''); };
      h += '<div class="label">Time to leave</div><div class="card" style="padding:4px 16px">' +
        '<label class="switch"><span>Time at the airport</span><select data-leave="airport">' + opt(['', 60, 90, 120, 150, 180, 240], lp.airport || '', function (v) { return v ? durText(v) : 'Auto: 2 h, 3 h abroad'; }) + '</select></label>' +
        '<label class="switch"><span>Getting to the airport</span><select data-leave="travel">' + opt([10, 15, 20, 30, 45, 60, 90, 120], lp.travel != null ? lp.travel : 30, durText) + '</select></label></div>' +
        '<div class="small">The next-flight card shows when to leave, and with notifications on you get a nudge then. It follows delays.</div>';
      h += '<div class="label">Notifications</div>' + pushCard(st);
      h += '<div class="label">Services</div><div class="card" style="padding:4px 16px">' +
        '<div class="kv"><div class="k">Flight status and plane (AeroDataBox)</div><div class="v">' + (st.statusService ? (st.statusError ? 'Error ' + esc(st.statusError) + '<small>Check the key</small>' : st.statusPaused ? 'Paused<small>Plan almost used up</small>' : esc((st.statusUsed || 0) + ' of ' + (st.statusLimit || 180)) + '<small>lookups this month' + (st.statusLeft != null ? ' · ' + esc(st.statusLeft) + ' units left on plan' : '') + '</small>') : 'Off<small>' + (st.version >= 30 ? 'Add a key below' : 'Setup step 5') + '</small>') + '</div></div>' +
        '<div class="kv"><div class="k">Live position (OpenSky)</div><div class="v">' + (st.opensky ? 'On' : 'Basic') + '<small>' + (st.opensky ? 'Your OpenSky account' : 'Works, fewer lookups') + '</small></div></div>' +
        (st.version >= 23 ? '<div class="kv"><div class="k">Gates and bag belts (FlightAware)</div><div class="v">' + (st.gateService ? (st.gateError ? 'Error ' + esc(st.gateError) : esc(st.gateUsed + ' of ' + st.gateLimit)) + '<small>' + (st.gateError ? 'Check the key' : 'lookups this month') + '</small>' : 'Off<small>Add a key below</small>') + '</div></div>' : '') +
        (st.version >= 24 ? '<div class="kv"><div class="k">Travel-day status, gates, bag belts (SkyLink)</div><div class="v">' + (st.skylink ? (st.skylinkError ? 'Error ' + esc(st.skylinkError) : esc(st.skylinkUsed + ' of ' + st.skylinkLimit)) + '<small>' + (st.skylinkError ? 'Check the key' : 'lookups this month') + '</small>' : 'Off<small>Add a key below</small>') + '</div></div>' : '') + '</div>';
      if (st.skylink && !st.statusService) h += '<div class="small">SkyLink covers delays, gates and bag belts from 12 hours before a flight. AeroDataBox adds the plane, where it is before your flight, and the live map.</div>';
      if (st.version >= 30) h += st.statusService
        ? '<div class="btns"><button class="btn ghost" data-act="adbOff">Remove AeroDataBox key</button></div>'
        : '<div class="card stack"><div class="sub">Turn on flight status: subscribe to the free Basic plan of <a href="https://rapidapi.com/aedbx-aedbx/api/aerodatabox" target="_blank" rel="noopener">AeroDataBox on RapidAPI</a>, then paste your RapidAPI key here. It stays in your Google helper, which stops before the free plan runs out.</div>' +
          '<label class="f">RapidAPI key<input type="text" id="adbKey" autocomplete="off" autocapitalize="off" spellcheck="false"></label><div class="btns"><button class="btn solid" data-act="adbSave">Save key</button></div></div>';
      if (st.version >= 23) h += st.gateService
        ? '<div class="btns"><button class="btn ghost" data-act="faOff">Remove FlightAware key</button></div>'
        : (st.skylink ? '<details class="card"><summary>Add FlightAware too (optional)</summary><div class="stack" style="margin-top:10px">' : '<div class="card stack">') + '<div class="sub">Gates come from FlightAware. Make a free <a href="https://www.flightaware.com/aeroapi/portal/" target="_blank" rel="noopener">AeroAPI Personal</a> account ($5 of free use each month, no monthly fee), create an API key, and paste it here. It stays in your Google helper.</div>' +
          '<label class="f">FlightAware API key<input type="text" id="faKey" autocomplete="off" autocapitalize="off" spellcheck="false"></label><div class="btns"><button class="btn solid" data-act="faSave">Save key</button></div></div>' + (st.skylink ? '</details>' : '');
      if (st.version >= 24) h += st.skylink
        ? '<div class="btns"><button class="btn ghost" data-act="slOff">Remove SkyLink key</button></div>'
        : '<div class="card stack"><div class="sub">A second gate source. Apply for SkyLink\'s <a href="https://skylinkapi.com/apply/" target="_blank" rel="noopener">free trial</a> (1,000 lookups a month), then paste the API key from your SkyLink account here. It stays in your Google helper.</div>' +
          '<label class="f">SkyLink API key<input type="text" id="slKey" autocomplete="off" autocapitalize="off" spellcheck="false"></label><div class="btns"><button class="btn solid" data-act="slSave">Save key</button></div></div>';
    } else {
      h += '<div class="card stack"><div class="sub">Flight Log reads your flights through a small helper that runs in your own Google account. Follow the <a href="https://github.com/luiserodz93/funsies/blob/main/flights/README.md" target="_blank" rel="noopener">setup guide</a>, then open the link it gives you on this device, or paste it here.</div>' +
        '<label class="f">Connect link<input type="text" inputmode="url" autocapitalize="off" spellcheck="false" id="connIn" placeholder="https://luiserodz93.github.io/funsies/flights/#connect=…" autocomplete="off"></label>' +
        '<button class="btn solid" data-act="connect">Connect</button><div class="small" id="connMsg" role="alert"></div></div>';
    }
    h += '<div class="label">Appearance</div><div class="card" style="padding:4px 16px"><label class="switch"><span>Light or dark</span><select data-theme>' +
      [['auto', 'Same as phone'], ['light', 'Light'], ['dark', 'Dark']].map(function (o) { return '<option value="' + o[0] + '"' + (THEME === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label></div>';
    h += '<div class="label">Versions</div><div class="card" style="padding:4px 16px">';
    if (state.conn && !state.demo) {
      var hv = st.version, behind = helperStale(st);
      h += '<div class="kv"><div class="k">Helper (reads your email)</div><div class="v">' + (hv ? esc(hv) : 'Unknown') + '<small>' +
        (!hv ? 'Open the map to refresh' : hv >= HELPER_VERSION ? 'Up to date' : behind ? 'Version ' + HELPER_VERSION + ' is ready. Steps are at the top' : 'Updating itself to ' + HELPER_VERSION + ', within the hour') + '</small></div></div>';
    }
    h += '<div class="kv"><div class="k">App (this phone)</div><div class="v"><span id="appVer">…</span><small>Updates when you tap "New version ready"</small></div></div></div>';
    h += '<div class="label">Something wrong?</div><div class="card stack"><div class="sub">Send logs makes a report and opens the share sheet, so you can message or email it to whoever set this up for you. It lists versions, errors, your flights, the passenger names and the subjects of emails that need a look. It leaves out email contents, booking codes and keys.</div>' +
      '<div class="btns"><button class="btn solid" data-act="logs">Send logs</button></div><details id="logPrev" hidden><summary>See the report</summary><pre class="small" style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:300px;overflow:auto;margin:10px 0 0"></pre></details></div>';
    h += '<div class="label">About</div><div class="card small" style="line-height:1.5">Maps © <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a>, © <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a>, data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>. Live positions from <a href="https://opensky-network.org" target="_blank" rel="noopener">The OpenSky Network</a>. Flight status from AeroDataBox. Weather from <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a>. Your trips stay in your Google account.' +
      '</div>';
    return h + '</div>';
  }

  function ago(t) {
    var m = Math.round((Date.now() - t) / 60000);
    if (!(m >= 0)) return '';
    if (m < 1) return 'just now'; if (m < 60) return m + ' min ago';
    var h = Math.round(m / 60); return h < 24 ? h + ' h ago' : Math.round(h / 24) + ' d ago';
  }

  /* ------------------------------------------------------------ actions */
  function bindView() {
    bindSheet($('#panel'));
    var p = $('#panel');
    $$('[data-who]').forEach(function (w) { w.onchange = function () { state.who = w.value; LS.set('who', state.who); render(); }; });
    var q = $('#q', p);
    if (q) {
      q.oninput = function () {
        state.q = q.value; var lb = $('#listBody');
        if (lb) { var all = flights(); lb.innerHTML = listBody(sortDown(all.filter(isFlown))); }
      };
      q.onkeydown = function (e) { if (e.key === 'Enter') q.blur(); };
    }
    var av = $('#appVer', p);   // the service worker's cache name carries the app's version
    if (av) appVersion().then(function (v) { av.textContent = v || 'Not installed'; });
    var th = $('[data-theme]', p); if (th) th.onchange = function () { THEME = th.value; LS.set('theme', THEME); applyTheme(); };
    $$('[data-act]', p).forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); act(b.getAttribute('data-act'), b); }); });
    $$('[data-star]', p).forEach(function (b) {
      b.onclick = function () {
        var n = Number(b.getAttribute('data-star'));
        var cur = $$('[data-star][aria-checked="true"]', p)[0];
        if (cur && Number(cur.getAttribute('data-star')) === n) n = 0;
        $$('[data-star]', p).forEach(function (s) {
          var i = Number(s.getAttribute('data-star'));
          s.setAttribute('aria-checked', String(i === n)); s.querySelector('path').style.fill = i <= n ? '#F08C00' : 'var(--star-off)';
        });
        p.setAttribute('data-rating', n);
      };
    });
    $$('[data-tag]', p).forEach(function (b) { b.onclick = function () { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); }; });
    $$('[data-person]', p).forEach(function (b) {
      b.onchange = function () {
        var show = [];
        $$('[data-person]', p).forEach(function (x) { if (x.checked) { var g = people().filter(function (y) { return y.label === x.getAttribute('data-person'); })[0]; if (g) show = show.concat(g.names); } });
        var st = state.data.settings = state.data.settings || {};
        st.prefs = Object.assign({}, st.prefs || {}, { show: show });
        LS.set('data', state.data); drawMap();
        post({ a: 'settings', prefs: st.prefs }).then(function (j) { if (j.ok && j.settings) { state.data.settings = j.settings; LS.set('data', state.data); } }).catch(function (e) { toast(e.message); });
      };
    });
    $$('[data-leave]', p).forEach(function (b) {
      b.onchange = function () {
        var st = state.data.settings = state.data.settings || {}, lv = {};
        $$('[data-leave]', p).forEach(function (x) { if (x.value !== '') lv[x.getAttribute('data-leave')] = Number(x.value); });
        st.prefs = Object.assign({}, st.prefs || {}, { leave: lv });
        LS.set('data', state.data);
        post({ a: 'settings', prefs: st.prefs }).then(function (j) { if (j.ok && j.settings) { state.data.settings = j.settings; LS.set('data', state.data); } toast('Saved'); }).catch(function (e) { toast(e.message); });
      };
    });
    $$('[data-alert]', p).forEach(function (b) {
      b.onchange = function () {
        var al = {}; $$('[data-alert]', p).forEach(function (x) { al[x.getAttribute('data-alert')] = x.checked; });
        post({ a: 'settings', alerts: al }).then(function (j) { state.data.settings = j.settings; LS.set('data', state.data); toast('Alerts saved'); }).catch(function (e) { toast(e.message); });
      };
    });
    $$('[data-fix]', p).forEach(function (b) {
      b.onclick = function () {
        var r = state.data.review.filter(function (x) { return x.id === b.getAttribute('data-fix'); })[0] || {};
        state.addPre = Object.assign({ rid: r.id }, r.guess || {}); state.addPre.dep = (r.guess && r.guess.depLocal || '').slice(11, 16); state.addPre.arr = (r.guess && r.guess.arrLocal || '').slice(11, 16);
        location.hash = 'add';
      };
    });
    $$('[data-ignore]', p).forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-ignore');
        post({ a: 'dismiss', rid: id }).then(function () { state.data.review = state.data.review.filter(function (x) { return x.id !== id; }); LS.set('data', state.data); render(); });
      };
    });
    var pin = $('#photoIn', p); if (pin) pin.onchange = function () { if (pin.files[0]) addPhoto(pin.files[0]); };
    $$('[data-photo]', p).forEach(function (b) {
      showPhoto(b, b.getAttribute('data-photo'));
      b.onclick = function () { if (confirmTwice(b, 'Tap again to remove')) removePhoto(b.getAttribute('data-photo')); };
    });
    $$('[data-open]', p).forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-open'), sec = $('[data-sec="' + k + '"]', p), on = sec.hidden;
        state.open[k] = on; sec.hidden = !on; b.setAttribute('aria-expanded', on);
        if (on) sec.scrollIntoView({ block: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' });
      };
    });
    var num = $('#aNum', p); if (num) num.focus({ preventScroll: true });
  }

  function confirmTwice(b, msg) {
    if (b.getAttribute('data-armed')) return true;
    b.setAttribute('data-armed', '1'); toast(msg);
    setTimeout(function () { b.removeAttribute('data-armed'); }, 3000);
    return false;
  }

  /* ---------- notifications from Flight Log itself (Web Push) */
  var push = { checked: false, endpoint: null };
  function pushSupport() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window) || !window.isSecureContext) {
      var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      return ios && !navigator.standalone ? 'home' : 'none';
    }
    return 'ok';
  }
  function pushCheck() {
    if (push.checked || pushSupport() !== 'ok') return;
    push.checked = true;
    navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (sub) {
      push.endpoint = sub ? sub.endpoint : null;
      var st = ((state.data || {}).settings || {}), pi = st.push || {};
      /* On here but the helper lost it (new helper, reconnect): hand it over again quietly. */
      if (sub && pi.key && !(pi.devices || []).some(function (d) { return d.id === sub.endpoint.slice(-16); })) sendSub(sub).catch(function () {});
      if (state.view === 'settings') render();
    }).catch(function () {});
  }
  function deviceName() {
    var u = navigator.userAgent;
    var d = /iPad/.test(u) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'iPad' : /iPhone/.test(u) ? 'iPhone' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'Computer';
    var br = navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches) ? 'app' : /Edg\//.test(u) ? 'Edge' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : 'browser';
    return d + ' (' + br + ')';
  }
  function keyBytes(b64) {
    var s = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4)), out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }
  function sendSub(sub) {
    return post({ a: 'push', sub: sub.toJSON(), dev: deviceName() }).then(function (j) { state.data.settings = j.settings; LS.set('data', state.data); return j; });
  }
  function pushOn(b) {
    var pi = (((state.data || {}).settings || {}).push) || {};
    if (!pi.key) { toast(pi.error || 'The helper is still updating. Try again in a few minutes.'); return; }
    b.disabled = true;
    /* The permission prompt has to come straight from the tap. */
    var ask = Notification.permission === 'granted' ? Promise.resolve('granted') : new Promise(function (res) { var r = Notification.requestPermission(res); if (r && r.then) r.then(res); });
    ask.then(function (perm) {
      if (perm !== 'granted') throw new Error(perm === 'denied' ? 'Notifications are blocked. Allow them for Flight Log in Settings, Notifications.' : 'Notifications weren\'t allowed.');
      return navigator.serviceWorker.ready;
    }).then(function (reg) {
      var opts = { userVisibleOnly: true, applicationServerKey: keyBytes(pi.key) };
      return reg.pushManager.getSubscription().then(function (old) {
        if (!old) return reg.pushManager.subscribe(opts);
        return old.unsubscribe().catch(function () {}).then(function () { return reg.pushManager.subscribe(opts); });
      });
    }).then(function (sub) { push.endpoint = sub.endpoint; return sendSub(sub); })
      .then(function () { render(); toast('Notifications are on. Tap Send a test.'); })
      .catch(function (e) { b.disabled = false; toast(e && e.message || 'Couldn\'t turn on notifications'); });
  }
  function pushOff(b) {
    b.disabled = true;
    navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (sub) {
      var ep = sub ? sub.endpoint : push.endpoint;
      return (sub ? sub.unsubscribe().catch(function () {}) : Promise.resolve()).then(function () { return ep ? post({ a: 'push', off: ep }) : null; });
    }).then(function (j) {
      push.endpoint = null;
      if (j) { state.data.settings = j.settings; LS.set('data', state.data); }
      render(); toast('Notifications are off on this device');
    }).catch(function (e) { b.disabled = false; toast(e.message); });
  }
  function pushCard(st) {
    if (!(st.version >= 18)) return '<div class="small">Notifications arrive with the next helper update. It loads by itself within the hour.</div>';
    var pi = st.push || {}, devs = pi.devices || [], sup = pushSupport();
    pushCheck();
    var on = push.endpoint && devs.some(function (d) { return d.id === push.endpoint.slice(-16); });
    var others = devs.filter(function (d) { return !push.endpoint || d.id !== push.endpoint.slice(-16); });
    var h = '<div class="card stack">';
    if (sup === 'home') h += '<div class="sub">On iPhone and iPad, notifications work in the Home Screen app. In Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>, open Flight Log from there, and come back to this page.</div>';
    else if (sup === 'none') h += '<div class="sub">This browser can\'t show notifications from Flight Log.</div>';
    else if (pi.error) h += '<div class="sub">' + esc(pi.error) + '</div>';
    else if (on) h += '<div class="sub"><b>Notifications are on</b> for this device. They show on the Lock Screen even when Flight Log is closed, and tapping one opens the flight.</div>' +
      '<div class="btns"><button class="btn solid" data-act="pushTest">Send a test</button><button class="btn ghost" data-act="pushOff">Turn off here</button></div>';
    else h += '<div class="sub">Get gate changes, delays, time to leave and landings as notifications from Flight Log.</div>' +
      '<div class="btns"><button class="btn solid" data-act="pushOn">Turn on notifications</button>' + (devs.length ? '<button class="btn ghost" data-act="pushTest">Send a test</button>' : '') + '</div>';
    if (others.length) h += '<div class="small">Also getting them: ' + others.map(function (d) { return esc(d.dev || 'Device'); }).join(', ') + '.</div>';
    return h + '</div>';
  }

  function act(a, b) {
    if (a === 'yearcard') { shareYearCard(Number(b.getAttribute('data-year')) || 'all', b); return; }
    if (a === 'pushOn') { pushOn(b); return; }
    if (a === 'pushOff') { pushOff(b); return; }
    if (a === 'pushTest') {
      b.disabled = true;
      post({ a: 'alerttest' }).then(function (j) { toast(j.sent > 1 ? 'Test sent to ' + j.sent + ' devices.' : 'Test sent. It should show up in a few seconds.'); })
        .catch(function (e) { toast(e.message); }).then(function () { b.disabled = false; });
      return;
    }
    var f = currentFlight();
    if (a === 'sharepic' && f) { sharePicture(drawFlightCard(f), (f.number + '-' + f.from + '-' + f.to).replace(/\s+/g, '').toLowerCase() + '.png', f.from + ' to ' + f.to, '#flightCardImg', b, 'Share picture'); return; }
    if (a === 'sharetext' && f) { shareMessage(f); return; }
    if (a === 'save' && f) {
      var n = f.notes || {};
      var rating = $('#panel').getAttribute('data-rating');
      var notes = { rating: rating != null ? Number(rating) : (n.rating || 0), tags: $$('[data-tag][aria-pressed="true"]').map(function (x) { return x.getAttribute('data-tag'); }), text: $('#remarks').value, photos: n.photos || [] };
      f.notes = notes; upsert(f);
      var done = function () { $('#savedMsg').textContent = 'Saved'; toast('Notes saved'); };
      if (state.conn && !state.demo) { b.disabled = true; post({ a: 'notes', id: f.id, notes: notes }).then(function (j) { if (j.flight) upsert(j.flight); done(); }).catch(function (e) { toast('Saved on this device. ' + e.message); }).then(function () { b.disabled = false; }); }
      else done();
    }
    if (a === 'logs') {
      /* iPhones may refuse to open the share sheet if the report took a while: then the button asks for one more tap. */
      var send = function () { shareLog().then(function () { logText = ''; b.textContent = 'Send logs'; }, function (e) { if (e && e.name === 'AbortError') return; b.textContent = 'Report ready. Tap to send'; }); };
      if (logText) { send(); return; }
      b.disabled = true; b.textContent = 'Making the report…';
      makeLog().then(function (t) {
        logText = t; b.disabled = false; b.textContent = 'Send logs';
        var d = $('#logPrev'); if (d) { d.hidden = false; $('pre', d).textContent = t; }
        send();
      }).catch(function (e) { b.disabled = false; b.textContent = 'Send logs'; toast(e.message); });
      return;
    }
    if (/^(fa|sl|adb)(Save|Off)$/.test(a)) {
      var svc = a.replace(/(Save|Off)$/, ''), off = /Off$/.test(a);   // fa: FlightAware, sl: SkyLink, adb: AeroDataBox
      var key = off ? '' : ($('#' + svc + 'Key').value || '').trim();
      if (!off && !key) { toast('Paste the key first'); return; }
      b.disabled = true;
      var body = { a: 'settings' }; body[svc + 'Key'] = key;
      post(body).then(function (j) {
        if (!j.ok) { toast(j.error || 'Couldn\'t save'); b.disabled = false; return; }
        if (j.settings && state.data) { state.data.settings = j.settings; LS.set('data', state.data); }
        toast(key ? (svc === 'adb' ? 'Saved. Flight status is on.' : 'Saved. Gates fill in from 12 hours before each flight.') : { sl: 'SkyLink', fa: 'FlightAware', adb: 'AeroDataBox' }[svc] + ' key removed'); render();
      }).catch(function (e) { toast(e.message); b.disabled = false; });
      return;
    }
    if (a === 'editsave' && f) {
      var ed = { seat: $('#eSeat').value.trim().toUpperCase(), terminal: $('#eTerm').value.trim().toUpperCase(), gate: $('#eGate').value.trim().toUpperCase() };
      f.seat = ed.seat; f.seatMine = !!ed.seat; f.dep.terminal = ed.terminal; f.dep.gate = ed.gate; upsert(f); render();
      var st = (state.data && state.data.settings) || {};
      if (state.conn && !state.demo && st.version >= 22) post({ a: 'edit', id: f.id, edit: ed }).then(function (j) { if (j.flight) upsert(j.flight); toast('Saved'); }).catch(function (e) { toast('Saved on this device. ' + e.message); });
      else toast(state.conn && !state.demo ? 'Saved on this device. The helper saves it too once it updates itself.' : 'Saved');
    }
    if (a === 'delete' && f) {
      if (!confirmTwice(b, 'Tap again to remove this flight')) return;
      setFlights(allFlights().filter(function (x) { return x.id !== f.id; }));
      if (state.conn && !state.demo) post({ a: 'delete', id: f.id }).catch(function (e) { toast(e.message); });
      location.hash = state.from || '';
    }
    if (a === 'refresh' && f) {
      b.disabled = true; b.textContent = 'Checking…';
      api('status', { id: f.id, manual: 1 }).then(function (j) { if (j.flight) upsert(j.flight); render(); toast(j.live === false ? 'No live status yet. Your airline emails were checked too.' : 'Status updated'); }).catch(function (e) { toast(e.message); b.disabled = false; });
    }
    if (a === 'scan') {
      b.disabled = true; b.textContent = 'Checking Gmail…';
      api('scan').then(function (j) { state.data = { flights: j.flights, review: j.review, settings: j.settings, at: Date.now() }; LS.set('data', state.data); render(); toast('Gmail checked'); })
        .catch(function (e) { toast(e.message); b.disabled = false; b.textContent = 'Check Gmail now'; });
    }
    if (a === 'disconnect') {
      if (!confirmTwice(b, 'Tap again to disconnect this device')) return;
      state.conn = null; LS.del('conn'); LS.del('data'); state.data = null; render();
    }
    if (a === 'connect') {
      var v = $('#connIn').value;
      if (!connectFrom(v)) { $('#connMsg').textContent = 'That doesn\'t look like the link from the helper.'; return; }
      render();
    }
    if (a === 'add') addFlight(b);
  }

  function connectFrom(s) {
    // Accept the link however it was copied: whole link or just the part after #connect=,
    // encoded once or twice, with spaces, quotes or line breaks around it.
    s = String(s || '').replace(/[\s"'<>]/g, '');
    for (var i = 0; i < 3 && /%[0-9a-f]{2}/i.test(s); i++) { try { s = decodeURIComponent(s); } catch (e) { break; } }
    var at = s.indexOf('connect='); if (at >= 0) s = s.slice(at + 8);
    var m = /(https:\/\/script\.google(?:usercontent)?\.com\/[^|]+)\|([A-Za-z0-9]{20,})/.exec(s);
    if (!m) { toast('That connect link isn\'t right.'); return false; }
    if (/\/dev$/.test(m[1])) { toast('That link has the /dev address. Use the one ending in /exec.'); return false; }
    var parts = [m[1], m[2]];
    state.conn = { url: parts[0], token: parts[1] }; LS.set('conn', state.conn); state.demo = false; LS.set('demo', false);
    toast('Connecting…');
    sync().then(function () { if (state.data) toast('Connected. ' + state.data.flights.length + ' flights.'); });
    return true;
  }

  function addFlight(b) {
    var msg = $('#addMsg');
    var number = $('#aNum').value.trim().toUpperCase().replace(/^([A-Z0-9]{2})\s*0*(\d{1,4})$/, '$1 $2');
    var date = $('#aDate').value, from = $('#aFrom').value.trim().toUpperCase(), to = $('#aTo').value.trim().toUpperCase();
    var dep = $('#aDep').value, arr = $('#aArr').value, seat = $('#aSeat').value.trim().toUpperCase();
    if (!/^[A-Z0-9]{2} \d{1,4}$/.test(number)) { msg.textContent = 'Type the flight number like B6 1104.'; return; }
    if (!date) { msg.textContent = 'Pick the date.'; return; }
    if ((from && !AP(from)) || (to && !AP(to))) { msg.textContent = 'Use 3-letter airport codes, like SJU.'; return; }
    var pre = state.addPre || {};
    if (state.conn && !state.demo) {
      b.disabled = true; msg.textContent = 'Adding…';
      post({ a: pre.rid ? 'fix' : 'add', rid: pre.rid, number: number, date: date, extra: { from: from, to: to, dep: dep, arr: arr, seat: seat } }).then(function (j) {
        upsert(j.flight); state.addPre = null; toast('Added ' + number); location.hash = 'f=' + j.flight.id;
      }).catch(function (e) { msg.textContent = e.message; b.disabled = false; });
      return;
    }
    if (!from || !to) { msg.textContent = 'Add the airports too.'; return; }
    var a = AP(from), c = AP(to);
    var depIso = localIso(date, dep || '12:00', a.tz), arrIso = arr ? localIso(date, arr, c.tz) : new Date(ms(depIso) + (miles(a, c) / 480 + 0.5) * HOUR).toISOString();
    if (ms(arrIso) <= ms(depIso)) arrIso = new Date(ms(arrIso) + DAY).toISOString();
    var f = { id: number.replace(' ', '') + '-' + date, number: number, date: date, from: from, to: to, seat: seat, dep: { sched: depIso }, arr: { sched: arrIso }, status: 'Scheduled',
      airline: { iata: number.split(' ')[0] }, source: { type: 'hand', at: new Date().toISOString() }, notes: { rating: 0, tags: [], text: '', photos: [] }, added: new Date().toISOString() };
    upsert(f); state.addPre = null; toast('Added ' + number); location.hash = 'f=' + f.id;
  }

  function localIso(date, time, tz) {
    var guess = Date.parse(date + 'T' + time + ':00Z');
    return new Date(guess - tzOffsetMin(tz, guess) * 60000).toISOString();
  }

  /* ---- photos: shrunk on the phone, kept in your Google Drive */
  var photoCache = {};
  function showPhoto(el, id) {
    var put = function (src) { el.style.backgroundImage = 'url("' + src + '")'; };
    if (/^data:/.test(id)) return put(id);
    if (photoCache[id]) return put(photoCache[id]);
    if (!state.conn) return;
    api('photo', { f: id }).then(function (j) { if (j.data) { photoCache[id] = j.data; put(j.data); } }).catch(function () {});
  }
  function shrink(file) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        res(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = rej; img.src = url;
    });
  }
  function addPhoto(file) {
    var f = currentFlight(); if (!f) return;
    toast('Adding photo…');
    shrink(file).then(function (data) {
      if (state.conn && !state.demo) return post({ a: 'upload', id: f.id, data: data }).then(function (j) { upsert(j.flight); render(); toast('Photo added'); });
      if (data.length > 600000) data = null;
      f.notes = f.notes || { photos: [] }; f.notes.photos = (f.notes.photos || []).concat(data ? [data] : []); upsert(f); render();
    }).catch(function (e) { toast('Couldn\'t add that photo. ' + (e && e.message || '')); });
  }
  function removePhoto(id) {
    var f = currentFlight(); if (!f) return;
    f.notes.photos = (f.notes.photos || []).filter(function (p) { return p !== id; }); upsert(f); render();
    if (state.conn && !state.demo && !/^data:/.test(id)) post({ a: 'unphoto', id: f.id, f: id }).catch(function (e) { toast(e.message); });
  }

  /* ------------------------------------------------------------ live tracking */
  var liveTimer = null, statusTimer = null;
  function stopLive() { clearInterval(liveTimer); clearInterval(statusTimer); liveTimer = statusTimer = null; }
  function afterFlight() {
    var f = currentFlight(); if (!f) return;
    if (isFlown(f)) loadWeather(f); else loadArrivalWx();
    loadInboundPos(f);
    if (!isLive(f)) return;
    var tick = function () {
      var cur = currentFlight(); if (!cur || state.view !== 'flight') return stopLive();
      if (!isLive(cur)) { stopLive(); sendTrack(cur); render(); return; }
      var done = function (pos) {
        placePlane(cur, pos);
        var pr = $('#prog'); if (pr) pr.style.width = Math.round(progress(cur) * 100) + '%';
        var lb = $('#livebits');
        if (lb) lb.textContent = [dur(arrT(cur) - Date.now()) + ' left', pos && pos.live && pos.altFt ? pos.altFt.toLocaleString() + ' ft' : '', pos && pos.live && pos.mph ? pos.mph + ' mph' : '', pos && pos.live ? 'Live' : 'Estimated: no live signal here'].filter(Boolean).join(' · ');
        if (pos && pos.live) {
          var tr = LS.get('track.' + cur.id, []), last = tr[tr.length - 1];
          if (!last || pos.at - last[0] >= 30) { tr.push([pos.at, pos.lon, pos.lat, pos.altFt]); LS.set('track.' + cur.id, tr.slice(-1500)); }
        }
      };
      if (state.conn && !state.demo) api('pos', { id: cur.id }).then(done).catch(function () { done(null); });
      else done(null);
    };
    tick();
    liveTimer = setInterval(tick, 15000);
    if (state.conn && !state.demo) statusTimer = setInterval(function () { api('status', { id: f.id }).then(function (j) { if (j.flight) upsert(j.flight); }).catch(function () {}); }, 10 * 60000);
  }
  function sendTrack(f) {
    var tr = LS.get('track.' + f.id, []);
    if (tr.length > 3 && state.conn && !state.demo) post({ a: 'track', id: f.id, points: tr }).catch(function () {});
  }

  /* ------------------------------------------------------------ start */
  function start() {
    loadAirports().then(function () {
      if (!state.conn && !LS.get('seenIntro', false)) { LS.set('seenIntro', true); }
      route();
      initMap();
      if (state.conn) sync(true);
    }).catch(function () { $('#panel').innerHTML = '<div class="empty">Couldn\'t load. Check your connection and reopen.</div>'; });
    window.addEventListener('hashchange', route);
    if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', function (e) {
      var u = e.data && e.data.open; if (typeof u === 'string' && u.indexOf('#') >= 0) location.hash = u.slice(u.indexOf('#') + 1);
    });
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (map) map.resize(); drawMap(); }, 150); });
    /* while the helper is reading older emails, refresh every minute so past years fill in */
    setInterval(function () {
      if (!document.hidden && state.conn && !state.demo && state.data && state.data.settings && state.data.settings.importing) { sync(true); pushImport(); }
    }, 60000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && state.conn && Date.now() - ((state.data && state.data.at) || 0) > 2 * 60000) sync(true); });
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      /* "New version ready. Tap to update" comes from the shared ../update.js. */
      navigator.serviceWorker.register('sw.js').catch(function () {});
    }
  }
  start();
})();
