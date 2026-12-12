# Darb | درب 🧭

**Accessible indoor navigation for multi-floor buildings.** Darb helps visitors find rooms and facilities inside campuses, hospitals, malls and other large venues using interactive floor maps, route planning and community obstacle reports.

> **Project status:** feature-complete prototype / controlled-pilot candidate. The project now includes a dedicated vector redraw for the Bibliotheca Alexandrina E level, based on the Library's official public visitor guide (2021 update). Its displayed structure and route graph are still schematic, not measured or field-surveyed, and must not be used as real-world directions until the Library grants permission and the paths are verified on site.

## What Darb does

- Multi-floor shortest-path routing with Dijkstra's algorithm.
- Accessibility-aware route mode that avoids escalators and uses mapped lifts.
- Community obstacle reports for maintenance, closed paths, crowds and lift outages.
- Route recalculation when active reports affect the selected path.
- Multi-building support and an interactive map editor for venue administrators.
- QR-code starting points, turn-by-turn text and browser speech guidance.
- Arabic and English interface with RTL/LTR layouts.
- Installable Progressive Web App (PWA) with offline access to previously loaded maps and app resources.
- Account roles, building administration, favourites, moderation and audit history.

## Technology

- **Frontend:** HTML, CSS, Vanilla JavaScript, SVG
- **Backend:** Node.js 22.13+, native HTTP server
- **Database:** SQLite (`node:sqlite`)
- **Routing:** Dijkstra shortest-path algorithm
- **Authentication:** salted scrypt password hashes and signed expiring sessions
- **PWA:** Web App Manifest, Service Worker and Cache API
- **Deployment:** Docker / Render (free demo blueprint and separate persistent-disk production blueprint)

## Run locally

Requirements: Node.js 22.13 or later.

**Windows:** Double-click `start.bat`. The launcher checks the confirmed `D:\Node.js\node.exe` location first, then falls back to Windows `PATH` and the standard Program Files location. It prints the executable path before starting the server.

**macOS / Linux:**

```bash
git clone https://github.com/YOUR_USERNAME/darb.git
cd darb
node server/index.js
```

Open `http://localhost:3000`. On first run, a development administrator password is generated and printed once in the terminal. Change it after signing in. Local database files are stored outside the repository (or at `DB_FILE` if configured).

Run all tests:

```bash
npm test
```

The Node test suite covers backend/API/security, map validation and frontend source contracts. GitHub Actions also installs Chromium and runs the Playwright browser checks for keyboard access, mobile layout, data export and account deletion. Browser CI still needs a successful run on the GitHub repository; automated checks do not replace assistive-technology testing or trials with real users.

## Deploy

The repository includes `render.yaml` for a **free, ephemeral demo only**, `render-production.yaml` for a paid persistent-disk deployment, and a Dockerfile. The Free Render blueprint sets `DEMO_MODE=1`, disables accounts/reporting, sleeps after inactivity and has ephemeral storage. It has no persistent disk and no account or report data should be collected in this preview. Use `render-production.yaml` and a persistent disk for real accounts or reports. See [DEPLOY.md](DEPLOY.md).

## Bibliotheca Alexandrina pilot

A dedicated map (`public/data/bibalex-e-level.svg`) is shown for the Bibliotheca Alexandrina venue instead of the generic grid. It is an original simplified vector redraw of the official E-level visitor illustration, with 20 selectable destinations and an overlaid connected route graph. Existing local databases must be refreshed using `npm run import:bibalex`; new databases seed the latest dataset automatically. The map is still schematic, not to scale and not field-verified. Real route use requires written permission and an on-site survey. See [docs/BIBLIOTHECA_ALEXANDRINA_PILOT.md](docs/BIBLIOTHECA_ALEXANDRINA_PILOT.md).

## Android / PWA installation

Darb is already an installable PWA; Android users can open the HTTPS URL in Chrome and choose Install app / Add to Home screen. See [docs/INSTALL.md](docs/INSTALL.md). An APK is optional and can be packaged later using Bubblewrap or Capacitor.

## Account privacy features

- Users can export account information and activity in JSON from the account menu.
- Users can delete their account from inside the app or through `/delete-account.html`.
- Policies are published at `/privacy.html` and `/terms.html`.
- The current policy documents are project templates. Replace publisher/contact placeholders and obtain legal review before public launch.

## Validation / release status

See [RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md) and [ACCESSIBILITY.md](docs/ACCESSIBILITY.md). The generic demo map must not be represented as a real building map. The Bibliotheca Alexandrina E-level vector redraw is an interpretation of a public visitor guide, not a measured or field-verified navigation map. A pilot venue must be surveyed, reviewed by its operator and tested on site before publishing it for navigation.

## License

MIT. See [LICENSE](LICENSE).


## Public demo hosting (no payment card)

For a free, public HTTPS preview using blitz.cloud, follow [docs/BLITZ_FREE_DEPLOY.md](docs/BLITZ_FREE_DEPLOY.md). The free instance sleeps when idle and is for read-only pilot demonstrations, not production uptime.

Darb is installable as a PWA on Android and desktop browsers. The website header includes an **Install app / ثبّت التطبيق** action; when the browser does not expose a native install prompt, it shows the correct manual installation steps. See [docs/INSTALL.md](docs/INSTALL.md).
