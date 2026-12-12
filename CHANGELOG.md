# Changelog

## Unreleased — Bibliotheca Alexandrina E-level map redraw

- Replaced the generic schematic grid for the Bibliotheca Alexandrina pilot with a dedicated vector redraw based on the Library's official E-level visitor guide (2021 update).
- Reworked node coordinates and aisle links to align with the drawn collection and service layout; kept the map clearly marked as unverified and not to scale.
- Added direct access to the official source plan from the pilot UI and cached the SVG in the PWA shell.
- Updated the import instructions and added validation for the dedicated map asset and route graph.


## Unreleased — Public PWA install and no-card demo hosting

- Made the Install Darb button visible on the public website before the browser's native install prompt is available.
- Added platform-specific fallback instructions for Android Chrome, Windows/Linux Chrome or Edge, macOS Safari, and iPhone/iPad Safari.
- Added desktop and mobile browser-test assertions for the visible install action.
- Bumped the service-worker cache version so deployed browsers refresh the updated app shell.
- Set Docker deployments to read-only `DEMO_MODE=1` by default for safer public demo hosting.
- Added a no-card blitz.cloud deployment guide with explicit sleep, persistence and backup limitations.
