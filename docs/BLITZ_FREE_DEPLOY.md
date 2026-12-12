# Publish Darb for free with a public HTTPS link (blitz.cloud)

This is the no-card public demo deployment path for the current Docker-based Node.js app. blitz.cloud is a relatively new hosting provider; use this path for a read-only portfolio/pilot preview first, and review its terms and privacy details before storing any personal or operational data.

## What the free plan means

- A public `*.prod.page` HTTPS address is provided.
- The application sleeps after 30 minutes without a human browser visit; the next browser visit wakes it and may take longer.
- The free account includes a small shared memory/storage allowance. Keep this as a portfolio/pilot preview, not a production service with uptime guarantees.
- Files in declared kept folders survive restarts, but app files are **not backed up** on the free plan. The SQLite database is in `/data`; keep `/data` as a persistent folder in the app settings and download periodic copies yourself.
- This Docker image defaults to `DEMO_MODE=1`, so the public free demo is read-only: no real registrations, reports, favourites or admin actions.
- Free plan currently does not allow a custom domain you bought elsewhere; it provides a subdomain with HTTPS.

## Before publishing

1. Push this repository to GitHub (public or private; connect only this repository when granting GitHub access).
2. Create a free account at https://dashboard.blitz.cloud and confirm your email. No payment card is required for the free plan.
3. Claim an address such as `yourname.prod.page`.
4. Choose **Host something new → My own code**, connect GitHub, select this repository and the `main` branch.
5. Name the app `darb` (the public address will look like `darb.yourname.prod.page`).
6. Ensure the detected/root `Dockerfile` is the one in this repository. Build and deploy.

## Required app settings

In the app's Environment settings, set:

- `APP_SECRET`: generate a private random value with PowerShell or Node.js. Do not commit it to GitHub.
- `DB_FILE`: `/data/darb.db`
- `DEMO_MODE`: `1`
- `TRUST_PROXY`: `1`
- `FORCE_HTTPS`: `1`

Generate `APP_SECRET` on Windows PowerShell:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Copy the output into the `APP_SECRET` environment variable in blitz.cloud. The Dockerfile already sets the other defaults; setting them explicitly in the dashboard makes the deployment easy to audit.

## Keep SQLite between restarts

The Dockerfile declares `/data` as a `VOLUME` and sets `DB_FILE=/data/darb.db`. In the app's Files / kept-folders settings, verify that `/data` is listed as a folder to keep. If it is not listed, add it **before** relying on the database. On the free plan, kept files survive restarts but are not backed up by the provider; use the dashboard to download a copy of `/data` regularly. Since this is a read-only pilot, losing the database only means the seeded demonstration venue must be recreated; do not store real people's data here.

## Verify after deployment

Open the public app URL in a browser. Then check:

- `/api/health` returns `ok: true` and `demoMode: true`.
- The Bibliotheca Alexandrina E-level pilot appears.
- Routes work in guest/read-only mode.
- The **Install app / ثبّت التطبيق** button is visible in the website header.
- On Android Chrome, use the button/native prompt or browser menu → Install app / Add to Home screen.
- On Windows Chrome or Edge, use the button/native prompt or browser menu → Install Darb.

## Important limits

This is a free public preview, not an always-on production deployment. The free service sleeps after 30 minutes without human visitors and can be paused if it is not visited for several days. Its built-in HTTPS subdomain is free; an externally purchased custom domain, always-on service and file backups require a paid plan. Check the provider's current limits before relying on it.

Official information:
- https://blitz.cloud/docs/getting-started/
- https://blitz.cloud/docs/deploy-from-github/
- https://blitz.cloud/docs/settings-and-files/
- https://blitz.cloud/guides/free-app-hosting/
