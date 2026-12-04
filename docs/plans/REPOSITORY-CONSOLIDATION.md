# Repository consolidation plan

> Status: complete / locally verified / not deployed
> Audited: 2026-09-01

This track makes the current Astro archive easier to maintain without changing public content, visual composition, routes, or Reader behavior. It treats code reduction as useful only when ownership becomes clearer and verified output remains identical.

## Baseline and primary risk

The branch head is `5226232` (`feat: make PicList imagebed operational`), while the working tree also contains the completed Archive Core, Reader, Photography, image-bed migration, font, theme-surface, and content-model work described in the implementation log. The first action is therefore not deletion: it is a production build, audit bundle, diff review, and a named Git milestone so later cleanup is independently reversible.

The preserved Hugo implementation under ignored `backup/` and the `codex/astro-migration-checkpoint` branch remain historical evidence. Cleanup must not erase both recovery paths at once.

## Audit findings

### Documentation

- `README.md` still described removed Starlight and a nonexistent `note-reader.css`, and treated the local background JPEG as the runtime cover.
- `CONTENT-OPERATIONS.md` still prescribed the removed `covers/`, `notes/`, and `photos/` image-bed layout.
- `INFORMATION-ARCHITECTURE.md` still described About/Now/Timeline semantics superseded by Decision D-014.
- `IMPLEMENTATION-LOG.md` is valuable chronological evidence but is becoming too large for a quick operational read; completed years or milestones should later move to `docs/history/` without rewriting entries.

### Repository weight

- Tracked but currently unreferenced runtime sources total about 11.3 MB: `src/assets/background.jpg`, Dianchi 4K/mobile local covers, and Pelagic candidate covers.
- Untracked design-review samples under `docs/design-reviews/` total about 11.5 MB. Only `photography-gateway-gathered.webp` is imported by the website; the remaining samples are review evidence, not runtime assets.
- `backup/` is about 64 MB but is ignored and intentionally local. It should be archived outside the workspace only after confirming the Git checkpoint contains everything still needed.
- Project-pinned `skills/` are small and operationally meaningful; they are not generated cache files.

### Code and styles

- `src/styles/home.css` contains 1,851-character lines and must be formatted into readable sections before behavioral refactoring.
- Homepage, Reader, Photography, profile, and theme styles already have distinct files; cleanup should reinforce these boundaries instead of merging them into a global stylesheet.
- The Hugo compatibility plugins and historical alias route remain active compatibility infrastructure, not dead legacy code.
- The Pelagic entry in `themeReferences` is metadata only and does not publish a second theme; it must remain non-runtime until separately designed.

### Scripts and verification

The flat `scripts/` directory mixes four lifecycles:

- `audit/`: built-site, rendered-Notes, and image-reference validation;
- `assets/`: Photography and theme derivative preparation;
- `imagebed/`: migration manifest, URL export, remote manager, and PicList repair/configuration;
- `migrations/` or `archive/`: Hugo import and one-time package-lock pruning.

Package scripts expose only part of the verification surface. CI builds the site but does not yet run the site and Notes audits. One-time migration utilities should not look like routine authoring commands after their work is complete.

### Ignore and local state

`.uv-cache/`, test reports, coverage, general logs, Windows metadata, and a future local `artifacts/` directory were not ignored. Generated visual studies should go to `artifacts/` or external storage rather than being mixed with durable design documentation.

## Execution sequence

1. **Milestone:** completed in local commit `6ef7ec4` after production build, route audit, Notes audit, and image-reference audit.
2. **Runtime inventory:** completed for components, styles, routes, scripts, and large binaries. Active Hugo compatibility and historical aliases were retained.
3. **Asset boundary:** completed. The imported gathered-scene gateway remains tracked; remote-backed local cover copies, Pelagic candidates, and generated studies live under ignored `artifacts/`.
4. **Script topology:** completed. Scripts are grouped into `audit/`, `assets/`, `imagebed/`, and `migrations/`; the migration manifest remains an immutable record.
5. **Source hygiene:** line endings and editor behavior are normalized through `.gitattributes` and `.editorconfig`. Broad CSS reformatting is deferred until a formatter is deliberately pinned, so this structural pass does not introduce hand-written visual diffs.
6. **Documentation lifecycle:** completed for current scale through `docs/README.md`. Closed plans remain visible evidence; history directories will be introduced only when the next growth threshold warrants link migration.
7. **Verification contract:** completed in package scripts and CI through `npm run verify`; local verification uses the equivalent direct Node commands while npm is unavailable on the current PowerShell PATH.

## Explicit non-goals

- No homepage, Reader, Photography, About, theme, or copy redesign in this track.
- No removal of historical redirects or Hugo compatibility until every public legacy route and shortcode is proven unnecessary.
- No deletion of private masters, ignored backups, candidate covers, or design studies merely because they are large.
- No second-theme implementation.

## Exit criteria

- A clean, reviewable working tree exists at a named milestone.
- Every remaining top-level directory has a documented purpose.
- Runtime and review assets are separated; no unreferenced large binary remains tracked without a written reason.
- Routine scripts are discoverable by lifecycle and one aggregate verification command passes locally and in CI.
- Living documents describe the implementation that actually exists, while completed history remains accessible without dominating daily context.

## Verification record

- Archive Core checkpoint: `6ef7ec4`.
- Production output: 51 static pages.
- Built-site audit: canonical URLs, internal routes, and historical aliases passed.
- Notes audit: math delimiters, KaTeX output, and legacy shortcodes passed.
- Image audit: 32 unique canonical image-bed assets in built output.
- Script syntax and credential-free manifest export passed after lifecycle relocation.
- Playwright CLI was not added during this maintenance track because `npm/npx` is not available on the current PowerShell PATH. No visual CSS or page composition changed after the already validated Archive Core checkpoint.
