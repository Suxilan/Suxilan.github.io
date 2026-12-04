# Image-bed information architecture and safe migration

> Status: migration complete; canonical tree verified; legacy paths removed
> Last audited: 2026-09-01
> Remote repository: `Suxilan/Cloud-Image-alpha/imagebed`

This plan defines the durable image-bed layout and the migration procedure completed on 2026-09-01. Removed paths remain recoverable from Git history; no history rewriting was performed.

## Design rules

1. A photograph keeps the identity of its private master. Semantic labels such as `cover`, `mountain-city`, or `snow-ridge` describe a role or record; they are not the asset identity.
2. The original basename is retained as the public derivative's `source-id` unless it exposes private information or contains unsafe path characters. If it is unavailable, use a reviewed stable ID derived from the private catalogue—not an invented scene name.
3. One physical asset has one canonical role-owned path. A content record may reference the same canonical asset from several surfaces.
4. A theme cover and Photography membership are independent. When the same master needs different crops or sizes, both derivative sets retain the same `source-id` but live in their role-owned directories.
5. Full-resolution photographs, RAW files, and unrestricted EXIF never enter the public image bed.

## Target layout

```text
imagebed/
  identity/
    avatar/
    icons/
    social/
  themes/
    <theme-id>/
      v<asset-version>/
        <source-id>--hero--1280.webp
        <source-id>--hero--1920.webp
        <source-id>--hero--3840.webp
        <source-id>--hero-mobile--<width>.webp
        <source-id>--gateway--<width>.webp
  photography/
    <record-slug>/
      <source-id>--preview--1280.webp
      <source-id>--display--2400.webp
  content/
    notes/<slug>/
      cover/<source-name>
      figures/<source-name>
    papers/<slug>/
      cover/<source-name>
      figures/<source-name>
    shared/<topic>/figures/<source-name>
  operations/
    checks/
  legacy/
    quarantine/
```

`record-slug` and article `slug` provide human classification. `source-id` provides collision resistance and traceability. Roles and sizes use a double hyphen so the original stem remains visually recoverable.

Examples:

- `photography/lijiang-city/DSC_4821--preview--1280.webp`
- `themes/dianchi-dusk/v1/DSC_0178--hero--3840.webp`
- `content/papers/cricavpr/figures/20260204211105791.png`

## Current audit

The pre-migration public tree contained 41 blobs under four incompatible conventions:

- three timestamp-only PNGs at `imagebed/`;
- article covers, theme covers, and legacy background files mixed in `covers/`;
- all article figures flattened into `notes/`;
- Photography derivatives flattened into `photos/` and named only by semantic scene labels.

Confirmed byte-identical duplicates:

- `imagebed/20260304203058283.png` = `imagebed/covers/rope_20260304203351425.png`;
- each `imagebed/covers/cover-*.webp` object = its corresponding `dianchi-dusk-v1-cover-*.webp` object.

The 7.7 MB `imagebed/photos/background.jpg` is a legacy public JPEG and is no longer referenced by the site. Removing it from the current tree later will not remove it from Git history; history rewriting is a separate high-risk operation and is not part of this migration.

The machine-readable completed record is [`scripts/imagebed/imagebed-migration-manifest.json`](../../scripts/imagebed/imagebed-migration-manifest.json). Three supplied private-master basenames and two known 500px work IDs provide stable identities for the five photographs. The historical Dianchi source keeps its oldest recoverable public basename, `background`, because the camera-original basename is unavailable.

The reference audit found 32 remotely stored objects used by current source content and nine unreferenced objects. The unreferenced set is classified rather than blindly deleted: five exact duplicates, two legacy Dianchi JPG versions, one orphaned GPT-1 cover, and one currently unused CricaVPR MulConv Adapter figure.

## Two-phase migration

### Phase A — non-destructive copy

1. Freeze the audited source tree SHA list.
2. Copy each approved object to its new path without changing or deleting the source.
3. Verify source and target byte size and Git blob SHA.
4. Verify the GitHub Contents endpoint and public CDN URL independently.
5. Update website references in one reviewable patch.
6. Build and run internal-link, rendered-image, and historical-route audits.

### Phase B — separately approved cleanup

1. Re-audit the source paths and search all repository references.
2. Present the exact deletion batch, SHA, and recovery commit to the owner.
3. Delete only after explicit approval.
4. Verify the new paths again and record the Git commit that can recover every removed path.

No tool may combine Phase A and Phase B into one command.

## PicList manager and credential state

The upload configurations are healthy and explicitly target `suxilan-covers`, `suxilan-notes`, and `suxilan-photos`. The separate cloud-manager configuration originally had an empty `githubUsername`, explaining why uploads worked from `data.json` while cloud browsing failed from `manage.json`. The manager was backed up, repaired, restarted, and visually verified to enumerate the repository.

The local repair script updates only that field, creates a timestamped backup, and never prints credentials:

```powershell
node scripts/imagebed/repair-piclist-manager.mjs --username Suxilan
```

The owner confirmed credential rotation and explicitly prohibited historical-token inspection. The migration therefore used `--trust-user-confirmed-rotation`, which reads only the active credential in memory and does not read or compare backups. No credential value is printed.

## Execution record — 2026-09-01

- Copied 34 SHA-pinned objects in remote commit `10a3b21d83069afe6b0d255267088a97e625e3c8`.
- Verified all 34 targets through the Git tree and independently through their public jsDelivr URLs.
- Replaced every current Astro source reference with its canonical target URL; no legacy `imagebed/covers`, `imagebed/notes`, `imagebed/photos`, or timestamp-root URL remains in `src`.
- Built 51 pages and passed internal-route, canonical, Notes rendering, and rendered image-reference audits.
- Removed only the seven owner-approved redundant objects in commit `f272626de7ff22c002d50f9ed97935e5b25979c0`; post-cleanup verification reports 7/7 absent and 34/34 targets intact.
- After a fresh zero-reference audit and 34/34 source/target SHA-and-size preflight, the owner approved the exact legacy-source batch. All 34 old paths were removed in commit `6a460082facd741b94d71406ee2370c96859b8a6`.
- Final verification reports 34/34 old sources absent, 34/34 canonical targets intact, and 34/34 canonical jsDelivr URLs publicly reachable.
