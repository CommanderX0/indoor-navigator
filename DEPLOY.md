# Darb deployment guide | دليل النشر

This project is configured for one Node.js service with SQLite on persistent storage. It is a single-instance setup. Do not scale it to multiple instances while using SQLite on a local disk.

## 1. GitHub and Render

1. Push the project to GitHub.
2. For a no-cost public preview, choose **New → Blueprint** and connect the repository. Render reads `render.yaml`, which creates a **Free demo** with an ephemeral SQLite file. See [docs/RENDER_FREE_DEMO.md](docs/RENDER_FREE_DEMO.md) for exact setup and card-prompt troubleshooting. `DEMO_MODE=1` disables sign-in, registration and account-backed reporting in this deployment; it is intended for visitors to try the schematic map only.
3. The free service sleeps after 15 minutes without traffic and may take about a minute to wake. Its local filesystem is ephemeral; never use it to store real user accounts, incident reports or operational building data.
4. For persistent production storage, use the service definition in `render-production.yaml` (copy it to `render.yaml` before creating a Blueprint, or configure a Starter service and 1 GB persistent disk manually). The production configuration mounts `/data` and stores `/data/darb.db` there.
5. Set `BASE_URL` to the final HTTPS URL. For production, also set a strong `ADMIN_EMAIL` and `ADMIN_PASSWORD`; keep `APP_SECRET` fixed and secret.
6. For a custom domain, add it in Render service settings, configure the DNS records Render provides, and wait for TLS/HTTPS provisioning. Render also provides an `onrender.com` URL for the demo.
7. Verify `https://YOUR_SERVICE_URL/api/health` returns `{"ok":true,"demoMode":true}` for the free demo, or `{"ok":true,"demoMode":false}` for production.

Render free-plan limitations: https://render.com/docs/free. Persistent-disk details: https://render.com/docs/disks.

**If Render shows “Add Card” even after selecting Free:** first make sure you created a Free Web Service/Blueprint and did not select `render-production.yaml` or attach a disk. Render's first-deploy guide says its free walkthrough does not require payment, but Render may separately ask some workspaces to verify a payment method. Do not add a card just to bypass the prompt if you are not comfortable; share the exact prompt/screenshot with Render Support or use another hosting provider. A card prompt is not evidence that the Free compute plan itself has a monthly charge.

## 2. Email delivery

1. Create a Resend account and verify a domain you control.
2. Add `RESEND_API_KEY` and `MAIL_FROM` (for example, `Darb <no-reply@example.com>`) in Render environment settings.
3. Check that `BASE_URL` exactly matches the public HTTPS URL. Verification and password-reset links use it.
4. Test registration, verification, forgot-password and reset-password flows using a real mailbox before opening registration.

Without the Resend key and sender, production email verification and password reset messages are not sent.

## 3. Secrets and environment variables

| Variable | Purpose |
|---|---|
| `APP_SECRET` | Signs sessions. Keep fixed and private. |
| `BACKUP_JOB_TOKEN` | Authorises the automated external database backup endpoint. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | First administrator account. |
| `BASE_URL` | Public HTTPS base URL used in email links. |
| `RESEND_API_KEY`, `MAIL_FROM` | Optional Resend email delivery; required for production verification/reset emails. |
| `ERROR_WEBHOOK_URL` | Optional webhook that receives basic server 5xx alert metadata. |
| `DATA_RETENTION_DAYS` | Days to retain resolved/rejected reports and audit records; defaults to 365. |
| `BACKUP_KEEP` | Number of local rolling backups; defaults to 7. |

The Docker image enables `TRUST_PROXY=1` and `FORCE_HTTPS=1`.

## 4. External backups (GitHub Actions → S3)

The app makes local SQLite snapshots every 24 hours under `/data/backups`. These are on the same disk and are not a substitute for off-site backups.

The workflow `.github/workflows/backup.yml` downloads a consistent snapshot from the protected `/api/ops/backup` endpoint and uploads it to an S3 bucket. Configure these GitHub repository secrets:

- `BACKUP_JOB_TOKEN`: exactly the same value as Render's `BACKUP_JOB_TOKEN`.
- `AWS_ROLE_ARN`: an AWS IAM role trusted for GitHub Actions OIDC and restricted to `s3:PutObject` on the backup prefix.
- `BACKUP_S3_BUCKET`: destination bucket name.
- `AWS_REGION`: bucket region.
- GitHub repository variable `DARB_BASE_URL`: public origin only, e.g. `https://darb.example.com` (no trailing slash).

Set an S3 lifecycle policy to expire backup objects after your chosen retention period (recommended starting point: 30–90 days), enable bucket versioning/encryption where appropriate, and periodically test restoration. The workflow supports manual execution via **Actions → External database backup → Run workflow**. Do not keep the token or cloud credentials in the repository.

## 5. Monitoring

Set `ERROR_WEBHOOK_URL` to a private webhook endpoint controlled by the operator. Server-side 5xx errors are written as structured JSON logs and sent as a short alert containing the route, status, error code and timestamp. Do not place a public webhook URL in source control. Also enable Render service alerts and inspect disk usage, deploy health and logs. This is basic server alerting, not full exception tracing or frontend session replay. The project adds Playwright as a development-only dependency for browser tests; it is not used by the production runtime.

## 6. Domain, HTTPS and PWA

The free Render plan supports custom domains and managed TLS certificates, subject to the usual usage limits. The free web service spins down after 15 minutes without traffic and may take about a minute to wake. See https://render.com/docs/free. For Android installation, follow [docs/INSTALL.md](docs/INSTALL.md).

Render provisions HTTPS after DNS verification. The app redirects HTTP to HTTPS and adds HSTS when served over the configured proxy. PWA installation and Service Worker features require HTTPS (or localhost). Test Android Chrome and desktop Chrome/Edge after the final domain is active.

## 7. Database / migration notes

- SQLite is intended for one running app instance with a persistent disk.
- The previous local `~/IndoorNavigator/navigator.db` and `secret.key` locations are recognised for migration to `~/Darb/` on local installations.
- Do not delete or regenerate `APP_SECRET` after deployment; changing it invalidates existing sessions.
- Before any schema migration or release, confirm that the latest off-site backup can be restored.

## 8. Production gate

Do not announce this as a live public navigation service until the publisher details in `public/privacy.html` and `public/terms.html` are completed, legal review is done, a real venue map is verified, account deletion/export are tested on the deployed URL, and user testing has been conducted.
