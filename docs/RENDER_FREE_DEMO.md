# Render Free demo deployment

This repository's `render.yaml` is intentionally the **Free, read-only preview** configuration. It does not attach a persistent disk and sets `DEMO_MODE=1`.

## Deploy through a Blueprint

1. Push the updated repository to GitHub.
2. In Render, choose **New → Blueprint** (not the paid production YAML).
3. Connect the repository containing this `render.yaml`.
4. Review the resource before applying it: service `darb-demo`, compute plan `Free`, no disk, and no Postgres add-on.
5. Apply the Blueprint and wait for the first deploy to finish.
6. Open `https://<service-name>.onrender.com` and check `/api/health`; the response should include `"demoMode":true`.

## What the Free demo is for

- Public, read-only demonstration of the Bibliotheca Alexandrina E-level schematic pilot.
- No user registration, sign-in, favourites, reports or admin features.
- The map is recreated from the bundled data whenever the ephemeral service database is recreated.
- Free web services sleep after 15 minutes without traffic, and the next visit can take about a minute to wake.
- Do not store real accounts, user reports, or operational building data on this service.

## If Render still says “Add Card”

Render's published first-deploy tutorial says its Free walkthrough does not require payment, and the Free Web Service plan is $0. Some accounts/workspaces may nevertheless be shown a separate payment-method verification prompt. First verify that you used **New → Blueprint**, that the resource review shows **Free**, and that no disk or paid add-on is selected. Do not select `render-production.yaml` for this demo. If the prompt persists despite those checks, do not enter payment details unless you are comfortable with Render's verification terms; capture the exact dialog and ask Render Support to clarify the account-specific requirement.

Official docs:
- https://render.com/docs/your-first-deploy
- https://render.com/docs/free
- https://render.com/docs/disks

## Persistent production deployment

The app uses SQLite. Render persistent disks are only available on paid services, so the production configuration is kept separately in `render-production.yaml` and requests a Starter service with a 1 GB disk mounted at `/data`. Do not use it for a no-cost preview. Before a production launch, review current pricing, set real secrets and email delivery, publish a custom domain, test backups and restore, and complete privacy/legal review.
