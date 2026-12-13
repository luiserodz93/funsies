/**
 * Flight Log helper. Runs in your own Google account.
 *
 * What it does:
 *  - Once a day (around 6 AM), reads new airline / travel-site emails in Gmail and adds the flights it
 *    finds. Opening the app also checks Gmail if the last check is more than 12 hours old.
 *  - Only around a trip (from about a day before until landing) it also runs every 10 minutes to keep
 *    gate, delays and the plane up to date and send alerts if you turned them on. On other days it
 *    runs once a day and nothing more.
 *  - Answers the Flight Log app (your funsies site) through a private link that needs your token.
 *
 * Your flights are stored in a Google Sheet called "Flight Log data" in your Drive, and photos in a
 * Drive folder called "Flight Log photos". Nothing is stored on GitHub.
 *
 * Setup: see flights/README.md. In short: paste this file, run setup(), deploy as a web app,
 * then open the link that setup() prints.
 */

var SITE = 'https://luiserodz93.github.io/funsies/flights/';
var PROPS = PropertiesService.getScriptProperties();
var VERSION = 1;

/* ------------------------------------------------------------------ setup */

/** Run this once from the editor (select "setup" in the menu, then Run). */
function setup() {
  if (!prop_('TOKEN')) PROPS.setProperty('TOKEN', Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().slice(0, 8));
  if (!prop_('ALERTS')) PROPS.setProperty('ALERTS', JSON.stringify({ added: true, gate: true, delay: true, cancel: true, dayBefore: false, landed: false }));
  if (!prop_('ADB_LIMIT')) PROPS.setProperty('ADB_LIMIT', '250');
  book_();
  photoFolder_();
  ScriptApp.getProjectTriggers().forEach(function (t) {
    var f = t.getHandlerFunction();
    if (f === 'scanMail' || f === 'watchFlights' || f === 'dailyRun' || f === 'importOldContinue') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('dailyRun').timeBased().everyDays(1).atHour(6).create();
  gmailList_('in:inbox', 1); // checks Gmail read access during setup
  Logger.log('Setup done. Now deploy as a web app (Deploy > New deployment > Web app), then run showLink().');
  try { scanMail(); } catch (e) { Logger.log('First scan: ' + e); }
  try { ensureWatch_(); } catch (e) { Logger.log('Watch: ' + e); }
}

/** Runs once a day: checks Gmail, updates flights, and turns the 10-minute watcher on or off. */
function dailyRun() {
  try { scanMail(); } catch (e) { Logger.log('Scan: ' + e); }
  try { watchFlights(); } catch (e) { Logger.log('Watch: ' + e); }
}

/** The 10-minute watcher only exists from about 30 hours before a flight until it lands. */
function ensureWatch_() {
  var now = Date.now(), need = loadFlights_().some(function (f) {
    if (f.status === 'Cancelled') return false;
    var dep = new Date(f.dep.rev || f.dep.sched).getTime(), arr = new Date(f.arr.act || f.arr.rev || f.arr.sched).getTime();
    return dep - now < 30 * 3600e3 && now < arr + 60 * 60e3;
  });
  var have = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'watchFlights'; });
  if (need && !have.length) ScriptApp.newTrigger('watchFlights').timeBased().everyMinutes(10).create();
  if (!need) have.forEach(function (t) { ScriptApp.deleteTrigger(t); });
}

/** After deploying, run this to get the link that connects your phone. */
function showLink() {
  // Run from the editor, getUrl() often gives the /dev test address, which the app can't use.
  var url = prop_('WEB_APP_URL') || ScriptApp.getService().getUrl() || '';
  if (!url) { Logger.log('Deploy as a web app first (Deploy > New deployment > Web app).'); return; }
  if (/\/dev$/.test(url)) {
    Logger.log('Google gave the /dev test address. Copy the Web app URL ending in /exec (Deploy > Manage deployments), ' +
      'add it in Project Settings > Script properties as WEB_APP_URL, then run showLink again.');
    return;
  }
  var link = SITE + '#connect=' + encodeURIComponent(url) + '|' + prop_('TOKEN');
  Logger.log('Open this link on your iPhone (and computer) to connect Flight Log:\n' + link);
  return link;
}

/** Look through older emails (the last 3 years) for past flights. Runs in batches until done. */
function importOld() {
  PROPS.setProperty('IMPORT_START', 'start');
  importOldContinue();
}

function importOldContinue() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'importOldContinue') ScriptApp.deleteTrigger(t); });
  var page = prop_('IMPORT_START'), batch = 80;
  var res = gmailList_(QUERY_ + ' newer_than:3y', batch, page && page !== 'start' ? page : '');
  var n = processMessages_(res.msgs, { old: true });
  Logger.log('Checked ' + res.msgs.length + ' emails, added ' + n + ' flights.');
  if (res.next) {
    PROPS.setProperty('IMPORT_START', res.next);
    ScriptApp.newTrigger('importOldContinue').timeBased().after(60 * 1000).create();
  } else {
    PROPS.deleteProperty('IMPORT_START');
    Logger.log('Old emails done.');
  }
}

function prop_(k) { return PROPS.getProperty(k) || ''; }

/* ------------------------------------------------- Gmail, read-only */
/* Uses the Gmail API with the gmail.readonly permission (see appsscript.json), so the helper can
   read email but can't send, change or delete anything. */

function gmailFetch_(path) {
  var r = UrlFetchApp.fetch('https://gmail.googleapis.com/gmail/v1/users/me/' + path, {
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true
  });
  if (r.getResponseCode() !== 200) {
    var t = r.getContentText();
    if (/has not been used|is disabled|SERVICE_DISABLED/.test(t)) throw new Error('Gmail API is off. In the editor click + next to Services, add Gmail API, then run setup again.');
    if (r.getResponseCode() === 403) throw new Error('No Gmail permission. Paste appsscript.json from flights/apps-script (see the setup guide), then run setup again.');
    throw new Error('Gmail ' + r.getResponseCode() + ': ' + t.slice(0, 200));
  }
  return JSON.parse(r.getContentText());
}

/** Finds emails. Returns light messages that load their content only when read. */
function gmailList_(q, max, pageToken) {
  var j = gmailFetch_('messages?maxResults=' + max + '&q=' + encodeURIComponent(q) + (pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : ''));
  return { msgs: (j.messages || []).map(function (m) { return gmailMsg_(m.id); }), next: j.nextPageToken || '' };
}

function gmailMsg_(id) {
  var full = null;
  function load() {
    if (full) return full;
    var j = gmailFetch_('messages/' + id + '?format=full'), hd = {}, out = { html: '', text: '' };
    ((j.payload && j.payload.headers) || []).forEach(function (h) { hd[h.name.toLowerCase()] = h.value; });
    (function walk(p) {
      if (!p) return;
      var type = (p.mimeType || '').toLowerCase();
      if (p.body && p.body.data && (type === 'text/html' || type === 'text/plain')) {
        var ct = ''; (p.headers || []).forEach(function (h) { if (h.name.toLowerCase() === 'content-type') ct = h.value; });
        var cs = (/charset="?([\w-]+)/i.exec(ct) || [])[1] || 'UTF-8', body;
        try { body = Utilities.newBlob(Utilities.base64DecodeWebSafe(p.body.data)).getDataAsString(cs); }
        catch (e) { body = Utilities.newBlob(Utilities.base64DecodeWebSafe(p.body.data)).getDataAsString('UTF-8'); }
        if (type === 'text/html' && !out.html) out.html = body;
        if (type === 'text/plain' && !out.text) out.text = body;
      }
      (p.parts || []).forEach(walk);
    })(j.payload);
    full = { subject: hd.subject || '', from: hd.from || '', date: new Date(Number(j.internalDate) || Date.parse(hd.date) || Date.now()), html: out.html, text: out.text };
    return full;
  }
  return {
    getId: function () { return id; },
    getSubject: function () { return load().subject; },
    getFrom: function () { return load().from; },
    getDate: function () { return load().date; },
    getBody: function () { return load().html; },
    getPlainBody: function () { return load().text; }
  };
}

/* ---------------------------------------------------------------- storage */

var COLS = ['id', 'date', 'flight', 'from', 'to', 'status', 'data'];

function book_() {
  var id = prop_('SHEET_ID'), ss = null;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create('Flight Log data');
    PROPS.setProperty('SHEET_ID', ss.getId());
  }
  ensureSheet_(ss, 'Flights', COLS);
  ensureSheet_(ss, 'Review', ['id', 'when', 'subject', 'link', 'guess', 'state']);
  ensureSheet_(ss, 'Seen', ['messageId', 'when']);
  var def = ss.getSheetByName('Sheet1');
  if (def && ss.getSheets().length > 1) ss.deleteSheet(def);
  return ss;
}

function ensureSheet_(ss, name, head) {
  var sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(head); sh.setFrozenRows(1); }
  return sh;
}

function loadFlights_() {
  var sh = book_().getSheetByName('Flights');
  var n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 7, n, 1).getValues().map(function (r) {
    try { return JSON.parse(r[0]); } catch (e) { return null; }
  }).filter(Boolean);
}

function saveFlights_(list) {
  var sh = book_().getSheetByName('Flights');
  list.sort(function (a, b) { return (a.dep && a.dep.sched || a.date).localeCompare(b.dep && b.dep.sched || b.date); });
  var rows = list.map(function (f) {
    return [f.id, f.date, f.number, f.from || '', f.to || '', f.status || '', JSON.stringify(f)];
  });
  var last = sh.getLastRow();
  if (last > 1) sh.getRange(2, 1, last - 1, COLS.length).clearContent();
  if (rows.length) sh.getRange(2, 1, rows.length, COLS.length).setValues(rows);
}

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function loadReview_() {
  var sh = book_().getSheetByName('Review');
  var n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, 6).getValues().map(function (r) {
    var g = {}; try { g = JSON.parse(r[4] || '{}'); } catch (e) {}
    return { id: String(r[0]), when: r[1] ? new Date(r[1]).toISOString() : '', subject: r[2], link: r[3], guess: g, state: r[5] };
  }).filter(function (x) { return x.state === 'open'; });
}

function addReview_(msg, guess) {
  var sh = book_().getSheetByName('Review');
  sh.appendRow([msg.getId(), msg.getDate(), msg.getSubject(), 'https://mail.google.com/mail/u/0/#all/' + msg.getId(), JSON.stringify(guess || {}), 'open']);
}

function setReviewState_(id, state) {
  var sh = book_().getSheetByName('Review');
  var n = sh.getLastRow() - 1;
  if (n < 1) return;
  var ids = sh.getRange(2, 1, n, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) sh.getRange(i + 2, 6).setValue(state);
}

function seenSet_() {
  var sh = book_().getSheetByName('Seen');
  var n = sh.getLastRow() - 1, s = {};
  if (n > 0) sh.getRange(2, 1, n, 1).getValues().forEach(function (r) { s[r[0]] = 1; });
  return s;
}

function photoFolder_() {
  var id = prop_('PHOTO_FOLDER');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder('Flight Log photos');
  PROPS.setProperty('PHOTO_FOLDER', f.getId());
  return f;
}

/* -------------------------------------------------------------- web app */

function doGet(e) { return handle_(e && e.parameter || {}, null); }

function doPost(e) {
  var body = {};
  try { body = JSON.parse(e.postData.contents || '{}'); } catch (err) {}
  var p = e && e.parameter || {};
  return handle_(p, body);
}

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function handle_(p, body) {
  var token = (body && body.t) || p.t;
  if (!token || token !== prop_('TOKEN')) return out_({ ok: false, error: 'bad token' });
  var a = (body && body.a) || p.a || 'list';
  try {
    if (a === 'list') return out_(listPayload_());
    if (a === 'scan') { scanMail(); try { ensureWatch_(); } catch (e) {} return out_(listPayload_()); }
    if (a === 'status') return out_({ ok: true, flight: refreshOne_(p.id, true) });
    if (a === 'pos') return out_(position_(p.id));
    if (a === 'photo') return out_(getPhoto_(p.f));
    if (a === 'add') { var added = addByHand_(body.number, body.date, body.extra); try { ensureWatch_(); } catch (e) {} return out_(added); }
    if (a === 'notes') return out_(saveNotes_(body.id, body.notes));
    if (a === 'delete') return out_(withLock_(function () {
      var list = loadFlights_().filter(function (f) { return f.id !== body.id; });
      saveFlights_(list); return { ok: true };
    }));
    if (a === 'track') return out_(saveTrack_(body.id, body.points));
    if (a === 'upload') return out_(uploadPhoto_(body.id, body.data));
    if (a === 'unphoto') return out_(removePhoto_(body.id, body.f));
    if (a === 'dismiss') { setReviewState_(body.rid, 'ignored'); return out_({ ok: true }); }
    if (a === 'fix') {
      var r = addByHand_(body.number, body.date, body.extra);
      if (r.ok) setReviewState_(body.rid, 'fixed');
      return out_(r);
    }
    if (a === 'settings') {
      if (body.alerts) PROPS.setProperty('ALERTS', JSON.stringify(body.alerts));
      return out_({ ok: true, settings: settings_() });
    }
    return out_({ ok: false, error: 'unknown action' });
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err) });
  }
}

function settings_() {
  return {
    version: VERSION,
    alerts: JSON.parse(prop_('ALERTS') || '{}'),
    ntfy: !!prop_('NTFY_TOPIC'),
    statusService: !!prop_('AERODATABOX_KEY'),
    statusUsed: Number(prop_('ADB_USED_' + monthKey_()) || 0),
    statusLimit: Number(prop_('ADB_LIMIT') || 250),
    opensky: !!prop_('OPENSKY_CLIENT_ID'),
    lastScan: prop_('LAST_SCAN'),
    importing: !!prop_('IMPORT_START')
  };
}

function listPayload_() {
  return { ok: true, flights: loadFlights_(), review: loadReview_(), settings: settings_() };
}

/* ---------------------------------------------------------- Gmail scan */

var QUERY_ = '{subject:confirmation subject:confirmed subject:itinerary subject:"e-ticket" subject:eticket subject:booking ' +
  'subject:reservation subject:trip subject:flight subject:reserva subject:confirmación subject:itinerario subject:vuelo ' +
  'subject:"schedule change" subject:"cambio" subject:cancel subject:cancelado subject:receipt subject:recibo} ' +
  '{flight vuelo airline aerolínea airport aeropuerto} -in:spam -in:trash';

/** Runs once a day, when the app asks (Check Gmail now, or on open after 12 hours). */
function scanMail() {
  processMessages_(gmailList_(QUERY_ + ' newer_than:9d', 100).msgs, {});
  PROPS.setProperty('LAST_SCAN', new Date().toISOString());
}

function processMessages_(msgs, opt) {
  var seen = seenSet_(), added = 0, seenSh = book_().getSheetByName('Seen');
  msgs.forEach(function (msg) {
    var mid = msg.getId();
    if (seen[mid]) return;
    seen[mid] = 1;
    try { added += handleMessage_(msg, opt); } catch (e) { Logger.log('Email ' + mid + ': ' + e); }
    seenSh.appendRow([mid, new Date()]);
  });
  return added;
}

function handleMessage_(msg, opt) {
  var subject = msg.getSubject() || '';
  var html = '';
  try { html = msg.getBody() || ''; } catch (e) {}
  var text = '';
  try { text = msg.getPlainBody() || ''; } catch (e) {}
  if (!text) text = htmlToText_(html);
  var found = parseEmail_(subject, html, text, msg.getDate(), String(msg.getFrom() || ''));
  if (!found.segments.length) {
    if (found.strong) addReview_(msg, { conf: found.conf });
    return 0;
  }
  var source = { type: 'gmail', subject: subject.slice(0, 140), msgId: msg.getId(), from: String(msg.getFrom()).replace(/<.*>/, '').trim().slice(0, 60), at: msg.getDate().toISOString() };
  var n = 0;
  withLock_(function () {
    var list = loadFlights_();
    var cancelled = /cancel(l)?ed|has been cancel|cancelaci[oó]n de (su )?vuelo|vuelo cancelado|fue cancelado/i.test(subject);
    if (cancelled && found.conf) {
      list.forEach(function (f) { if (f.conf === found.conf && isFuture_(f)) { f.status = 'Cancelled'; notify_('cancel', f, f.number + ' ' + f.from + '→' + f.to + ' was cancelled'); } });
      saveFlights_(list);
      return;
    }
    var changed = /change|changed|update|updated|new itinerary|cambio|modificad|reprogramad/i.test(subject);
    var ids = {};
    found.segments.forEach(function (seg) {
      var f = buildFlight_(seg, opt);
      if (!f) { addReview_(msg, seg); return; }
      f.source = source;
      if (found.conf && !f.conf) f.conf = found.conf;
      ids[f.id] = 1;
      var old = list.filter(function (x) { return x.id === f.id; })[0];
      if (old) {
        merge_(old, f);
      } else {
        list.push(f); n++;
        if (!opt.old && isFuture_(f)) notify_('added', f, 'Added ' + f.number + ' ' + f.from + '→' + f.to + ', ' + niceDate_(f));
      }
    });
    if (changed && found.conf) {
      list = list.filter(function (x) { return !(x.conf === found.conf && isFuture_(x) && !ids[x.id] && x.source && x.source.type === 'gmail'); });
    }
    saveFlights_(list);
  });
  return n;
}

function merge_(old, f) {
  ['from', 'to', 'seat', 'conf', 'cabin'].forEach(function (k) { if (f[k] && !old[k]) old[k] = f[k]; });
  if (f.seat) old.seat = f.seat;
  if (f.dep && f.dep.sched && !old.statusAt) old.dep = f.dep;
  if (f.arr && f.arr.sched && !old.statusAt) old.arr = f.arr;
  if (old.status === 'Cancelled' && f.status !== 'Cancelled') old.status = f.status || 'Scheduled';
}

function isFuture_(f) {
  var t = f.arr && (f.arr.act || f.arr.rev || f.arr.sched) || (f.date + 'T23:59:00Z');
  return new Date(t).getTime() > Date.now() - 3 * 3600 * 1000;
}

function niceDate_(f) {
  var tz = (airport_(f.from) || [])[5] || 'America/Puerto_Rico';
  var d = f.dep && f.dep.sched ? new Date(f.dep.sched) : new Date(f.date + 'T12:00:00Z');
  return Utilities.formatDate(d, tz, f.dep && f.dep.sched ? 'EEE MMM d, h:mm a' : 'EEE MMM d');
}

/* -------------------------------------------------------- email parsing */

function htmlToText_(html) {
  return String(html || '')
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|tr|li|h\d)>/gi, '\n').replace(/<\/t[dh]>/gi, ' | ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(Number(n)); });
}

function decodeEntities_(s) {
  return s.replace(/&quot;/g, '"').replace(/&#34;/g, '"').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

function parseEmail_(subject, html, text, mailDate, sender) {
  var res = { segments: [], conf: '', strong: false };
  /* 1. Structured data that airlines put in emails for Gmail (schema.org FlightReservation). */
  var re = /<script[^>]*type=["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi, m;
  while ((m = re.exec(html))) {
    var data = null;
    try { data = JSON.parse(m[1]); } catch (e) { try { data = JSON.parse(decodeEntities_(m[1])); } catch (e2) {} }
    if (!data) continue;
    walk_(data, function (o) {
      if (!o || typeof o !== 'object') return;
      var t = [].concat(o['@type'] || []).join(' ');
      if (!/FlightReservation/.test(t)) return;
      var fl = o.reservationFor || {};
      var al = fl.airline || {};
      var code = al.iataCode || '';
      var num = String(fl.flightNumber || '').replace(/\s+/g, '');
      if (code && num.indexOf(code) === 0) num = num.slice(code.length);
      if (!code) { var mm = /^([A-Z0-9]{2})(\d{1,4})$/.exec(num); if (mm) { code = mm[1]; num = mm[2]; } }
      if (!code || !/^\d{1,4}$/.test(num)) return;
      var dep = fl.departureAirport || {}, arr = fl.arrivalAirport || {};
      var seat = (o.airplaneSeat) || (o.reservedTicket && o.reservedTicket.ticketedSeat && o.reservedTicket.ticketedSeat.seatNumber) || '';
      var depT = fl.departureTime || '', arrT = fl.arrivalTime || '';
      res.segments.push({
        number: code + ' ' + Number(num), airlineName: al.name || '', from: dep.iataCode || '', to: arr.iataCode || '',
        date: String(depT).slice(0, 10), depLocal: depT, arrLocal: arrT, seat: typeof seat === 'string' ? seat : '',
        conf: o.reservationNumber || '', cancelled: /Cancel/i.test(String(o.reservationStatus || '')), structured: true
      });
      if (o.reservationNumber) res.conf = o.reservationNumber;
    });
  }
  /* 2. Plain text: flight numbers with dates and airport codes near them. */
  var flat = String(text || '').replace(/ /g, ' ').replace(/[ \t]+/g, ' ');
  var cm = /(confirmation|confirmaci[oó]n|record locator|booking (reference|code)|reservation (code|number)|c[oó]digo de reserva|localizador|PNR)\s*(code|number|n[uú]mero|#|no\.?)?\s*(is)?\s*[:#]?\s*([A-Z0-9]{6})\b/i.exec(flat);
  if (cm) { res.conf = res.conf || cm[6].toUpperCase(); res.strong = true; }
  if (!res.segments.length) res.segments = textSegments_(flat, mailDate, guessAirline_(subject + ' ' + (sender || '') + ' ' + flat.slice(0, 1500)));
  if (res.segments.length) res.strong = true;
  var seatM = flat.match(/\bseats?\s*(assignment|number|:)?\s*:?\s*(\d{1,2}[A-K])\b/gi);
  if (seatM && seatM.length === 1 && res.segments.length === 1 && !res.segments[0].seat) {
    res.segments[0].seat = seatM[0].replace(/.*?(\d{1,2}[A-K])$/i, '$1').toUpperCase();
  }
  return res;
}

function walk_(o, fn) {
  if (Array.isArray(o)) { o.forEach(function (x) { walk_(x, fn); }); return; }
  if (!o || typeof o !== 'object') return;
  fn(o);
  Object.keys(o).forEach(function (k) { if (o[k] && typeof o[k] === 'object') walk_(o[k], fn); });
}

var AIRLINE_NAMES_ = [['jetblue', 'B6'], ['american airlines', 'AA'], ['aa.com', 'AA'], ['spirit', 'NK'], ['delta', 'DL'], ['united', 'UA'],
  ['southwest', 'WN'], ['frontier', 'F9'], ['alaska', 'AS'], ['allegiant', 'G4'], ['hawaiian', 'HA'], ['sun country', 'SY'], ['breeze', 'MX'],
  ['iberia', 'IB'], ['air europa', 'UX'], ['level', 'LV'], ['vueling', 'VY'], ['avianca', 'AV'], ['copa', 'CM'], ['aeromexico', 'AM'], ['volaris', 'Y4'],
  ['air canada', 'AC'], ['westjet', 'WS'], ['british airways', 'BA'], ['lufthansa', 'LH'], ['air france', 'AF'], ['klm', 'KL'], ['tap air', 'TP'],
  ['cape air', '9K'], ['seaborne', 'BB'], ['silver airways', '3M'], ['intercaribbean', 'JY'], ['latam', 'LA'], ['arajet', 'DM'], ['emirates', 'EK'], ['turkish', 'TK']];

function guessAirline_(s) {
  s = String(s || '').toLowerCase();
  for (var i = 0; i < AIRLINE_NAMES_.length; i++) if (s.indexOf(AIRLINE_NAMES_[i][0]) >= 0) return AIRLINE_NAMES_[i][1];
  return '';
}

var AIRLINES_ = ('AA AS B6 DL F9 G4 HA NK UA WN SY MX XP Y4 VB 4O AM AC WS PD TS F8 AV CM LA JJ H2 AR UX IB I2 VY V7 BA VS AF KL LH LX OS SN AZ TP EI FR U2 W6 DY D8 SK AY TK EK QR EY SV MS ET RJ ' +
  'KE OZ NH JL CX SQ QF NZ VA CI BR CA MU CZ HU AI 6E BW UP 2K Q6 DM 7I LI WM S4 TX 3S PU BT LO OK RO A3 FI EW DE 4Y SR 9K C6 2W MY ZF').split(' ');
var NOT_AIRPORTS_ = ('THE AND FOR YOU ARE ALL NEW ONE TWO OUR NOT WAS HAS ANY BUT CAN WHO MAY USD EUR PDF FAQ VIP TSA CBP ' +
  'SAT SUN MON TUE WED THU FRI JAN FEB MAR APR JUN JUL AUG SEP OCT NOV DEC DOM LUN MIE JUE VIE SAB ENE ABR AGO SEPT DIC ' +
  'AIR APP BAG GET USE SEE PER VIA TAX FEE NON YES MRS MSR MIS DES LAS LOS UNA CON POR SUS DEL').split(' ');

function airportCodes_() {
  var c = CacheService.getScriptCache();
  var s = c.get('IATA');
  if (!s) {
    var all = JSON.parse(UrlFetchApp.fetch(SITE + 'airports.json').getContentText());
    s = Object.keys(all).join(' ');
    c.put('IATA', s, 21600);
  }
  return s;
}

var AIRPORT_CACHE_ = null;
function airport_(code) {
  if (!code) return null;
  if (!AIRPORT_CACHE_) {
    var c = CacheService.getScriptCache(), hit = c.get('AP_' + code);
    if (hit) return JSON.parse(hit);
    AIRPORT_CACHE_ = JSON.parse(UrlFetchApp.fetch(SITE + 'airports.json').getContentText());
  }
  var a = AIRPORT_CACHE_[code] || null;
  if (a) CacheService.getScriptCache().put('AP_' + code, JSON.stringify(a), 21600);
  return a;
}

var MONTHS_ = { jan: 1, ene: 1, feb: 2, mar: 3, apr: 4, abr: 4, may: 5, jun: 6, jul: 7, aug: 8, ago: 8, sep: 9, set: 9, oct: 10, nov: 11, dec: 12, dic: 12 };
var MONTHS_ES_ = { enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12 };

function findDates_(s, mailDate) {
  var out = [], m;
  var mon = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|ene(?:ro)?|abr(?:il)?|ago(?:sto)?|dic(?:iembre)?|febrero|marzo|mayo|junio|julio|septiembre|setiembre|octubre|noviembre)';
  var rs = [
    [new RegExp('\\b' + mon + '\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s*(\\d{4})?', 'gi'), function (m) { return [m[2], mon_(m[1]), m[3]]; }],
    [new RegExp('\\b(\\d{1,2})\\s+(?:de\\s+)?' + mon + '\\.?,?\\s*(?:de\\s+)?(\\d{4})?', 'gi'), function (m) { return [m[1], mon_(m[2]), m[3]]; }],
    [/\b(\d{4})-(\d{2})-(\d{2})\b/g, function (m) { return [m[3], Number(m[2]), m[1]]; }],
    [/\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/g, function (m) { return [m[2], Number(m[1]), m[3]]; }]
  ];
  rs.forEach(function (pair) {
    var r = pair[0];
    while ((m = r.exec(s))) {
      var p = pair[1](m), day = Number(p[0]), month = p[1], year = p[2] ? Number(p[2]) : 0;
      if (year && year < 100) year += 2000;
      if (!month || day < 1 || day > 31) continue;
      if (!year) {
        var md = mailDate || new Date();
        year = md.getFullYear();
        var guess = new Date(year, month - 1, day);
        if (guess.getTime() < md.getTime() - 7 * 864e5) year++;
      }
      out.push({ at: m.index, iso: year + '-' + pad_(month) + '-' + pad_(day) });
    }
  });
  return out.sort(function (a, b) { return a.at - b.at; });
}

function mon_(s) {
  s = String(s || '').toLowerCase();
  if (MONTHS_ES_[s]) return MONTHS_ES_[s];
  return MONTHS_[s.slice(0, 3)] || 0;
}

function pad_(n) { return (n < 10 ? '0' : '') + n; }

function findTimes_(s) {
  var out = [], m, r = /\b([01]?\d|2[0-3])[:h]([0-5]\d)\s*([ap]\.?\s?m\.?)?/gi;
  while ((m = r.exec(s))) {
    var h = Number(m[1]), mi = Number(m[2]), ap = (m[3] || '').toLowerCase().replace(/[^ap]/g, '');
    if (ap === 'p' && h < 12) h += 12;
    if (ap === 'a' && h === 12) h = 0;
    out.push({ at: m.index, hm: pad_(h) + ':' + pad_(mi) });
  }
  return out;
}

function textSegments_(flat, mailDate, defCode) {
  var codes = ' ' + airportCodes_() + ' ';
  var segs = [], seen = {}, m;
  var r = /\b(?:(?:flight|vuelo|flt)\.?\s*(?:number|n[uú]mero|no\.?|#)?\s*:?\s*)?(?:([A-Z][A-Z0-9]|[0-9][A-Z])\s?)?(\d{1,4})\b/gi;
  while ((m = r.exec(flat))) {
    var code = (m[1] || '').toUpperCase(), num = Number(m[2]);
    if (!m[1] || (m[1] !== code)) {
      if (!/flight|vuelo|flt/i.test(m[0]) || !defCode) continue;
      code = defCode;
    }
    var said = /flight|vuelo|flt/i.test(m[0]);
    if (AIRLINES_.indexOf(code) < 0 && !said) continue;
    if (num === 0) continue;
    var a = Math.max(0, m.index - 260), b = Math.min(flat.length, m.index + 420);
    var win = flat.slice(a, b), pos = m.index - a;
    var dates = findDates_(win, mailDate);
    if (!dates.length) continue;
    var date = nearest_(dates, pos).iso;
    var aps = [], am, ar = /\b([A-Z]{3})\b/g;
    while ((am = ar.exec(win))) {
      var c = am[1];
      if (NOT_AIRPORTS_.indexOf(c) >= 0 || codes.indexOf(' ' + c + ' ') < 0) continue;
      if (c === code + String(num).charAt(0)) continue;
      aps.push({ at: am.index, c: c });
    }
    var after = aps.filter(function (x) { return x.at > pos; });
    var pick = after.length >= 2 ? after : aps;
    var from = '', to = '';
    for (var i = 0; i < pick.length; i++) {
      if (!from) from = pick[i].c; else if (pick[i].c !== from) { to = pick[i].c; break; }
    }
    var times = findTimes_(win).filter(function (t) { return t.at > pos; });
    var key = code + num + date;
    if (seen[key]) continue;
    seen[key] = 1;
    segs.push({ number: code + ' ' + num, from: from, to: to, date: date,
      depLocal: times[0] ? date + 'T' + times[0].hm : '', arrLocal: times[1] ? date + 'T' + times[1].hm : '' });
  }
  return segs.slice(0, 12);
}

function nearest_(list, pos) {
  var best = list[0], d = 1e9;
  list.forEach(function (x) { var dd = Math.abs(x.at - pos) + (x.at < pos ? 40 : 0); if (dd < d) { d = dd; best = x; } });
  return best;
}

/* ------------------------------------------------- building a flight */

function flightId_(number, date) { return String(number).replace(/\s+/g, '') + '-' + date; }

/** Turns what the email said into a flight, using the flight-status service when it can. */
function buildFlight_(seg, opt) {
  if (!seg.number || !/^\d{4}-\d{2}-\d{2}$/.test(seg.date || '')) return null;
  var f = {
    id: flightId_(seg.number, seg.date), number: seg.number, date: seg.date,
    airline: { iata: seg.number.split(' ')[0], name: seg.airlineName || '' },
    from: seg.from || '', to: seg.to || '', seat: seg.seat || '', conf: seg.conf || '',
    dep: {}, arr: {}, status: seg.cancelled ? 'Cancelled' : 'Scheduled', added: new Date().toISOString(), notes: { rating: 0, tags: [], text: '', photos: [] }
  };
  if (seg.depLocal) f.dep.sched = localToUtc_(seg.depLocal, f.from);
  if (seg.arrLocal) f.arr.sched = localToUtc_(seg.arrLocal, f.to);
  var recent = new Date(seg.date).getTime() > Date.now() - 20 * 864e5;
  if (!opt.old || recent) {
    var st = lookup_(seg.number, seg.date);
    if (st) applyStatus_(f, st, true);
  }
  if (!f.from || !f.to) return null;
  if (!airport_(f.from) || !airport_(f.to)) return null;
  if (!f.dep.sched) f.dep.sched = localToUtc_(seg.date + 'T12:00', f.from);
  for (var k = 0; k < 2 && f.arr.sched && f.arr.sched <= f.dep.sched && seg.arrLocal && !/[zZ]|[+-]\d{2}:?\d{2}$/.test(seg.arrLocal); k++) {
    f.arr.sched = new Date(new Date(f.arr.sched).getTime() + 864e5).toISOString(); /* lands the next day */
  }
  if (!f.arr.sched || f.arr.sched <= f.dep.sched) {
    var dist = gcMiles_(airport_(f.from), airport_(f.to));
    f.arr.sched = new Date(new Date(f.dep.sched).getTime() + (dist / 480 + 0.5) * 3600e3).toISOString();
    f.arrGuessed = true;
  }
  return f;
}

function localToUtc_(local, code) {
  if (!local) return '';
  if (/[zZ]|[+-]\d{2}:?\d{2}$/.test(local)) return new Date(local).toISOString();
  var ap = airport_(code), tz = ap && ap[5] || 'UTC';
  var d = Utilities.parseDate(local.replace('T', ' ').slice(0, 16), tz, 'yyyy-MM-dd HH:mm');
  return d.toISOString();
}

function gcMiles_(a, b) {
  var R = 3958.8, t = Math.PI / 180;
  var dLat = (b[3] - a[3]) * t, dLon = (b[4] - a[4]) * t;
  var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a[3] * t) * Math.cos(b[3] * t) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.asin(Math.sqrt(h));
}

function addByHand_(number, date, extra) {
  number = String(number || '').toUpperCase().replace(/^([A-Z0-9]{2})\s*0*(\d{1,4})$/, '$1 $2');
  if (!/^[A-Z0-9]{2} \d{1,4}$/.test(number) || !/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return { ok: false, error: 'Use a flight number like B6 1104 and a date.' };
  extra = extra || {};
  var f = buildFlight_({ number: number, date: date, from: extra.from, to: extra.to, depLocal: extra.dep ? date + 'T' + extra.dep : '', arrLocal: extra.arr ? date + 'T' + extra.arr : '', seat: extra.seat }, {});
  if (!f) return { ok: false, error: prop_('AERODATABOX_KEY') ? 'Could not find that flight. Add the airports too.' : 'Add the airports (like SJU and MCO) too.' };
  f.source = { type: 'hand', at: new Date().toISOString() };
  return withLock_(function () {
    var list = loadFlights_().filter(function (x) { return x.id !== f.id; });
    list.push(f);
    saveFlights_(list);
    return { ok: true, flight: f };
  });
}

function saveNotes_(id, notes) {
  return withLock_(function () {
    var list = loadFlights_(), f = find_(list, id);
    if (!f) return { ok: false, error: 'not found' };
    var old = f.notes || {};
    f.notes = { rating: Math.max(0, Math.min(5, Number(notes.rating) || 0)), tags: (notes.tags || []).slice(0, 20).map(String),
      text: String(notes.text || '').slice(0, 5000), photos: old.photos || [] };
    saveFlights_(list);
    return { ok: true, flight: f };
  });
}

function find_(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }

/* ------------------------------------------------------------- photos */

function uploadPhoto_(id, dataUrl) {
  var m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(dataUrl || '');
  if (!m) return { ok: false, error: 'not an image' };
  var blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], id + '-' + Date.now() + '.jpg');
  var file = photoFolder_().createFile(blob);
  return withLock_(function () {
    var list = loadFlights_(), f = find_(list, id);
    if (!f) return { ok: false, error: 'not found' };
    f.notes = f.notes || { rating: 0, tags: [], text: '', photos: [] };
    f.notes.photos = (f.notes.photos || []).concat([file.getId()]);
    saveFlights_(list);
    return { ok: true, flight: f };
  });
}

function removePhoto_(id, fileId) {
  return withLock_(function () {
    var list = loadFlights_(), f = find_(list, id);
    if (!f) return { ok: false, error: 'not found' };
    f.notes.photos = (f.notes.photos || []).filter(function (p) { return p !== fileId; });
    try { DriveApp.getFileById(fileId).setTrashed(true); } catch (e) {}
    saveFlights_(list);
    return { ok: true, flight: f };
  });
}

function getPhoto_(fileId) {
  var file = DriveApp.getFileById(fileId);
  if (file.getParents().next().getId() !== photoFolder_().getId()) return { ok: false };
  var b = file.getBlob();
  return { ok: true, data: 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes()) };
}

/* --------------------------------------------- flight status (AeroDataBox) */

function monthKey_() { return Utilities.formatDate(new Date(), 'UTC', 'yyyyMM'); }

/** Looks up one flight. Counts calls so a free plan is never exceeded. */
function lookup_(number, date) {
  var key = prop_('AERODATABOX_KEY');
  if (!key) return null;
  var used = Number(prop_('ADB_USED_' + monthKey_()) || 0), limit = Number(prop_('ADB_LIMIT') || 250);
  if (used >= limit) return null;
  PROPS.setProperty('ADB_USED_' + monthKey_(), String(used + 1));
  var host = prop_('AERODATABOX_HOST') || 'aerodatabox.p.rapidapi.com';
  var url = 'https://' + host + '/flights/number/' + encodeURIComponent(String(number).replace(/\s+/g, '')) + '/' + date + '?withAircraftImage=false&withLocation=false&dateLocalRole=Departure';
  var r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, headers: { 'X-RapidAPI-Key': key, 'X-RapidAPI-Host': host, 'Accept': 'application/json' } });
  if (r.getResponseCode() !== 200) { Logger.log('Status lookup ' + number + ' ' + date + ': ' + r.getResponseCode()); return null; }
  var arr = [];
  try { arr = JSON.parse(r.getContentText()); } catch (e) { return null; }
  if (!Array.isArray(arr)) arr = [arr];
  return arr.filter(function (x) { return x && x.departure && x.arrival; })[0] || null;
}

function t_(x) {
  if (!x) return '';
  var u = typeof x === 'string' ? x : (x.utc || '');
  if (!u) return '';
  u = u.replace(' ', 'T');
  if (/T\d{2}:\d{2}Z$/.test(u)) u = u.replace('Z', ':00Z');
  var d = new Date(u);
  return isNaN(d) ? '' : d.toISOString();
}

function applyStatus_(f, st, first) {
  var d = st.departure || {}, a = st.arrival || {};
  var da = d.airport || {}, aa = a.airport || {};
  if (da.iata) f.from = da.iata;
  if (aa.iata) f.to = aa.iata;
  f.dep = {
    sched: t_(d.scheduledTime || d.scheduledTimeUtc) || f.dep.sched || '',
    rev: t_(d.revisedTime || d.actualTimeUtc || d.predictedTime),
    act: t_(d.runwayTime || d.actualTime),
    terminal: d.terminal || '', gate: d.gate || ''
  };
  f.arr = {
    sched: t_(a.scheduledTime || a.scheduledTimeUtc) || f.arr.sched || '',
    rev: t_(a.revisedTime || a.actualTimeUtc || a.predictedTime),
    act: t_(a.runwayTime || a.actualTime),
    terminal: a.terminal || '', gate: a.gate || '', belt: a.baggageBelt || ''
  };
  if (st.airline) f.airline = { iata: st.airline.iata || f.airline.iata, icao: st.airline.icao || '', name: st.airline.name || f.airline.name };
  if (st.aircraft) {
    var old = f.aircraft || {}, img = st.aircraft.image;
    f.aircraft = { reg: st.aircraft.reg || old.reg || '', model: st.aircraft.model || old.model || '', icao24: String(st.aircraft.modeS || old.icao24 || '').toLowerCase() };
    // Plane photo with its credit (AeroDataBox passes Creative Commons photos, mostly from Flickr).
    if (img && img.url && /^https:/.test(img.url)) f.aircraft.photo = { url: img.url, web: img.webUrl || '', by: img.author || '', license: img.license || '', title: img.title || '' };
    else if (old.photo && old.reg === f.aircraft.reg) f.aircraft.photo = old.photo;
  }
  var fp = st.flightPlan;
  if (fp) {
    var alt = fp.altitude && (fp.altitude.assigned || fp.altitude.requested), spd = fp.airspeed && (fp.airspeed.assigned || fp.airspeed.requested);
    f.plan = { altFt: alt && alt.feet ? Math.round(alt.feet) : null, mph: spd && spd.miPerHour ? Math.round(spd.miPerHour) : null, route: String(fp.route || '').slice(0, 200) };
  }
  if (st.callSign) f.callsign = String(st.callSign).replace(/\s+/g, '');
  if (st.status && f.status !== 'Cancelled') f.status = st.status;
  if (st.status === 'Canceled' || st.status === 'Cancelled' || st.status === 'CanceledUncertain') f.status = 'Cancelled';
  if (st.greatCircleDistance && st.greatCircleDistance.mile) f.miles = Math.round(st.greatCircleDistance.mile);
  f.statusAt = new Date().toISOString();
}

function refreshOne_(id, fromApp) {
  return withLock_(function () {
    var list = loadFlights_(), f = find_(list, id);
    if (!f) return null;
    var age = f.statusAt ? Date.now() - new Date(f.statusAt).getTime() : 1e12;
    if (fromApp && age < 8 * 60 * 1000) return f;
    var st = lookup_(f.number, f.date);
    if (st) { var prev = JSON.parse(JSON.stringify(f)); applyStatus_(f, st); alertChanges_(prev, f); }
    saveFlights_(list);
    return f;
  });
}

/* ---------------------------------------------- watcher + alerts */

/** Runs once a day, and every 10 minutes around a trip: keeps near-term flights up to date and saves flown paths. */
function watchFlights() {
  var list = loadFlights_(), now = Date.now(), dirty = false;
  list.forEach(function (f) {
    if (f.status === 'Cancelled') return;
    var dep = new Date(f.dep.rev || f.dep.sched).getTime(), arr = new Date(f.arr.act || f.arr.rev || f.arr.sched).getTime();
    var last = f.statusAt ? new Date(f.statusAt).getTime() : 0;
    var h = (dep - now) / 3600e3;
    var every = 0;
    if (h <= 26 && h > 6) every = 6 * 60;
    else if (h <= 6 && h > 1) every = 60;
    else if (h <= 1 && now < arr + 30 * 60e3) every = 20;
    if (every && now - last >= every * 60e3) {
      var st = lookup_(f.number, f.date);
      if (st) { var prev = JSON.parse(JSON.stringify(f)); applyStatus_(f, st); alertChanges_(prev, f); dirty = true; }
    }
    var alerts = JSON.parse(prop_('ALERTS') || '{}');
    if (alerts.dayBefore && !f.remindedDay && h <= 24 && h > 20) { notify_('dayBefore', f, 'Tomorrow: ' + f.number + ' ' + f.from + '→' + f.to + ' at ' + niceDate_(f)); f.remindedDay = true; dirty = true; }
    if (!f.trackSaved && now > arr + 30 * 60e3 && now < arr + 20 * 864e5 && (f.aircraft && f.aircraft.icao24)) {
      var tr = openskyTrack_(f.aircraft.icao24, Math.round(dep / 1000) + 1800);
      if (tr && tr.length > 5) { f.track = tr; f.trackSaved = true; dirty = true; }
      else if (now > arr + 3 * 864e5) { f.trackSaved = true; dirty = true; }
    }
  });
  if (dirty) withLock_(function () {
    var cur = loadFlights_(), byId = {};
    list.forEach(function (f) { byId[f.id] = f; });
    cur = cur.map(function (f) { var n = byId[f.id]; if (n) { n.notes = f.notes; return n; } return f; });
    saveFlights_(cur);
  });
  ensureWatch_();
}

function alertChanges_(prev, f) {
  var name = f.number + ' ' + f.from + '→' + f.to;
  if (f.status === 'Cancelled' && prev.status !== 'Cancelled') notify_('cancel', f, name + ' was cancelled.');
  if (f.dep.gate && f.dep.gate !== prev.dep.gate) notify_('gate', f, name + ': gate ' + f.dep.gate + (f.dep.terminal ? ', terminal ' + f.dep.terminal : '') + (prev.dep.gate ? ' (was ' + prev.dep.gate + ')' : ''));
  var late = function (x) { return x.dep.rev && x.dep.sched ? Math.round((new Date(x.dep.rev) - new Date(x.dep.sched)) / 60000) : 0; };
  var a = late(prev), b = late(f);
  if (b >= 15 && Math.abs(b - a) >= 10) notify_('delay', f, name + ' is delayed ' + b + ' min. New departure ' + Utilities.formatDate(new Date(f.dep.rev), (airport_(f.from) || [])[5] || 'UTC', 'h:mm a') + '.');
  if (/Arrived|Landed/i.test(f.status) && !/Arrived|Landed/i.test(prev.status || '')) notify_('landed', f, name + ' landed' + (f.arr.belt ? '. Bags: belt ' + f.arr.belt : '.'));
}

/** Sends a phone notification through ntfy (free app). Set NTFY_TOPIC in Script Properties to turn it on. */
function notify_(kind, f, text) {
  var topic = prop_('NTFY_TOPIC');
  var alerts = JSON.parse(prop_('ALERTS') || '{}');
  if (!topic || !alerts[kind]) return;
  try {
    UrlFetchApp.fetch('https://ntfy.sh/' + encodeURIComponent(topic), {
      method: 'post', payload: text, muteHttpExceptions: true,
      headers: { 'Title': 'Flight Log', 'Tags': 'airplane', 'Click': SITE + '#f=' + encodeURIComponent(f.id) }
    });
  } catch (e) { Logger.log('ntfy: ' + e); }
}

/* ------------------------------------------------- live position (OpenSky) */

function openskyToken_() {
  var id = prop_('OPENSKY_CLIENT_ID'), secret = prop_('OPENSKY_CLIENT_SECRET');
  if (!id || !secret) return '';
  var c = CacheService.getScriptCache(), tok = c.get('OSK');
  if (tok) return tok;
  var r = UrlFetchApp.fetch('https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token', {
    method: 'post', muteHttpExceptions: true,
    payload: { grant_type: 'client_credentials', client_id: id, client_secret: secret }
  });
  if (r.getResponseCode() !== 200) return '';
  tok = JSON.parse(r.getContentText()).access_token;
  c.put('OSK', tok, 25 * 60);
  return tok;
}

function osk_(path) {
  var tok = openskyToken_();
  var r = UrlFetchApp.fetch('https://opensky-network.org/api' + path, { muteHttpExceptions: true, headers: tok ? { Authorization: 'Bearer ' + tok } : {} });
  if (r.getResponseCode() !== 200) return null;
  try { return JSON.parse(r.getContentText()); } catch (e) { return null; }
}

/** Where the plane is now. Cached for 10 seconds so many open screens don't use up OpenSky credits. */
function position_(id) {
  var c = CacheService.getScriptCache(), hit = c.get('POS_' + id);
  if (hit) return JSON.parse(hit);
  var f = find_(loadFlights_(), id);
  if (!f) return { ok: false };
  var s = null;
  if (f.aircraft && f.aircraft.icao24) {
    var d = osk_('/states/all?icao24=' + f.aircraft.icao24);
    s = d && d.states && d.states[0];
  }
  if (!s && f.callsign) {
    var est = estimate_(f);
    if (est) {
      var b = '?lamin=' + (est[1] - 4) + '&lamax=' + (est[1] + 4) + '&lomin=' + (est[0] - 5) + '&lomax=' + (est[0] + 5);
      var d2 = osk_('/states/all' + b);
      (d2 && d2.states || []).forEach(function (x) { if (String(x[1]).trim() === f.callsign) s = x; });
    }
  }
  var res = { ok: true, live: false };
  if (s && s[5] != null && s[6] != null) {
    res = { ok: true, live: true, lon: s[5], lat: s[6], altFt: s[7] != null ? Math.round(s[7] * 3.28084) : null,
      mph: s[9] != null ? Math.round(s[9] * 2.23694) : null, heading: s[10], onGround: s[8], at: s[4] };
  }
  c.put('POS_' + id, JSON.stringify(res), 10);
  return res;
}

function estimate_(f) {
  var a = airport_(f.from), b = airport_(f.to);
  if (!a || !b) return null;
  var t0 = new Date(f.dep.act || f.dep.rev || f.dep.sched).getTime(), t1 = new Date(f.arr.rev || f.arr.sched).getTime();
  var k = Math.max(0, Math.min(1, (Date.now() - t0) / (t1 - t0)));
  return [a[4] + (b[4] - a[4]) * k, a[3] + (b[3] - a[3]) * k];
}

/** The path the plane flew, from OpenSky (they keep it for 30 days). */
function openskyTrack_(icao24, time) {
  var d = osk_('/tracks/all?icao24=' + icao24 + '&time=' + time);
  if (!d || !d.path) return null;
  var pts = d.path.map(function (p) { return [p[0], round_(p[2], 4), round_(p[1], 4), p[3] != null ? Math.round(p[3] * 3.28084) : null]; });
  var step = Math.max(1, Math.ceil(pts.length / 400));
  return pts.filter(function (p, i) { return i % step === 0 || i === pts.length - 1; });
}

function saveTrack_(id, points) {
  if (!Array.isArray(points) || points.length < 3) return { ok: false };
  return withLock_(function () {
    var list = loadFlights_(), f = find_(list, id);
    if (!f) return { ok: false };
    if (!f.track || f.track.length < points.length) f.track = points.slice(-600);
    saveFlights_(list);
    return { ok: true };
  });
}

function round_(x, n) { var p = Math.pow(10, n); return Math.round(x * p) / p; }
