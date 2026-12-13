# Contributing to Orbit

Thanks for your interest in Orbit! Bug reports, fixes, accessibility improvements, tests and documentation are all welcome. You don’t need to be an expert in the codebase to help.

Contributions are accepted under the [MIT licence](LICENSE). Only submit work you have the right to share. Never include personal backups, credentials or real user data in issues, pull requests, tests or screenshots.

## Finding something to work on

- **New to Orbit?** Start with issues labelled [`good first issue`](https://github.com/arthur-devv/orbit/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22). They are small, self-contained and list the files involved and the acceptance criteria.
- **Ready for more?** Issues labelled [`help wanted`](https://github.com/arthur-devv/orbit/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22help%20wanted%22) are larger or need a design decision. Read the whole issue, including any approach that needs agreeing first.
- Other useful labels are [`accessibility`](https://github.com/arthur-devv/orbit/labels/accessibility), [`testing`](https://github.com/arthur-devv/orbit/labels/testing) and [`documentation`](https://github.com/arthur-devv/orbit/labels/documentation).

Before you start, comment on the issue to say you’re working on it, so two people don’t do the same work. If a claimed issue looks inactive, ask on the issue whether it is still in progress. Questions are welcome on any issue.

For a new feature or a larger change, open a [feature request](https://github.com/arthur-devv/orbit/issues/new/choose) and agree on the approach before writing code. This matters most for changes to the backup format, new dependencies, and anything that would send data off the device.

## Set up your environment

You need:

- Node.js 24 or newer, and npm
- Git
- Linux, macOS or Windows for the web app. Building Orbit Desktop needs x86-64 Linux (see [Orbit Desktop](#orbit-desktop)).

Fork the repository on GitHub, then clone your fork and install the locked dependencies:

```sh
git clone https://github.com/<your-username>/orbit.git
cd orbit
npm ci
```

To run the browser tests, install Playwright’s browsers once:

```sh
npx playwright install chromium firefox
```

On a minimal Linux system, Playwright may also need system libraries. Use `npx playwright install --with-deps chromium firefox`, as the CI workflow does.

## Develop

Start the development server:

```sh
npm run dev
```

Open the address Vite prints, usually [localhost:5173](http://localhost:5173). Your development workspace lives in that browser profile’s IndexedDB, separate from any other Orbit you use. Changes reload automatically.

### Where things live

| Path                           | What it contains                                                   |
| ------------------------------ | ------------------------------------------------------------------ |
| `src/model.ts`                 | Data schema and validation, date logic, quick-add parsing, storage |
| `src/main.tsx`                 | App shell, routing, keyboard shortcuts, saving and undo            |
| `src/views.tsx`                | Pages: Home, Tasks, Goals and Calendar                             |
| `src/forms.tsx`                | Editors, dialogs and Settings                                      |
| `src/links.ts`                 | Address (hash route) helpers                                       |
| `src/art.tsx`, `src/style.css` | Icons, artwork and styles                                          |
| `tests/model.test.mjs`         | Unit tests for `src/model.ts`                                      |
| `tests/browser.mjs`            | Browser tests with Playwright and axe-core accessibility scans     |
| `desktop/`                     | Orbit Desktop (Electron) launcher, build and install scripts       |
| `docs/`                        | Self-hosting and desktop guides, release notes and screenshots     |

### Design guidelines

- Keep data validation and date logic in `src/model.ts`, as pure functions where possible, so they can be unit tested.
- Keep routing and save coordination in `src/main.tsx`, editors in `src/forms.tsx`, pages in `src/views.tsx`, and visual primitives in `src/art.tsx` and `src/style.css`.
- Everything must work with the keyboard alone, with a screen reader and at phone width. Use native elements and accessible names that include the visible text.
- Orbit is local-first. Don’t add network requests, analytics or external services.
- **Backup format.** The store writes one versioned snapshot in an IndexedDB transaction, and the same shape is used for JSON backups. Before changing it, agree on the approach in an issue. New fields need defaults so older backups still import, and tests must cover the migration. Note the change in `CHANGELOG.md`.
- **Dependencies.** Discuss new dependencies in an issue first and review their licences. The build checks lockfile metadata and copies the installed runtime licence texts into the output.

## Test your change

Run these from the project root before opening a pull request:

| Command            | What it checks                                                                                                              |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| `npm test`         | Unit tests for the data model, dates and quick add                                                                          |
| `npm run build`    | Type checking, the production build and the bundled licence notices                                                         |
| `npm run e2e`      | Browser tests in Chromium and Firefox, including responsive layouts and axe accessibility scans. Run `npm run build` first. |
| `npm run licenses` | Third-party licence metadata                                                                                                |
| `npm audit`        | Known vulnerabilities in dependencies                                                                                       |

Browser tests serve the built files on loopback, use disposable browser profiles and close the server afterwards. Set `SCREENSHOTS=1` when you run `npm run e2e` to refresh the README images with invented records.

Add tests with your change:

- Logic in `src/model.ts` gets unit tests in `tests/model.test.mjs`. Any new `tests/*.test.mjs` file is picked up by `npm test`.
- Interface changes get browser coverage in `tests/browser.mjs`.
- Bug fixes include a test that fails without the fix.

Also check by hand: use the keyboard only, try a narrow window of about 390px, and try both the light and dark themes.

GitHub Actions runs all of these checks, and the desktop build, on every pull request.

### Orbit Desktop

For changes in `desktop/`, follow the [Linux build instructions](docs/desktop.md), then run:

```sh
npm run desktop
npm run test:desktop
```

The desktop build needs x86-64 Linux, Bash, curl, unzip, GNU coreutils, tar, gzip and `rsvg-convert`. The desktop test needs a graphical session. Keep main-process privileges out of the renderer. On runtime upgrades, check the upstream Electron digest and the bundled licence notices.

## Submit a pull request

1. Create a branch in your fork, for example `fix-quick-add-months`.
2. Keep the change focused on one issue. Small pull requests are easier to review.
3. Run `npm run format` so the code matches the project’s Prettier style.
4. Run the checks above.
5. Open a pull request and fill in the template. Explain the user-facing change, link the issue (`Closes #123`) and describe your keyboard and narrow-screen checks. Use only invented data in screenshots.

A maintainer will review your pull request and may suggest changes. That is a normal part of the process, not a rejection. Once the checks pass and the review is approved, the change is merged and credited to you in the history.

## Report bugs and suggest features

Use the [issue templates](https://github.com/arthur-devv/orbit/issues/new/choose). Search the [existing issues](https://github.com/arthur-devv/orbit/issues?q=is%3Aissue) first, and describe problems using invented examples.

Report security problems privately using [the security policy](SECURITY.md). Never open a public issue with reproduction details.
