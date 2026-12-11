# Contributing

- Node.js 22.13+ and nothing else: `node --test tests/*.test.js` must stay green (CI runs it).
- Keep the project dependency-free unless there is a strong reason.
- Server changes need tests (`tests/*.test.js`); user-facing text goes through the `T` dictionaries (Arabic **and** English) in `public/js/app.js`.
- Never commit databases, `.env` files, secrets or `secret.key` (see `.gitignore`).
- The demo building is generated: edit `tools/generate-demo-map.js`, run it, and commit the regenerated `public/data/*`.
