# Orbit v0.1.0

The first Orbit release brings tasks, goals and a calendar together on a personal dashboard. Start the day with a short list of what’s due, check upcoming commitments and record progress toward a goal.

## Getting started

**Linux desktop** · Download **orbit-0.1.0-linux-x64.tar.gz** and **SHA256SUMS**. Verify the archive in your download directory with `sha256sum --ignore-missing -c SHA256SUMS`. Extract it and run `./Orbit/orbit-desktop`. Run `./Orbit/install.sh` to add the launcher. See [desktop installation](https://github.com/arthur-devv/orbit/blob/v0.1.0/docs/desktop.md).

**Self-hosted web app** · Download **orbit-0.1.0-web.zip** and verify it with the same checksum command. Serve the extracted files at your site root. Both downloads include the MIT licence and dependency notices.

To build the web app from source, start with Node.js 24 or later and npm. Run `npm ci`, then `npm run build`. Serve the contents of `dist/` at the root of a dedicated HTTPS site. See [self-hosting](https://github.com/arthur-devv/orbit/blob/v0.1.0/docs/self-hosting.md) for a working configuration.

Open Settings to choose a name, appearance, week start and clock format. Press Ctrl/⌘ K to search. Export JSON before changing browser profiles or moving to a new host.

## Compatibility and scope

- The standalone package targets Linux x86-64. Desktop and browser profiles are separate. Transfer records through Settings using JSON backups.
- For the web app use a current browser with IndexedDB and JavaScript enabled. There is no remote copy or device sync.
- Backup schema version 1 supports complete replacement after confirmation. Legacy data formats are unsupported.
- Events occupy one local date. Overnight, recurring and external events are outside this version.
- Progress is entered manually. The dashboard summarises completion of tasks due today.
- The app is in English. Mobile support uses responsive web layouts.
