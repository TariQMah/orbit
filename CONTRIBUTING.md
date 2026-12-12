# Contributing to Orbit

Contributions are welcome under the [MIT licence](LICENSE). Please only submit work you have the right to share. Never include personal backups, credentials or real user data.

## Local checks

Use Node.js 24+ and run from the project root.

```sh
npm ci
npm run dev
# In another terminal
npm test
npm run build
npx playwright install chromium firefox
npm run e2e
npm audit
npm run licenses
```

On a minimal Linux CI host, Playwright may also need system libraries. The checks workflow uses `npx playwright install --with-deps chromium firefox`. Browser tests serve the built files on loopback, use disposable profiles and close the server. Set `SCREENSHOTS=1` when running the browser suite to refresh the README images with fictional records.

For desktop changes, follow the [Linux build instructions](docs/desktop.md) and run the packaged desktop suite. Keep main-process privileges out of the renderer. Check the upstream Electron digest and bundled licence notices on runtime upgrades.

## Design and changes

- Keep data validation and date logic in `src/model.ts`. Update tests and provide migration coverage before changing the backup format. The current store writes one versioned snapshot in an IndexedDB transaction.
- Keep routing and save coordination in `src/main.tsx`, editors in `src/forms.tsx`, pages in `src/views.tsx`, and visual primitives in `src/art.tsx` and `src/style.css`.
- Run `npm run format` before submitting. Explain the user-facing change, include regression coverage and describe keyboard and narrow-screen checks. Use synthetic examples for screenshots.
- Discuss new dependencies and review their licences. The build checks lockfile metadata and copies the installed runtime licence texts into the output.
- Report security problems privately using [the security policy](SECURITY.md).
