# Darb release checklist

Legend: **Implemented in source** = code/config/documentation exists. **Operator / field work** = cannot be completed from this repository alone.

## Deployment
- [x] Separate Render Free read-only preview Blueprint and paid persistent-storage production Blueprint.
- [x] Docker configuration and `/data` persistent database path for paid production.
- [x] HTTPS redirect and HSTS configuration behind the trusted hosting proxy.
- [x] Resend integration hooks and environment-variable instructions.
- [ ] **Operator:** create the Free read-only preview through Render Blueprint and verify the HTTPS URL.
- [ ] **Operator:** for real accounts/reports, choose a persistent-disk-capable paid plan, configure secrets and verify a custom domain/DNS/TLS.
- [ ] **Operator:** verify the real sender domain and test verification/reset emails.

## Privacy and accounts
- [x] Privacy Policy and Terms pages (full bilingual templates; legal review and operator details still required).
- [x] In-app JSON data export.
- [x] In-app account deletion with password re-confirmation.
- [x] External web account-deletion page with sign-in and deletion flow.
- [x] Account-owned favourites/reports/votes and relevant audit references removed by deletion.
- [ ] **Operator / legal counsel:** complete publisher identity and monitored contact email; review Egyptian and any other applicable privacy/consumer laws; confirm legal basis, notices, processor agreements, cross-border transfer position, licensing/registration obligations and retention choices.
- [ ] **Operator:** complete store Data Safety declarations based on the actual deployed data flows and SDKs.

## Real building and user validation
- [x] Add a one-floor Bibliotheca Alexandrina E-level schematic pilot with 20 source-labelled destinations (not field-verified).
- [ ] **Venue operator / field team:** obtain written permission and survey the actual building before treating the schematic as operational.
- [ ] Verify every room, corridor, doorway, lift, ramp, stair, access restriction and inter-floor link in the map editor. The current BA pilot is E level only and has no inter-floor connections.
- [ ] Test every key origin/destination route on-site and compare route distances and turn instructions against physical reality.
- [ ] Conduct usability tests with visitors and people with different accessibility needs; document consent, tasks, findings and fixes.
- [ ] Do not label the demo building as a real campus or publish a venue as verified until these checks pass.

## Quality and operations
- [x] Existing backend tests remain in CI.
- [x] Source-level frontend/keyboard/accessibility contract tests added to CI.
- [x] Server 5xx structured log alerts can be sent to an optional webhook.
- [x] Local rolling SQLite backups; scheduled GitHub Actions workflow can send snapshots to S3.
- [ ] **Operator:** configure GitHub OIDC/AWS secrets, S3 lifecycle retention and test restoration.
- [ ] **Operator:** configure the error webhook and hosting-provider alerts.
- [x] Add Playwright browser end-to-end tests for desktop/mobile viewport, map keyboard controls, legal pages, export and deletion; first hosted CI run is still required.
- [x] Configure Android-installable PWA manifest, 192/512 icons, standalone display and service worker; HTTPS deployment and real-device installation test remain required.
- [ ] Run on real Android devices and complete manual screen-reader, contrast, touch and editor accessibility review.

## Public announcement / LinkedIn

- [ ] Use language such as “prototype ready for a controlled pilot” until live hosting, real-building mapping and user testing are complete.
- [ ] Replace demo screenshots/footage if they imply a surveyed or operational venue.
- [ ] Add the final public demo URL and GitHub repository URL only after they are live and tested.
