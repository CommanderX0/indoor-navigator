# Install Darb on Android, desktop, and iPhone

Darb is already a Progressive Web App (PWA). A native Android rewrite is not required for the first public pilot. The browser version and installed PWA use the same code and server.

## Android (recommended: Chrome)

1. Deploy Darb to a public HTTPS URL. PWA installation and service workers require HTTPS (localhost is the development exception).
2. Open the public HTTPS URL in Chrome on Android.
3. Tap the always-visible **📲 ثبّت التطبيق / Install app** button in the Darb header. If Chrome provides its native install prompt, confirm it. Otherwise, Darb displays the manual steps: Chrome's ⋮ menu → **Install app** / **Add to Home screen**. Wording varies by Chrome version and device.
4. Confirm installation. Darb appears as an app icon and opens in a standalone window.
5. Open Darb once while online so the app shell and selected building map can be cached. Offline routing is limited to data already loaded and cached.

## Desktop

Open the same HTTPS URL in Chrome or Edge and tap the always-visible **Install app** button. If a native prompt is unavailable, follow the on-screen steps or use the browser menu → **Install Darb**.

## iPhone / iPad

Open the URL in Safari → Share → Add to Home Screen.

## APK / Google Play

A PWA is installable on Android without an APK. A store-distributed Android package can be created later with Trusted Web Activity (Bubblewrap) or Capacitor, after a stable HTTPS domain, domain ownership verification, privacy policy, deletion URL, app screenshots and store declarations are ready.

## Important pilot limitation

The bundled Bibliotheca Alexandrina E-level map is schematic, derived from the public directory, and has not been surveyed. Do not use it as operational directions or an accessibility guarantee. Field verification and permission from the Library are required before real-world use.
