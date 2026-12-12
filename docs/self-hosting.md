# Installation and self-hosting

## Prebuilt download

Download the web ZIP and SHA256SUMS from [GitHub Releases](https://github.com/arthur-devv/orbit/releases/tag/v0.1.0). Verify with `sha256sum --ignore-missing -c SHA256SUMS`, then extract the ZIP into an empty directory. This directory is equivalent to `dist/` below. Serve it using HTTP on localhost or HTTPS on a dedicated host. Opening the HTML file directly is unsupported.

## Build

Use a clean checkout or extracted source archive with Node.js 24+ and npm.

```sh
npm ci
npm test
npm run build
npm run preview
```

Open the URL printed by the preview command. Create a task and refresh the page to check persistence. Preview is for local testing. Stop it with Ctrl+C.

## Serve the static files

Copy everything inside `dist/`, including `assets/`, `LICENSE.txt` and `THIRD-PARTY.txt`, into a dedicated web root. Do not serve the source directory. No Node process or environment variables are needed on the server. Orbit uses hash routes and expects to be served from the site root.

Example Caddy configuration for a host with DNS pointing to the server and ports 80 and 443 available. Replace the example domain and directory.

```caddyfile
planner.example.org {
    root * /srv/orbit
    encode zstd gzip
    header {
        X-Content-Type-Options nosniff
        Referrer-Policy no-referrer
        Content-Security-Policy "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
    }
    file_server
}
```

Use HTTPS and keep the site separate from other apps and untrusted scripts. Anyone who can change the served JavaScript can read that origin’s data. Orbit provides no server authentication or application lock. People sharing the same browser profile can see the same records. Use separate OS or browser profiles on shared computers.

## Upgrade or move

1. Export a JSON backup from every profile in use. Keep the previous build.
2. Build the new version and replace the web root as a unit. Keep the same origin and refresh open tabs.
3. Verify your existing items. For a new origin or device, import the backup using Settings. Confirm the replacement only after checking the record count.
4. If something fails, preserve the backup. Restore the previous static build on the original origin. Import only a compatible backup. This version reads schema version 1.

The host has no copy of your records to recover. If Orbit looks empty, first check the exact URL and browser profile. If storage fails, check site permissions and available space before changing anything. Avoid clearing storage unless you have a working backup.
