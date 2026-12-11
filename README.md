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

| Phone: home | Phone: directions | Phone: English |
|---|---|---|
| <img src="docs/screenshots/10-mobile-home.png" width="220"> | <img src="docs/screenshots/07-mobile.png" width="220"> | <img src="docs/screenshots/11-mobile-english.png" width="220"> |

<sub>More: [English UI](docs/screenshots/03-english.png) · [reports](docs/screenshots/04-reports.png) · [admin](docs/screenshots/05-admin.png)</sub>

## Features
- **Routing** – Dijkstra over a walkway graph (multi-floor: lifts and escalators are edges), turn-by-turn steps ("walk 45 m, turn left, take the lift from G to F2").
- **Search and "nearest"** – search by name in Arabic or English; one tap finds the nearest restroom, accessible restroom, entrance or food (respects accessible mode and active obstacles).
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
| GET | /api/stats?venue=, /api/health | statistics (managers), health check |
| GET / PATCH | /api/users, /api/users/:id | super admin: search users, change role, block / unblock |
| GET | /api/audit[?venue=] | activity log (super admin: all; building admins: their building) |

## Status and limitations (honest)
- Tested manually in Chromium and with 54 automated tests (routing, API, security, editor/server validation, QR generator, user management, audit log). QR codes were verified by decoding them with OpenCV. The UI has **no automated tests**, and there has been **no load or real-user testing**.
- Offline mode caches read-only data (buildings, maps, reports) per device and clears it on sign-in/out. The service worker requires HTTPS (or localhost). Voice quality depends on the voices installed on the user's device.
- Single-server design (SQLite on a persistent disk). Rate-limit counters are in memory.
- Email needs a provider account (Resend API supported); without it, verification/reset are disabled in production.
- No automatic indoor positioning: the start point is chosen on the map or by scanning a QR code with the phone camera (there is no in-app scanner).
- `public/js/qr.js` is a small in-house QR encoder (byte mode, level M, up to 213 bytes); it is enough for these links.
- The map editor is desktop-oriented. Walls are not checked: a walkway can cross a wall if drawn that way.

## Roadmap
push notifications · in-app QR scanner · per-venue opening hours and place details · analytics for building admins.

## License
MIT – see [LICENSE](LICENSE). The bundled demo building is original and generated by `tools/generate-demo-map.js`.
