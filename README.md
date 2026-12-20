# Indoor Navigator

Mobile-first indoor navigation for large buildings (campuses, hospitals, malls): shortest routes across floors, an **accessible mode** that avoids escalators,
crowd-sourced obstacle reports that change the route automatically, and a **built-in map editor** so a new building can be added without writing code.

<p align="center"><img src="docs/demo-mobile.gif" width="250" alt="Phone demo"> &nbsp;&nbsp; <img src="docs/demo.gif" width="560" alt="Desktop demo"></p>

| Route with turn-by-turn directions | Lift out of order → accessible detour | Map editor |
|---|---|---|
| ![](docs/screenshots/01-route.png) | ![](docs/screenshots/02-accessible-reroute.png) | ![](docs/screenshots/06-editor.png) |

![QR codes](docs/screenshots/08-qr-codes.png)

| Admin: users and activity log | Offline mode |
|---|---|
| ![](docs/screenshots/05-admin.png) | ![](docs/screenshots/09-offline.png) |

| Phone: home | Phone: directions | Phone: place card |
|---|---|---|
| <img src="docs/screenshots/10-mobile-home.png" width="220"> | <img src="docs/screenshots/07-mobile.png" width="220"> | <img src="docs/screenshots/14-mobile-place.png" width="220"> |

<sub>More: [analytics](docs/screenshots/13-analytics.png) · [place card](docs/screenshots/12-place-card.png) · [phone, English](docs/screenshots/11-mobile-english.png) · [English UI](docs/screenshots/03-english.png) · [reports](docs/screenshots/04-reports.png) · [admin](docs/screenshots/05-admin.png)</sub>

## Features
- **Routing** – Dijkstra over a walkway graph (multi-floor: lifts and escalators are edges), turn-by-turn steps ("walk 45 m, turn left, take the lift from G to F2").
- **Place details** – tap a place for a card with description, opening hours and phone (editable per place in the map editor).
- **Privacy by design** – explicit consent, in-app **data export** and **account deletion**, anonymous usage counters (no user/IP), Do-Not-Track respected; privacy policy and terms pages are templates to complete (`public/privacy.html`, `public/terms.html`).
- **Analytics for building admins** – routes, accessible-route share, most viewed places, "nearest" searches, QR scans.
- **Operations** – database backup download (super admin), automatic daily snapshots, error alerts to a Slack/Discord-style webhook (`ERROR_WEBHOOK_URL`), client error reports.
- **Search and "nearest"** – search by name in Arabic or English; one tap finds the nearest restroom, accessible restroom, entrance or food (respects accessible mode and active obstacles).
- **In-app QR scanner** – the 📷 button next to the start point opens the camera and sets "you are here" from a place's QR code. Uses the browser's `BarcodeDetector` when present and a bundled copy of [jsQR](https://github.com/cozmo/jsQR) (Apache-2.0, `public/js/vendor/`) everywhere else, e.g. iPhone Safari and Firefox.
- **QR start points and share links** – print a QR code per place (Admin tab); scanning it with a phone camera opens the app with the route starting from that spot. Routes can be shared as links.
- **Works offline / installable (PWA)** – a service worker keeps the app and the building data you opened available without a connection: routing, nearest and directions keep working; writes (reports, votes) need a connection. Installable from the browser.
- **Voice directions** – reads the steps aloud with the browser's speech engine (needs an Arabic voice installed on the device for Arabic).
- **User management and activity log** – super admin searches users, changes roles, blocks/unblocks (sessions end immediately); every moderation and building change is logged (building admins see their building's log).
- **Live route updates** – if a new report affects the route you are following, it is recalculated and you are told.
- **Accessible mode** – lifts only. A broken lift reroutes accessible users via another lift, or reports that no accessible route exists.
- **Obstacle reports** – maintenance, closed road, crowding, lift out of order. A report goes live when an admin approves it or **3 different users confirm it**, and expires automatically (24 h by default). Routes avoid active obstacles.
- **Map editor** – draw walkways, places, lifts/escalators and rooms over an optional floor-plan image; a connectivity check prevents publishing a broken map.
- **Multiple buildings** – each with its own map, reports, favourites and building admins; drafts stay hidden until published.
- **Accounts** – registration, sign-in, email verification, password reset, favourites; roles: visitor, student, building admin, super admin.
- **Arabic / English** (RTL/LTR), responsive layout, dark mode, pan/zoom/pinch map.

## Install on your phone
It is a **mobile-first PWA**: open the link on a phone and install it from the browser (Android: *Install app*; iPhone: Share → *Add to Home Screen*). See [docs/INSTALL.md](docs/INSTALL.md). On phones the map fills the screen and the controls live in a draggable bottom sheet.

## Quick start
Requires **Node.js 22.13+**. No `npm install` – there are no dependencies.

    node server/index.js          # http://localhost:3000  (or double-click start.bat / start.command / start.sh)
    node --test tests/*.test.js   # 54 automated tests

On first start an admin account is created: set `ADMIN_EMAIL` / `ADMIN_PASSWORD`, otherwise a random password is printed **once** in the console.
Data lives in `~/IndoorNavigator/navigator.db` (outside the project, so updates never lose accounts).

## How it works
- `server/` – plain `node:http` API + SQLite (`node:sqlite`), scrypt password hashing, signed session tokens, in-memory rate limiting, daily database snapshots.
- `public/` – vanilla JS client. `public/js/routing.js` (routing + directions) is shared by the browser and the tests.
- A building map is a JSON graph (`floors`, `N` points, `E` walkways with flags 0 walk / 1 lift / 2 escalator, `P` places) validated strictly by `server/mapcheck.js` on every save.
- `tools/generate-demo-map.js` generates the bundled demo building (original design, 3 floors, 19 places, two lifts, one escalator).

## Security notes
Passwords: scrypt. Sessions are revoked when the password changes. Login lockout (5 failures / 15 min / email) and per-IP limits. Reset and verification links are single-use and expire.
Map and floor-plan uploads are validated (SVG path whitelist, image type/size). Security headers incl. CSP, HSTS behind HTTPS. See `DEPLOY.md` (Arabic) for production setup.

## API
| Method | Path | Notes |
|---|---|---|
| POST | /api/register, /api/login | returns `{token, user}` |
| GET | /api/me | current user |
| POST | /api/verify, /api/resend, /api/forgot, /api/reset, /api/password | email verification and passwords |
| GET | /api/venues, /api/venues/:id/map | buildings; map graph (ETag cached) |
| POST / PATCH | /api/venues, /api/venues/:id | super admin creates; managers rename / publish |
| PUT | /api/venues/:id/map | save a map from the editor (validated; reports and favourites follow their places) |
| GET | /api/venues/:id/plan/:floor | floor-plan image |
| GET / POST / DELETE | /api/venues/:id/admins | building admins (super admin manages) |
| GET / POST | /api/reports?venue= | guests see active reports; building admins see all of their building |
| POST | /api/reports/:id/vote | confirm a report |
| PATCH | /api/reports/:id | building admin: pending / active / resolved / rejected |
| GET / PUT / DELETE | /api/favorites[/:place]?venue= | per-user favourites |
| GET / DELETE | /api/me/export, /api/me | download your data / delete your account (password required) |
| POST / GET | /api/event, /api/analytics?venue= | anonymous usage counters / aggregated stats (managers) |
| GET | /api/backup | database snapshot (super admin) |
| GET | /api/stats?venue=, /api/health | statistics (managers), health check |
| GET / PATCH | /api/users, /api/users/:id | super admin: search users, change role, block / unblock |
| GET | /api/audit[?venue=] | activity log (super admin: all; building admins: their building) |

## Status and limitations (honest)
- Tested in Chromium with 64 automated server tests and 41 browser checks (`python tests/e2e/ui_test.py`: routing, accounts, admin, accessibility, phone layout, offline), both run in CI. **Not tested on real iOS/Android devices or other browsers, and there has been no load or real-user testing.** QR codes were verified by decoding them with OpenCV.
- Offline mode caches read-only data (buildings, maps, reports) per device and clears it on sign-in/out. The service worker requires HTTPS (or localhost). Voice quality depends on the voices installed on the user's device.
- Single-server design (SQLite on a persistent disk). Rate-limit counters are in memory.
- A privacy policy and terms template are included but **must be completed and legally reviewed** before launch.
- Email needs a provider account (Resend API supported); without it, verification/reset are disabled in production.
- No automatic indoor positioning: the start point is chosen on the map or by scanning a QR code (with the phone camera, or the in-app 📷 scanner). The scanner needs an https link and camera permission; if the camera is unavailable the user can pick a photo of the code instead.
- `public/js/qr.js` is a small in-house QR encoder (byte mode, level M, up to 213 bytes); it is enough for these links.
- The map editor is desktop-oriented. Walls are not checked: a walkway can cross a wall if drawn that way.

## Roadmap
push notifications · place photos · more languages · import maps from GeoJSON/IMDF · PostgreSQL for multi-server deployments.

## License
MIT – see [LICENSE](LICENSE). The bundled demo building is original and generated by `tools/generate-demo-map.js`.
