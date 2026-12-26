# Scripts

The scripts are grouped by lifecycle so routine validation is not mixed with one-time migration or remote image-bed maintenance.

## `audit/`

- `audit-archive-browser.mjs` runs a Chromium smoke test against local `dist/` after building. It covers mobile chapter jumps, search, gallery history and links, narrow screens and enlarged fonts. It intercepts outbound requests and clipboard writes.

- `audit-built-site.mjs` checks canonical URLs, historical aliases, and internal routes after a production build.
- `audit-rendered-notes.mjs` checks formula delimiters, KaTeX output, and legacy Hugo syntax.
- `audit-imagebed-references.mjs` inventories canonical public image-bed references in `dist/`. After a build, `npm run audit:cloud` also checks each path against the referenced public Git tree. This read-only network check is separate from CI.
- `audit-source-architecture.mjs` protects dependency direction between layouts, themes, pages, and content access modules.
- `audit-studio-isolation.mjs` fails if a normal production build contains the Studio route, draft paths, or workstation UI identity.

Run all routine checks with `npm run verify`. Each audit can also be run through its named npm command.

## `assets/`

- `prepare-note-covers.mjs` builds same-origin WebP previews for published Notes. Use `npm run assets:covers -- --refresh` to refetch sources after in-place corrections.

- `prepare-photography-assets.mjs` creates metadata-stripped Photography preview/display derivatives.
- `prepare-theme-cover.mjs` prepares responsive theme-cover derivatives.

Generated batches belong outside the tracked source tree or under ignored `artifacts/` until reviewed. Publishing still follows `docs/ASSET-STRATEGY.md` and requires an approved target batch.

## `imagebed/`

- `imagebed-migration-manifest.json` is the immutable record of the completed canonical migration.
- `manage-imagebed.mjs` audits or performs explicitly authorized migration/cleanup operations.
- `export-imagebed-urls.mjs` exports credential-free canonical URL mappings.
- `repair-piclist-manager.mjs` repairs non-secret PicList manager metadata after making a local backup.
- `configure-studio-piclist.mjs` inspects or creates the three category-based PicList presets from an existing reviewed Suxilan GitHub preset. It backs up `data.json`, never prints or tests credentials, and does not upload remote objects.

These scripts must never print or accept a PicList/GitHub token as a command argument. Remote writes and deletions require a separately approved exact batch.

## `migrations/`

- `migrate-hugo-notes.mjs` is the historical Hugo-to-Astro importer.
- `prune-package-lock.mjs` is a one-time lockfile cleanup utility retained for provenance.

Migration scripts are not routine authoring commands and are intentionally absent from `package.json`.

## Studio launcher

- `run-studio.ps1` starts the local Notes workstation on Windows when `npm` is not available on `PATH`; it locates the bundled Codex Node runtime and still executes the repository-owned cross-platform orchestrator.
- On a normal Node installation, use `npm run studio`. Both launch paths bind Studio services to `127.0.0.1` only.
