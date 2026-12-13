# Changelog

## 1.0.0 — 2026-12-13

- Projects. Categories appear in the sidebar with open-task counts. Each opens a filtered task list at its own address (`#tasks/<project>`), and new tasks added there join it.
- Subtasks. Tasks hold a checklist of up to 50 steps. Rows show progress.
- The Tasks page groups open tasks by day: Overdue, Today, Tomorrow, each later date, then No date.
- A row menu moves a task to today, tomorrow or next week, clears its date or deletes it. Every action can be undone.
- Backup reminders. Settings shows the last export date. Home suggests a backup when there are five or more records and no export for a week. Backup files include the date in their name.
- A keyboard shortcuts dialog (`?`), `/` to search and `G` then a letter to switch pages.
- Fixed: clicking Add task with a half-typed subtask no longer misses the button.
- Backups gain optional `backedUp` and task `steps` fields. Backups from 0.1 and 0.2 still import. Earlier versions cannot read 1.0 backups that use them.

## 0.2.0 — 2026-12-13

- Tasks are created and edited inline in the list instead of in a dialog. The composer stays open after adding so you can enter several tasks in a row. Escape closes it.
- Quick add reads dates (today, tomorrow, weekdays, next week, in 3 days, Jun 20), priorities (p1–p3), #categories and repeats (every day, every weekday, weekly, monthly, yearly) from the task name.
- Recurring tasks. Completing one schedules its next occurrence.
- Undo after completing, rescheduling or deleting, from the toast or with Ctrl/⌘ Z.
- Press Q anywhere to add a task. The sidebar counts tasks due today or overdue.
- Neutral dark and light themes. Purple is reserved for the logo. Task and goal lists sit directly on the page.
- The Dashboard page is now called Home.
- Backups gain an optional task `repeat` field. 0.1.0 backups still import, but 0.1.0 cannot read backups that contain it.

## 0.1.0 — 2026-12-12

First release of Orbit Desktop for Linux x86-64 and the self-hosted web app.

- Offline desktop window, isolated data profile and optional user-level launcher.

- Personal dashboard with a daily completion overview and quick creation.
- Filterable tasks, measurable SMART goals and a calendar with three views.
- Global search, mobile navigation, appearance and calendar preferences.
- Browser-local persistence with stale-write protection and versioned JSON backups.
- Static production build, third-party notices, automated tests and GitHub Actions checks.
