# Orbit v1.0.0

Orbit 1.0 is the first stable release. It is a complete local-first planner. You can capture tasks quickly, organise them into projects and checklists, see your days at a glance and keep your data safe without an account.

## What’s new since 0.2

- **Projects.** Every category becomes a project in the sidebar, with a count of open tasks. Opening one shows only its tasks, and new tasks you add there join it. Each project has its own link, such as `#tasks/Work`.
- **Subtasks.** Break a task into a checklist of up to 50 steps in the inline editor. Rows show progress such as `2/5`.
- **Tasks grouped by day.** The Tasks page lists Overdue, Today, Tomorrow, each later date and No date as separate groups, with counts.
- **Quick reschedule.** The ⋯ menu on each task moves it to today, tomorrow or next week, clears its date or deletes it. Ctrl/⌘ Z or the Undo button reverses it.
- **Backup reminders.** Settings shows when you last exported. Home suggests a backup once you have five or more records and no export in the past week. Backup files are named with the date.
- **Keyboard shortcuts.** Press `?` to see them all. `Q` adds a task, `/` searches, and `G` then `H`, `T`, `G`, `C` or `S` switches pages.

## Everything in 1.0

- **Capture:** inline add and edit, and quick add that reads dates, `p1` to `p3`, `#project` and `every …` from the task name.
- **Organise:** projects, subtasks, priorities, notes, recurring tasks, measurable goals and a calendar with month, week and day views.
- **Daily view:** Home shows today’s tasks, upcoming events, active goals and your completion rate.
- **Safety:** undo, stale-tab protection, validated JSON export and import, and backup reminders.
- **Look:** neutral dark, light and system themes, responsive layouts and full keyboard access. Automated accessibility checks run on every page.

## Getting started

**Linux desktop** · Download **orbit-1.0.0-linux-x64.tar.gz** and **SHA256SUMS**. Verify the archive in your download directory with `sha256sum --ignore-missing -c SHA256SUMS`. Extract it and run `./Orbit/orbit-desktop`. Run `./Orbit/install.sh` to add the launcher. See [desktop installation](https://github.com/arthur-devv/orbit/blob/v1.0.0/docs/desktop.md).

**Self-hosted web app** · Download **orbit-1.0.0-web.zip** and verify it with the same checksum command. Serve the extracted files at your site root. Both downloads include the MIT licence and dependency notices.

## Upgrading

Your records carry over. Export a backup from Settings first.

- **Installed desktop app.** Close Orbit, move the installation files listed in [desktop updates](https://github.com/arthur-devv/orbit/blob/v1.0.0/docs/desktop.md#updates-and-removal) aside, then run the new `install.sh`. Your profile in `~/.config/OrbitDesktop` is kept.
- **Web app.** Replace the served files. Data stays in the browser for the same address.

## Compatibility

- Backups still use schema version 1. Version 1.0 adds an optional last-backup date and task subtasks. Orbit 1.0 imports backups from 0.1 and 0.2. Earlier versions cannot import a 1.0 backup that uses the new fields.
- Quick add only applies to new tasks and understands English words.
- The desktop package targets Linux x86-64. There is no remote copy or device sync. See the [roadmap](https://github.com/arthur-devv/orbit/blob/v1.0.0/ROADMAP.md) for what may come next.
