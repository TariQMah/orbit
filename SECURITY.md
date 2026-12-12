# Security policy

The current v0.1.x release is the focus for security fixes. Older snapshots have no maintenance commitment.

## Report privately

Use [GitHub private vulnerability reporting](https://github.com/arthur-devv/orbit/security/advisories/new). If that channel is unavailable, contact a maintainer privately or request a private contact route without disclosing details. Do not open a public issue containing reproduction details. Include the affected version, browser, impact and a minimal example using invented records. Never attach real data, tokens or backups.

## Trust boundaries

Orbit stores records in the local application or browser profile without application-level encryption. Keep browser profiles separate, use a trusted HTTPS origin and restrict who can update its files. Exported JSON includes all notes and preferences. Protect it like the original data. Import only files you trust. A valid backup can replace the full workspace after confirmation.

Desktop releases bundle a pinned Electron runtime. Update by installing a new archive. The desktop window loads only bundled application files.

The project uses a locked dependency tree. CI runs an advisory check and a licence check. Review changes to the lockfile and investigate findings before shipping.
