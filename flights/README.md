# Flight Log

Your flights, added on their own from the airline emails in your Gmail and shown on a map. It works on the iPhone Home Screen and on a computer.

**Open it:** https://luiserodz93.github.io/funsies/flights/

It only shows your own flights. Until it's connected to your Gmail helper, it shows a box to paste your connect link (flights you add by hand stay on that device).

**Sharing it.** Anyone can use Flight Log with their own Gmail: they follow the setup below in their own Google account, so their trips stay in their own Drive and nobody sees anyone else's flights. The website is the same for everyone; each person's connect link points the app to their own helper.

## What it does

- **Adds flights by itself.** A small helper in your own Google account checks Gmail once a day (and when you open the app, if the last check is over 12 hours old) for booking, change and cancellation emails from airlines and travel sites, in English or Spanish. Changes update the trip and cancellations mark it cancelled. If it can't read an email fully, the email shows up under Settings with a **Fix and add** button.
- **Three tabs.** **Upcoming** shows your next flight as a boarding pass with the rest as ticket stubs under it, **Past** lists every flown flight by year, and **Stats** adds up your miles, hours and countries for one year or all time.
- **Globe.** Real map tiles on a globe you can turn and zoom, with each route along its great-circle path, the way planes actually fly.
- **Live flight.** Only around a trip, from about a day before until you land, the helper runs every 10 minutes and keeps the gate, delays and assigned plane up to date. In the air, the plane's real position, altitude and speed come from OpenSky about every 15 seconds. Over the ocean, where nothing receives the signal, the plane moves along its route by schedule and is marked "Estimated".
- **Travel day.** From the day before, the boarding pass counts down to departure and shows the terminal, gate, delay, seat, when to leave for the airport and the weather where you land.
- **Connections.** The layover between two flights, both gates, and a warning when a delay makes it tight. Landing from abroad and separate bookings count as needing more time.
- **Where's my plane.** From about 5 hours before departure, the flight your plane is flying before yours and whether it's late (needs the key from step 5).
- **Tickets in PDF.** When an airline puts the flights only in an attached PDF (Air Europa does), the helper reads the PDF. Scanned or password-protected PDFs stay in the list of emails that need a look.
- **Share a flight.** A picture or a message with the route, times and gates, connecting flights included. Your confirmation code and seat are left out.
- **Past flights.** Distance, time in the air, top speed and cruising height (from the path it really flew), how early or late you landed, time zones crossed, the weather when you landed, fun facts (longest of the year, how many times you've flown the route, your first flight on an airline, overnight flights, the same plane as before), and **your notes**: stars, tags, remarks and photos.
- **Your year.** Total miles (and how far around the Earth that is), hours in the air, airports, countries, airlines, on-time rate, top route, longest and shortest flights, favorite seat, worst delay and best-rated flight.
  **Share my 2026** (or whichever year) makes a picture of it to send or save.
- **Countries.** A map of the places you've flown to, for all years or one.
- **Search** by city, country, airline, flight or year.
- **Light and dark mode**, following the phone or set under Settings.
- **Alerts** (optional) for new flights, gate changes, delays, cancellations, a day-before reminder, time to leave, tight connections, your plane running late, and landing with the bag belt.

Your flights live in a Google Sheet called **Flight Log data** in your Drive, and photos in a Drive folder called **Flight Log photos**. Nothing about your trips is stored on GitHub.

## Setup (about 10 minutes, on a computer)

### 1. Create the helper

1. Go to https://script.google.com and click **New project**. Name it **Flight Log helper** (click "Untitled project" at the top).
2. Delete what's in `Code.gs`, then paste everything from [`apps-script/Code.gs`](apps-script/Code.gs) ([raw file](https://raw.githubusercontent.com/luiserodz93/funsies/main/flights/apps-script/Code.gs)). Click the save icon.
3. Click **Project Settings** (gear on the left) and tick **Show "appsscript.json" manifest file in editor**. Go back to the editor (the `< >` icon), open `appsscript.json`, replace what's there with [`apps-script/appsscript.json`](apps-script/appsscript.json) ([raw file](https://raw.githubusercontent.com/luiserodz93/funsies/main/flights/apps-script/appsscript.json)), and save. This is what limits Gmail to read-only, and it also switches on the Gmail API (you'll see **Gmail** under Services on the left). If setup ever says "Gmail API has not been used in project", click **+** next to Services, add **Gmail API**, and run setup again.

### 2. Run setup

1. In the menu above the code, pick **setup** and click **Run**.
2. Google asks for permission. Click **Review permissions**, pick your account, then **Advanced** → **Go to Flight Log helper (unsafe)** → **Allow**. It says "unsafe" only because you wrote the script yourself and Google hasn't reviewed it. It runs only in your account.
   - For Gmail it asks only to **view your email messages and settings** (read-only). It can't send, change or delete email. The other permissions are for the data sheet, the photos folder, flight status lookups and the daily timer.
3. Wait until the log says "Setup done". It also makes the Flight Log data sheet and checks the last few days of Gmail.

### 3. Deploy it as a web app

1. Click **Deploy** → **New deployment**. Click the gear next to "Select type" and pick **Web app**.
2. Set **Execute as: Me** and **Who has access: Anyone**. Click **Deploy** and allow again if asked.
   - "Anyone" is what lets the app on your phone reach it. Every request still needs your private token, so nobody else can read your flights.

### 4. Connect your phone and computer

1. Copy the **Web app URL** (ends in `/exec`) from the deploy screen. Click **Project Settings** → **Script properties** → **Add script property**, name `WEB_APP_URL`, paste the URL, save.
2. Back in the editor, pick **showLink** in the menu and click **Run**. The log shows a link starting with `https://luiserodz93.github.io/funsies/flights/#connect=`.
3. Send that link to yourself (Notes, email to yourself, AirDrop) and open it in **Safari** on your iPhone. Then tap **Share** → **Add to Home Screen**.
4. Open the same link on your computer too.
5. Keep the link private, since it includes your token.

That's enough for flights to add themselves. The next steps are optional extras.

### 5. Live gate and delay info (optional, free plan)

1. Make a free account at https://rapidapi.com and open the **AeroDataBox** API. Subscribe to the free **Basic** plan.
2. Copy your **X-RapidAPI-Key**.
3. In the app, open **Settings** → **Services**, paste the key under **Turn on flight status**, and save. (Or add it in the Apps Script editor as the script property `AERODATABOX_KEY`.)

Each lookup costs 3 of the free plan's 600 monthly units, and RapidAPI charges for anything past the plan. The helper stops at 90% of the plan (180 lookups a month), and also pauses when RapidAPI reports that little is left. On a paid plan, set `ADB_PLAN` to its unit count (and `ADB_UNITS` if a lookup costs a different amount); `ADB_LIMIT` can set a lower cap. It looks a flight up when it's added only if the email lacked times, then a few times on travel day, about 8 to 10 lookups per flight. With a SkyLink key, SkyLink keeps gates, times and status current on travel day and AeroDataBox is asked about 4 times per flight. Finding the plane's earlier flight adds 1 to 3 more, and stops at 90% of the cap so your own flights always come first. Settings in the app shows how many you've used.

Without this key, flights still add themselves and show on the map from the email details. You just don't get gates, delays or the plane, and a flight in the air moves by schedule (marked "Estimated") because the helper doesn't know which plane to follow.

**More gates and bag belts (optional).** Some airports don't share gates with AeroDataBox. In the app, **Settings** → **Services** takes a key for either of these, or both. Keys are kept in your helper.

- **SkyLink:** apply for the [free trial](https://skylinkapi.com/apply/) (1,000 lookups a month). The helper stops at 900 (`SL_LIMIT` changes that).
- **FlightAware:** make an [AeroAPI Personal](https://www.flightaware.com/aeroapi/portal/) account ($5 of free use a month). The helper stops at 60 lookups a month (`FA_LIMIT` changes that).

### 6. Better live tracking (optional, free)

Once step 5 is done, live positions work without an OpenSky account, with a small daily allowance. For more:

1. Make a free account at https://opensky-network.org. Go to **Account** → **API Client** and create a client.
2. Add two script properties: `OPENSKY_CLIENT_ID` and `OPENSKY_CLIENT_SECRET`.

With an account, the helper also saves the path each flight actually flew. That's where top speed and cruising height come from. OpenSky keeps paths for only 30 days, so the helper saves them right after you land.

### 7. Notifications (optional, free)

Flight Log sends its own notifications. There is no other app or account to set up.

1. On iPhone or iPad, add Flight Log to the Home Screen (Safari: **Share** → **Add to Home Screen**) and open it from there. Apple only allows notifications from Home Screen web apps. On a computer, any current browser works.
2. In Flight Log, go to **Settings**, tap **Turn on notifications**, then **Allow**. Tap **Send a test**.
3. Under **Alerts**, pick the ones you want.

Each device turns them on separately. The helper makes its own signing key the first time (script properties `VAPID_PRIV` and `VAPID_PUB`) and keeps the list of devices in `PUSH_SUBS`. Alerts are checked every 10 minutes around travel time, so one can arrive up to 10 minutes after the change.

### 8. Whose flights to show

The helper keeps every flight in your email and notes the passenger names on each one. In the app, open **Settings** and look at **Whose flights to show**: it lists everyone named in your flight emails (different spellings of one person, like "Luis Rodriguez" and "Luis Eduardo Rodriguez Rodriguez", are grouped). Tick yourself and anyone you travel with, such as a partner. Flights you booked for other people stay hidden unless you tick them. With two or more people ticked, a picker next to the filters on the map shows everyone or one person. Flights whose email lists no names (and ones you add by hand) always show.

### 9. Bring in older flights (optional)

This now happens by itself: setup reads every year of your email the first time. To run it again by hand, pick **importOld** in the editor and click **Run**. One run reads as much as fits in about 5 minutes; if more is left it keeps going by itself every 5 minutes, and the daily check finishes it if it ever stalls, until the log says "Old emails done". Google sometimes switches a timer off (the Triggers page shows "Disabled"); the helper replaces its timers each time the app opens or you tap **Check Gmail now**, so nothing needs fixing by hand. It reads booking, receipt, check-in and boarding pass emails from any airline or travel site, and skips hotels, cars and restaurants. Older flights show on the map and in your year with distances and fun facts. Gates and live details only exist for recent flights.

To start over after a helper update (for example to clear wrong flights from an older version), run **reimportAll** instead. It removes the flights the helper added from email, except ones with your notes, stars, tags or photos, and reads everything again.

## When the helper code changes

From version 15 on, the helper keeps itself current. Each time it runs, it reads one file, `flights/apps-script/Code.gs` on the main branch, and nothing else (it keeps a copy for up to an hour). If that file has a newer version, the helper runs the newer code instead of the pasted copy. Google doesn't let a script rewrite its own code, so the newer code is run, not saved. Nothing needs redeploying, and the link stays the same.

One-time setup for this: paste version 15 or later, save, then **Deploy** → **Manage deployments** → pencil icon → **Version: New version** → **Deploy**.

Notes:
- **New permissions:** a version that needs a new Google permission is not run. The app shows a notice, and you paste `Code.gs` and `appsscript.json` by hand that one time.
- **Seeing what runs:** **Settings** → **Versions** in the app shows the helper's version and whether it is up to date. You can also run **updateNow** in the editor. The log shows the version running and the version pasted.
- **When something looks wrong:** **Settings** → **Send logs** makes a report (versions, errors, flights, passenger names as read, subjects of emails that need a look) and opens the share sheet to message or email it. Keys, booking codes and email contents are left out.
- **Turning it off:** set the script property `AUTO_UPDATE` to `off`. The pasted copy runs.
- **What runs in your account:** whatever is on the `main` branch of this repo, so only merge changes you trust.
- Versions 10 to 14 tried to install updates through the Apps Script API. Google blocks that from a script's built-in Cloud project, so those versions need this one paste.

To update by hand (helpers older than version 10, or with auto-update off): paste the new `Code.gs`, save, then **Deploy** → **Manage deployments** → pencil icon → **Version: New version** → **Deploy**.

## Files

| File | What it is |
| ---- | ---------- |
| `index.html`, `style.css`, `app.js` | The app |
| `airports.json` | About 7,900 airports with codes, cities, locations and time zones, from [mwgg/Airports](https://github.com/mwgg/Airports) (MIT) |
| `land.json` | A simple world outline, used only if the map tiles can't load |
| `countries/` | Country outlines for the Countries map, one file per country |
| `vendor/` | [MapLibre GL JS](https://maplibre.org) 5 (BSD-3-Clause) |
| `apps-script/` | The Gmail helper that runs in your Google account |
| `sw.js`, `manifest.webmanifest`, `icon-*.png` | Home Screen app and offline support |

Maps © [OpenFreeMap](https://openfreemap.org), © [OpenMapTiles](https://www.openmaptiles.org/), data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. Live positions from [The OpenSky Network](https://opensky-network.org). Flight status from [AeroDataBox](https://aerodatabox.com). Weather from [Open-Meteo](https://open-meteo.com).
