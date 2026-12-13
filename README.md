<img src="assets/icon.svg" width="56" alt="">

# Orbit

Orbit is a personal planner that brings tasks, measurable goals and a calendar into one workspace. Run it as a standalone Linux desktop app or self-host the web version. Start with what’s due today, see the next event and update your longer-term goals as you go.

[![Checks](https://github.com/arthur-devv/orbit/actions/workflows/checks.yml/badge.svg)](https://github.com/arthur-devv/orbit/actions/workflows/checks.yml)
[**Download for Linux x86-64**](https://github.com/arthur-devv/orbit/releases/download/v1.0.0/orbit-1.0.0-linux-x64.tar.gz) · [All downloads](https://github.com/arthur-devv/orbit/releases/tag/v1.0.0) · [Self-host](docs/self-hosting.md) · [MIT licence](LICENSE)

![Orbit home page showing today's tasks, events, active goals and completion rate](docs/dashboard.png)

## Orbit Desktop

Download the Linux archive and SHA256SUMS from the [release](https://github.com/arthur-devv/orbit/releases/tag/v1.0.0). Verify the checksum and extract it in a fresh directory.

```sh
sha256sum --ignore-missing -c SHA256SUMS
tar -xzf orbit-1.0.0-linux-x64.tar.gz
./Orbit/orbit-desktop
```

Orbit opens in its own window and works offline. Run `./Orbit/install.sh` to add **Orbit Desktop** to your application menu. See [desktop installation and updates](docs/desktop.md).

## Self-host the web app

Download [orbit-1.0.0-web.zip](https://github.com/arthur-devv/orbit/releases/download/v1.0.0/orbit-1.0.0-web.zip), extract it and serve the extracted directory with a static web server. To try it with Python 3, run the following in that directory and open [localhost:8080](http://localhost:8080).

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

### Build from source

Use Node.js 24 or newer and npm. From a checkout or extracted source archive, run

```sh
npm ci
npm run dev
```

Open the local address printed by Vite, usually [localhost:5173](http://localhost:5173). Choose **Settings** to add a display name. The first launch is empty. Screenshots use fictional data.

For a production build and local check, run

```sh
npm run build
npm run preview
```

Serve the contents of `dist/` at the root of a dedicated site. The browser handles storage. The host needs only a static file server. See [installation and self-hosting](docs/self-hosting.md) for an example and upgrade steps.

## What you can do

- **Home** shows today’s tasks, upcoming events, active goals and the share of tasks due today that are complete. Quick actions open each editor.
- **Tasks** are added and edited inline in the list and grouped by day: Overdue, Today, Tomorrow, each later date, then No date. They support optional due dates, priorities, notes, search and sorting. All, Today, Upcoming and Overdue show open tasks. Completed lets you reopen them. The sidebar shows how many tasks are due today or overdue.
- **Projects** appear in the sidebar for every category, with a count of open tasks. Open one to see only its tasks. New tasks added there join that project. Each project has its own link, such as `#tasks/Work`.
- **Subtasks** break a task into a checklist of up to 50 steps. Rows show progress such as `2/5`.
- **Quick actions** on each task row move it to today, tomorrow or next week, clear its date or delete it.
- **Quick add** understands dates, priorities, categories and repeats typed into the task name. `Call mum friday p1 #Family every week` creates a high-priority Family task due Friday that repeats weekly. Detected words are highlighted before you save.
- **Recurring tasks** repeat daily, on weekdays, weekly, monthly or yearly. Completing one moves it to its next due date.
- **Goals** combines targets, units, deadlines and current progress. Expand SMART guidance to record your plan and motivation. A goal moves to Completed when you reach its target.
- **Calendar** combines dated tasks and single-day events. Choose a date for its agenda, or switch between month, week and day. Events use local wall time.
- **Settings** controls the dark, light or system appearance, week start, time format, display name and JSON backups. It shows when you last exported. Home reminds you after a week without a backup.

Press **?** for all keyboard shortcuts. **Q** adds a task, **/** or **Ctrl/⌘ K** searches, **G** then **H**, **T**, **G**, **C** or **S** switches pages, and **Ctrl/⌘ Z** undoes completing, moving or deleting a task. **Tab** moves between controls and **Escape** closes an editor, menu or dialog. Select a title to edit it.

![Calendar month with dated tasks and events](docs/calendar.png)

<img src="docs/mobile.png" alt="Mobile home page with bottom navigation" width="300">

## Where your data lives

Orbit Desktop stores your workspace locally in its own app profile. The web version uses IndexedDB in the current browser profile, scoped to the site's protocol, hostname and port. No account, tracking, remote database or paid service is required. Devices, profiles and even different localhost ports have separate workspaces. Clearing site data, private browsing or browser eviction can remove records.

Use **Settings → Export JSON** regularly. Backups contain plain text. Keep them private. **Import JSON** validates a backup and asks before replacing the entire workspace. It does not merge records. A stale tab will ask you to reload if another tab saved first.

## Technology

| Layer | Choice |
| --- | --- |
| Linux desktop | Electron, sandboxed renderer and a local asset protocol |
| Interface | React, TypeScript, original SVG artwork and CSS |
| Storage and validation | IndexedDB through idb, Zod schemas |
| Production | Vite static build |
| Checks | Node test runner, Playwright, axe-core and GitHub Actions |

## Roadmap

Future candidates include habit tracking, richer notes and project management, longer-term insights and optional sync. See the [roadmap](ROADMAP.md) for the full list. Orbit will remain usable independently.

## Community

Contributions are welcome, and you don’t need to know the codebase to start. Browse issues labelled [good first issue](https://github.com/arthur-devv/orbit/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22) for small, well-scoped tasks, or [help wanted](https://github.com/arthur-devv/orbit/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22help%20wanted%22) for larger ones. The [contributing guide](CONTRIBUTING.md) explains setup, tests and pull requests.

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Roadmap](ROADMAP.md) · [Changelog](CHANGELOG.md) · [Release notes](docs/release-1.0.0.md)

Orbit is released under the [MIT licence](LICENSE). Both downloads include the project licence and third-party notices.
