# Orbit Desktop for Linux

The desktop archive includes Orbit, Electron 45.7.0 and its third-party notices. It runs in its own window from local files. It needs a graphical x86-64 Linux session with standard Chromium libraries including GTK, NSS and ALSA, and support for Chromium sandboxing. The packaged app needs neither npm nor a running server.

## Run or install

Download `orbit-0.2.0-linux-x64.tar.gz` and `SHA256SUMS` from the [official release](https://github.com/arthur-devv/orbit/releases/tag/v0.2.0). In an empty download directory run

```sh
sha256sum --ignore-missing -c SHA256SUMS
tar -xzf orbit-0.2.0-linux-x64.tar.gz
./Orbit/orbit-desktop
```

Check for an OK result for the Linux archive before extraction. Keep the whole extracted directory together. To install a launcher, close the running app and use

```sh
./Orbit/install.sh
```

Launch **Orbit Desktop** from the application menu. The installer copies files for the current user and refuses to replace existing paths. No administrator access is required. If sandboxing is unavailable, consult your distribution’s Chromium sandbox guidance. Do not run Orbit as root or disable sandboxing.

## Local records

The desktop app uses its own profile under `$XDG_CONFIG_HOME/OrbitDesktop` (normally `~/.config/OrbitDesktop`). Your browser and other profiles have separate records. To move a workspace, export JSON from one copy of Orbit, then import it in the other. Confirm replacement only after checking the record count. Store the plain-text backup privately.

## Updates and removal

Updates are manual. Before replacing the app, export a backup and close Orbit Desktop. For the installed version, move the following files and directory aside, then run the new installer. For the portable version, replace the extracted folder.

- `~/.local/opt/orbit-desktop/`
- `~/.local/bin/orbit-desktop`
- `~/.local/share/applications/io.github.arthur_devv.Orbit.desktop`
- `~/.local/share/icons/hicolor/256x256/apps/io.github.arthur_devv.Orbit.png`

If you set XDG_DATA_HOME, use it in place of `~/.local/share`. Removing these installation files leaves the separate profile intact.

## Build from source

On x86-64 Linux install Node.js 24+, npm, Bash, curl, unzip, GNU coreutils, tar, gzip and librsvg’s `rsvg-convert`. From the project root run

```sh
npm ci
npm run desktop
npm run test:desktop
```

The build downloads the official Electron Linux x64 ZIP, checks its pinned SHA-256 digest and produces the archive in `artifacts/`. The desktop test uses an isolated temporary profile, launches the packaged executable twice and verifies a backup round trip. It needs a graphical session. The web-only build does not download Electron.
