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
var VERSION = 31;

/* ------------------------------------------------------------------ setup */

/** Run this once from the editor (select "setup" in the menu, then Run). */
function setup() {
  if (!prop_('TOKEN')) PROPS.setProperty('TOKEN', Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().slice(0, 8));
  if (!prop_('ALERTS')) PROPS.setProperty('ALERTS', JSON.stringify({ added: true, gate: true, delay: true, cancel: true, dayBefore: false, landed: false, leave: true }));
  book_();
  photoFolder_();
  ScriptApp.getProjectTriggers().forEach(function (t) {
    var f = t.getHandlerFunction();
    if (f === 'scanMail' || f === 'watchFlights' || f === 'dailyRun' || f === 'importOldContinue') ScriptApp.deleteTrigger(t);
  });
  dailyTrigger_();
  gmailList_('in:inbox', 1); // checks Gmail read access during setup
  Logger.log('Setup done. Now deploy as a web app (Deploy > New deployment > Web app), then run showLink().');
  try { if (prop_('IMPORT_DONE')) scanMail(); else importOld(); } catch (e) { log_('First scan: ' + e); }  // the first setup reads every year
  try { ensureWatch_(); } catch (e) { log_('Watch: ' + e); }
}

/* ------------------------------------------------------------ self-update */

/* The helper keeps itself current without pasting: each run it loads the newest Code.gs from GitHub (kept for up
   to an hour) and runs that instead of this copy, when it is newer. Google doesn't let a script rewrite its own
   code, so the newer code is run, not saved. A version that needs a new Google permission is not run: the app
   then asks for one paste. Set the script property AUTO_UPDATE to "off" to always run this pasted copy. */
/* The only file it ever reads: Code.gs in flights/apps-script on the main branch. Nothing else is fetched. */
var UPDATE_SOURCE_ = 'https://raw.githubusercontent.com/luiserodz93/funsies/main/flights/apps-script/Code.gs';
/* The permissions this version needs (the same list as appsscript.json). */
var SCOPES_ = ["https://www.googleapis.com/auth/gmail.readonly", "https://www.googleapis.com/auth/spreadsheets", "https://www.googleapis.com/auth/drive", "https://www.googleapis.com/auth/script.external_request", "https://www.googleapis.com/auth/script.scriptapp", "https://www.googleapis.com/auth/script.projects", "https://www.googleapis.com/auth/script.deployments"];
/* The version that was pasted into the editor (stays the same when a newer copy is loaded on top). */
var PASTED_VERSION = typeof PASTED_VERSION !== 'undefined' ? PASTED_VERSION : VERSION;
var PASTED_SCOPES_ = typeof PASTED_SCOPES_ !== 'undefined' ? PASTED_SCOPES_ : SCOPES_;
var UPDATE_NOTE_ = typeof UPDATE_NOTE_ !== 'undefined' ? UPDATE_NOTE_ : null;

/** Run from the editor to load the newest code right away and see which version runs. */
function updateNow() { dropLatest_(); Logger.log(JSON.stringify(updateInfo_())); }

function updateInfo_() {
  return UPDATE_NOTE_ || { state: PASTED_VERSION === VERSION ? 'current' : 'loaded', version: VERSION, pasted: PASTED_VERSION };
}

function dropLatest_() {
  var c = CacheService.getScriptCache(), n = Number(c.get('latest:n') || 0), keys = ['latest:n'];
  for (var i = 0; i < n; i++) keys.push('latest:' + i);
  c.removeAll(keys);
}

/* The newest Code.gs on GitHub, from the cache when it was fetched in the last hour. */
function latestSource_() {
  var c = CacheService.getScriptCache(), n = Number(c.get('latest:n') || 0);
  if (n) {
    var got = c.getAll(Array.apply(null, Array(n)).map(function (x, i) { return 'latest:' + i; })), parts = [];
    for (var i = 0; i < n; i++) { if (got['latest:' + i] == null) { parts = null; break; } parts.push(got['latest:' + i]); }
    if (parts) return parts.join('');
  }
  var src = fetchText_(UPDATE_SOURCE_);
  if (src.length < 20000 || src.indexOf('function doGet') < 0 || !/\nvar VERSION = \d+;/.test(src)) throw new Error('The copy on GitHub looked incomplete.');
  new Function(src);   // a syntax error stops here, before anything runs
  var put = {}, k = 0;
  for (var j = 0; j < src.length; j += 20000) put['latest:' + (k++)] = src.slice(j, j + 20000);
  put['latest:n'] = String(k);
  c.putAll(put, 3600);
  return src;
}

function fetchText_(url) {
  var r = UrlFetchApp.fetch(url + '?t=' + Date.now(), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('GitHub answered ' + r.getResponseCode());
  return r.getContentText();
}

/** The daily check runs at 6 AM wherever the phone is (the app sends its time zone), not the script's own zone. */
function dailyTrigger_() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'dailyRun') ScriptApp.deleteTrigger(t); });
  var b = ScriptApp.newTrigger('dailyRun').timeBased().everyDays(1).atHour(6), tz = prop_('DEVICE_TZ');
  if (tz) b = b.inTimezone(tz);
  b.create();
}

function noteDeviceTz_(tz) {
  tz = String(tz || '');
  if (!/^[A-Za-z_]+(\/[A-Za-z0-9_+\-]+){0,2}$/.test(tz) || tz === prop_('DEVICE_TZ')) return;
  try { Utilities.formatDate(new Date(), tz, 'HH'); } catch (e) { return; }
  PROPS.setProperty('DEVICE_TZ', tz);
  try { dailyTrigger_(); } catch (e) { log_('Daily trigger: ' + e); }
}

/** Runs once a day: checks Gmail, updates flights, and turns the 10-minute watcher on or off. */
/** Once after the update to version 7: read every email again so flights get their passenger names and bookings
    that were skipped for other people come in (they stay hidden until you tick those names in the app). */
function namesUpgrade_() {
  if (prop_('NAMES_V') === '9') return;   // goes up when the reader learns more email layouts, so every email is read again once
  PROPS.setProperty('NAMES_V', '9');
  try { dropPhantoms_(); } catch (e) { log_('Wrong flights: ' + e); }
  try { repairNames_(); } catch (e) { log_('Names: ' + e); }
  try { repairTimes_(); } catch (e) { log_('Times: ' + e); }
  var sh = book_().getSheetByName('Seen');
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).clearContent();
  PROPS.deleteProperty('IMPORT_DONE');
  PROPS.setProperty('IMPORT_START', 'start');
  startImport_();
}

/* Arrival times that can't be right (a 3-hour trip showing 23 hours, or landing before take-off) came from a
   status email that lists old and new times side by side. Swap them for an estimate from the distance and mark
   them, so the booking email's real times replace them when it is read again. */
function badTimes_(from, to, dep, arr) {
  var a = airport_(from), b = airport_(to); if (!a || !b || !dep || !arr) return false;
  var mi = gcMiles_(a, b), h = (new Date(arr).getTime() - new Date(dep).getTime()) / 3600e3;
  return !(h > 0) || h > mi / 300 + 3 || (mi > 200 && h < mi / 650);
}
function guessArr_(f) {
  var mi = gcMiles_(airport_(f.from), airport_(f.to));
  f.arr = { sched: new Date(new Date(f.dep.sched).getTime() + (mi / 480 + 0.5) * 3600e3).toISOString() };
  f.arrGuessed = true;
}
function repairTimes_() {
  withLock_(function () {
    var list = loadFlights_(), n = 0;
    list.forEach(function (f) {
      if (f.dep && f.arr && badTimes_(f.from, f.to, f.dep.sched, f.arr.sched)) { guessArr_(f); n++; }
    });
    if (n) saveFlights_(list);
  });
}

/* Reading an email again only adds names, so words an older version took for a passenger (a city, a table heading)
   stay on the flight until they are checked against today's rules here. */
function repairNames_() {
  withLock_(function () {
    var list = loadFlights_(), n = 0;
    list.forEach(function (f) {
      if (!f.names || !f.names.length) return;
      var keep = f.names.filter(function (x) { return cleanName_(x); });
      if (keep.length < f.names.length) { f.names = keep; n++; }
    });
    if (n) saveFlights_(list);
  });
}

function dailyRun() {
  try { namesUpgrade_(); } catch (e) { log_('Names: ' + e); }
  try { dropBadCodes_(); } catch (e) { log_('Codes: ' + e); }
  try { dropPhantoms_(); } catch (e) { log_('Wrong flights: ' + e); }
  try { scanMail(); } catch (e) { log_('Scan: ' + e); }
  try { if (prop_('IMPORT_START')) importOldContinue(); } catch (e) { log_('Old emails: ' + e); }  // finishes an import that stalled
  try { pdfUpgrade_(120e3); } catch (e) { log_('PDFs: ' + e); }
  try { watchFlights(); } catch (e) { log_('Watch: ' + e); }
}

/** The 10-minute watcher only exists from about 30 hours before a flight until it lands. */
/* Flights of the people ticked in the app (all flights until a choice is made). Only these get live checks and alerts. */
function mine_(f) {
  var show = null; try { show = JSON.parse(prop_('PREFS') || '{}').show; } catch (e) {}
  return !show || !show.length || !(f.names && f.names.length) || f.names.some(function (n) { return show.indexOf(n) >= 0; });
}

function ensureWatch_() {
  var now = Date.now(), need = loadFlights_().some(function (f) {
    if (f.status === 'Cancelled' || !mine_(f)) return false;
    var dep = new Date(f.dep.rev || f.dep.sched).getTime(), arr = new Date(f.arr.act || f.arr.rev || f.arr.sched).getTime();
    return dep - now < 30 * 3600e3 && now < arr + 60 * 60e3;
  });
  var have = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'watchFlights'; });
  /* Google sometimes switches a timer off and leaves it listed, so one that hasn't run for 25 minutes is replaced */
  var quiet = Date.now() - Number(prop_('WATCH_AT') || 0) > 25 * 60e3;
  if (need && have.length && quiet && Date.now() - Number(prop_('WATCH_MADE') || 0) > 25 * 60e3) { have.forEach(function (t) { ScriptApp.deleteTrigger(t); }); have = []; }
  if (need && !have.length) { ScriptApp.newTrigger('watchFlights').timeBased().everyMinutes(10).create(); PROPS.setProperty('WATCH_MADE', String(Date.now())); }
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

/** Run once to clear out non-flight emails (hotels, cars, promos) from the review list and the flights
    they wrongly created. Flights with your notes, stars or photos are kept. */
function cleanUp() {
  var sh = book_().getSheetByName('Review'), n = sh.getLastRow() - 1, dismissed = 0, removed = [];
  var bad = {};
  if (n > 0) {
    var rows = sh.getRange(2, 1, n, 6).getValues();
    rows.forEach(function (r, i) {
      if (r[5] !== 'open') return;
      var m = gmailMsg_(String(r[0])), k = 'other';
      try { k = emailKind_(m.getSubject(), m.getFrom(), emailText_(m, m.getBody()), m.getBody()); } catch (e) {}
      if (k !== 'flight' || !BOOKING_SUBJECT_.test(String(r[2]))) { sh.getRange(i + 2, 6).setValue('ignored'); dismissed++; }
    });
  }
  withLock_(function () {
    var list = loadFlights_();
    list = list.filter(function (f) {
      if (!f.source || f.source.type !== 'gmail' || !f.source.msgId) return true;
      var nt = f.notes || {};
      if (nt.rating || (nt.tags && nt.tags.length) || nt.text || (nt.photos && nt.photos.length)) return true;
      if (bad[f.source.msgId] === undefined) {
        var m = gmailMsg_(f.source.msgId);
        try { bad[f.source.msgId] = emailKind_(m.getSubject(), m.getFrom(), emailText_(m, m.getBody()), m.getBody()) !== 'flight'; } catch (e) { bad[f.source.msgId] = false; }
      }
      if (bad[f.source.msgId]) { removed.push(f.number + ' ' + f.date + ' (' + f.source.subject + ')'); return false; }
      return true;
    });
    saveFlights_(list);
  });
  Logger.log('Dismissed ' + dismissed + ' non-flight emails from the review list. Removed ' + removed.length + ' flights:\n' + removed.join('\n'));
}

/** Look through all your older emails, every year, for past flights. Runs in batches until done. */
function importOld() {
  startImport_();
  importOldContinue();
}

/** Marks the full import as started and books its 5-minute timer, without reading anything yet. */
function startImport_() {
  if (!prop_('IMPORT_START')) PROPS.setProperty('IMPORT_START', 'start');
  importTimer_();
}

/* Google can switch a timer off (the Triggers page then says "Disabled") and the script can't tell, so the
   import timer is always deleted and made again instead of being trusted because it exists. */
function importTimer_() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'importOldContinue') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('importOldContinue').timeBased().everyMinutes(5).create();
}

/* The same for the daily check, at most once a day, whenever the app talks to the helper. */
function healDaily_() {
  var today = new Date().toISOString().slice(0, 10);
  if (prop_('DAILY_FIXED') === today) return;
  dailyTrigger_();
  PROPS.setProperty('DAILY_FIXED', today);
}

/** Starts over with the new email reader: removes flights it added from email (keeping any with your notes,
    stars, tags or photos), clears the review list, then reads every email again from the beginning. */
function reimportAll() {
  withLock_(function () {
    var keep = loadFlights_().filter(function (f) {
      var n = f.notes || {};
      return !(f.source && f.source.type === 'gmail') || n.text || n.rating || (n.tags || []).length || (n.photos || []).length;
    });
    saveFlights_(keep);
  });
  PROPS.deleteProperty('CANCELLED');
  PROPS.deleteProperty('IMPORT_RUNNING');
  PROPS.setProperty('IMPORT_START', 'start');   // start over from the newest email
  var ss = book_();
  ['Seen', 'Review'].forEach(function (name) { var sh = ss.getSheetByName(name); if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).clearContent(); });
  Logger.log('Cleared. Reading all your emails again. If it runs out of time it keeps going by itself every 5 minutes until it logs "Old emails done."');
  importOld();
}

function importOldContinue() {
  /* Only one import at a time: the 5-minute timer can fire while a long run is still going. */
  var running = Number(prop_('IMPORT_RUNNING') || 0);
  if (running && Date.now() - running < 7 * 60 * 1000) { log_('An import started ' + Math.round((Date.now() - running) / 60000) + ' min ago is still running, so this one stops.'); return; }
  PROPS.setProperty('IMPORT_RUNNING', String(Date.now()));
  try { importOldRun_(); } finally { PROPS.deleteProperty('IMPORT_RUNNING'); }
}

function importOldRun_() {
  var started = Date.now(), deadline = started + 4.5 * 60 * 1000, total = 0, checked = 0, oldest = '';
  /* A repeating 5-minute timer exists only while the import runs, so a run that stops early (time limit or error)
     is picked up again without anyone pressing Run. It is removed once every email is read. */
  importTimer_();
  while (Date.now() < deadline) {
    var page = prop_('IMPORT_START');
    if (!page) break;
    var res = gmailList_(QUERY_, 50, page !== 'start' ? page : '');
    var n = processMessages_(res.msgs, { old: true }, deadline);
    var finished = n >= 0;
    total += finished ? n : -n - 1;
    checked += res.msgs.length;
    try { if (res.msgs.length) oldest = Utilities.formatDate(res.msgs[res.msgs.length - 1].getDate(), Session.getScriptTimeZone(), 'MMM yyyy'); } catch (e) {}
    if (!finished) break;   // out of time in the middle of a page: the timer picks up here
    if (res.next) PROPS.setProperty('IMPORT_START', res.next);
    else PROPS.deleteProperty('IMPORT_START');
  }
  log_('Checked ' + checked + ' emails' + (oldest ? ' back to ' + oldest : '') + ', added ' + total + ' flights.');
  if (!prop_('IMPORT_START')) {
    ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'importOldContinue') ScriptApp.deleteTrigger(t); });
    PROPS.setProperty('IMPORT_DONE', new Date().toISOString());
    log_('Old emails done.');
  } else {
    Logger.log('More to read. It continues by itself within 5 minutes.');
  }
}

/* ------------------------------------------------- logs (Send logs in the app) */

/* The last notes and errors, kept in the script's own properties. Google's own log only shows runs in the editor. */
function log_(m) {
  Logger.log(m);
  try {
    var a = JSON.parse(PROPS.getProperty('LOG') || '[]');
    a.push(new Date().toISOString().slice(0, 16) + ' ' + String(m).slice(0, 160));
    a = a.slice(-60);
    while (a.length > 1 && JSON.stringify(a).length > 6000) a.shift();
    PROPS.setProperty('LOG', JSON.stringify(a));
  } catch (e) {}
}

/* Takes out what a log must never carry: email addresses, web addresses, keys and tokens, and booking codes. */
function scrub_(s) {
  return String(s == null ? '' : s).replace(/https?:\/\/\S+/g, '[link]').replace(/\S+@\S+/g, '[email]').replace(/[A-Za-z0-9_-]{24,}/g, '[hidden]')
    .replace(/\b(?=[A-Z]*\d)(?=\d*[A-Z])[A-Z0-9]{6}\b/g, '[code]')
    .replace(/((?:confirmation|code|locator|reserv\w*|booking|record|c[oó]digo|localizador|pnr|#)[^A-Za-z0-9]{0,4}(?:(?:code|number|is|for|de|reserva)[^A-Za-z0-9]{0,3}){0,2})[A-Z]{6}\b/gi, function (m, a) { return /[A-Z]{6}$/.test(m) ? a + '[code]' : m; })
    .replace(/\(([A-Z]{6})\)/g, '([code])').replace(/\d{9,}/g, '[number]');
}

/** The helper's state as plain text, for the app's Send logs button. Says which keys are set, never what they are. */
function report_() {
  var st = settings_(), list = loadFlights_(), o = [], yr = {}, on = function (x) { return x ? 'on' : 'off'; };
  o.push('Helper', 'Version ' + VERSION + ' (pasted ' + PASTED_VERSION + '), ' + JSON.stringify(updateInfo_()));
  o.push('Last Gmail check ' + (st.lastScan || 'never') + ', old emails ' + (st.importing ? 'being read now' : prop_('IMPORT_DONE') ? 'done ' + prop_('IMPORT_DONE') : 'not read') + ', names ' + prop_('NAMES_V') + ', PDFs ' + (prop_('PDF_V') || 'not done'));
  o.push('AeroDataBox ' + on(st.statusService) + ' ' + st.statusUsed + '/' + st.statusLimit + (st.statusPaused ? ' paused' : '') + (st.statusError ? ' error ' + st.statusError : '') +
    ', SkyLink ' + on(st.skylink) + ' ' + st.skylinkUsed + '/' + st.skylinkLimit + (st.skylinkError ? ' error ' + st.skylinkError : '') +
    ', FlightAware ' + on(st.gateService) + ' ' + st.gateUsed + '/' + st.gateLimit + (st.gateError ? ' error ' + st.gateError : '') + ', OpenSky ' + on(st.opensky));
  try { o.push('Timers: ' + (ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); }).join(', ') || 'none')); } catch (e) { o.push('Timers: ' + e); }
  o.push('Time zone ' + (prop_('DEVICE_TZ') || 'not set') + ', emails read ' + Object.keys(seenSet_()).length + ', notification devices ' + pushSubs_().length);
  o.push('', 'Recent notes and errors');
  o = o.concat(JSON.parse(prop_('LOG') || '[]'));
  o.push('', 'Emails that need a look');
  loadReview_().forEach(function (x) { o.push(String(x.when).slice(0, 10) + ' ' + x.subject); });
  list.forEach(function (f) { var y = String(f.date).slice(0, 4); yr[y] = (yr[y] || 0) + 1; });
  o.push('', 'Flights ' + list.length + ' (' + Object.keys(yr).sort().map(function (y) { return y + ': ' + yr[y]; }).join(', ') + ')');
  list.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 400).forEach(function (f) {
    o.push(f.date + ' ' + f.number + ' ' + f.from + '-' + f.to + ' ' + (f.status || '') + ' [' + ((f.names || []).join('; ') || 'no names') + '] ' + (f.source && f.source.type || 'by hand'));
  });
  return o.map(scrub_).join('\n');
}

function prop_(k) { return PROPS.getProperty(k) || ''; }

/* ------------------------------------------------- Gmail, read-only */
/* Uses the Gmail API with the gmail.readonly permission (see appsscript.json), so the helper can
   read email but can't send, change or delete anything. */

function gmailFetch_(path) {
  for (var tryNo = 0; ; tryNo++) {
    var r = UrlFetchApp.fetch('https://gmail.googleapis.com/gmail/v1/users/me/' + path, {
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true
    });
    var code = r.getResponseCode();
    if (code === 200) return JSON.parse(r.getContentText());
    var t = r.getContentText();
    /* Google slows down a script that reads a lot of mail quickly (403 rate limit or 429). Wait and try again. */
    var busy = code === 429 || code >= 500 || /rateLimitExceeded|userRateLimitExceeded|RATE_LIMIT|quota|backendError|Too many/i.test(t);
    if (busy && tryNo < 5) { Utilities.sleep(Math.min(32000, 2000 * Math.pow(2, tryNo))); continue; }
    var e;
    if (busy) e = new Error('Gmail is busy (too many reads). It will try again by itself.');
    else if (/has not been used|is disabled|SERVICE_DISABLED/.test(t)) e = new Error('Gmail API is off. In the editor click + next to Services, add Gmail API, then run setup again.');
    else if (code === 401 || (code === 403 && /insufficient|scope|PERMISSION_DENIED/i.test(t))) e = new Error('No Gmail permission. Paste appsscript.json from flights/apps-script (see the setup guide), then run setup again.');
    else e = new Error('Gmail ' + code + ': ' + t.slice(0, 200));
    e.gmail = true;
    throw e;
  }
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
    var j = gmailFetch_('messages/' + id + '?format=full'), hd = {}, out = { html: '', text: '' }, pdfs = [];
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
      if (p.body && p.body.attachmentId && (type === 'application/pdf' || /\.pdf$/i.test(p.filename || ''))) pdfs.push({ name: p.filename || '', id: p.body.attachmentId, size: Number(p.body.size) || 0 });
      (p.parts || []).forEach(walk);
    })(j.payload);
    full = { subject: hd.subject || '', from: hd.from || '', date: new Date(Number(j.internalDate) || Date.parse(hd.date) || Date.now()), html: out.html, text: out.text, thread: j.threadId || id, pdfs: pdfs };
    return full;
  }
  return {
    getId: function () { return id; },
    getSubject: function () { return load().subject; },
    getFrom: function () { return load().from; },
    getDate: function () { return load().date; },
    getBody: function () { return load().html; },
    getPlainBody: function () { return load().text; },
    getThreadId: function () { return load().thread; },
    /* attached PDFs, up to 6 of 3 MB each: { name, bytes() } */
    getPdfs: function () {
      return load().pdfs.filter(function (p) { return p.size < 3e6; }).slice(0, 6).map(function (p) {
        return { name: p.name, bytes: function () { return Utilities.base64DecodeWebSafe(gmailFetch_('messages/' + id + '/attachments/' + p.id).data); } };
      });
    }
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

/** One email as text, for reading it inside the app. Only emails the helper already used (a flight's source or a review item). */
function mailFor_(id) {
  id = String(id || '');
  var known = loadReview_().some(function (r) { return r.id === id; }) ||
    loadFlights_().some(function (f) { return f.source && f.source.msgId === id; });
  if (!known) return { ok: false, error: 'That email is not one the helper read.' };
  var m = gmailMsg_(id), html = '';
  try { html = m.getBody() || ''; } catch (e) {}
  var text = emailText_(m, html), pdf = '';
  try { pdf = readPdfs_(m, '').text; } catch (e) {}
  if (pdf) text += '\n\n----- Attached PDF -----\n\n' + pdf;
  return { ok: true, id: id, subject: m.getSubject(), from: String(m.getFrom() || '').replace(/<.*>/, '').replace(/"/g, '').trim(), date: m.getDate().toISOString(), thread: m.getThreadId(), text: text.slice(0, 40000) };
}

/* Reminders, delay notices and offers aren't bookings, so they never need a look. */
var NOT_REVIEW_ = /delay|retras|reminder|recordatorio|ready for your trip|what to know|know before|personaliza|options available|wanderlog|check.?in|boarding pass|tarjeta de embarque|upgrade|seat|asiento|\bbags?\b|equipaje|cancel|survey|encuesta|how was|rate your|time change|schedule change|gate change|priority boarding|offer|oferta|deal|sale\b/i;

function loadReview_() {
  var sh = book_().getSheetByName('Review');
  var n = sh.getLastRow() - 1;
  if (n < 1) return [];
  var have = {}, seen = {};
  loadFlights_().forEach(function (f) { if (f.source && f.source.msgId) have[f.source.msgId] = 1; });
  return sh.getRange(2, 1, n, 6).getValues().filter(function (r) {
    /* an email whose flights are in, or a second row for the same email, isn't shown */
    var id = String(r[0]);
    if (have[id] || seen[id] || NOT_REVIEW_.test(String(r[2] || ''))) return false;
    seen[id] = 1;
    return true;
  }).map(function (r) {
    var g = {}; try { g = JSON.parse(r[4] || '{}'); } catch (e) {}
    return { id: String(r[0]), when: r[1] ? new Date(r[1]).toISOString() : '', subject: r[2], thread: String(r[3] || '').replace(/^.*#all\//, '') || String(r[0]), guess: g, state: r[5] };
  }).filter(function (x) { return x.state === 'open'; });
}

function addReview_(msg, guess) {
  if (NOT_REVIEW_.test(msg.getSubject() || '')) return;
  var sh = book_().getSheetByName('Review');
  var n = sh.getLastRow() - 1, id = msg.getId();
  if (n > 0 && sh.getRange(2, 1, n, 1).getValues().some(function (r) { return String(r[0]) === id; })) return;   // already listed
  sh.appendRow([msg.getId(), msg.getDate(), msg.getSubject(), msg.getThreadId ? msg.getThreadId() : msg.getId(), JSON.stringify(guess || {}), 'open']);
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
    if (p.tz) noteDeviceTz_(p.tz);
    if (a === 'list') {
      try { namesUpgrade_(); } catch (e) {}
      try { healDaily_(); if (prop_('IMPORT_START') && Date.now() - Number(prop_('TIMER_FIXED') || 0) > 15 * 60 * 1000) { importTimer_(); PROPS.setProperty('TIMER_FIXED', String(Date.now())); } } catch (e) {}
      try { ensureWatch_(); } catch (e) {}   // a watcher Google switched off comes back when the app opens
      return out_(listPayload_());
    }
    if (a === 'scan') {
      try { namesUpgrade_(); } catch (e) {}
      try { dropBadCodes_(); } catch (e) {}
      scanMail();
      try { pdfUpgrade_(45e3); } catch (e) { log_('PDFs: ' + e); }
      if (!prop_('IMPORT_DONE') || prop_('IMPORT_START')) startImport_();   // older years not read yet, or under way: a fresh timer fills them in
      try { healDaily_(); } catch (e) {}
      try { ensureWatch_(); } catch (e) {}
      return out_(listPayload_());
    }
    if (a === 'status') {
      try { recentMail_(); } catch (e) { log_('recent mail: ' + e); }
      var slOn = !!prop_('SL_KEY'), rf = refreshOne_(p.id, slOn ? (p.manual ? 60 : 120) : (p.manual ? 10 : 45), !!p.manual);   // a tap on Update status now, or the open flight screen's timer; with SkyLink, it answers most taps
      return out_({ ok: true, flight: rf, live: !!(rf && [rf.statusAt, rf.slStatus && rf.slAt].some(function (x) { return x && Date.now() - new Date(x).getTime() < 10 * 60e3; })), service: !!(prop_('AERODATABOX_KEY') || slOn) });
    }
    /* The app saw a newer helper on GitHub: install it now instead of at the next 6 AM run (at most every 10 min). */
    if (a === 'update') {
      if (Date.now() - Number(prop_('UPDATE_CHECKED') || 0) > 10 * 60e3) { PROPS.setProperty('UPDATE_CHECKED', String(Date.now())); dropLatest_(); }   // the next request loads it
      return out_(listPayload_());
    }
    if (a === 'pos') return out_(position_(p.id, p.w === 'in'));
    if (a === 'photo') return out_(getPhoto_(p.f));
    if (a === 'add') { var added = addByHand_(body.number, body.date, body.extra); try { ensureWatch_(); } catch (e) {} return out_(added); }
    if (a === 'notes') return out_(saveNotes_(body.id, body.notes));
    if (a === 'delete') return out_(withLock_(function () {
      var list = loadFlights_().filter(function (f) { return f.id !== body.id; });
      saveFlights_(list); return { ok: true };
    }));
    if (a === 'edit') return out_(editFlight_(body.id, body.edit || {}));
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
      if (body.prefs && typeof body.prefs === 'object') {
        var pj = JSON.stringify(body.prefs);
        if (pj.length > 8000) return out_({ ok: false, error: 'Too many settings' });
        PROPS.setProperty('PREFS', pj);   // app choices (whose flights to show...), kept here so every device agrees
      }
      if (body.alerts) PROPS.setProperty('ALERTS', JSON.stringify(body.alerts));
      if (typeof body.faKey === 'string') {
        var fk = body.faKey.trim();
        if (fk && !/^[A-Za-z0-9_-]{16,80}$/.test(fk)) return out_({ ok: false, error: 'That doesn\'t look like a FlightAware API key.' });
        if (fk) PROPS.setProperty('FA_KEY', fk); else PROPS.deleteProperty('FA_KEY');
        PROPS.deleteProperty('FA_ERR');
      }
      if (typeof body.adbKey === 'string') {
        var ak = body.adbKey.trim();
        if (ak && !/^[A-Za-z0-9]{30,80}$/.test(ak)) return out_({ ok: false, error: 'That doesn\'t look like a RapidAPI key.' });
        if (ak) PROPS.setProperty('AERODATABOX_KEY', ak); else PROPS.deleteProperty('AERODATABOX_KEY');
        PROPS.deleteProperty('ADB_ERR'); PROPS.deleteProperty('ADB_LEFT');   // the old key's allowance
      }
      if (typeof body.slKey === 'string') {
        var sk = body.slKey.trim();
        if (sk && !/^[A-Za-z0-9_.-]{16,120}$/.test(sk)) return out_({ ok: false, error: 'That doesn\'t look like a SkyLink API key.' });
        if (sk) PROPS.setProperty('SL_KEY', sk); else PROPS.deleteProperty('SL_KEY');
        PROPS.deleteProperty('SL_ERR');
      }
      return out_({ ok: true, settings: settings_() });
    }
    /* Notifications: each device that turns them on hands over its push address; 'off' removes it. */
    if (a === 'push') {
      var subs = pushSubs_().filter(function (x) { return x.endpoint !== (body.off || (body.sub && body.sub.endpoint)); });
      if (body.sub) {
        var sb = body.sub, k = sb.keys || {};
        if (!/^https:\/\/[^\s]+$/.test(sb.endpoint || '') || !k.p256dh || !k.auth) return out_({ ok: false, error: 'That device didn\'t give a usable push address.' });
        subs.push({ endpoint: sb.endpoint, p256dh: k.p256dh, auth: k.auth, dev: String(body.dev || 'Device').slice(0, 40), at: new Date().toISOString() });
      }
      savePushSubs_(subs);
      PROPS.deleteProperty('NTFY_TOPIC'); PROPS.deleteProperty('NTFY_TOKEN');   // alerts no longer go through ntfy
      return out_({ ok: true, settings: settings_() });
    }
    if (a === 'alerttest') {
      var tr = sendAlert_('Gate changes, delays, time to leave and landings will show up here.', SITE, 'test', 'Notifications are on');
      return out_({ ok: tr.ok, sent: tr.sent || 0, results: tr.results, error: tr.error });
    }
    if (a === 'logs') return out_({ ok: true, report: report_() });
    if (a === 'mail') return out_(mailFor_(p.id));
    /* The app keeps a running import going while it is open, so it never waits on Google's timer. */
    if (a === 'import') { if (prop_('IMPORT_START')) importOldContinue(); return out_(listPayload_()); }
    return out_({ ok: false, error: 'unknown action' });
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err) });
  }
}

function settings_() {
  return {
    version: VERSION,
    alerts: JSON.parse(prop_('ALERTS') || '{}'),
    push: pushInfo_(),
    statusService: !!prop_('AERODATABOX_KEY'),
    statusUsed: Number(prop_('ADB_USED_' + monthKey_()) || 0),
    statusLimit: adbLimit_(),
    statusLeft: (JSON.parse(prop_('ADB_LEFT') || 'null') || {}).left,
    statusPaused: adbStopped_(),
    statusError: prop_('ADB_ERR') || '',
    opensky: !!prop_('OPENSKY_CLIENT_ID'),
    gateService: !!prop_('FA_KEY'),
    gateUsed: Number(prop_('FA_USED_' + monthKey_()) || 0),
    gateLimit: Number(prop_('FA_LIMIT') || 60),
    gateError: prop_('FA_ERR') || '',
    skylink: !!prop_('SL_KEY'),
    skylinkUsed: Number(prop_('SL_USED_' + monthKey_()) || 0),
    skylinkLimit: Number(prop_('SL_LIMIT') || 900),
    skylinkError: prop_('SL_ERR') || '',
    lastScan: prop_('LAST_SCAN'),
    importing: !!prop_('IMPORT_START'),
    passenger: prop_('PASSENGER_NAME'),
    prefs: JSON.parse(prop_('PREFS') || '{}'),
    update: updateInfo_()
  };
}

function listPayload_() {
  return { ok: true, flights: loadFlights_(), review: loadReview_(), settings: settings_() };
}

/* ---------------------------------------------------------- Gmail scan */

/* Any airline or travel site: Gmail's own Reservations category, plus booking, check-in, boarding pass and
   itinerary emails that mention a flight. Hotels, cars and promos are filtered out after reading. */
var QUERY_ = '{category:reservations ' +
  '({subject:confirmation subject:confirmed subject:itinerary subject:"e-ticket" subject:eticket subject:booking subject:receipt ' +
  'subject:reservation subject:trip subject:flight subject:"boarding pass" subject:"check in" subject:"check-in" subject:reserva ' +
  'subject:confirmación subject:itinerario subject:vuelo subject:viaje subject:"tarjeta de embarque" subject:"pase de abordar" ' +
  'subject:"schedule change" subject:cambio subject:cancel subject:cancelado subject:recibo subject:purchase subject:compra subject:billete subject:boleto subject:ticket} ' +
  '{flight vuelo airline aerolínea "boarding pass" "flight number" "número de vuelo" departs departure salida})} -in:spam -in:trash -in:sent -in:drafts';

/* The last two days of flight emails (delay and gate notices), at most every 5 minutes: used near travel time. */
function recentMail_() {
  var c = CacheService.getScriptCache();
  if (c.get('RECENT_MAIL')) return;
  c.put('RECENT_MAIL', '1', 5 * 60);
  /* read again even if seen before (a notice may have come in before the flight it updates), oldest first so the newest time wins */
  var msgs = gmailList_(QUERY_ + ' newer_than:2d', 25).msgs.sort(function (a, b) { return a.getDate() - b.getDate(); });
  msgs.forEach(function (msg) { try { handleMessage_(msg, { again: true }); } catch (e) { log_('Email ' + msg.getId() + ': ' + e); } });
}

/** Runs once a day, when the app asks (Check Gmail now, or on open after 12 hours). */
function scanMail() {
  var msgs = gmailList_(QUERY_ + ' newer_than:9d', 100).msgs, n = processMessages_(msgs, {});
  log_('Scan: ' + msgs.length + ' emails in the last 9 days, ' + (n < 0 ? -n - 1 : n) + ' flights added' + (n < 0 ? ', stopped early' : '') + '.');
  PROPS.setProperty('LAST_SCAN', new Date().toISOString());
}

/** Reads each email once. With a deadline, stops early and returns -(added + 1) so the caller knows to come back. */
function processMessages_(msgs, opt, deadline) {
  var seen = seenSet_(), added = 0, seenSh = book_().getSheetByName('Seen'), late = false;
  msgs.forEach(function (msg) {
    var mid = msg.getId();
    if (seen[mid] || late) return;
    if (deadline && Date.now() > deadline) { late = true; return; }
    seen[mid] = 1;
    try { added += handleMessage_(msg, opt); }
    catch (e) {
      log_('Email ' + mid + ': ' + e);
      if (e.gmail) { late = true; delete seen[mid]; return; }   // Gmail refused: stop and read this email again next run
    }
    seenSh.appendRow([mid, new Date()]);
  });
  return late ? -added - 1 : added;
}

function handleMessage_(msg, opt) {
  var subject = msg.getSubject() || '';
  var html = '';
  try { html = msg.getBody() || ''; } catch (e) {}
  var text = emailText_(msg, html);
  var sender = String(msg.getFrom() || ''), when = msg.getDate();
  var fwd = forwarded_(text, when);   // someone forwarded the airline's email: the airline and the real date are inside it
  if (fwd) { sender += ' ' + fwd.from; when = fwd.date || when; text = fwd.text; }
  var kind = emailKind_(subject, sender, text, html);
  /* a travel agency's "here is your e-ticket" may say nothing about a flight outside its PDF */
  var agency = kind === 'other' && /e-?ticket|itinerar|billete|boleto|amadeus/i.test(subject + ' ' + sender) && !/hotel|concert|parking|ticketmaster/i.test(subject + ' ' + sender) && !/\.gob\b|\.gov\b|migraci/i.test(sender);
  if (kind !== 'flight' && !agency) return 0; // hotels, cars, rides, promos and surveys are skipped
  var found = parseEmail_(subject, html, text, when, sender), fromPdf = false;
  if (agency) { found.segments = []; found.strong = false; }   // only a PDF can make this one a booking
  var names = passengerNames_(text, found.names);   // every booking is kept; the app shows the people you choose
  if (!found.segments.length && !/cancel|boarding|embarque/i.test(subject)) {
    var tickets = readPdfs_(msg, guessAirline_(subject + ' ' + sender));
    if (tickets.segments.length) { found.segments = tickets.segments; fromPdf = true; if (tickets.names.length) names = tickets.names; }
    found.conf = found.conf || tickets.conf;
  }
  if (opt.pdfOnly && !fromPdf) return 0;
  /* delay, gate and boarding notices only update flights already found in the booking email */
  var notice = !found.segments.some(function (s) { return s.structured; }) && /delay|retras|gate|puerta|boarding now|abordando|now boarding|flight status|^flight\s+\w*\s*\d+\s+update|actualizaci[oó]n de(l)? vuelo/i.test(subject);
  var cancelled = /cancel(l)?ed|cancellation|has been cancel|cancelaci[oó]n|vuelo cancelado|fue cancelado/i.test(subject) && !/refund only|seat|bag|upgrade/i.test(subject);
  if (notice && delayNotice_(text, found, when, opt)) return 0;
  if (!found.segments.length && !(cancelled && found.conf)) {
    if (found.strong && BOOKING_SUBJECT_.test(subject)) addReview_(msg, { conf: found.conf });
    return 0;
  }
  var source = { type: 'gmail', subject: subject.slice(0, 140), msgId: msg.getId(), thread: msg.getThreadId ? msg.getThreadId() : '', from: String(msg.getFrom()).replace(/<.*>/, '').trim().slice(0, 60), at: when.toISOString() };
  var n = 0;
  withLock_(function () {
    var list = loadFlights_();
    var mailDay0 = Utilities.formatDate(when, 'UTC', 'yyyy-MM-dd');
    if (cancelled && found.conf) {
      /* Remember it, so flights an older booking email adds later (imports read newest first) are cancelled too. */
      var cx = {}; try { cx = JSON.parse(prop_('CANCELLED') || '{}'); } catch (e) {}
      if (!cx[found.conf] || cx[found.conf] < when.toISOString()) { cx[found.conf] = when.toISOString(); PROPS.setProperty('CANCELLED', JSON.stringify(cx)); }
      list.forEach(function (f) {
        if (f.conf !== found.conf || f.date < mailDay0 || f.status === 'Cancelled') return;
        if (f.bookAt && f.bookAt > when.toISOString()) return;   // rebooked after the cancellation
        f.status = 'Cancelled';
        if (!opt.old && isFuture_(f)) notify_('cancel', f, f.number + ' ' + f.from + '→' + f.to + ' was cancelled');
      });
      saveFlights_(list);
      return;
    }
    var cancelMap = {}; try { cancelMap = JSON.parse(prop_('CANCELLED') || '{}'); } catch (e) {}
    var cancelAt = found.conf && cancelMap[found.conf] || '';
    /* A booking that was changed sends a new full itinerary. Only the newest itinerary for a confirmation code counts:
       flights an older itinerary lists after the newest one was sent were moved or dropped. */
    var mailAt = when.getTime(), mailDay = Utilities.formatDate(when, 'UTC', 'yyyy-MM-dd');
    var itinerary = !!found.conf && !notice && BOOKING_SUBJECT_.test(subject) && !/boarding|check.?in|embarque|survey|encuesta/i.test(subject);
    var newest = 0;
    if (found.conf) list.forEach(function (x) { if (x.conf === found.conf && x.bookAt) newest = Math.max(newest, new Date(x.bookAt).getTime()); });
    var newestDay = newest ? Utilities.formatDate(new Date(newest), 'UTC', 'yyyy-MM-dd') : '';
    var stale = newest > mailAt;   // a newer itinerary for this booking is already in
    var ids = {};
    found.segments.forEach(function (seg) {
      if (stale && seg.date >= newestDay) return;   // superseded by the newer itinerary
      var f = buildFlight_(seg, opt);
      if (!f) { if (BOOKING_SUBJECT_.test(subject)) addReview_(msg, seg); return; }
      f.source = source;
      if (names.length) f.names = names;
      if (found.conf && !f.conf) f.conf = found.conf;
      if (itinerary && !stale) f.bookAt = when.toISOString();
      /* this booking was cancelled by a later email */
      if (cancelAt && cancelAt > when.toISOString() && f.date >= cancelAt.slice(0, 10)) f.status = 'Cancelled';
      ids[f.id] = 1;
      var old = list.filter(function (x) { return x.id === f.id; })[0];
      if (old) {
        if (notice) { ['from', 'to', 'conf'].forEach(function (k) { if (f[k] && !old[k]) old[k] = f[k]; }); return; }
        merge_(old, f);
        if (f.bookAt) old.bookAt = f.bookAt;
      } else if (notice) {
        return;
      } else {
        list.push(f); n++;
        if (!opt.old && isFuture_(f)) notify_('added', f, 'Added ' + f.number + ' ' + f.from + '→' + f.to + ', ' + niceDate_(f));
      }
    });
    /* flights an older version took from this same email that it doesn't list (a payment date read as the day of the flight) */
    if (found.segments.length && !fromPdf) {
      var said = {}; found.segments.forEach(function (s) { said[flightId_(s.number, s.date)] = 1; });
      list = list.filter(function (x) { return said[x.id] || !x.source || x.source.msgId !== msg.getId() || x.statusAt || hasUserData_(x); });
    }
    if (itinerary && !stale && Object.keys(ids).length) {
      list = list.filter(function (x) {
        return !(x.conf === found.conf && !ids[x.id] && x.date >= mailDay && x.source && x.source.type === 'gmail' && !hasUserData_(x));
      });
    }
    saveFlights_(list);
  });
  return n;
}

/** Flights, names and booking code from an email's attached PDFs (one per passenger is common, so flights are merged). */
function readPdfs_(msg, airline) {
  var out = { segments: [], names: [], conf: '', text: '' }, have = {};
  (msg.getPdfs ? msg.getPdfs() : []).forEach(function (p) {
    var r;
    try { r = readPdf_(p.bytes(), p.name, msg.getDate(), airline); }
    catch (e) { if (e.gmail) throw e; log_('PDF: ' + e); return; }
    out.text += (out.text ? '\n\n' : '') + r.text;
    r.segments.forEach(function (s) { var k = s.number + s.date; if (!have[k]) { have[k] = 1; out.segments.push(s); } });
    if (r.segments.length) out.names = out.names.concat(r.names).filter(function (x, i, a) { return a.indexOf(x) === i; });
    if (r.segments.length || !out.conf) out.conf = r.conf || out.conf;
  });
  return out;
}

/** Once after the update to version 29: goes back over old emails with an attached PDF, for flights that are only in
    the PDF. Emails whose flights were readable before are left alone, so flights you removed don't come back.
    Works in short runs and remembers its place. */
function pdfUpgrade_(ms) {
  if (prop_('PDF_V') === '1' || prop_('IMPORT_START')) return;   // an import under way reads the PDFs itself
  var stop = Date.now() + ms, page = prop_('PDF_NEXT') || 'start', skip = Number(prop_('PDF_SKIP') || 0);
  while (page) {
    var res = gmailList_(QUERY_ + ' filename:pdf', 25, page === 'start' ? '' : page);
    for (var i = skip; i < res.msgs.length; i++) {
      if (Date.now() > stop) { PROPS.setProperty('PDF_NEXT', page); PROPS.setProperty('PDF_SKIP', String(i)); return; }
      try { handleMessage_(res.msgs[i], { old: true, pdfOnly: true }); }
      catch (e) { if (e.gmail) { PROPS.setProperty('PDF_NEXT', page); PROPS.setProperty('PDF_SKIP', String(i)); return; } log_('PDF email: ' + e); }
    }
    page = res.next; skip = 0;
  }
  PROPS.deleteProperty('PDF_NEXT'); PROPS.deleteProperty('PDF_SKIP');
  PROPS.setProperty('PDF_V', '1');
}

/** The email as text. Built from the HTML when there is some, since many airlines' plain-text part is a stub. */
function emailText_(msg, html) {
  var t = html ? htmlToText_(html) : '';
  if (t.length < 200) { try { t = msg.getPlainBody() || t; } catch (e) {} }
  return t;
}

/* A forwarded email: who sent the original, when, and the text without that date (it isn't a travel date). Null when it isn't one. */
function forwarded_(text, mailDate) {
  var t = String(text || '');
  var m = /(?:forwarded message|mensaje reenviado|original message|mensaje original)[^\n]*\n([\s\S]{0,700})/i.exec(t.slice(0, 6000));
  if (!m) return null;
  var from = /(?:^|\n)[*\s]*(?:from|de):[*\s]*([^\n]{3,160}(?:\n[^\n:]{0,80}@[^\n]{0,80})?)/i.exec(m[1]);
  if (!from) return null;
  var line = /(?:^|\n)([*\s]*(?:date|sent|fecha|enviado(?: el)?):[*\s]*[^\n]{6,80})/i.exec(m[1]), date = null;
  if (line && /\b20\d\d\b/.test(line[1])) {
    var d = findDates_(line[1], mailDate)[0], at = d && new Date(d.iso + 'T12:00:00Z');
    if (at && at.getTime() < mailDate.getTime()) date = at;
  }
  return { from: from[1].replace(/\s+/g, ' ').trim(), date: date, text: line ? t.replace(line[1], '') : t };
}

function hasUserData_(f) {
  var n = f.notes || {};
  return !!(n.text || n.rating || (n.tags && n.tags.length) || (n.photos && n.photos.length));
}

function merge_(old, f) {
  /* the same email read again by a newer reader: what it says now replaces a route the old one got wrong */
  if (f.source && old.source && old.source.msgId && old.source.msgId === f.source.msgId && !old.statusAt && (f.from !== old.from || f.to !== old.to)) {
    ['from', 'to', 'dep', 'arr'].forEach(function (k) { old[k] = f[k]; });
    if (f.arrGuessed) old.arrGuessed = true; else delete old.arrGuessed;
  }
  if (f.names && f.names.length) old.names = (old.names || []).concat(f.names).filter(function (x, i, a) { return a.indexOf(x) === i; });
  ['from', 'to', 'seat', 'conf', 'cabin'].forEach(function (k) { if (f[k] && !old[k]) old[k] = f[k]; });
  /* real times from a booking email replace an estimate, whichever email is newer */
  if (old.arrGuessed && !f.arrGuessed && f.dep && f.dep.sched && f.arr && f.arr.sched && !old.statusAt) { old.dep = f.dep; old.arr = f.arr; delete old.arrGuessed; }
  /* Imports read newest first, so an older email must not undo what a newer one said (times, seat). */
  var newer = !(old.source && old.source.at && f.source && f.source.at && f.source.at < old.source.at);
  if (!newer) return;
  if (f.seat && !old.seatMine) old.seat = f.seat;
  /* an estimated arrival never replaces real times */
  if (f.dep && f.dep.sched && f.arr && f.arr.sched && !old.statusAt && (!f.arrGuessed || old.arrGuessed || !(old.arr && old.arr.sched))) {
    old.dep = f.dep; old.arr = f.arr;
    if (f.arrGuessed) old.arrGuessed = true; else delete old.arrGuessed;
  }
  if (old.source && old.source.type === 'gmail' && f.source) old.source = f.source;
  if (old.status === 'Cancelled' && f.status !== 'Cancelled') old.status = f.status || 'Scheduled';
}

function isFuture_(f) {
  var t = f.arr && (f.arr.act || f.arr.rev || f.arr.sched) || (f.date + 'T23:59:00Z');
  return new Date(t).getTime() > Date.now() - 3 * 3600 * 1000;
}

function niceDate_(f) {
  var tz = (airport_(f.from) || [])[5] || prop_('DEVICE_TZ') || Session.getScriptTimeZone();
  var d = f.dep && f.dep.sched ? new Date(f.dep.sched) : new Date(f.date + 'T12:00:00Z');
  return Utilities.formatDate(d, tz, f.dep && f.dep.sched ? 'EEE MMM d, h:mm a' : 'EEE MMM d');
}

/* -------------------------------------------------------- email parsing */

var BOOKING_SUBJECT_ = /confirm|itinerar|e-?ticket|receipt|recibo|booking|reserva|reservation|trip to|viaje|change|cambio|cancel/i;

/** Decides if an email is about a flight booking: 'flight', or why not ('other', 'promo'). */
function emailKind_(subject, sender, text, html) {
  if (/FlightReservation/.test(html || '')) return 'flight';
  var head = subject + ' ' + sender;
  if (/wi-?fi receipt|farelock/i.test(subject)) return 'other';   // bought on board, or a fare on hold: neither is a booking
  if (/tell us about|survey|encuesta|chance to win|sweepstakes|newsletter|\bdeals?\b|\bsale\b|% off|from usd|desde usd|round trip from|book now|reserva ya|ofertas?\b|promo/i.test(subject)) return 'promo';
  var airline = !!guessAirline_(head) || /airline|airways|aerol[ií]nea|\bfly[a-z]*\.com|expedia|priceline|kayak|orbitz|travelocity|cheapoair|kiwi\.com|google flights|hopper|booking\.com flights/i.test(head);
  var other = /hotel|resort|\binn\b|suites?\b|hostel|airbnb|vrbo|vacation home|rental|car hire|alquiler de auto|uber|lyft|cruise|crucero|restaurant|opentable|ticketmaster|tour\b|excursion|parking|estacionamiento|insurance|seguro|\border\b|pedido|amazon|electric|wanderlog|tripit/i.test(head);
  if (other && !airline) return 'other';
  var flat = String(text || '').slice(0, 20000);
  var words = (flat.match(/\b(flight|vuelo|boarding|abordaje|departs?|departure|salida|arrives?|arrival|llegada|seat|asiento|gate|puerta)\b/gi) || []).length;
  if (airline && words >= 1) return 'flight';
  if (!other && words >= 4 && /\b[A-Z0-9]{2}\s?\d{1,4}\b/.test(flat)) return 'flight';
  return 'other';
}

var ENTITIES_ = { nbsp: ' ', amp: '&', apos: "'", quot: '"', lt: '<', gt: '>', mdash: '-', ndash: '-', rarr: '>', raquo: '>', laquo: '<', middot: '-', bull: '-', hellip: '...',
  aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ', uuml: 'ü', ccedil: 'ç', ordm: 'º', deg: '°', zwnj: '', zwj: '', shy: '',
  sup1: '', sup2: '', sup3: '', reg: '', copy: '', trade: '', dagger: '', rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', iexcl: '', iquest: '', euro: 'EUR ' };

/** Email HTML as plain text, one table cell or paragraph per line, without blank lines. */
function htmlToText_(html) {
  return String(html || '')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|head|title)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|tr|li|h\d|td|th|table|center)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&([a-zA-Z]+[1-3]?);/g, function (m, n) { return n in ENTITIES_ ? ENTITIES_[n] : m; })
    .replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(Number(n)); })
    .replace(/&#x([0-9a-f]+);/gi, function (m, n) { return String.fromCharCode(parseInt(n, 16)); })
    .replace(/[\u00a0\u2007\u202f]/g, ' ').replace(/[\u200b-\u200d\u034f\u2060\ufeff\u00ad]/g, '')
    .split('\n').map(function (l) { return l.replace(/\s+/g, ' ').replace(/^[\s|]+|[\s|]+$/g, ''); })
    .filter(function (l) { return l; }).join('\n');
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
  /* 1b. The same data written as HTML microdata (itemprop tags), used by Amadeus-based airlines like Avianca. */
  microdata_(html).forEach(function (s) { res.segments.push(s); if (s.conf) res.conf = s.conf; });
  if (res.segments.length) res.names = res.segments.map(function (s) { return s.name || ''; }).join(' | ');
  /* 2. Plain text: flight numbers with dates and airports (codes or city names) near them. */
  var flat = String(text || '').replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ');
  res.conf = res.conf || confCode_(subject, flat);
  if (res.conf) res.strong = true;
  if (!res.segments.length) res.segments = textSegments_(flat, mailDate, guessAirline_(subject + ' ' + (sender || '')));
  if (res.segments.length) res.strong = true;
  var seatM = flat.match(/\bseats?\s*(assignment|number|:)?\s*:?\s*(\d{1,2}[A-K])\b/gi);
  if (seatM && seatM.length === 1 && res.segments.length === 1 && !res.segments[0].seat) {
    res.segments[0].seat = seatM[0].replace(/[\s\S]*?(\d{1,2}[A-K])$/i, '$1').toUpperCase();
  }
  /* seat tables by route: "Return Seats  ORD-DEN 12C" */
  var rs, seatRe = /\b([A-Z]{3})\s*[-–]\s*([A-Z]{3})\s+(\d{1,2}[A-K])\b/g;
  while ((rs = seatRe.exec(flat))) {
    res.segments.forEach(function (sg) { if (sg.from === rs[1] && sg.to === rs[2] && !sg.seat) sg.seat = rs[3]; });
  }
  return res;
}

var NOT_CODES_ = /^(NUMBER|STATUS|PLEASE|NUMERO|CODIGO|RECORD|TRAVEL|FLIGHT|DETAIL|BOOKED|ONLINE|CHANGE|MANAGE|REVIEW|SELECT|AIRPORT|AMOUNT|PAYMENT)$/;

/** The booking code (6 letters/digits), from the subject when it has one, else after a "confirmation" label. */
function confCode_(subject, flat) {
  var s = /(?:confirm|booking|reserv|locator|c[oó]digo|localizador|PNR|#)[^A-Z0-9]{0,20}\b([A-Z0-9]{6})\b/i.exec(subject || '');
  if (s && /[0-9]/.test(s[1]) && /[A-Z]/.test(s[1]) && s[1] === s[1].toUpperCase()) return s[1];
  var r = /(confirmation|confirmaci[oó]n|record locator|booking (?:reference|code|number)|reservation (?:code|number)|c[oó]digo de reserva|localizador|\bPNR\b)/gi, m;
  while ((m = r.exec(flat))) {
    var after = flat.slice(m.index + m[0].length, m.index + m[0].length + 60), c, cr = /\b([A-Z0-9]{6})\b/g;
    while ((c = cr.exec(after))) {
      if (/[A-Z]/.test(c[1]) && !NOT_CODES_.test(c[1])) return c[1];
    }
  }
  return '';
}

/** schema.org FlightReservation written as microdata (itemscope/itemprop) instead of JSON-LD. */
function microdata_(html) {
  var out = [], parts = String(html || '').split(/itemtype=["']https?:\/\/schema\.org\/FlightReservation["']/i);
  parts.slice(1).forEach(function (p) {
    function prop(name, from) {
      var i = from ? p.indexOf(from) : 0;
      if (i < 0) return '';
      var m = new RegExp('itemprop=["\']' + name + '["\'][^>]*?(?:content|href)=["\']([^"\']*)["\']|(?:content|href)=["\']([^"\']*)["\'][^>]*?itemprop=["\']' + name + '["\']').exec(p.slice(i));
      return m ? (m[1] || m[2] || '').trim() : '';
    }
    var code = prop('iataCode', 'itemprop="airline"'), num = prop('flightNumber').replace(/\s+/g, '');
    if (code && num.indexOf(code) === 0) num = num.slice(code.length);
    if (!code || !/^\d{1,4}$/.test(num)) return;
    var depT = prop('departureTime'), arrT = prop('arrivalTime');
    out.push({
      number: code + ' ' + Number(num), airlineName: prop('name', 'itemprop="airline"'),
      from: prop('iataCode', 'itemprop="departureAirport"'), to: prop('iataCode', 'itemprop="arrivalAirport"'),
      date: depT.slice(0, 10), depLocal: depT, arrLocal: arrT, seat: prop('airplaneSeat'), conf: prop('reservationNumber'),
      name: prop('name', 'itemprop="underName"'), cancelled: /Cancel/i.test(prop('reservationStatus')), structured: true
    });
  });
  return out;
}

/* ------------------------------------------------- whose booking is it */

/* The helper keeps every flight and notes who the email lists as passengers (f.names). The app shows the people you tick. */
var NAME_STOP_ = /\b(economy|additional|products?|ordered|business|first class|premium|basic|main|cabin|class|seat|seats|assignment|adult|child|infant|ticket|number|frequent|flyer|flier|total|fare|price|taxes|fees|bags?|baggage|confirmation|record|locator|status|ticketed|meals?|dinner|lunch|breakfast|snack|none|n\/a|not assigned|known traveler|redress|date|birth|gender|male|female|loyalty|aadvantage|trueblue|skymiles|mileageplus|lifemiles|member|program|points|miles|passengers?|travell?ers?|guests?|names?|pasajeros?|viajeros?|nombres?|details|information|airlines?|flight|depart|arrive|from|to|terminal|gate|boarding|group|zone|operated|by|view|manage|trip|check|in|receipt|card|visa|mastercard|amex|paid|payment|purchase|email|phone|contact|address|add|edit|select|selected|included|with|and|the|for|your|our|you|of|on|at|via|total|subtotal|usd|eur|voucher|code|plan|type|change|cancel|benefits?|learn|more|charges?|interface|amount|applied|transportation|tax|government|cut|real id|active|duty|military|members|gold|silver|platinum|elite|insurance|protection|upgrade|priority|credit|refund|travel|carrier|international|domestic|security|fee|policy|rules|terms|conditions|summary|itinerary|reservation|booking|hotel|car|rental|support|help|customer|service|privacy|account|sign|login|download|app|more|offer|deal|save|book|now|today|online|mobile|wifi|entertainment|drinks?|food|beverage|purchase|included|bundle|extra|legroom|carry|personal|item|checked|standard|preferred|exit|row|window|aisle|middle|dr|st|ave|rd|blvd|street|drive|road|avenue|lane|ln|ct|court|apt|suite)\b/i;
/* Column headings of Spanish tickets, fare rules and airline names (checked without accents). Words that are also names, like "de", are left out. */
var NAME_STOP2_ = /\b(codigo|tarifas?|fecha|itinerario|saliendo|llegando|salida|llegada|vuelos?|asientos?|equipaje|clase|cabina|boleto|billete|reserva|reservacion|confirmacion|precio|impuestos?|cargos?|operado|viaje|regreso|vuelta|destino|origen|duracion|terminal|puerta|estado|numero|detalles?|adulto|resumen|pago|tarjeta|collection|collected|express|airways|air|aerolineas?|connection|nonstop|stops?|layover|departing|arriving|returning|departures?|arrivals?|nonref\w*|noref\w*|nochg\w*|nrf|endorsements?|restrictions?|bundled?|savings|quote|prepared|refundable|nonrefundable|ref|non|nonend|rwd|incabin|pets?|assistance|special|services|purchased|prepurchased|airport|agent|outbound|inbound|board|changes|mostly|partly|cloudy|sunny|showers|thunderstorms?)\b/;
/* "San Juan", "SJU San Juan" or "San Juan PR": a place, not a passenger. */
function isPlace_(s) {
  var w = fold_(s).replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim().split(' ');
  if (/^(diego garcia|john day|francisco beltrao)$/.test(w.join(' '))) return false;   // airports that read like people
  if (w.every(function (x) { return BIG_AIRPORTS_.indexOf(x.toUpperCase()) >= 0; })) return true;   // "ATL SJU", a route
  function city(a) { return a.length > 0 && a.join('').length >= 4 && cityName_(a.join(' ')); }
  if (city(w)) return true;
  /* the code has to be that city's own: "Ana Santiago" is a person, though ANA is an airport somewhere */
  function own(code, a) { var ap = code.length === 3 && a.length && airport_(code.toUpperCase()); return !!ap && (fold_(ap[0]) === a.join(' ') || city(a) === code.toUpperCase()); }
  if (own(w[0], w.slice(1)) || own(w[w.length - 1], w.slice(0, -1))) return true;
  return w.length > 2 && w[w.length - 1].length === 2 && !!city(w.slice(0, -1));
}
var TITLE_ = /^(mr|mrs|ms|miss|mstr|dr|sr|sra|srta)\.?\s+|\s+(mr|mrs|ms|miss|mstr|dr|jr|sr)\.?$/i;
function cleanName_(s) {
  s = String(s || '').replace(/\u00a0/g, ' ').replace(/\([^)]*\)/g, ' ').replace(/[\s\-\u2013,:;!*]+$/, '').replace(/\s+/g, ' ').trim();
  var m = s.match(/^([A-Za-zÀ-ÿ' -]{2,})\s*\/\s*([A-Za-zÀ-ÿ' -]{2,})$/);   // LAST/FIRST MIDDLE MR
  if (m) s = m[2].replace(TITLE_, '').trim() + ' ' + m[1].trim();
  s = s.replace(TITLE_, '').replace(TITLE_, '').trim();
  if (!/^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'.-]*( [A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'.-]*){1,4}$/.test(s)) return '';
  if (NAME_STOP_.test(s) || NAME_STOP2_.test(fold_(s)) || isPlace_(s)) return '';
  if (s.replace(/[^A-Za-z]/g, '').length < 5) return '';
  s = s.replace(/\b([A-Za-z]{3,})\1\b/i, '$1 $1');   // RODRIGUEZRODRIGUEZ, two last names run together
  return s.toLowerCase().replace(/(^|[ '-])([a-zà-ÿ])/g, function (x, a, b) { return a + b.toUpperCase(); });
}
/** Passenger names the email lists (structured data first, then a passenger section, then LAST/FIRST forms). */
function passengerNames_(text, structuredNames) {
  var out = {};
  function add(n) { n = cleanName_(n); if (n) out[n] = 1; }
  String(structuredNames || '').split('|').forEach(add);
  var lines = String(text || '').replace(/\u00a0/g, ' ').split('\n').map(function (l) { return l.trim(); });
  for (var i = 0; i < lines.length; i++) {
    var l = lines[i], low = l.toLowerCase();
    var inl = l.match(/^(?:passenger|traveller|traveler|pasajero|viajero|guest)(?: name)?\s*[:\-]\s*(.{4,60})$/i);
    if (inl) add(inl[1]);
    if (low.length < 60 && !/fee\b|charge|facility|security|receipt|rights/.test(low) && /^(\d+ - )?(passengers?|passenger (list|details|names?|information|info)|travell?ers?( details| information| names?)?|traveler information|who's flying|guest information|guests?|pasajeros?|viajeros?|nombre del pasajero)\b/.test(low)) {
      for (var j = i + 1, misses = 0; j < Math.min(lines.length, i + 40) && misses < 8; j++) {
        if (!lines[j]) continue;
        if (/contact|billing|payment|address|card ?holder|purchaser|comprador|emergency|resumen|precio|price summary|price details/i.test(lines[j])) break;
        var c = cleanName_(lines[j].replace(/\s+(adult|child|infant|adulto|ni[ñn]o|no se han|no frequent|frequent fl[iy]er|viajero frecuente|delta|skymiles|aadvantage|trueblue|mileageplus|lifemiles|free spirit)\b.*$/i, '').replace(/^\d{1,2}(?:[.)]|\s*[-\u2013])\s+/, '').replace(/^(?:name|nombre)\s*:\s*/i, ''));
        if (c) { out[c] = 1; misses = 0; } else misses++;
      }
    }
    /* a name right above its 13-digit ticket number */
    if (/^\d{3}[- ]?\d{10}$/.test(lines[i + 1] || '')) add(l);
    var sl = l.match(/\b([A-Z]{2,}(?:[ -][A-Z]{2,})?)\/([A-Z]{2,}(?: [A-Z]{2,}){0,2})\b/);
    if (sl && !/^(mr|mrs|ms)$/i.test(sl[2])) add(sl[1] + '/' + sl[2]);
  }
  return Object.keys(out);
}

/** A flight read from email whose airport is really a ticket word (SEQ, DBA...). Kept if you gave it notes or photos. */
function badCodes_(f) {
  return !!(f.source && f.source.type === 'gmail' && !hasUserData_(f) && (NOT_AIRPORTS_.indexOf(f.from) >= 0 || NOT_AIRPORTS_.indexOf(f.to) >= 0));
}

function dropBadCodes_() {
  withLock_(function () {
    var list = loadFlights_(), keep = list.filter(function (f) { return !badCodes_(f); });
    if (keep.length < list.length) { saveFlights_(keep); Logger.log('Removed ' + (list.length - keep.length) + ' flights with a ticket word read as an airport.'); }
  });
}

/* Flights an older reader made up: a count or "Flight 1:" heading read as flight number 1, or "10:08 AM / 737-900" read
   as Aeromexico 737. Flight numbers 1 to 9 do exist, so one goes only when that day's real flight on the route is saved too. */
function phantom_(f, list) {
  if (!f.source || f.source.type !== 'gmail' || hasUserData_(f)) return false;
  if (/^AM 7[2-8]7$/.test(f.number) && !/aerom[eé]xico/i.test((f.source.from || '') + ' ' + (f.source.subject || ''))) return true;
  return /^\w\w [1-9]$/.test(f.number) && list.some(function (x) {
    return x !== f && x.date === f.date && x.from === f.from && x.to === f.to && x.number.split(' ')[0] === f.number.split(' ')[0] && !/ [1-9]$/.test(x.number);
  });
}
function dropPhantoms_() {
  withLock_(function () {
    var list = loadFlights_(), keep = list.filter(function (f) { return !phantom_(f, list); });
    if (keep.length < list.length) { saveFlights_(keep); log_('Removed ' + (list.length - keep.length) + ' flights an older version misread.'); }
  });
}

function fold_(s) {
  return String(s || '').toLowerCase().replace(/[áàä]/g, 'a').replace(/[éèë]/g, 'e').replace(/[íìï]/g, 'i').replace(/[óòö]/g, 'o').replace(/[úùü]/g, 'u').replace(/ñ/g, 'n');
}

function walk_(o, fn) {
  if (Array.isArray(o)) { o.forEach(function (x) { walk_(x, fn); }); return; }
  if (!o || typeof o !== 'object') return;
  fn(o);
  Object.keys(o).forEach(function (k) { if (o[k] && typeof o[k] === 'object') walk_(o[k], fn); });
}

var AIRLINE_NAMES_ = [['jetblue', 'B6'], ['american airlines', 'AA'], ['aa.com', 'AA'], ['spirit airlines', 'NK'], ['spirit.com', 'NK'], ['delta air', 'DL'], ['delta.com', 'DL'], ['united airlines', 'UA'], ['united.com', 'UA'],
  ['southwest', 'WN'], ['frontier airlines', 'F9'], ['flyfrontier', 'F9'], ['alaska air', 'AS'], ['allegiant', 'G4'], ['hawaiian air', 'HA'], ['sun country', 'SY'], ['breeze airways', 'MX'], ['flybreeze', 'MX'],
  ['iberia', 'IB'], ['air europa', 'UX'], ['flylevel', 'LV'], ['vueling', 'VY'], ['avianca', 'AV'], ['copa air', 'CM'], ['copaair', 'CM'], ['aeromexico', 'AM'], ['volaris', 'Y4'],
  ['air canada', 'AC'], ['westjet', 'WS'], ['british airways', 'BA'], ['lufthansa', 'LH'], ['air france', 'AF'], ['klm', 'KL'], ['tap air', 'TP'],
  ['cape air', '9K'], ['seaborne', 'BB'], ['silver airways', '3M'], ['intercaribbean', 'JY'], ['latam', 'LA'], ['arajet', 'DM'], ['emirates', 'EK'], ['turkish', 'TK']];

function guessAirline_(s) {
  s = String(s || '').toLowerCase();
  for (var i = 0; i < AIRLINE_NAMES_.length; i++) if (s.indexOf(AIRLINE_NAMES_[i][0]) >= 0) return AIRLINE_NAMES_[i][1];
  return '';
}

var AIRLINES_ = ('AA AS B6 DL F9 G4 HA NK UA WN SY MX XP Y4 VB 4O AM AC WS PD TS F8 AV CM LA JJ H2 AR UX IB I2 VY V7 BA VS AF KL LH LX OS SN AZ TP EI FR U2 W6 DY D8 DI S4 SK AY TK EK QR EY SV MS ET RJ ' +
  'LS TO HV PC AD G3 JA P5 QK MQ OO YX 9E 4B KX KM OU JU W4 W9 XQ KE OZ NH JL CX SQ QF NZ VA CI BR CA MU CZ HU AI 6E BW UP 2K Q6 DM 7I LI WM S4 TX 3S PU BT LO OK RO A3 FI EW DE 4Y SR 9K C6 2W MY ZF').split(' ');
var NOT_AIRPORTS_ = ('GMT EST EDT CST CDT PST PDT AST UTC MST MDT BST CET KTN FLY MIN MAX COM NET ORG WWW HTM PNG JPG GIF CSS FAQ HRS QTY REF NAM ADD THE AND FOR YOU ARE ALL NEW ONE TWO OUR NOT WAS HAS ANY BUT CAN WHO MAY USD EUR PDF FAQ VIP TSA CBP ' +
  'SAT SUN MON TUE WED THU FRI JAN FEB MAR APR JUN JUL AUG SEP OCT NOV DEC DOM LUN MIE JUE VIE SAB ENE ABR AGO SEPT DIC ' +
  'AIR APP BAG GET USE SEE PER VIA TAX FEE NON YES MRS MSR MIS DES LAS LOS UNA CON POR SUS DEL ' +
  /* ticket and boarding-pass words that are also tiny airports: check-in sequence, doing business as, record locator, times */
  'SEQ DBA PNR ETD LOC TKT DOB RES DEP ARR OPS INF ADT SSR GRP CXL REQ ATD ATA STD STA OUT PAX SVC NUM INC LTD EXT BKG SRC').split(' ');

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
    [new RegExp('\\b' + mon + '\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b,?\\s*(\\d{4})?', 'gi'), function (m) { return [m[2], mon_(m[1]), m[3]]; }],
    [new RegExp('\\b(\\d{1,2})\\s*(?:de\\s+)?' + mon + '\\b\\.?,?\\s*(?:de\\s+)?(\\d{4})?', 'gi'), function (m) { return [m[1], mon_(m[2]), m[3]]; }],
    [/\b(\d{1,2})(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)(\d{2})?(?![A-Za-z\d])/g, function (m) { return [m[1], mon_(m[2]), m[3]]; }],   // 16MAY19, 26SEP
    [/\b(\d{4})-(\d{2})-(\d{2})\b/g, function (m) { return [m[3], Number(m[2]), m[1]]; }],
    [/\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/g, function (m) { return Number(m[1]) > 12 || (DAY_FIRST_ && Number(m[2]) <= 12) ? [m[1], Number(m[2]), m[3]] : [m[2], Number(m[1]), m[3]]; }]
  ];
  rs.forEach(function (pair) {
    var r = pair[0];
    while ((m = r.exec(s))) {
      var p = pair[1](m), day = Number(p[0]), month = p[1], year = p[2] ? Number(p[2]) : 0;
      if (year && year < 100) year += 2000;
      if (!month || month > 12 || day < 1 || day > 31) continue;
      /* booking, payment and survey dates aren't travel dates */
      if (/(booking date|date of purchase|purchase date|payment|issued|issue date|estimated|new departure|fecha de (compra|emisi)|survey|closes?|valid|expir)[^\n]{0,25}$/i.test(s.slice(Math.max(0, m.index - 40), m.index))) continue;
      if (/\bpayment\s*\n\s*$/i.test(s.slice(Math.max(0, m.index - 20), m.index))) continue;
      if (/^(?:\s*th)?\s+security fee/i.test(s.slice(m.index + m[0].length, m.index + m[0].length + 20))) continue;   // "September 11th Security Fee"
      if (!year) {
        var md = mailDate || new Date();
        year = md.getFullYear();
        var guess = new Date(year, month - 1, day);
        if (guess.getTime() < md.getTime() - 7 * 864e5) year++;
      }
      out.push({ at: m.index, iso: year + '-' + pad_(month) + '-' + pad_(day)});
    }
  });
  return out.sort(function (a, b) { return a.at - b.at; });
}

/* Whether 05/11/2026 means 5 November (most of the world) or May 11 (US). Set per email by dayFirst_. */
var DAY_FIRST_ = false;
function dayFirst_(flat, code) {
  var m, r = /\b(\d{1,2})\/(\d{1,2})\/\d{2,4}\b/g;
  while ((m = r.exec(flat))) {
    if (Number(m[1]) > 12) return true;
    if (Number(m[2]) > 12) return false;
  }
  return /^(UX|VY|IB|I2|FR|U2|BA|LH|AF|KL|TP|AZ|LX|OS|SN|EI|W6|DY|SK|AY|TK|LA|AV|CM|AM|Y4|JA|P5|DM|AR|G3|AD)$/.test(code || '');
}

function mon_(s) {
  s = String(s || '').toLowerCase();
  if (MONTHS_ES_[s]) return MONTHS_ES_[s];
  return MONTHS_[s.slice(0, 3)] || 0;
}

function pad_(n) { return (n < 10 ? '0' : '') + n; }

/** Clock times: 21:35, 9:35 PM, 22:40h, and hour-only ones like "11 PM". */
function findTimes_(s) {
  var out = [], m, r = /\b([01]?\d|2[0-3])(?:[:h.]([0-5]\d)h?\s*([ap]\.?\s?m\b\.?)?|\s?([ap])\.?\s?m\b\.?)/gi;
  while ((m = r.exec(s))) {
    if (m[2] === undefined && !m[4]) continue;
    if (m[2] !== undefined && /\.\d/.test(m[0]) && !m[3]) continue; /* 12.50 is a price, not a time */
    var before = s.slice(Math.max(0, m.index - 45), m.index);
    if (/(boarding|board|gate|puerta|recommended|doors close|check-?in|counter|arrive at the airport|estimated|survey)[^\n]{0,40}$/i.test(before)) continue;
    var h = Number(m[1]), mi = m[2] !== undefined ? Number(m[2]) : 0, ap = (m[3] || m[4] || '').toLowerCase().replace(/[^ap]/g, '');
    if (ap && h > 12) continue;
    if (ap === 'p' && h < 12) h += 12;
    if (ap === 'a' && h === 12) h = 0;
    out.push({ at: m.index, hm: pad_(h) + ':' + pad_(mi) });
  }
  return out;
}

/** Airports named in a piece of text: IATA codes (SJU, "(SJU)") and, failing that, city names ("Miami, FL"). */
function findAirports_(win, skip) {
  var codes = ' ' + airportCodes_() + ' ', aps = [], am, ar = /\b([A-Z]{3})\b/g;
  while ((am = ar.exec(win))) {
    var c = am[1];
    if (NOT_AIRPORTS_.indexOf(c) >= 0 || codes.indexOf(' ' + c + ' ') < 0 || c === skip) continue;
    /* a capitalised word like "SEAT" or "FROM" isn't a code; codes stand alone */
    if (/[A-Za-z]/.test(win.charAt(am.index - 1)) || /[A-Za-z]/.test(win.charAt(am.index + 3))) continue;
    if (/^ (JUAN|JOSE|ANTONIO|DIEGO|FRANCISCO|LUIS|PEDRO|MIGUEL)\b/.test(win.slice(am.index + 3, am.index + 13)) && /^(SAN|LOS|LAS|DEL)$/.test(c)) continue;
    aps.push({ at: am.index, c: c });
  }
  if (distinct_(aps) >= 2) return aps;
  var cities = [], pos = 0;
  win.split('\n').forEach(function (line) {
    var l = line.replace(/^(from|to|departs?|arrives?|de|a|desde|hacia|origin|destination)\b[:\s-]*/i, '');
    var name = l.split(/,|\(|\s-\s|\s+to\s+|\s+a\s+/i)[0].trim();
    if (l.length < 60 && name.length >= 3 && name.length < 30 && !/\d/.test(name)) {
      var c = cityCode_(name);
      if (c) cities.push({ at: pos + Math.max(0, line.indexOf(name)), c: c });
    }
    /* "23:10 Boston 10:45 Paris-Charles De Gaulle": city names between the times */
    var parts = l.split(/\b\d{1,2}[:.]\d{2}\s*(?:[ap]\.?m\.?)?/i).map(function (x) { return x.trim(); }).filter(function (x) { return x; });
    if (parts.length >= 2 && l.length < 90 && /\d{1,2}[:.]\d{2}/.test(l) && parts.every(function (x) { return x.length < 35 && !/\d/.test(x); })) {
      var pc = parts.map(cityCode_);
      if (pc.every(function (x) { return x; })) pc.forEach(function (c, k) { cities.push({ at: pos + k, c: c }); });
    }
    var two = /^(.{3,30}?)\s+(?:to|a|-|>|→)\s+(.{3,30})$/i.exec(l);
    if (two && !/\d/.test(two[0])) {
      var c1 = cityCode_(two[1].split(/,|\(/)[0].trim()), c2 = cityCode_(two[2].split(/,|\(/)[0].trim());
      if (c1 && c2) { cities.push({ at: pos, c: c1 }); cities.push({ at: pos + 1, c: c2 }); }
    }
    pos += line.length + 1;
  });
  return distinct_(cities) >= 2 ? cities : aps;
}

function distinct_(aps) { var o = {}; aps.forEach(function (x) { o[x.c] = 1; }); return Object.keys(o).length; }

/* Main airport for a city name, when an email writes "Miami, FL" instead of MIA. */
var BIG_AIRPORTS_ = ('ATL LAX ORD DFW DEN JFK SFO SEA LAS MCO EWR CLT PHX IAH MIA BOS MSP FLL DTW PHL LGA BWI SLC SAN IAD DCA MDW TPA PDX HNL ' +
  'AUS BNA STL MCI RDU SJU SMF SNA SAT RSW CLE IND PIT CMH CVG MSY JAX OAK BDL ABQ BUF OMA PBI ONT ANC MKE RIC SDF ORF CHS SAV TUL OKC ELP BOI ' +
  'LHR LGW STN CDG ORY AMS FRA MUC MAD BCN PMI AGP IBZ MAH LIS OPO FCO MXP VCE ZRH GVA VIE BRU DUB CPH ARN OSL HEL IST ATH DXB DOH ' +
  'YYZ YUL YVR MEX CUN GDL MTY BOG MDE CTG CLO PTY SJO LIR SAL GUA SAP TGU MGA SDQ PUJ STI HAV KIN MBJ NAS AUA CUR BGI POS STT STX SXM ' +
  'UIO GYE LIM SCL EZE GRU GIG CCS NRT HND ICN PEK PVG HKG SIN BKK SYD MEL AKL').split(' ');
var CITY_INDEX_ = null;
var NAME_INDEX_ = null;
/* only: match city names alone, not airport names (many are named after people). */
function cityName_(name) { return cityCode_(name, true); }
function cityCode_(name, only) {
  var raw = fold_(name).replace(/[-\u2013\/]/g, ' - ');
  var key = raw.replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
  if (key.length < 3) return '';
  if (!CITY_INDEX_) {
    CITY_INDEX_ = {}; NAME_INDEX_ = {};
    var all = allAirports_();
    Object.keys(all).forEach(function (c) {
      /* airport names too, for "London-Gatwick" or "Oslo-Gardermoen" */
      if (/^[A-Z]{4}$/.test(all[c][6] || '')) {
        var nk = fold_(all[c][1] || '').replace(/[^a-z ]/g, ' ').replace(/\b(international|intl|airport|aeropuerto|aeroport|airfield|regional|municipal)\b/g, ' ').replace(/\s+/g, ' ').trim();
        if (nk.length >= 4 && !NAME_INDEX_[nk]) NAME_INDEX_[nk] = c;
      }
      var k = fold_(all[c][0]).replace(/[-\u2013\/]/g, ' ').replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim(), cur = CITY_INDEX_[k];
      var score = BIG_AIRPORTS_.indexOf(c) >= 0 ? 3 : /^[A-Z]{4}$/.test(all[c][6] || '') ? 1 : 0;
      if (!cur || score > cur.s) CITY_INDEX_[k] = { c: c, s: score };
    });
    /* common names that differ from the airport's city */
    var alias = { 'new york': 'JFK', 'washington': 'IAD', 'london': 'LHR', 'paris': 'CDG', 'tokyo': 'NRT', 'sao paulo': 'GRU', 'rio de janeiro': 'GIG',
      'buenos aires': 'EZE', 'milan': 'MXP', 'rome': 'FCO', 'roma': 'FCO', 'bogota': 'BOG', 'menorca': 'MAH', 'mallorca': 'PMI', 'majorca': 'PMI',
      'ibiza': 'IBZ', 'tenerife': 'TFS', 'gran canaria': 'LPA', 'lisboa': 'LIS', 'londres': 'LHR', 'nueva york': 'JFK', 'punta cana': 'PUJ',
      'santo domingo': 'SDQ', 'panama city': 'PTY', 'ciudad de panama': 'PTY', 'mexico city': 'MEX', 'ciudad de mexico': 'MEX', 'kansas city': 'MCI', 'dallas': 'DFW', 'houston': 'IAH', 'chicago': 'ORD',
      'houston hobby': 'HOU', 'houston bush': 'IAH', 'nyc': 'JFK', 'nyc laguardia': 'LGA', 'new york laguardia': 'LGA', 'laguardia': 'LGA',
      'nyc kennedy': 'JFK', 'new york kennedy': 'JFK', 'nyc newark': 'EWR', 'washington national': 'DCA', 'washington reagan': 'DCA', 'washington dulles': 'IAD', 'dallas love': 'DAL', 'chicago midway': 'MDW', 'london gatwick': 'LGW', 'london heathrow': 'LHR', 'paris orly': 'ORY' };
    Object.keys(alias).forEach(function (k) { CITY_INDEX_[k] = { c: alias[k], s: 9 }; });
  }
  var hit = CITY_INDEX_[key];
  if (only) return hit && hit.s > 0 ? hit.c : '';
  if (hit && hit.s > 0) return hit.c;
  if (NAME_INDEX_[key]) return NAME_INDEX_[key];
  var sides = raw.split(' - ').map(function (x) { return x.replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim(); }).filter(function (x) { return x.length >= 3; });
  if (sides.length === 2) {
    var both = sides[0] + ' ' + sides[1];
    if (NAME_INDEX_[both]) return NAME_INDEX_[both];
    if (NAME_INDEX_[sides[1]]) return NAME_INDEX_[sides[1]];
    var city = CITY_INDEX_[sides[0]];
    if (city && city.s > 0) return city.c;
  }
  return '';
}

function allAirports_() {
  if (!AIRPORT_CACHE_) AIRPORT_CACHE_ = JSON.parse(UrlFetchApp.fetch(SITE + 'airports.json').getContentText());
  return AIRPORT_CACHE_;
}

/* Airline names written next to a bare flight number ("DELTA 1693", "AMERICAN AIRLINES / 5914"). */
var NAMED_AIRLINES_ = [['american airlines', 'AA'], ['delta', 'DL'], ['united airlines', 'UA'], ['united(?! states| kingdom| arab)', 'UA'], ['jetblue', 'B6'], ['spirit', 'NK'],
  ['frontier', 'F9'], ['southwest', 'WN'], ['alaska', 'AS'], ['allegiant', 'G4'], ['hawaiian', 'HA'], ['sun country', 'SY'], ['breeze', 'MX'], ['avianca', 'AV'],
  ['copa', 'CM'], ['azores airlines', 'S4'], ['iberia express', 'I2'], ['iberia', 'IB'], ['air europa', 'UX'], ['vueling', 'VY'], ['british airways', 'BA'], ['ryanair', 'FR'], ['easyjet', 'U2'],
  ['lufthansa', 'LH'], ['air france', 'AF'], ['klm', 'KL'], ['aeromexico', 'AM'], ['volaris', 'Y4'], ['air canada', 'AC'], ['westjet', 'WS'], ['latam', 'LA'],
  ['arajet', 'DM'], ['jetsmart', 'JA'], ['wingo', 'P5'], ['tap', 'TP'], ['level', 'LV'], ['norse', 'N0'], ['silver airways', '3M'], ['cape air', '9K']];

/** Finds flights in plain text, whatever the airline's layout: flight numbers ("DL 1470", "UA921", "Flight #2082",
    "FLIGHT / TERMINAL / 2030", "WN / #244", "DELTA 1693") with the date, airports and times around each one. */
function textSegments_(flat, mailDate, defCode) {
  var anchors = [], m;
  /* Some emails set each cell flush against the next ("ParisAF1234Rome", "Rome10:05FCO"): pull them apart. */
  flat = flat.replace(/([a-z])([A-Z][A-Z0-9]\d{2,4})(?=[A-Z][a-z])/g, '$1\n$2\n')
    .replace(/([A-Za-z])([0-2]?\d:[0-5]\d)(?![\d:])/g, '$1 $2').replace(/(\d:[0-5]\d)([A-Z]{3})(?![A-Za-z])/g, '$1 $2');
  DAY_FIRST_ = dayFirst_(flat, defCode);
  var codeRe = /(^|[^A-Za-z0-9])([A-Z][A-Z0-9]|[0-9][A-Z])(?:[ \t]?#?|\s*\n\s*#?)(\d{1,4})(?!\d|[:\/.,]\d|[A-Za-z]|\s?(?:min|kg|cm|h\b|hr|lb|%))/g;
  while ((m = codeRe.exec(flat))) {
    if (AIRLINES_.indexOf(m[2]) < 0 || Number(m[3]) === 0) continue;
    if (/^A3$|^B7$/.test(m[2]) && m[0].indexOf(' ') < 0) continue; /* A321, B737 are planes */
    if (m[2] === 'AM' && /\d[:.]\d\d\s*$/.test(flat.slice(Math.max(0, m.index - 8), m.index + m[1].length))) continue; /* "10:08 AM" and then the plane, "737-900" */
    anchors.push({ at: m.index + m[1].length, end: m.index + m[0].length, code: m[2], num: Number(m[3]) });
  }
  NAMED_AIRLINES_.forEach(function (n) {
    var r = new RegExp('\\b' + n[0] + '\\b(?:[^\\S\\n]+(?:air ?lines?|airways|l[ií]neas a[eé]reas))?(?:[^\\S\\n]+s\\.a\\.)?(?:[^\\S\\n]*#?|[^\\n]{0,40}\\n(?:[^\\n]{0,30}\\n)?#?)(\\d{1,4})(?=\\*?[^\\S\\n]*(?:\\n|$))', 'gi');   /* "DELTA 6074*": * marks a partner-operated flight */
    while ((m = r.exec(flat))) anchors.push({ at: m.index, end: m.index + m[0].length, code: n[1], num: Number(m[1]) });
  });
  if (defCode) {
    var said = /\b(?:flight|vuelo|flt|vol)\b\.?(?:\s*(?:number|no\.?|n[uú]mero|num\.?|nr\.?|#|:))*\s*#?\s*(\d{1,4})\b(?!\s*of\b|\s*de\s+\d|[:\/.,]\d)/gi;
    while ((m = said.exec(flat))) anchors.push({ at: m.index, end: m.index + m[0].length, code: defCode, num: Number(m[1]) });
    var table = /\bflight\b(?:\n[A-Za-z ]{1,20}){1,3}\n#?(\d{1,4})(?=\n|$)/gi;
    while ((m = table.exec(flat))) anchors.push({ at: m.index, end: m.index + m[0].length, code: defCode, num: Number(m[1]) });
  }
  /* JetBlue's older itineraries: the number stands alone under the route ("SAN JUAN, PR (SJU) to ORLANDO, FL (MCO)" / "1234") */
  if (defCode && !anchors.length) {
    var under = /\([A-Z]{3}\)[^\S\n]+(?:to|a|-|\u2013|>)[^\S\n]+[^\n(]{2,40}\([A-Z]{3}\)[^\S\n]*\n#?(\d{1,4})[^\S\n]*(?=\n|$)/g;
    while ((m = under.exec(flat))) anchors.push({ at: m.index + m[0].lastIndexOf('\n') + 1, end: m.index + m[0].length, code: defCode, num: Number(m[1]) });
  }
  /* "Flight 1:" is a heading and a lone "1" on the next line is a count (one bag, one Wi-Fi pass), not flight number 1 */
  anchors = anchors.filter(function (a) {
    return a.num > 9 || (a.num > 0 && !/\n/.test(flat.slice(a.at, a.end)) && !/^\s*:/.test(flat.slice(a.end, a.end + 3)));
  }).sort(function (a, b) { return a.at - b.at || b.end - a.end; });
  /* overlapping matches of the same number are one anchor */
  anchors = anchors.filter(function (a, i) { return !anchors.slice(0, i).some(function (b) { return b.num === a.num && a.at < b.end; }); });
  /* A number seen again in a footnote ("*Flight 6074 Operated by ...") or a seat table ("DELTA 6074 / 01A") is not another flight */
  anchors = anchors.filter(function (a) {
    var tail = flat.slice(a.end, a.end + 40).replace(/^\*/, '');
    var echo = /^\s*operated by\b/i.test(tail) || /^[^\S\n]*\n\s*\d{1,2}[A-K][^\S\n]*(?:\n|$)/.test(tail);
    return !(echo && anchors.some(function (b) { return b !== a && b.num === a.num && b.code === a.code; }));
  });
  if (!anchors.length) return [];

  /* Some emails put each flight's details before its number (JetBlue: cities, date, times, then "Flight 1233"). */
  var first = anchors[0], last = anchors[anchors.length - 1];
  var beforeFirst = flat.slice(Math.max(0, first.at - 450), first.at), afterLast = flat.slice(last.end, last.end + 450);
  var detailsFirst = distinct_(findAirports_(beforeFirst, '')) >= 2 && findDates_(beforeFirst, mailDate).length && distinct_(findAirports_(afterLast, '')) < 2;
  /* Spirit's older emails: date and times above each flight number, and no airports anywhere near them */
  if (!detailsFirst && !findAirports_(beforeFirst, '').length && findDates_(beforeFirst, mailDate).length && findTimes_(beforeFirst).length >= 2 &&
      !findDates_(afterLast, mailDate).length && !findTimes_(afterLast).length) detailsFirst = true;

  /* American's receipts: cities and times above each number, then seats, prices and a bag table that names the whole trip */
  if (!detailsFirst && distinct_(findAirports_(beforeFirst, '')) >= 2 && findDates_(beforeFirst, mailDate).length && findTimes_(beforeFirst).length >= 2 &&
      !findTimes_(afterLast).length) detailsFirst = true;

  var best = {}, order = [];
  anchors.forEach(function (an) { if (order.indexOf(an.code + an.num) < 0) order.push(an.code + an.num); });
  anchors.forEach(function (an, i) {
    var prevEnd = i ? anchors[i - 1].end : 0, next = i < anchors.length - 1 ? anchors[i + 1].at : flat.length;
    var a = Math.max(prevEnd, an.at - (detailsFirst ? 450 : 300)), b = detailsFirst ? an.end : Math.min(next, an.end + 450);
    var win = flat.slice(a, b), pos = an.at - a;
    var dates = findDates_(win, mailDate);
    if (!dates.length) {
      /* the date may be further back, above several flights ("Tuesday, 09/22/2026" over a connection) */
      dates = findDates_(flat.slice(Math.max(0, an.at - 900), an.at), mailDate);
      if (!dates.length) return;
      dates = [dates[dates.length - 1]];
      dates[0].at = -1;
    }
    var date = nearest_(dates, pos).iso;
    var aps = findAirports_(win, an.code + String(an.num).charAt(0));
    var after = aps.filter(function (x) { return x.at > pos; });
    var justBefore = aps.filter(function (x) { return x.at < pos && pos - x.at < 45; }).pop();
    var from = '', to = '', straddle = false, k;
    if (justBefore && after.length && after[0].c !== justBefore.c) {
      /* "San Juan (SJU) / UA2048 / Washington (IAD)": the number sits between the two airports */
      from = justBefore.c; straddle = true;
      for (k = 0; k < after.length; k++) if (after[k].c !== from) { to = after[k].c; break; }
    } else {
      var pick = !detailsFirst && distinct_(after) >= 2 ? after : aps;
      for (k = 0; k < pick.length; k++) {
        if (!from) from = pick[k].c; else if (pick[k].c !== from) { to = pick[k].c; break; }
      }
    }
    var times = findTimes_(win), dep = null, arr = null;
    if (straddle) {
      dep = times.filter(function (t) { return t.at < pos; }).pop() || null;
      arr = times.filter(function (t) { return t.at > pos; })[0] || null;
    } else {
      var ta = times.filter(function (t) { return t.at > pos; });
      if (!detailsFirst && ta.length >= 2) times = ta;
      dep = times[0] || null; arr = times[1] || null;
    }
    var seg = { number: an.code + ' ' + an.num, from: from, to: to, date: date, idx: order.indexOf(an.code + an.num),
      depLocal: dep ? date + 'T' + dep.hm : '', arrLocal: arr ? date + 'T' + arr.hm : '' };
    seg.score = (dep ? 1 : 0) + (arr ? 1 : 0);
    var key = seg.number + seg.date, old = best[key];
    if (!old || seg.score > old.score) best[key] = seg;
  });
  /* Some emails name each leg's airports only once, elsewhere ("ATL-HOU" in the bag table, "ATL FLL" in bag prices).
     When there is one such route per flight, the n-th route belongs to the n-th flight. */
  var pairs = routePairs_(flat), segs = Object.keys(best).map(function (k) { return best[k]; });
  if (pairs.length && pairs.length === order.length) {
    segs.forEach(function (s) {
      if (segs.some(function (o) { return o !== s && o.number === s.number; })) return;   // the same flight seen twice: keep what its own text says
      var p = pairs[s.idx], at = -1;
      pairs.forEach(function (q, j) { if (q[0] === s.from && q[1] === s.to) at = j; });
      if (p && at !== s.idx) { s.from = p[0]; s.to = p[1]; }
    });
  }
  return segs.filter(function (s) { delete s.score; delete s.idx; return s.from && s.to; })
    .sort(function (x, y) { return (x.date + x.depLocal) < (y.date + y.depLocal) ? -1 : 1; }).slice(0, 12);
}

function routePairs_(flat) {
  var found = [], m, re = [/\b([A-Z]{3})[ \t]?(?:-|\u2013|\u2014|>|\u2192|\/)[ \t]?([A-Z]{3})\b/g, /(?:^|\n)[ \t]*(?:[A-Za-z][A-Za-z ]{0,14}:[ \t]*)?([A-Z]{3})[ \t]+([A-Z]{3})[ \t]*(?=\n|$)/g];
  re.forEach(function (r) {
    while ((m = r.exec(flat))) {
      if (m[1] === m[2] || NOT_AIRPORTS_.indexOf(m[1]) >= 0 || NOT_AIRPORTS_.indexOf(m[2]) >= 0 || !airport_(m[1]) || !airport_(m[2])) continue;
      found.push({ at: m.index, p: [m[1], m[2]] });
    }
  });
  found.sort(function (a, b) { return a.at - b.at; });
  var out = [];
  found.forEach(function (x) { if (!out.some(function (o) { return o[0] === x.p[0] && o[1] === x.p[1]; })) out.push(x.p); });
  return out;
}

function nearest_(list, pos) {
  var best = list[0], d = 1e9;
  list.forEach(function (x) { var dd = Math.abs(x.at - pos) + (x.at < pos ? 40 : 0); if (dd < d) { d = dd; best = x; } });
  return best;
}

/* ------------------------------------------------- tickets in PDF attachments */
/* Some airlines (Air Europa, many travel agencies) put the flights only in an attached PDF. Apps Script can't read
   PDFs without extra permissions, so this is a small reader of its own: it unpacks the page content, turns each piece
   of text into { x, y, s }, and hands it to the same flight finder the emails use. Scanned pages (pictures) and
   password-protected files have no readable text and stay in the review list. */

/** Raw DEFLATE (RFC 1951), optionally inside a zlib wrapper. Returns bytes as an array, stopping quietly at bad data. */
function pdfInflate_(src) {
  var out = [], pos = 0, bit = 0, buf = 0, MAX = 6e6;
  if ((src[0] & 15) === 8 && ((src[0] << 8) | src[1]) % 31 === 0) pos = 2;
  function bits(n) { while (bit < n) { if (pos >= src.length) throw 0; buf |= src[pos++] << bit; bit += 8; } var v = buf & ((1 << n) - 1); buf >>>= n; bit -= n; return v; }
  function tree(lens) {
    var count = [], offs = [0], syms = [], i;
    for (i = 0; i < 16; i++) count[i] = 0;
    lens.forEach(function (l) { count[l]++; }); count[0] = 0;
    for (i = 1; i < 16; i++) offs[i] = (offs[i - 1] || 0) + count[i - 1];
    lens.forEach(function (l, s) { if (l) syms[offs[l]++] = s; });
    return { c: count, s: syms };
  }
  function sym(t) { var code = 0, first = 0, at = 0; for (var l = 1; l < 16; l++) { code |= bits(1); var c = t.c[l]; if (code - c < first) return t.s[at + code - first]; at += c; first = (first + c) << 1; code <<= 1; } throw 0; }
  var LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  var DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  try {
    for (var last = 0; !last;) {
      last = bits(1); var type = bits(2), lt, dt, i, k;
      if (type === 3) throw 0;
      if (type === 0) {
        bit = 0; buf = 0; var n = src[pos] | (src[pos + 1] << 8); pos += 4;
        for (i = 0; i < n && pos < src.length; i++) out.push(src[pos++]);
        continue;
      }
      if (type === 1) {
        var fl = []; for (i = 0; i < 288; i++) fl.push(i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8);
        lt = tree(fl); dt = tree(Array.apply(null, Array(30)).map(function () { return 5; }));
      } else {
        var hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, cl = []; for (i = 0; i < 19; i++) cl[i] = 0;
        var ord = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
        for (i = 0; i < hc; i++) cl[ord[i]] = bits(3);
        var ct = tree(cl), ls = [];
        while (ls.length < hl + hd) {
          var s = sym(ct);
          if (s < 16) { ls.push(s); continue; }
          var rep = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7), v = s === 16 ? ls[ls.length - 1] : 0;
          for (k = 0; k < rep; k++) ls.push(v);
        }
        lt = tree(ls.slice(0, hl)); dt = tree(ls.slice(hl, hl + hd));
      }
      for (;;) {
        var c = sym(lt);
        if (c < 256) { out.push(c); continue; }
        if (c === 256) break;
        var len = LB[c - 257] + bits(LX[c - 257]), ds = sym(dt), dist = DB[ds] + bits(DX[ds]), from = out.length - dist;
        if (from < 0) throw 0;
        for (i = 0; i < len; i++) out.push(out[from + i]);
        if (out.length > MAX) throw 0;
      }
    }
  } catch (e) { if (e !== 0) throw e; }
  return out;
}

function pdfStr_(bytes) { var s = []; for (var i = 0; i < bytes.length; i += 8192) s.push(String.fromCharCode.apply(null, bytes.slice(i, i + 8192))); return s.join(''); }

/** PDF syntax: turns a piece of text into tokens: { n } name, { s } string bytes, { k } keyword, numbers, arrays and dictionaries. */
function pdfParser_(src, at) {
  var i = at || 0, WS = /[\x00\t\n\f\r ]/, END = /[\x00\t\n\f\r ()<>\[\]{}\/%]/;
  function skip() { for (;;) { while (i < src.length && WS.test(src[i])) i++; if (src[i] !== '%') return; while (i < src.length && src[i] !== '\n' && src[i] !== '\r') i++; } }
  function next() {
    skip();
    if (i >= src.length) return undefined;
    var c = src[i], j, o;
    if (c === '/') { j = ++i; while (i < src.length && !END.test(src[i])) i++; return { n: src.slice(j, i).replace(/#([0-9a-f]{2})/gi, function (m, h) { return String.fromCharCode(parseInt(h, 16)); }) }; }
    if (c === '(') {
      var d = 1, t = ''; i++;
      for (; i < src.length; i++) {
        c = src[i];
        if (c === '\\') {
          c = src[++i];
          if (/[0-7]/.test(c)) { o = /^[0-7]{1,3}/.exec(src.slice(i, i + 3))[0]; t += String.fromCharCode(parseInt(o, 8) & 255); i += o.length - 1; }
          else if (c === '\r') { if (src[i + 1] === '\n') i++; } else if (c !== '\n') t += ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' })[c] || c;
          continue;
        }
        if (c === '(') d++; else if (c === ')' && !--d) { i++; break; }
        t += c;
      }
      return { s: t };
    }
    if (c === '<' && src[i + 1] !== '<') {
      j = src.indexOf('>', i); if (j < 0) j = src.length;
      var h = src.slice(i + 1, j).replace(/[^0-9a-f]/gi, ''), b = ''; if (h.length % 2) h += '0';
      for (o = 0; o < h.length; o += 2) b += String.fromCharCode(parseInt(h.substr(o, 2), 16));
      i = j + 1; return { s: b };
    }
    if (c === '[') { i++; var a = [], v; while ((v = next()) !== undefined && v.k !== ']') push(a, v); return a; }
    if (c === '<') {
      i += 2; var flat = [], dic = {}, w;
      while ((w = next()) !== undefined && w.k !== '>>') push(flat, w);
      for (o = 0; o + 1 < flat.length; o += 2) if (flat[o] && flat[o].n !== undefined) dic[flat[o].n] = flat[o + 1];
      return { d: dic };
    }
    if (c === '>' && src[i + 1] === '>') { i += 2; return { k: '>>' }; }
    if (/[\]{})>]/.test(c)) { i++; return { k: c }; }
    j = i; while (i < src.length && !END.test(src[i])) i++;
    var word = src.slice(j, i);
    return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(word) ? Number(word) : { k: word };
  }
  function push(a, v) { if (v && v.k === 'R' && a.length > 1) { var g = a.pop(), n = a.pop(); a.push({ ref: n, gen: g }); } else a.push(v); }
  return { next: next, pos: function () { return i; }, seek: function (p) { i = p; } };
}

/** The pages of a PDF as lists of { x, y, w, h, s }: y grows downwards, s is the text. */
function pdfPages_(bytes) {
  var u = bytes.map ? Array.prototype.map.call(bytes, function (b) { return b & 255; }) : bytes, src = pdfStr_(u), objs = {}, m;
  if (src.slice(0, 1024).indexOf('%PDF') < 0 || /\/Encrypt\s+\d+\s+\d+\s+R/.test(src)) return [];
  var re = /(?:^|[^\d])(\d+)\s+\d+\s+obj\b/g;
  function get(v) { for (var k = 0; v && v.ref !== undefined && k < 9; k++) v = objs[v.ref] && objs[v.ref].v; return v; }
  function dict(v) { v = get(v); return v && v.d || {}; }
  while ((m = re.exec(src))) {
    var p = pdfParser_(src, re.lastIndex), v; v = p.next();
    var o = { v: v }, q = p.pos(), tail = /^\s*stream(\r\n|\n|\r)/.exec(src.slice(q, q + 40));
    if (v && v.d && tail) {
      o.at = q + tail[0].length;
      var end = typeof v.d.Length === 'number' && /^\s*endstream/.test(src.slice(o.at + v.d.Length, o.at + v.d.Length + 20)) ? o.at + v.d.Length : src.indexOf('endstream', o.at);
      o.end = end < 0 ? src.length : end; re.lastIndex = o.end;
    } else re.lastIndex = Math.max(re.lastIndex, q);
    objs[m[1]] = o;
  }
  function stream(v) {
    var o = v && v.ref !== undefined ? objs[v.ref] : null; if (!o || o.at === undefined) return '';
    if (o.text !== undefined) return o.text;
    var fs = [].concat(get(o.v.d.Filter) || []).map(function (x) { x = get(x); return x && x.n; }), data = u.slice(o.at, o.end);
    for (var k = 0; k < fs.length; k++) {
      if (fs[k] === 'FlateDecode' || fs[k] === 'Fl') data = pdfInflate_(data);
      else if (fs[k] === 'ASCII85Decode' || fs[k] === 'A85') data = pdfA85_(pdfStr_(data));
      else return (o.text = '');   // pictures and rare filters
    }
    var pr = dict([].concat(get(o.v.d.DecodeParms) || [])[0]);
    if (pr.Predictor >= 10) data = pdfUnpredict_(data, pr.Columns || 1);
    return (o.text = pdfStr_(data));
  }
  /* newer files pack their objects inside compressed streams */
  Object.keys(objs).forEach(function (id) {
    var d = objs[id].v && objs[id].v.d; if (!d || !d.Type || d.Type.n !== 'ObjStm') return;
    var s = stream({ ref: id }), head = pdfParser_(s), n = get(d.N), first = get(d.First), idx = [], k;
    for (k = 0; k < n; k++) idx.push([head.next(), head.next()]);
    idx.forEach(function (e) { if (typeof e[1] === 'number' && !(objs[e[0]] && objs[e[0]].at !== undefined)) objs[e[0]] = { v: pdfParser_(s, first + e[1]).next() }; });
  });
  var pages = [];
  (function walk(v, res, box, depth) {
    var d = dict(v); if (depth > 20) return;
    res = d.Resources || res;
    if (d.Kids) { (get(d.Kids) || []).forEach(function (k) { walk(k, res, box, depth + 1); }); return; }
    if (d.Contents || (d.Type && d.Type.n === 'Page')) pages.push({ c: d.Contents, r: res });
  })((function () { var r = Object.keys(objs).filter(function (k) { var d = objs[k].v && objs[k].v.d; return d && d.Type && d.Type.n === 'Catalog'; }).pop(); return r && dict({ ref: r }).Pages; })(), null, null, 0);

  function font(v) {
    var o = get(v); if (!o || !o.d) return { one: true, map: {}, w: {}, dw: 500 };
    if (o.font) return o.font;
    var d = o.d, two = d.Subtype && d.Subtype.n === 'Type0', f = { one: !two, map: {}, w: {}, dw: two ? 1000 : 500 }, k;
    var enc = get(d.Encoding), df = enc && enc.d && get(enc.d.Differences), code = 0;
    (df || []).forEach(function (x) { if (typeof x === 'number') code = x; else if (x && x.n) { var g = pdfGlyph_(x.n); if (g) f.map[code] = g; code++; } });
    var cm = d.ToUnicode ? stream(d.ToUnicode) : '';
    if (cm) pdfCMap_(cm, f.map);
    if (two) {
      var de = dict((get(d.DescendantFonts) || [])[0]), W = get(de.W) || [];
      if (de.DW !== undefined) f.dw = get(de.DW);
      for (k = 0; k < W.length;) {
        var a = get(W[k]), b = get(W[k + 1]);
        if (Array.isArray(b)) { b.forEach(function (x, n) { f.w[a + n] = get(x); }); k += 2; }
        else { var wv = get(W[k + 2]); for (var c = a; c <= b && c - a < 70000; c++) f.w[c] = wv; k += 3; }
      }
    } else {
      var fc = get(d.FirstChar) || 0; (get(d.Widths) || []).forEach(function (x, n) { f.w[fc + n] = get(x); });
      if (d.Subtype && d.Subtype.n === 'Type3') { var fm = get(d.FontMatrix); f.k = (fm && get(fm[0]) || 0.001) * 1000; }
    }
    return (o.font = f);
  }
  function mul(a, b) { return [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]]; }
  function run(src, res, ctm, out, depth) {
    var p = pdfParser_(src), st = [], stack = [], g = { m: ctm, f: null, z: 1, tc: 0, tw: 0, th: 1, tl: 0, rise: 0 }, tm = [1, 0, 0, 1, 0, 0], lm = tm, t, guard = 0;
    var fonts = dict(dict(res).Font), xo = dict(dict(res).XObject);
    function show(s) {
      if (!g.f) return;
      var txt = '', w = 0, k, c;
      for (k = 0; k < s.length; k += g.f.one ? 1 : 2) {
        c = g.f.one ? s.charCodeAt(k) : (s.charCodeAt(k) << 8) | (s.charCodeAt(k + 1) || 0);
        txt += g.f.map[c] !== undefined ? g.f.map[c] : g.f.one ? pdfAnsi_(c) : '';
        w += ((g.f.w[c] !== undefined ? g.f.w[c] : g.f.dw) * (g.f.k || 1) / 1000 * g.z + g.tc + (g.f.one && c === 32 ? g.tw : 0)) * g.th;
      }
      var a = mul(tm, g.m), sx = Math.sqrt(a[0] * a[0] + a[1] * a[1]), size = Math.sqrt(a[2] * a[2] + a[3] * a[3]) * g.z;
      if (txt.replace(/\s/g, '') && Math.abs(a[1]) < Math.abs(a[0])) out.push({ x: a[4], y: -a[5], w: w * sx, h: size, s: txt });
      tm = mul([1, 0, 0, 1, w, 0], tm);
    }
    function line(x, y) { lm = mul([1, 0, 0, 1, x, y], lm); tm = lm; }
    while ((t = p.next()) !== undefined && guard++ < 4e5) {
      if (!t || t.k === undefined) { st.push(t); continue; }
      var n = st.length, L = st[n - 1];
      switch (t.k) {
        case 'q': stack.push(JSON.stringify([g.m, g.z, g.tc, g.tw, g.th, g.tl])); stack.push(g.f); break;
        case 'Q': if (stack.length) { var sf = stack.pop(), r = JSON.parse(stack.pop()); g = { m: r[0], f: sf, z: r[1], tc: r[2], tw: r[3], th: r[4], tl: r[5] }; } break;
        case 'cm': if (n >= 6) g.m = mul(st.slice(n - 6), g.m); break;
        case 'BT': tm = lm = [1, 0, 0, 1, 0, 0]; break;
        case 'Tf': if (n >= 2 && st[n - 2]) { g.f = font(fonts[st[n - 2].n]); g.z = L; } break;
        case 'Tc': g.tc = L || 0; break;
        case 'Tw': g.tw = L || 0; break;
        case 'Tz': g.th = (L || 100) / 100; break;
        case 'TL': g.tl = L || 0; break;
        case 'Tm': if (n >= 6) tm = lm = st.slice(n - 6); break;
        case 'TD': g.tl = -L; line(st[n - 2], L); break;
        case 'Td': line(st[n - 2], L); break;
        case 'T*': line(0, -g.tl); break;
        case 'Tj': if (L) show(L.s || ''); break;
        case "'": line(0, -g.tl); if (L) show(L.s || ''); break;
        case '"': g.tw = st[n - 3] || 0; g.tc = st[n - 2] || 0; line(0, -g.tl); if (L) show(L.s || ''); break;
        case 'TJ': (Array.isArray(L) ? L : []).forEach(function (x) { if (typeof x === 'number') tm = mul([1, 0, 0, 1, -x / 1000 * g.z * g.th, 0], tm); else if (x && x.s !== undefined) show(x.s); }); break;
        case 'BI': var ei = /[\s]EI[\s]/.exec(src.slice(p.pos())); if (ei) p.seek(p.pos() + ei.index + 4); break;
        case 'Do':
          var ref = L && xo[L.n], fd = dict(ref);
          if (fd.Subtype && fd.Subtype.n === 'Form' && depth < 6) run(stream(ref), fd.Resources || res, mul((get(fd.Matrix) || [1, 0, 0, 1, 0, 0]).map(get), g.m), out, depth + 1);
      }
      st = [];
    }
  }
  return pages.slice(0, 12).map(function (pg) {
    var c = get(pg.c), parts = Array.isArray(c) ? c : [pg.c], out = [];
    run(parts.map(stream).join('\n'), pg.r, [1, 0, 0, 1, 0, 0], out, 0);
    return out;
  });
}

function pdfA85_(s) {
  var out = [], n = 0, c = 0;
  s = s.replace(/\s/g, '').replace(/^<~/, '').replace(/~>[\s\S]*$/, '');
  for (var i = 0; i < s.length; i++) {
    if (s[i] === 'z' && !c) { out.push(0, 0, 0, 0); continue; }
    n = n * 85 + s.charCodeAt(i) - 33;
    if (++c === 5) { out.push(Math.floor(n / 16777216) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255); n = 0; c = 0; }
  }
  if (c > 1) { for (var k = c; k < 5; k++) n = n * 85 + 84; [Math.floor(n / 16777216) & 255, (n >>> 16) & 255, (n >>> 8) & 255].slice(0, c - 1).forEach(function (b) { out.push(b); }); }
  return out;
}

function pdfUnpredict_(d, cols) {
  var out = [], prev = [], i, r;
  for (i = 0; i < d.length; i += cols + 1) {
    var row = d.slice(i + 1, i + 1 + cols);
    for (r = 0; r < row.length; r++) {
      var a = r ? row[r - 1] : 0, b = prev[r] || 0, c = r ? prev[r - 1] || 0 : 0, t = d[i], pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
      row[r] = (row[r] + (t === 1 ? a : t === 2 ? b : t === 3 ? (a + b) >> 1 : t === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? b : c) : 0)) & 255;
    }
    out = out.concat(row); prev = row;
  }
  return out;
}

/** Fills map (character code to text) from a font's ToUnicode table. */
function pdfCMap_(s, map) {
  var m, hex = function (h) { var t = ''; for (var i = 0; i + 3 < h.length || i === 0; i += 4) t += String.fromCharCode(parseInt(h.substr(i, 4), 16) || 0); return t.replace(/\x00/g, ''); };
  var blocks = /beginbf(char|range)([\s\S]*?)endbf/g;
  while ((m = blocks.exec(s))) {
    var r, body = m[2].replace(/\s+/g, ' ');
    if (m[1] === 'char') { var cr = /<([0-9a-f ]+)> ?<([0-9a-f ]*)>/gi; while ((r = cr.exec(body))) map[parseInt(r[1], 16)] = hex(r[2].replace(/ /g, '')); continue; }
    var rr = /<([0-9a-f]+)> ?<([0-9a-f]+)> ?(?:<([0-9a-f ]+)>|\[([^\]]*)\])/gi;
    while ((r = rr.exec(body))) {
      var a = parseInt(r[1], 16), b = parseInt(r[2], 16), list = r[4] !== undefined ? r[4].match(/[0-9a-f]+/gi) || [] : null, base = list ? '' : hex(r[3].replace(/ /g, ''));
      for (var c = a; c <= b && c - a < 65536; c++) map[c] = list ? hex(list[c - a] || '0020') : base.slice(0, -1) + String.fromCharCode(base.charCodeAt(base.length - 1) + c - a);
    }
  }
}

function pdfAnsi_(c) { return c < 32 ? '' : c >= 128 && c < 160 ? ({ 128: '€', 133: '...', 145: "'", 146: "'", 147: '"', 148: '"', 149: '-', 150: '-', 151: '-' })[c] || '' : String.fromCharCode(c); }

function pdfGlyph_(n) {
  if (/^[A-Za-z]$/.test(n)) return n;
  var u = /^uni([0-9A-F]{4})/.exec(n); if (u) return String.fromCharCode(parseInt(u[1], 16));
  var acc = /^([A-Za-z])(acute|grave|tilde|dieresis|circumflex|cedilla)$/.exec(n);
  if (acc) return (acc[1] + ({ acute: '\u0301', grave: '\u0300', tilde: '\u0303', dieresis: '\u0308', circumflex: '\u0302', cedilla: '\u0327' })[acc[2]]).normalize('NFC');
  return ({ space: ' ', zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', colon: ':', slash: '/', hyphen: '-', endash: '-', emdash: '-', minus: '-',
    period: '.', comma: ',', parenleft: '(', parenright: ')', numbersign: '#', ampersand: '&', plus: '+', asterisk: '*', quotesingle: "'", quoteright: "'", underscore: '_', greater: '>', arrowright: '>' })[n];
}

/** Joins the pieces of one page into cells: text on the same line, split where there is a wide gap. */
function pdfCells_(items) {
  var rows = [];
  items.slice().sort(function (a, b) { return a.y - b.y || a.x - b.x; }).forEach(function (t) {
    var r = rows[rows.length - 1];
    if (r && Math.abs(r.y - t.y) < Math.max(2, Math.min(r.h, t.h) * 0.45)) r.t.push(t); else rows.push({ y: t.y, h: t.h, t: [t] });
  });
  var cells = [];
  rows.forEach(function (r) {
    var cur = null;
    r.t.sort(function (a, b) { return a.x - b.x; }).forEach(function (t) {
      var gap = cur ? t.x - cur.end : 0, em = Math.max(t.h, 1);
      if (cur && gap < em * 0.9) {
        if (cur.end - t.x > em * 0.5 && cur.s.slice(-t.s.length) === t.s) return;   // drawn twice to look bold
        cur.s += (gap > em * 0.16 && !/\s$/.test(cur.s) ? ' ' : '') + t.s; cur.end = Math.max(cur.end, t.x + t.w);
      } else { cur = { x: t.x, y: r.y, h: t.h, end: t.x + t.w, s: t.s }; cells.push(cur); }
    });
  });
  cells.forEach(function (c) { c.s = c.s.replace(/[\u00a0\s]+/g, ' ').trim(); });
  return cells.filter(function (c) { return c.s; });
}

/** Amadeus e-ticket receipts (Air Europa and many agencies): a From / To / Flight / Departure / Arrival table that
    names airports in words, with each date under its time. */
function pdfTicketTable_(cells) {
  var find = function (re) { return cells.filter(function (c) { return re.test(c.s); })[0]; };
  var hf = find(/^From$/i), ht = find(/^To$/i), hn = find(/^Flight$/i), hd = find(/^Departure$/i), ha = find(/^Arrival$/i), out = [];
  if (!hf || !ht || !hn || !hd || !ha || !(hf.x < ht.x && ht.x < hn.x && hn.x < hd.x && hd.x < ha.x)) return out;
  var right = (cells.filter(function (c) { return c.x > ha.x + 20 && Math.abs(c.y - ha.y) < 14; })[0] || { x: 1e9 }).x;
  var col = function (c) { var k = -1; [hf.x, ht.x, hn.x, hd.x, ha.x, right].forEach(function (x, i) { if (c.x >= x - 6) k = i; }); return k; };
  var nums = [];
  cells.forEach(function (c) {
    /* a long airport name can run into the flight number: "MADRID ADOLFO SUAREZ UX92" */
    var m = c.y > hn.y && /(?:^|\s)([A-Z][A-Z0-9]|[0-9][A-Z]) ?(\d{1,4})$/.exec(c.s);
    if (!m || AIRLINES_.indexOf(m[1]) < 0 || Number(m[2]) === 0) return;
    if (col(c) !== 2 && !(col(c) === 1 && c.end > hn.x)) return;
    nums.push({ c: c, n: m[1] + ' ' + Number(m[2]), lead: c.s.slice(0, m.index).trim() });
  });
  nums.forEach(function (a, i) {
    var top = a.c.y - 4, bottom = nums[i + 1] ? nums[i + 1].c.y - 4 : 1e9, names = [[], []], times = ['', ''], dates = ['', ''], stop = bottom, seat = '';
    cells.forEach(function (c) { if (c.y > top && c.y < stop && col(c) < 2 && /^(terminal|clase|class)\b/i.test(c.s)) stop = Math.min(stop, c.y - 2); });
    cells.forEach(function (c) {
      if (c.y < top || c.y >= bottom) return;
      var k = col(c), s;
      if (k < 2 && c.y < stop && k >= 0) names[k].push(c === a.c ? a.lead : c.s);
      if ((k === 3 || k === 4) && c.y < a.c.y + 40) {
        if (!times[k - 3] && (s = findTimes_(c.s)[0])) times[k - 3] = s.hm;
        if (!dates[k - 3] && (s = /\b(\d{1,2}) ?([A-Za-z]{3}) ?(\d{4})\b/.exec(c.s)) && mon_(s[2])) dates[k - 3] = s[3] + '-' + pad_(mon_(s[2])) + '-' + pad_(Number(s[1]));
      }
      if (!seat && (s = /^(?:seat|asiento)[^:]*: ?(\d{1,2}[A-K])\b/i.exec(c.s))) seat = s[1];
    });
    var from = airportByName_(names[0].join(' ')), to = airportByName_(names[1].join(' '));
    if (!dates[0]) return;
    out.push({ number: a.n, from: from, to: to, date: dates[0], seat: seat, depLocal: times[0] ? dates[0] + 'T' + times[0] : '', arrLocal: times[1] ? (dates[1] || dates[0]) + 'T' + times[1] : '', pdf: true });
  });
  return out;
}

/** "NEW YORK JOHN F KENNEDY INTL" to JFK: the airport whose city and name share the most words with the text. */
function airportByName_(text) {
  var words = function (s) { return fold_(s).replace(/[^a-z ]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 1 && !/^(intl|international|airport|aeropuerto|arpt|apt|regional|municipal|de|la|el|of|the)$/.test(w); }); };
  var q = words(text); if (!q.length) return '';
  var direct = cityCode_(text); if (direct) return direct;
  var all = allAirports_(), best = '', top = 0;
  Object.keys(all).forEach(function (c) {
    if (!/^[A-Z]{4}$/.test(all[c][6] || '')) return;
    var city = words(all[c][0]), name = words(all[c][0] + ' ' + all[c][1]);
    if (!city.length || !city.every(function (w) { return q.indexOf(w) >= 0; })) return;   // the city has to be there
    var hit = q.filter(function (w) { return name.indexOf(w) >= 0; }).length, score = hit / q.length + (BIG_AIRPORTS_.indexOf(c) >= 0 ? 0.15 : 0);
    if (score > top) { top = score; best = c; }
  });
  return best;
}

/** Everything a ticket PDF says: { text, segments, names, conf }. */
function readPdf_(bytes, fileName, mailDate, defCode) {
  var pages = pdfPages_(bytes), text = '', segs = [];
  pages.forEach(function (items) { var cells = pdfCells_(items); text += cells.map(function (c) { return c.s; }).join('\n') + '\n'; segs = segs.concat(pdfTicketTable_(cells)); });
  if (!segs.length && text && !/boarding|embarque|embarcar/i.test(fileName || '') && !/boarding (begins|ends|group|time)|time at gate/i.test(text)) {
    /* other layouts: the email reader's rules, first line by line, then in the order the file wrote the text (which keeps
       columns together). Only flights with both times count: a boarding pass time or a stray number isn't a booking. */
    var whole = function (x) { return x.depLocal && x.arrLocal; };
    segs = textSegments_(text, mailDate, defCode).filter(whole);
    if (!segs.length) segs = textSegments_(pages.map(function (items) { return items.map(function (t) { return t.s.trim(); }).filter(String).join('\n'); }).join('\n'), mailDate, defCode).filter(whole);
    segs.forEach(function (x) { x.pdf = true; });
  }
  var who = [], m = /^[A-Z0-9]{6} ?- ?([A-Za-z' ]{5,60})\.pdf$/i.exec(fileName || '');   // "ABC123 - FIRST LAST.pdf"
  if (m) { who = [cleanName_(m[1])].filter(Boolean); }
  if (!who.length && (m = /Passenger: ([A-Za-z' -]+?) (Mr|Mrs|Ms|Miss|Mstr)\b/i.exec(text))) {   // "Passenger: Last Last First Mr"
    var w = m[1].trim().split(/\s+/); who = [cleanName_([w.pop()].concat(w).join(' '))].filter(Boolean);
  }
  if (!who.length) who = passengerNames_(text.split('\n').filter(function (l) { return /^(passenger|pasajero|travell?er|viajero|guest)[^:]*:|[A-Z]\/[A-Z]/i.test(l); }).join('\n'), '');
  return { text: text.trim(), segments: segs, names: who, conf: confCode_('', text) };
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
  var whole = f.from && f.to && f.dep.sched && f.arr.sched;   // the email had the times: the watcher checks status near the day
  if ((!opt.old || recent) && !whole) {
    var st = lookup_(seg.number, seg.date);
    if (st) applyStatus_(f, st, true);
  }
  if (!f.from || !f.to) return null;
  if (!airport_(f.from) || !airport_(f.to)) return null;
  if (!f.dep.sched) f.dep.sched = localToUtc_(seg.date + 'T12:00', f.from);
  for (var k = 0; k < 2 && f.arr.sched && f.arr.sched <= f.dep.sched && seg.arrLocal && !/[zZ]|[+-]\d{2}:?\d{2}$/.test(seg.arrLocal); k++) {
    f.arr.sched = new Date(new Date(f.arr.sched).getTime() + 864e5).toISOString(); /* lands the next day */
  }
  if (!f.arr.sched || f.arr.sched <= f.dep.sched || badTimes_(f.from, f.to, f.dep.sched, f.arr.sched)) guessArr_(f);
  return f;
}

/* "The new estimated departure time is March 3, 09:45 PM": the airline's own delay notice moves the flight's
   expected departure (and arrival by the same amount). Returns true when it matched a flight. */
function delayNotice_(text, found, mailDate, opt) {
  var t = String(text || '').replace(/\s+/g, ' ');
  var m = /new (?:estimated )?(?:departure|departing) time(?: is)?:? ?(?:[a-z]+day,? )?([a-z]+)\.? (\d{1,2})(?:,? (\d{4}))?,? (?:at )?(\d{1,2}):(\d{2}) ?([ap])\.? ?m/i.exec(t) ||
          /nueva hora (?:estimada )?de salida(?: es)?:? ?(?:[a-z]+,? )?(\d{1,2}) de ([a-z]+)(?: de (\d{4}))?,? (?:a las )?(\d{1,2}):(\d{2}) ?([ap])?/i.exec(t);
  var num = /\bflight\s*#?\s*(\d{1,4})\b|\bvuelo\s*#?\s*(\d{1,4})\b/i.exec(t);
  if (!m || !num) return false;
  var es = /nueva/i.test(m[0]);
  var mon = mon_(es ? m[2] : m[1]), day = Number(es ? m[1] : m[2]);
  if (!mon || !day) return false;
  var year = Number(m[3]) || mailDate.getUTCFullYear();
  if (!m[3] && mon < mailDate.getUTCMonth() + 1 - 6) year++;
  var h = Number(m[4]) % 12; if (m[6] && /p/i.test(m[6])) h += 12; if (!m[6] && Number(m[4]) >= 12) h = Number(m[4]);
  var local = year + '-' + pad_(mon) + '-' + pad_(day) + 'T' + pad_(h) + ':' + m[5], digits = num[1] || num[2], hit = false;
  withLock_(function () {
    var list = loadFlights_();
    list.forEach(function (f) {
      if (Number((/(\d{1,4})\s*$/.exec(String(f.number)) || [])[1]) !== Number(digits) || (found.conf && f.conf && f.conf !== found.conf) || f.status === 'Cancelled') return;
      var sched = new Date(f.dep.sched).getTime(), rev = new Date(localToUtc_(local, f.from)).getTime();
      if (!sched || isNaN(rev) || Math.abs(rev - sched) > 36 * 3600e3 || f.arr.act || f.dep.act) return;
      hit = true;
      if (f.statusAt && new Date(f.statusAt) > mailDate && f.dep.rev && !f.dep.fromMail) return;   // live status is newer
      var prev = JSON.parse(JSON.stringify(f));
      f.dep.rev = new Date(rev).toISOString(); f.dep.fromMail = true;
      if (f.arr.sched) { f.arr.rev = new Date(new Date(f.arr.sched).getTime() + rev - sched).toISOString(); f.arr.fromMail = true; }
      if (!opt.old && isFuture_(f)) alertChanges_(prev, f);
    });
    if (hit) saveFlights_(list);
  });
  return hit;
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

/* Seat, terminal and gate typed in the app (the airline app often knows them before any email or status lookup).
   A typed seat stays; a gate from a later status lookup replaces the typed one. */
function editFlight_(id, e) {
  var clean = function (v, n) { return String(v == null ? '' : v).trim().toUpperCase().slice(0, n); };
  return withLock_(function () {
    var list = loadFlights_(), f = find_(list, id);
    if (!f) return { ok: false, error: 'not found' };
    if ('seat' in e) { f.seat = clean(e.seat, 5); f.seatMine = !!f.seat; }
    f.dep = f.dep || {};
    if ('gate' in e) f.dep.gate = clean(e.gate, 6);
    if ('terminal' in e) f.dep.terminal = clean(e.terminal, 6);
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
  return adbFlights_('number', String(number).replace(/\s+/g, ''), date, '&dateLocalRole=Departure')[0] || null;
}

/* One call to AeroDataBox's flight status, by flight number or by the plane's registration ("reg"). Both cost the same. */
function adbFlights_(by, what, date, more) {
  var key = prop_('AERODATABOX_KEY');
  if (!key) return [];
  var used = Number(prop_('ADB_USED_' + monthKey_()) || 0), limit = adbLimit_();
  if (used >= limit || adbStopped_()) return [];
  PROPS.setProperty('ADB_USED_' + monthKey_(), String(used + 1));
  var host = prop_('AERODATABOX_HOST') || 'aerodatabox.p.rapidapi.com';
  var url = 'https://' + host + '/flights/' + by + '/' + encodeURIComponent(what) + '/' + date + '?withAircraftImage=false&withLocation=false' + (more || '');
  var r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, headers: { 'X-RapidAPI-Key': key, 'X-RapidAPI-Host': host, 'Accept': 'application/json' } });
  adbHeaders_(r);
  var rc = r.getResponseCode();
  if (rc === 401 || rc === 403) PROPS.setProperty('ADB_ERR', String(rc)); else if (prop_('ADB_ERR')) PROPS.deleteProperty('ADB_ERR');   // the key or its plan isn't right
  if (rc !== 200) { log_('Status lookup ' + what + ' ' + date + ': ' + r.getResponseCode()); return []; }
  var arr = [];
  try { arr = JSON.parse(r.getContentText()); } catch (e) { return []; }
  if (!Array.isArray(arr)) arr = [arr];
  return arr.filter(function (x) { return x && x.departure && x.arrival; });
}

/* A flight lookup costs ADB_UNITS (3) of the plan's ADB_PLAN units (600 on the free BASIC plan), and RapidAPI bills
   anything past the plan. So the monthly cap is 90% of the plan in lookups (180), never more than ADB_LIMIT if that
   is lower, and lookups also stop when RapidAPI's own counter (response headers, which follow its billing cycle,
   not the calendar month) says little is left. */
function adbLimit_() {
  var units = Number(prop_('ADB_UNITS') || 3), plan = Number(prop_('ADB_PLAN') || 600);
  var cap = Math.floor(plan * 0.9 / units), set = Number(prop_('ADB_LIMIT') || 0);
  return set > 0 && set < cap ? set : cap;
}
function adbStopped_() {
  var s = JSON.parse(prop_('ADB_LEFT') || 'null');
  if (!s) return false;
  if (Date.now() - s.at > 3 * 864e5) return false;   // look again after 3 days, in case the cycle has renewed
  return s.left < 3 * Number(prop_('ADB_UNITS') || 3) + 30;
}
function adbHeaders_(r) {
  try {
    var h = r.getAllHeaders(), left = null;
    Object.keys(h).forEach(function (k) {
      if (!/ratelimit.*remaining/i.test(k) || /second|minute|hour/i.test(k)) return;
      var v = Number(String(h[k]).split(',')[0]);
      if (!isNaN(v) && (left === null || v < left)) left = v;
    });
    if (left !== null) PROPS.setProperty('ADB_LEFT', JSON.stringify({ left: left, at: Date.now() }));
  } catch (e) {}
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
  var da = d.airport || {}, aa = a.airport || {}, prevDep = f.dep || {}, prevArr = f.arr || {};
  if (da.iata) f.from = da.iata;
  if (aa.iata) f.to = aa.iata;
  f.dep = {
    sched: t_(d.scheduledTime || d.scheduledTimeUtc) || f.dep.sched || '',
    rev: t_(d.revisedTime || d.actualTimeUtc || d.predictedTime),
    act: t_(d.runwayTime || d.actualTime),
    terminal: d.terminal || prevDep.terminal || '', gate: d.gate || prevDep.gate || ''
  };
  if (!f.dep.rev && prevDep.fromMail && prevDep.rev) { f.dep.rev = prevDep.rev; f.dep.fromMail = true; }
  f.arr = {
    sched: t_(a.scheduledTime || a.scheduledTimeUtc) || f.arr.sched || '',
    rev: t_(a.revisedTime || a.actualTimeUtc || a.predictedTime),
    act: t_(a.runwayTime || a.actualTime),
    terminal: a.terminal || '', gate: a.gate || '', belt: a.baggageBelt || ''
  };
  if (!f.arr.rev && prevArr.fromMail && prevArr.rev) { f.arr.rev = prevArr.rev; f.arr.fromMail = true; }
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
  fixArr_(f);
}

function refreshOne_(id, fromApp, manual) {
  return withLock_(function () {
    var list = loadFlights_(), f = find_(list, id);
    if (!f) return null;
    var age = f.statusAt ? Date.now() - new Date(f.statusAt).getTime() : 1e12;
    var prev = JSON.parse(JSON.stringify(f));
    var st = fromApp && age < fromApp * 60e3 ? null : lookup_(f.number, f.date);   // fromApp: minutes between lookups
    if (st) applyStatus_(f, st);
    try { gateFill_(f, manual); } catch (e) { log_('gates: ' + e); }
    try { inbound_(f, manual); } catch (e) { log_('inbound: ' + e); }
    alertChanges_(prev, f);
    saveFlights_(list);
    return f;
  });
}

/* ---------------------------------------------- gates (FlightAware AeroAPI, optional) */

/* Many airports don't share gates with AeroDataBox. FlightAware has them for nearly every US flight. Its personal
   tier has no fee and $5 of free use a month, so lookups are capped (FA_LIMIT, default 60 a month) and only made
   from 12 hours before departure until landing, at most every 30 minutes per flight. */
function gateFill_(f, quick) {
  var a = false, b = false;
  try { a = faFill_(f); } catch (e) { log_('FlightAware: ' + e); }
  try { b = slFill_(f, quick); } catch (e) { log_('SkyLink: ' + e); }
  return a || b;
}

function faFill_(f) {
  var key = prop_('FA_KEY');
  if (!key || !f || f.status === 'Cancelled' || !f.number) return false;
  var dep = new Date(f.dep.rev || f.dep.sched).getTime(), arr = new Date(f.arr.act || f.arr.rev || f.arr.sched).getTime(), now = Date.now();
  if (!(dep - now < 12 * 3600e3 && now < arr + 30 * 60e3)) return false;
  if (f.gateAt && now - new Date(f.gateAt).getTime() < 30 * 60e3) return false;
  var mk = 'FA_USED_' + monthKey_(), used = Number(prop_(mk) || 0), limit = Number(prop_('FA_LIMIT') || 60);
  if (used >= limit) return false;
  PROPS.setProperty(mk, String(used + 1));
  f.gateAt = new Date().toISOString();
  var sched = new Date(f.dep.sched || f.dep.rev).getTime();
  var url = 'https://aeroapi.flightaware.com/aeroapi/flights/' + encodeURIComponent(String(f.number).replace(/\s+/g, '')) +
    '?ident_type=designator&start=' + new Date(sched - 18 * 3600e3).toISOString().slice(0, 19) + 'Z&end=' + new Date(sched + 18 * 3600e3).toISOString().slice(0, 19) + 'Z';
  var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, headers: { 'x-apikey': key, 'Accept': 'application/json' } });
  if (res.getResponseCode() !== 200) { log_('FlightAware ' + f.number + ': ' + res.getResponseCode()); PROPS.setProperty('FA_ERR', String(res.getResponseCode())); return true; }
  PROPS.deleteProperty('FA_ERR');
  var list = []; try { list = JSON.parse(res.getContentText()).flights || []; } catch (e) { return true; }
  var best = null, gap = 4 * 3600e3;
  list.forEach(function (x) {
    var o = x.origin || {}, t = new Date(x.scheduled_out || x.scheduled_off || 0).getTime();
    if ((o.code_iata || '') !== f.from) return;
    if (Math.abs(t - sched) < gap) { gap = Math.abs(t - sched); best = x; }
  });
  if (!best) return true;
  var put = function (end, gate, term) { if (gate) end.gate = String(gate).slice(0, 8); if (term) end.terminal = String(term).slice(0, 8); };
  put(f.dep, best.gate_origin, best.terminal_origin);
  put(f.arr, best.gate_destination, best.terminal_destination);
  if (best.baggage_claim) f.arr.belt = String(best.baggage_claim).slice(0, 8);
  return true;
}

/* SkyLink (optional second source, free trial of 1,000 lookups a month): fills only what FlightAware didn't.
   Its flight status covers one departure day, local to the departure airport, so the date is sent and the
   answer is checked against the origin airport and the scheduled day. Same window and 30-minute spacing. */
function slFill_(f, quick) {
  var key = prop_('SL_KEY');
  if (!key || !f || f.status === 'Cancelled' || !f.number || !f.dep) return false;
  fixArr_(f);
  var dep = new Date(f.dep.rev || f.dep.sched).getTime(), arr = new Date(f.arr.act || f.arr.rev || f.arr.sched).getTime(), now = Date.now();
  /* Until landing is confirmed, keep asking for 2 hours past the expected arrival (an early estimate isn't a landing);
     a repair pass after a flight may ask once more within 2 days. */
  var end = arr + (f.arr.act ? 30 : quick === 'repair' ? 48 * 60 : 120) * 60e3;
  if (!(dep - now < 12 * 3600e3 && now < end)) return false;
  var gap = quick ? 5 : dep - now > 3 * 3600e3 ? 90 : 30;   // minutes between lookups: closer together from 3 hours before departure
  if (f.slAt && now - new Date(f.slAt).getTime() < gap * 60e3) return false;
  var mk = 'SL_USED_' + monthKey_(), used = Number(prop_(mk) || 0), limit = Number(prop_('SL_LIMIT') || 900);
  if (used >= limit) return false;
  var ap = airport_(f.from) || [], tz = ap[5] || 'UTC', sched = new Date(f.dep.sched || f.dep.rev);
  var day = Utilities.formatDate(sched, tz, 'yyyy-MM-dd');
  var base = 'https://data.skylinkapi.com/v3.1/flight_status/' + encodeURIComponent(String(f.number).replace(/\s+/g, '').toUpperCase());
  var get = function (url) { PROPS.setProperty(mk, String(++used)); return UrlFetchApp.fetch(url, { muteHttpExceptions: true, headers: { 'x-api-key': key, 'Accept': 'application/json' } }); };
  f.slAt = new Date().toISOString();
  var res = get(base + '?date=' + day), code = res.getResponseCode();
  if (code === 422 && used < limit) { res = get(base); code = res.getResponseCode(); }   // in case the date isn't accepted
  if (code === 404) { PROPS.deleteProperty('SL_ERR'); return true; }                     // not published yet
  if (code !== 200) { log_('SkyLink ' + f.number + ': ' + code); PROPS.setProperty('SL_ERR', String(code)); return true; }
  PROPS.deleteProperty('SL_ERR');
  var x; try { x = JSON.parse(res.getContentText()); } catch (e) { return true; }
  if (!x || !x.departure) return true;
  var d = x.departure, r = x.arrival || {};
  var codeOk = function (c, iata) { c = (String(c || '').toUpperCase().match(/^[A-Z0-9]{3,4}\b/) || [''])[0]; var a = airport_(iata) || []; return !c || c === iata || c === a[6]; };   // 'SJU • San Juan'
  if (!codeOk(d.airport, f.from) || !codeOk(r.airport, f.to)) return true;
  if (d.scheduled_date) {
    var want = Utilities.formatDate(sched, tz, 'd MMM').toLowerCase(), got = String(d.scheduled_date).trim().toLowerCase().replace(/^0/, '');
    if (got.slice(0, want.length) !== want && got.indexOf(day) < 0) return true;           // a different day's flight
  }
  var clean = function (v) { v = String(v == null ? '' : v).trim(); return /^(-|n\/?a|tba|tbd)?$/i.test(v) ? '' : v.slice(0, 8); };
  var fill = function (end, k, v) { v = clean(v); if (v && !end[k]) end[k] = v; };
  var faOn = !!prop_('FA_KEY');
  var setv = function (end, k, v) { v = clean(v); if (v && (!faOn || !end[k])) end[k] = v; };
  setv(f.dep, 'gate', d.gate); setv(f.dep, 'terminal', d.terminal);
  setv(f.arr, 'gate', r.gate); setv(f.arr, 'terminal', r.terminal);
  fill(f.arr, 'belt', r.baggage);
  /* Times and status. SkyLink gives local "HH:MM" and "14 Dec"; the year comes from the flight's own date. */
  var when = function (date, time, code) {
    if (!/^\d{1,2}:\d{2}$/.test(String(time || ''))) return '';
    var m = String(date || '').match(/^(\d{1,2})\s+([A-Za-z]{3})/), base = new Date(f.dep.sched || f.dep.rev);
    var mon = m ? 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[2].toLowerCase()) / 3 : -1;
    var y = Number(Utilities.formatDate(base, tz, 'yyyy')), bm = Number(Utilities.formatDate(base, tz, 'M')) - 1;
    if (mon < 0) { m = null; mon = bm; }
    if (bm === 11 && mon === 0) y++; else if (bm === 0 && mon === 11) y--;
    var dd = m ? Number(m[1]) : Number(Utilities.formatDate(base, tz, 'd'));
    var iso = localToUtc_(y + '-' + ('0' + (mon + 1)).slice(-2) + '-' + ('0' + dd).slice(-2) + 'T' + ('0' + time).slice(-5), code);
    return iso && Math.abs(new Date(iso) - base) < 2 * 864e5 ? iso : '';
  };
  var depAct = when(d.actual_date || d.scheduled_date, d.actual_time, f.from);
  var depEst = when(d.estimated_date || d.scheduled_date, d.estimated_time, f.from);
  var arrEst = when(r.estimated_date || r.scheduled_date, r.estimated_time, f.to);
  var arrAct = when(r.actual_date || r.scheduled_date, r.actual_time, f.to);
  if (depAct && !f.dep.act) f.dep.act = depAct;
  if (depEst) f.dep.rev = depEst;
  if (arrEst && !f.arr.act) f.arr.rev = arrEst;
  if (arrAct) f.arr.act = arrAct;
  f.slStatus = String(x.status || '').slice(0, 30);
  fixArr_(f);
  if (/cancel/i.test(f.slStatus)) f.status = 'Cancelled';
  else if (/landed|arrived/i.test(f.slStatus)) { f.status = 'Arrived'; if (!f.arr.act && arrEst && f.arr.rev === arrEst) f.arr.act = arrEst; }
  else if (/en ?route|airborne|departed|in air/i.test(f.slStatus) && !/Arrived|Landed/i.test(f.status || '')) f.status = 'EnRoute';
  return true;
}

/* An arrival estimate can't beat the plan by much: a flight that left late lands late. Whenever an estimate (not an
   actual landing) is earlier than the departure plus 85% of the planned time, or is missing while the departure is
   late, it becomes the departure plus the planned time. */
function fixArr_(f) {
  if (!f || !f.dep || !f.arr || f.arr.act) return;
  var d0 = new Date(f.dep.sched).getTime(), a0 = new Date(f.arr.sched).getTime(), d1 = new Date(f.dep.act || f.dep.rev || f.dep.sched).getTime();
  if (!(d0 && a0 && d1) || !(a0 > d0)) return;
  var plan = a0 - d0, a1 = f.arr.rev ? new Date(f.arr.rev).getTime() : 0;
  if (a1 && a1 - d1 >= 0.85 * plan) return;
  if (!a1 && d1 - d0 < 15 * 60e3) return;
  f.arr.rev = new Date(d1 + plan).toISOString();
}

/* ---------------------------------------------- where's my plane (the flight before yours) */

/* The plane assigned to a flight usually arrives from somewhere else first. From 5 hours before departure, once the
   airline has assigned a plane, one AeroDataBox lookup by its registration finds that earlier flight. After that
   SkyLink follows it every 30 minutes when there is a key; without one, AeroDataBox is asked again, 3 times at most.
   A tenth of the month's AeroDataBox lookups is always left for your own flights. Returns true when something changed. */
function inbound_(f, manual) {
  var reg = f.aircraft && f.aircraft.reg, now = Date.now(), dep = new Date(f.dep && (f.dep.rev || f.dep.sched)).getTime();
  if (!reg || !dep || f.status === 'Cancelled' || f.dep.act || (f.arr && f.arr.act) || /enroute|departed|arrived|landed|approaching/i.test(f.status || '')) return false;
  if (dep - now > 5 * 3600e3 || now > dep + 45 * 60e3) return false;
  var b = f.inbound;
  if (b && b.reg !== reg) b = f.inbound = null;   // the airline swapped planes
  if (b && b.arr && b.arr.act) return false;      // it's here
  if (b && b.number && prop_('SL_KEY')) {
    var was = JSON.stringify(b);
    try { slFill_(b, manual); } catch (e) { log_('inbound SkyLink: ' + e); }
    if (b.slStatus || JSON.stringify(b) !== was) return JSON.stringify(b) !== was;   // otherwise SkyLink doesn't know it
  }
  var tries = b && b.tries || 0, age = b ? (now - new Date(b.at).getTime()) / 60e3 : 1e9;
  if (tries >= (manual ? 5 : 3) || age < (manual ? 20 : 75)) return false;
  if (Number(prop_('ADB_USED_' + monthKey_()) || 0) >= adbLimit_() * 0.9 || !prop_('AERODATABOX_KEY') || adbStopped_()) return false;
  var tz = (airport_(f.from) || [])[5] || 'UTC', sched = new Date(f.dep.sched || f.dep.rev).getTime();
  var list = adbFlights_('reg', reg, Utilities.formatDate(new Date(sched - 90 * 60e3), tz, 'yyyy-MM-dd')), best = null, top = 0;
  list.forEach(function (x) {
    var g = { number: String(x.number || '').toUpperCase().replace(/^([A-Z0-9]{2})\s*0*(\d{1,4})$/, '$1 $2'), from: '', to: '', dep: {}, arr: {}, airline: {}, status: '' };
    applyStatus_(g, x);
    var at = new Date(g.arr.sched || g.arr.rev || g.arr.act).getTime();
    if (g.to !== f.from || !g.from || g.status === 'Cancelled' || !at || at > sched || at < sched - 16 * 3600e3 || at < top) return;   // the last one due in before yours
    best = g; top = at;
  });
  var n = { reg: reg, at: new Date().toISOString(), tries: tries + 1 };
  if (best) { ['number', 'from', 'to', 'dep', 'arr', 'status', 'miles'].forEach(function (k) { n[k] = best[k]; }); if (b && b.told) n.told = b.told; }
  f.inbound = n;
  return true;
}

/* When the flight can realistically leave, from when its plane lands: about 45 minutes to unload, clean and board
   (75 for a wide-body). 0 when the plane isn't late enough to matter. The app has the same rule. */
function inboundDep_(f) {
  var b = f.inbound, dep = new Date(f.dep && (f.dep.rev || f.dep.sched)).getTime(); if (!b || !b.number || !dep || f.dep.act) return 0;
  var land = new Date(b.arr.act || b.arr.rev || b.arr.sched).getTime(); if (!land) return 0;
  var turn = /330|340|350|380|747|767|777|787/.test(f.aircraft && f.aircraft.model || '') ? 75 : 45, due = new Date(b.arr.sched).getTime();
  if (due && land - due < 10 * 60e3) return 0;    // on time: a short turnaround the airline planned
  var can = land + turn * 60e3;
  return can - dep >= 10 * 60e3 ? can : 0;
}

/* One alert when the plane's delay will likely push the departure, and another only if it gets 20 minutes worse. */
function inboundAlert_(f) {
  var can = inboundDep_(f); if (!can || f.status === 'Cancelled') return;
  if (f.inbound.told && can - f.inbound.told < 20 * 60e3) return;
  f.inbound.told = can;
  var tz = (airport_(f.from) || [])[5] || 'UTC', b = f.inbound, t = function (x) { return Utilities.formatDate(new Date(x), tz, 'h:mm a'); };
  notify_('inbound', f, 'The plane for ' + f.number + ' is coming from ' + b.from + ' and lands at ' + t(b.arr.act || b.arr.rev || b.arr.sched) + '. Departure may slip to about ' + t(can) + '. Go by the airline\'s time.');
}

/* ---------------------------------------------- connections */

/* Countries with no border check between them: the US and its territories, and the Schengen area. */
var AREAS_ = [['US', 'PR', 'VI', 'GU', 'AS', 'MP'], 'AT BE BG HR CZ DK EE FI FR DE GR HU IS IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE CH'.split(' ')];
function border_(a, b) { return !!a && !!b && a !== b && !AREAS_.some(function (s) { return s.indexOf(a) >= 0 && s.indexOf(b) >= 0; }); }

/* Two flights are a connection when the next one leaves from where the first lands within 24 hours, doesn't just go
   back where the first came from, and someone is on both. Keep in step with connOf in the app. */
function connPairs_(list) {
  var on = list.filter(function (f) { return f.status !== 'Cancelled' && f.dep && f.arr && f.dep.sched && f.arr.sched; }), out = [];
  on.forEach(function (a) {
    var best = null, end = new Date(a.arr.sched).getTime();
    on.forEach(function (b) {
      var gap = new Date(b.dep.sched).getTime() - end;
      if (b === a || b.from !== a.to || b.to === a.from || gap < 0 || gap > 24 * 3600e3) return;
      if (a.names && b.names && a.names.length && b.names.length && a.conf !== b.conf && !samePerson_(a.names, b.names)) return;
      if (!best || b.dep.sched < best.dep.sched) best = b;
    });
    if (best) out.push([a, best]);
  });
  return out;
}

/* Airlines write a name differently ("Ana Perez", "Ana Maria Perez Soto"): two words in common is the same person. */
function samePerson_(x, y) {
  return x.some(function (n) { var w = fold_(n).split(/[^a-z]+/); return y.some(function (o) { var v = fold_(o).split(/[^a-z]+/); return w.filter(function (k, i) { return k.length > 1 && w.indexOf(k) === i && v.indexOf(k) >= 0; }).length >= 2; }); });
}

/* Minutes between landing and the next departure, and how that feels: ok, tight or risk. Landing from abroad adds
   passport control, bags and security; separate bookings add a new check-in. */
function connInfo_(a, b) {
  var t = function (x) { return new Date(x).getTime(); };
  var min = Math.round((t(b.dep.act || b.dep.rev || b.dep.sched) - t(a.arr.act || a.arr.rev || a.arr.sched)) / 60e3), plan = Math.round((t(b.dep.sched) - t(a.arr.sched)) / 60e3);
  var c0 = (airport_(a.from) || [])[2], c1 = (airport_(a.to) || [])[2], c2 = (airport_(b.to) || [])[2];
  var entry = border_(c0, c1) && (!border_(c1, c2) || ['US', 'PR', 'VI', 'GU', 'AS', 'MP', 'CA'].indexOf(c1) >= 0);   // elsewhere, abroad to abroad stays airside
  var need = entry ? [120, 75] : border_(c0, c1) || border_(c1, c2) ? [60, 35] : [45, 25], apart = !!(a.conf && b.conf && a.conf !== b.conf);
  if (apart) need = [need[0] + 45, need[1] + 30];
  var level = min < need[1] ? 'risk' : min < need[0] ? 'tight' : 'ok';
  if (level === 'risk' && !apart && min > 0 && min >= plan - 5) level = 'tight';   // short, but the airline sold it that way
  return { min: min, plan: plan, apart: apart, level: level };
}

/* Alerts when a delay shortens a connection into tight or risky. A layover that was booked short says nothing until
   it changes. f.conn on the second flight remembers the worst level already told. */
function connAlerts_(list) {
  var now = Date.now(), dirty = false, rank = { ok: 0, tight: 1, risk: 2 };
  connPairs_(list).forEach(function (p) {
    var a = p[0], b = p[1], dep = new Date(b.dep.rev || b.dep.sched).getTime();
    if (!mine_(a) || !mine_(b) || b.dep.act || now > dep || new Date(a.dep.rev || a.dep.sched).getTime() - now > 24 * 3600e3) return;
    var c = connInfo_(a, b), told = b.conn || 'ok';
    if (c.plan - c.min < 10 || rank[c.level] <= rank[told]) return;
    b.conn = c.level; dirty = true;
    var left = c.min >= 60 ? Math.floor(c.min / 60) + 'h ' + pad_(c.min % 60) + 'm' : c.min + ' min';
    notify_('connect', b, (c.min <= 0 ? 'Your flight into ' + a.to + ' now lands after ' + b.number + ' leaves.' :
      'Only ' + left + ' in ' + a.to + ' before ' + b.number + ' to ' + b.to + ', down from ' + (c.plan >= 60 ? Math.floor(c.plan / 60) + 'h ' + pad_(c.plan % 60) + 'm' : c.plan + ' min') + '.') +
      (c.level === 'risk' ? ' You may miss it: ask ' + (c.apart ? 'the airline' : 'the crew or the airline app') + ' about other flights.' : ' Head straight to ' + (b.dep.gate ? 'gate ' + b.dep.gate : 'your gate') + '.'));
  });
  return dirty;
}

/* ---------------------------------------------- watcher + alerts */

/** Runs once a day, and every 10 minutes around a trip: keeps near-term flights up to date and saves flown paths. */
function watchFlights() {
  PROPS.setProperty('WATCH_AT', String(Date.now()));
  var soon = loadFlights_().some(function (f) { var d = new Date(f.dep.rev || f.dep.sched).getTime() - Date.now(); return f.status !== 'Cancelled' && mine_(f) && d < 26 * 3600e3 && d > -12 * 3600e3; });
  if (soon) { try { recentMail_(); } catch (e) { log_('recent mail: ' + e); } }   // airline delay and gate emails
  var list = loadFlights_(), now = Date.now(), dirty = false;
  list.forEach(function (f) {
    if (f.status === 'Cancelled' || !mine_(f)) return;
    var dep = new Date(f.dep.rev || f.dep.sched).getTime(), arr = new Date(f.arr.act || f.arr.rev || f.arr.sched).getTime();
    var last = f.statusAt ? new Date(f.statusAt).getTime() : 0;
    var h = (dep - now) / 3600e3;
    var every = 0;
    var sl = !!prop_('SL_KEY');
    if (sl) {
      /* SkyLink keeps gates, times and status current on travel day, so AeroDataBox (3 units a call) is asked only at
         the moments it adds something: the day before (plane, schedule), before boarding and after takeoff (the
         plane's id for the live map), after landing (actual times), and when SkyLink says delayed without a new time. */
      if (h <= 26 && h > 6) every = 24 * 60;
      else if (h <= 3 && h > 0) every = 4 * 60;
      else if (h <= 0 && h > -1) every = 60;
      else if (now > arr && now < arr + 3 * 3600e3) every = f.arr.act ? 4 * 60 : 60;
      if (/delay/i.test(f.slStatus || '') && !f.dep.rev && now < dep + 3600e3) every = 60;
      if (every && f.statusAt && h <= 0 && new Date(f.statusAt).getTime() > dep - 10 * 60e3 && now < arr) every = 0;   // already asked after takeoff
    } else {
      if (h <= 26 && h > 6) every = 10 * 60;
      else if (h <= 6 && h > 1) every = 120;
      else if (h <= 1 && now < arr + 30 * 60e3) every = 45;
    }
    var prev = JSON.parse(JSON.stringify(f)), changed = false;
    if (every && now - last >= every * 60e3) {
      var st = lookup_(f.number, f.date);
      if (st) { applyStatus_(f, st); changed = true; }
    }
    try { if (gateFill_(f)) changed = true; } catch (e) { log_('gates: ' + e); }
    try { if (inbound_(f)) changed = true; } catch (e) { log_('inbound: ' + e); }
    /* Landed in the last 2 days without a confirmed landing time: ask once more for the actual times. */
    if (!f.arr.act && !f.repairAt && now > arr + 30 * 60e3 && now < arr + 48 * 3600e3) {
      f.repairAt = new Date().toISOString(); changed = true;
      try { slFill_(f, 'repair'); } catch (e) { log_('repair: ' + e); }
      if (!f.arr.act) { var st2 = lookup_(f.number, f.date); if (st2) applyStatus_(f, st2); }
    }
    if (changed) { alertChanges_(prev, f); dirty = true; }
    var alerts = JSON.parse(prop_('ALERTS') || '{}');
    var lv = leaveAt_(f);
    if (alerts.leave !== false && lv && !f.remindedLeave && now >= lv - 10 * 60e3 && now < dep) {
      var tzf = (airport_(f.from) || [])[5] || 'UTC';
      notify_('leave', f, 'Time to leave for ' + f.from + '. ' + f.number + ' departs ' + Utilities.formatDate(new Date(dep), tzf, 'h:mm a') +
        (f.dep.rev && f.dep.sched && new Date(f.dep.rev) - new Date(f.dep.sched) >= 15 * 60e3 ? ' (delayed)' : '') + (f.dep.gate ? ', gate ' + f.dep.gate : '') + '.');
      f.remindedLeave = true; dirty = true;
    }
    if (alerts.dayBefore && !f.remindedDay && h <= 24 && h > 20) { notify_('dayBefore', f, 'Tomorrow: ' + f.number + ' ' + f.from + '→' + f.to + ' at ' + niceDate_(f)); f.remindedDay = true; dirty = true; }
    if (!f.trackSaved && now > arr + 30 * 60e3 && now < arr + 20 * 864e5 && (f.aircraft && f.aircraft.icao24)) {
      var tr = openskyTrack_(f.aircraft.icao24, Math.round(dep / 1000) + 1800);
      if (tr && tr.length > 5) { f.track = tr; f.trackSaved = true; dirty = true; }
      else if (now > arr + 3 * 864e5) { f.trackSaved = true; dirty = true; }
    }
  });
  try { if (connAlerts_(list)) dirty = true; } catch (e) { log_('connections: ' + e); }
  if (dirty) withLock_(function () {
    var cur = loadFlights_(), byId = {};
    list.forEach(function (f) { byId[f.id] = f; });
    cur = cur.map(function (f) { var n = byId[f.id]; if (n) { n.notes = f.notes; return n; } return f; });
    saveFlights_(cur);
  });
  ensureWatch_();
}

/* When to head to the airport: the latest departure time, minus time at the airport (2 h, or 3 h when the flight
   leaves the country; US and its territories count as one), minus the trip there. Both can be set in the app. */
var HOME_SET_ = ['US', 'PR', 'VI', 'GU', 'AS', 'MP'];
function leaveAt_(f) {
  var dep = f.dep && (f.dep.rev || f.dep.sched); if (!dep) return 0;
  var pr = {}; try { pr = JSON.parse(prop_('PREFS') || '{}').leave || {}; } catch (e) {}
  var a = airport_(f.from) || [], b = airport_(f.to) || [];
  var intl = a[2] && b[2] && a[2] !== b[2] && !(HOME_SET_.indexOf(a[2]) >= 0 && HOME_SET_.indexOf(b[2]) >= 0);
  var at = Number(pr.airport) || (intl ? 180 : 120), trip = pr.travel != null ? Number(pr.travel) : 30;
  return new Date(dep).getTime() - (at + trip) * 60e3;
}

function alertChanges_(prev, f) {
  var name = f.number + ' ' + f.from + '→' + f.to;
  if (f.status === 'Cancelled' && prev.status !== 'Cancelled') notify_('cancel', f, name + ' was cancelled.');
  if (f.dep.gate && f.dep.gate !== prev.dep.gate) notify_('gate', f, name + ': gate ' + f.dep.gate + (f.dep.terminal ? ', terminal ' + f.dep.terminal : '') + (prev.dep.gate ? ' (was ' + prev.dep.gate + ')' : ''));
  var late = function (x) { return x.dep.rev && x.dep.sched ? Math.round((new Date(x.dep.rev) - new Date(x.dep.sched)) / 60000) : 0; };
  var a = late(prev), b = late(f);
  if (b >= 15 && Math.abs(b - a) >= 10) notify_('delay', f, name + ' is delayed ' + b + ' min. New departure ' + Utilities.formatDate(new Date(f.dep.rev), (airport_(f.from) || [])[5] || 'UTC', 'h:mm a') + '.');
  if (/Arrived|Landed/i.test(f.status) && !/Arrived|Landed/i.test(prev.status || '')) notify_('landed', f, name + ' landed' + (f.arr.belt ? '. Bags: belt ' + f.arr.belt : '.'));
  inboundAlert_(f);
}

var ON_BY_DEFAULT_ = ['leave', 'connect', 'inbound'];
/** Sends a notification to every device that turned them on in the app, if that kind of alert is on. */
function notify_(kind, f, text) {
  var alerts = JSON.parse(prop_('ALERTS') || '{}');
  if (!pushSubs_().length || !(ON_BY_DEFAULT_.indexOf(kind) >= 0 ? alerts[kind] !== false : alerts[kind])) return;
  /* iOS already shows "from Flight Log", so the title names the flight and what happened. */
  var what = { added: 'New flight', gate: 'Gate change', delay: 'Delay', cancel: 'Cancelled', dayBefore: 'Tomorrow', leave: 'Time to leave', landed: 'Landed', connect: 'Connection', inbound: 'Your plane is late' }[kind] || 'Update';
  try { sendAlert_(text, SITE + '#f=' + encodeURIComponent(f.id), kind + ':' + f.id, (f.number ? f.number + ' · ' : '') + what); } catch (e) { log_('alert: ' + e); }
}

/* What the app needs: the helper's public key (made on first use) and which devices get alerts. */
function pushInfo_() {
  try {
    return { key: wpKeys_().pub, devices: pushSubs_().map(function (x) { return { id: x.endpoint.slice(-16), dev: x.dev, at: x.at }; }) };
  } catch (e) { return { error: String(e && e.message || e), devices: [] }; }
}

/* ------------------------------------------------- notifications (Web Push) */
/* Alerts come from Flight Log itself: the app on each phone or computer subscribes to push, and the helper sends
   each alert straight to Apple's, Google's or Mozilla's push service. The rules are the Web Push standards
   (RFC 8291 encryption, RFC 8292 VAPID signing). Apps Script has no P-256 or AES-GCM, so both are written out
   below. The helper's own key pair is made once and stays in Script Properties (VAPID_PRIV, VAPID_PUB). */

function wpBig_(hex) { return BigInt('0x' + hex); }
var WP_ = null;
function wpCurve_() {
  if (WP_) return WP_;
  if (typeof BigInt !== 'function') throw new Error('This Google account runs an old script engine. Turn on the V8 runtime in Project Settings.');
  WP_ = {
    p: wpBig_('ffffffff00000001000000000000000000000000ffffffffffffffffffffffff'),
    n: wpBig_('ffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551'),
    b: wpBig_('5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b'),
    G: [wpBig_('6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'),
        wpBig_('4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5')],
    Z: BigInt(0), ONE: BigInt(1), TWO: BigInt(2), THREE: BigInt(3), B8: BigInt(8), FF: BigInt(255)
  };
  return WP_;
}
function wpMod_(a, m) { var r = a % m; return r < WP_.Z ? r + m : r; }
function wpInv_(a, m) {
  var lm = WP_.ONE, hm = WP_.Z, low = wpMod_(a, m), high = m;
  while (low > WP_.ONE) { var r = high / low, nm = hm - lm * r, nw = high - low * r; hm = lm; high = low; lm = nm; low = nw; }
  return wpMod_(lm, m);
}
/* Points in Jacobian form [X, Y, Z]; null is the point at infinity. */
function wpDbl_(P) {
  if (!P) return null;
  var p = WP_.p, X = P[0], Y = P[1], Z = P[2];
  if (Y === WP_.Z) return null;
  var d = wpMod_(Z * Z, p), al = wpMod_(WP_.THREE * (X - d) * (X + d), p);
  var be = wpMod_(X * Y * Y, p), x3 = wpMod_(al * al - WP_.B8 * be, p), z3 = wpMod_((Y + Z) * (Y + Z) - Y * Y - d, p);
  var yy = wpMod_(Y * Y, p);
  var y3 = wpMod_(al * (WP_.TWO * WP_.TWO * be - x3) - WP_.B8 * yy * yy, p);
  return [x3, y3, z3];
}
function wpAdd_(P, Q) {
  if (!P) return Q; if (!Q) return P;
  var p = WP_.p;
  var z1z1 = wpMod_(P[2] * P[2], p), z2z2 = wpMod_(Q[2] * Q[2], p);
  var u1 = wpMod_(P[0] * z2z2, p), u2 = wpMod_(Q[0] * z1z1, p);
  var s1 = wpMod_(P[1] * Q[2] * z2z2, p), s2 = wpMod_(Q[1] * P[2] * z1z1, p);
  if (u1 === u2) return s1 === s2 ? wpDbl_(P) : null;
  var h = wpMod_(u2 - u1, p), r = wpMod_(s2 - s1, p), hh = wpMod_(h * h, p), hhh = wpMod_(h * hh, p), v = wpMod_(u1 * hh, p);
  var x3 = wpMod_(r * r - hhh - WP_.TWO * v, p);
  return [x3, wpMod_(r * (v - x3) - s1 * hhh, p), wpMod_(P[2] * Q[2] * h, p)];
}
function wpMul_(k, A) {
  var R = null, Q = [A[0], A[1], WP_.ONE];
  while (k > WP_.Z) { if (k & WP_.ONE) R = wpAdd_(R, Q); Q = wpDbl_(Q); k = k >> WP_.ONE; }
  if (!R) throw new Error('bad point');
  var zi = wpInv_(R[2], WP_.p), zi2 = wpMod_(zi * zi, WP_.p);
  return [wpMod_(R[0] * zi2, WP_.p), wpMod_(R[1] * zi2 * zi, WP_.p)];
}
function wpOnCurve_(A) {
  var p = WP_.p, x = A[0], y = A[1];
  return x < p && y < p && wpMod_(y * y - (x * x * x - WP_.THREE * x + WP_.b), p) === WP_.Z;
}
function wpToInt_(bytes) { var h = ''; bytes.forEach(function (b) { h += (b < 16 ? '0' : '') + b.toString(16); }); return h ? wpBig_(h) : WP_.Z; }
function wpToBytes_(x, len) {
  var h = x.toString(16); while (h.length < len * 2) h = '0' + h;
  var out = []; for (var i = 0; i < len; i++) out.push(parseInt(h.substr(i * 2, 2), 16)); return out;
}
function wpPub_(d) { var P = wpMul_(d, WP_.G); return [4].concat(wpToBytes_(P[0], 32), wpToBytes_(P[1], 32)); }
function wpPoint_(raw) {
  if (raw.length !== 65 || raw[0] !== 4) throw new Error('bad public key');
  var A = [wpToInt_(raw.slice(1, 33)), wpToInt_(raw.slice(33))];
  if (!wpOnCurve_(A)) throw new Error('bad public key');
  return A;
}

/* Bytes: plain arrays of 0..255. Apps Script hands out signed bytes, so convert at the edges. */
function wpU_(signed) { return Array.prototype.map.call(signed, function (b) { return b & 255; }); }
function wpS_(bytes) { return bytes.map(function (b) { return b > 127 ? b - 256 : b; }); }
function wpUtf8_(s) { return wpU_(Utilities.newBlob(s).getBytes()); }
function wpB64_(bytes) { return Utilities.base64EncodeWebSafe(wpS_(bytes)).replace(/=+$/, ''); }
function wpUnB64_(s) { s = String(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); while (s.length % 4) s += '='; return wpU_(Utilities.base64DecodeWebSafe(s)); }
function wpSha_(bytes) { return wpU_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, wpS_(bytes))); }
function wpHmac_(key, data) { return wpU_(Utilities.computeHmacSha256Signature(wpS_(data), wpS_(key))); }
function wpRandom_(n) {
  var out = [], seed = 0;
  while (out.length < n) out = out.concat(wpSha_(wpUtf8_(Utilities.getUuid() + Utilities.getUuid() + Math.random() + Date.now() + (seed++))));
  return out.slice(0, n);
}
function wpSecret_() {
  for (;;) { var d = wpToInt_(wpRandom_(32)); if (d > WP_.Z && d < WP_.n) return d; }
}

/* ES256 signature (raw r||s). The nonce is derived from the key, the message hash and fresh randomness. */
function wpSign_(d, msg) {
  var n = WP_.n, e = wpToInt_(wpSha_(msg)), db = wpToBytes_(d, 32);
  for (var i = 0; i < 64; i++) {
    var k = wpMod_(wpToInt_(wpHmac_(db, wpToBytes_(e, 32).concat(wpRandom_(16), [i]))), n);
    if (k === WP_.Z) continue;
    var r = wpMod_(wpMul_(k, WP_.G)[0], n);
    if (r === WP_.Z) continue;
    var s = wpMod_(wpInv_(k, n) * (e + r * d), n);
    if (s === WP_.Z) continue;
    return wpToBytes_(r, 32).concat(wpToBytes_(s, 32));
  }
  throw new Error('could not sign');
}

/* AES-128 (encrypt only) and GCM. */
var WP_SBOX_ = null;
function wpSbox_() {
  if (WP_SBOX_) return WP_SBOX_;
  var s = [], p = 1, q = 1;
  s[0] = 0x63;
  do {
    p = p ^ ((p << 1) & 255) ^ (p & 0x80 ? 0x1b : 0);
    q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 255; if (q & 0x80) q ^= 0x09;
    var x = q ^ ((q << 1) | (q >> 7)) ^ ((q << 2) | (q >> 6)) ^ ((q << 3) | (q >> 5)) ^ ((q << 4) | (q >> 4));
    s[p] = (x ^ 0x63) & 255;
  } while (p !== 1);
  return (WP_SBOX_ = s);
}
function wpAesKey_(key) {
  var S = wpSbox_(), w = key.slice(), rc = 1;
  for (var i = 16; i < 176; i += 4) {
    var t = w.slice(i - 4, i);
    if (i % 16 === 0) { t = [S[t[1]] ^ rc, S[t[2]], S[t[3]], S[t[0]]]; rc = (rc << 1) ^ (rc & 0x80 ? 0x11b : 0); }
    for (var j = 0; j < 4; j++) w[i + j] = w[i - 16 + j] ^ t[j];
  }
  return w;
}
function wpXt_(b) { return ((b << 1) ^ (b & 0x80 ? 0x1b : 0)) & 255; }
function wpAesBlock_(w, inp) {
  var S = wpSbox_(), s = inp.map(function (b, i) { return b ^ w[i]; });
  for (var r = 1; r <= 10; r++) {
    var t = [];
    for (var c = 0; c < 4; c++) for (var row = 0; row < 4; row++) t[c * 4 + row] = S[s[((c + row) % 4) * 4 + row]];
    if (r < 10) {
      for (var c2 = 0; c2 < 4; c2++) {
        var a = t.slice(c2 * 4, c2 * 4 + 4), x = a[0] ^ a[1] ^ a[2] ^ a[3];
        for (var k = 0; k < 4; k++) t[c2 * 4 + k] = a[k] ^ x ^ wpXt_(a[k] ^ a[(k + 1) % 4]);
      }
    }
    s = t.map(function (b, i) { return b ^ w[r * 16 + i]; });
  }
  return s;
}
function wpGmul_(X, Y) {
  var Z = [], V = Y.slice(), i, j;
  for (i = 0; i < 16; i++) Z[i] = 0;
  for (i = 0; i < 128; i++) {
    if ((X[i >> 3] >> (7 - (i & 7))) & 1) for (j = 0; j < 16; j++) Z[j] ^= V[j];
    var lsb = V[15] & 1;
    for (j = 15; j > 0; j--) V[j] = (V[j] >> 1) | ((V[j - 1] & 1) << 7);
    V[0] >>= 1;
    if (lsb) V[0] ^= 0xe1;
  }
  return Z;
}
function wpGcm_(key, iv, plain) {
  var w = wpAesKey_(key), zero = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  var H = wpAesBlock_(w, zero), j0 = iv.concat([0, 0, 0, 1]), ct = [], ctr = j0.slice();
  for (var i = 0; i < plain.length; i += 16) {
    for (var c = 15; c >= 12; c--) { ctr[c] = (ctr[c] + 1) & 255; if (ctr[c]) break; }
    var ks = wpAesBlock_(w, ctr);
    for (var j = 0; j < 16 && i + j < plain.length; j++) ct.push(plain[i + j] ^ ks[j]);
  }
  var g = zero.slice();
  for (var b = 0; b < ct.length; b += 16) {
    var blk = ct.slice(b, b + 16); while (blk.length < 16) blk.push(0);
    g = wpGmul_(g.map(function (x, k) { return x ^ blk[k]; }), H);
  }
  var len = zero.slice(0, 8).concat(wpToBytes_(BigInt(ct.length * 8), 8));
  g = wpGmul_(g.map(function (x, k) { return x ^ len[k]; }), H);
  var ek = wpAesBlock_(w, j0);
  return ct.concat(g.map(function (x, k) { return x ^ ek[k]; }));
}

/* RFC 8291: one aes128gcm record for this subscription's keys. */
function wpEncrypt_(sub, text) {
  var ua = wpUnB64_(sub.p256dh), auth = wpUnB64_(sub.auth), U = wpPoint_(ua);
  var as = wpSecret_(), asPub = wpPub_(as), ecdh = wpToBytes_(wpMul_(as, U)[0], 32);
  var prkKey = wpHmac_(auth, ecdh);
  var ikm = wpHmac_(prkKey, wpUtf8_('WebPush: info').concat([0], ua, asPub, [1]));
  var salt = wpRandom_(16), prk = wpHmac_(salt, ikm);
  var cek = wpHmac_(prk, wpUtf8_('Content-Encoding: aes128gcm').concat([0, 1])).slice(0, 16);
  var nonce = wpHmac_(prk, wpUtf8_('Content-Encoding: nonce').concat([0, 1])).slice(0, 12);
  var body = wpGcm_(cek, nonce, wpUtf8_(text).concat([2]));
  return salt.concat([0, 0, 16, 0], [65], asPub, body);
}

function wpKeys_() {
  wpCurve_();
  var priv = prop_('VAPID_PRIV'), pub = prop_('VAPID_PUB');
  if (!priv || !pub) {
    var d = wpSecret_();
    priv = wpB64_(wpToBytes_(d, 32)); pub = wpB64_(wpPub_(d));
    PROPS.setProperties({ VAPID_PRIV: priv, VAPID_PUB: pub });
  }
  return { d: wpToInt_(wpUnB64_(priv)), pub: pub };
}

/* RFC 8292: a signed note that says which server sends, good for 12 hours, cached per push service. */
function wpJwt_(aud, keys) {
  var c = CacheService.getScriptCache(), ck = 'VJ_' + aud.replace(/[^a-z0-9]/gi, '').slice(-40), hit = c.get(ck);
  if (hit) return hit;
  var head = wpB64_(wpUtf8_(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  var claims = wpB64_(wpUtf8_(JSON.stringify({ aud: aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SITE })));
  var jwt = head + '.' + claims + '.' + wpB64_(wpSign_(keys.d, wpUtf8_(head + '.' + claims)));
  c.put(ck, jwt, 6 * 3600);
  return jwt;
}

function pushSubs_() { try { return JSON.parse(prop_('PUSH_SUBS') || '[]'); } catch (e) { return []; } }
function savePushSubs_(list) { PROPS.setProperty('PUSH_SUBS', JSON.stringify(list.slice(-8))); }

/* One notification to one device. Returns the push service's answer. */
function pushOne_(s, msg, keys) {
  var aud = s.endpoint.match(/^https:\/\/[^\/]+/)[0];
  var r = UrlFetchApp.fetch(s.endpoint, {
    method: 'post', muteHttpExceptions: true, contentType: 'application/octet-stream',
    headers: { TTL: '43200', Urgency: 'high', 'Content-Encoding': 'aes128gcm', Authorization: 'vapid t=' + wpJwt_(aud, keys) + ', k=' + keys.pub },
    payload: wpS_(wpEncrypt_(s, JSON.stringify(msg)))
  });
  var code = r.getResponseCode(), why = '';
  if (code >= 300) { why = r.getContentText().slice(0, 200); log_('push ' + code + ' ' + aud + ' ' + why); }
  return { code: code, why: why };
}

/* Sends to every device that turned notifications on; devices the push service says are gone are dropped. */
function sendAlert_(text, url, tag, title) {
  var subs = pushSubs_();
  if (!subs.length) return { ok: false, error: 'Turn on notifications on a device first.', results: [] };
  var keys = wpKeys_(), keep = [], results = [];
  subs.forEach(function (s) {
    var res;
    try { res = pushOne_(s, { title: title || 'Flight Log', body: text, url: url || SITE, tag: tag || '' }, keys); }
    catch (e) { res = { code: 0, why: String(e && e.message || e) }; }
    results.push({ dev: s.dev || 'Device', code: res.code, why: res.why });
    if (res.code !== 404 && res.code !== 410) keep.push(s);
  });
  if (keep.length !== subs.length) savePushSubs_(keep);
  var good = results.filter(function (r) { return r.code >= 200 && r.code < 300; }).length;
  return { ok: good > 0, sent: good, results: results,
    error: good ? '' : results.map(function (r) { return r.dev + ': ' + (r.code ? 'push service answered ' + r.code : '') + (r.why ? ' ' + r.why : ''); }).join('; ') };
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
function position_(id, inbound) {
  var c = CacheService.getScriptCache(), ck = 'POS_' + (inbound ? 'IN_' : '') + id, hit = c.get(ck);
  if (hit) return JSON.parse(hit);
  var f = find_(loadFlights_(), id);
  if (!f) return { ok: false };
  if (inbound && !(f.inbound && f.inbound.number)) return { ok: true, live: false };
  var s = null;
  if (f.aircraft && f.aircraft.icao24) {
    var d = osk_('/states/all?icao24=' + f.aircraft.icao24);
    s = d && d.states && d.states[0];
  }
  if (!s && f.callsign && !inbound) {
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
  c.put(ck, JSON.stringify(res), inbound ? 60 : 10);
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

/* ------------------------------------------- run the newest code (keep this at the very end of the file) */
(function () {
  if (typeof LOADED_LATEST_ !== 'undefined') return;   // this is already the copy from GitHub
  try {
    if (prop_('AUTO_UPDATE') === 'off') return;
    var src = latestSource_(), m = /\nvar VERSION = (\d+);/.exec(src), latest = Number(m[1]);
    if (!(latest > VERSION)) return;
    var sm = /\nvar SCOPES_ = (\[[^\n]*\]);/.exec(src), want = sm ? JSON.parse(sm[1]) : [];
    var extra = want.filter(function (x) { return PASTED_SCOPES_.indexOf(x) < 0; });
    if (extra.length) { UPDATE_NOTE_ = { state: 'needs-paste', version: VERSION, latest: latest, error: 'Version ' + latest + ' needs a new Google permission. Paste Code.gs and appsscript.json once and approve it.' }; return; }
    (0, eval)('var LOADED_LATEST_ = true;\n' + src);
  } catch (e) {
    UPDATE_NOTE_ = { state: 'error', version: VERSION, error: 'Could not load the newest code: ' + String(e && e.message || e).slice(0, 200) };
  }
})();
