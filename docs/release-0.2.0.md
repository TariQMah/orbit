# Orbit v0.2.0

Orbit 0.2.0 makes capturing tasks faster and gives the app a calmer look. Tasks are now added and edited right in the list. Quick add reads dates, priorities, categories and repeats from what you type. Recurring tasks move to their next date when you complete them.

## What’s new

- **Inline tasks.** Add task opens an editor in the list, not a dialog. It stays open after each task so you can type several in a row. Select a task to edit it in place.
- **Quick add.** Type `Call mum friday p1 #Family every week` and Orbit fills in the due date, priority, category and repeat. Detected words are highlighted before you save. It understands today, tomorrow, weekday names, next week, “in 3 days”, dates such as Jun 20, p1 to p3, #category and every day, weekday, week, month or year.
- **Recurring tasks.** Tasks can repeat daily, on weekdays, weekly, monthly or yearly. Completing one schedules the next occurrence after today.
- **Undo.** Completing, rescheduling or deleting shows an Undo button in the toast. Ctrl/⌘ Z also works.
- **Keyboard and counts.** Press Q anywhere to add a task. The sidebar shows how many tasks are due today or overdue.
- **New look.** Neutral dark and light themes replace the purple palette. Purple remains in the logo. Choose Dark, Light or System in Settings. The Dashboard is now called Home.

## Getting started

**Linux desktop** · Download **orbit-0.2.0-linux-x64.tar.gz** and **SHA256SUMS**. Verify the archive in your download directory with `sha256sum --ignore-missing -c SHA256SUMS`. Extract it and run `./Orbit/orbit-desktop`. Run `./Orbit/install.sh` to add the launcher. See [desktop installation](https://github.com/arthur-devv/orbit/blob/v0.2.0/docs/desktop.md).

**Self-hosted web app** · Download **orbit-0.2.0-web.zip** and verify it with the same checksum command. Serve the extracted files at your site root. Both downloads include the MIT licence and dependency notices.

## Upgrading

Your records carry over. Export a backup from Settings first.

- **Installed desktop app.** Close Orbit, move the installation files listed in [desktop updates](https://github.com/arthur-devv/orbit/blob/v0.2.0/docs/desktop.md#updates-and-removal) aside, then run the new `install.sh`. Your profile in `~/.config/OrbitDesktop` is kept.
- **Web app.** Replace the served files. Data stays in the browser for the same address.

## Compatibility

- Backups still use schema version 1, with an optional `repeat` field on tasks. Orbit 0.2.0 imports 0.1.0 backups. Orbit 0.1.0 cannot import a backup that contains repeating tasks.
- Quick add only applies to new tasks, so renaming a task never changes its date. Its words are English.
- The desktop package targets Linux x86-64. There is no remote copy or device sync.
