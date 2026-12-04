# Image Library Rules

> Owner-approved direction: 2026-10-09.
> Status: phase-one remote copies verified; final human UI upload pending.
> Previous paths remain as recovery copies.

## Three Categories

```text
imagebed/
  covers/<year>/<timestamp>.<original-extension>
  figures/<year>/<timestamp>.<original-extension>
  photography/<record-or-series>/<source-id>--<role>-<size>.<original-extension>
```

- `covers`: blog covers, whether technical, personal, or miscellaneous.
- `figures`: images used inside blog articles, including shared figures.
- `photography`: reviewed public photographic derivatives, including photographs used on the homepage.
- Do not introduce `notes`, `papers`, article-slug, `content`, `shared`, or `themes` directory layers.
- Reusing an image means reusing its URL. Article taxonomy and theme membership do not require another copy.
- Avatar, icons and the already-local homepage collage remain in the website repository. Private masters, RAW files, recovery copies and theme candidates remain outside the public image bed.

## Blog Image Names

New blog images use `YYYYMMDD-HHmmss-SSS` in Asia/Shanghai, with the year directory matching the first four digits. Preserve the original extension and bytes.

```text
imagebed/covers/2026/20261009-163733-341.png
imagebed/figures/2026/20261009-164012-582.png
```

The timestamp identifies the upload allocation, not article publication or photo capture. If the target is occupied, never overwrite it: choose a free `-02`, `-03`, etc. suffix and record the resulting URL. Timestamp resolution alone is not a collision guarantee.

Historical migration uses an existing filename timestamp where available. Otherwise use the earliest traceable Git commit for the known historical path, converted to Asia/Shanghai; second-resolution Git dates use `000` for milliseconds. The mapping explicitly records this evidence and does not claim that it is the original upload time. Identical times use the same collision suffix rule. Freeze all names in the mapping before execution.

## Photography Names

Use a stable work or series directory and preserve the reviewed original source ID. Use `preview`, `display`, `hero`, or `hero-mobile` only when the corresponding derivative actually exists. The numeric suffix records the existing size designation; do not resize files to meet a naming convention.

```text
imagebed/photography/red-sail/DSC_6199--preview-1280.webp
imagebed/photography/red-sail/DSC_6199--display-2400.webp
imagebed/photography/dianchi-dusk/background--hero-3860.webp
imagebed/photography/dianchi-dusk/background--hero-mobile-1440.webp
```

The Dianchi record keeps its established `background` source ID and all four existing variants. The five other works keep their camera or reviewed 500px IDs. Homepage use does not move a work outside `photography`.

Migration does not compress, crop, convert, watermark, strip metadata, or otherwise alter any image. Newly prepared photographic derivatives are a separate operation requiring the normal privacy review; this migration does not publish originals or generate missing sizes.

## One Workflow, Two Entry Points

The intended PicList preset display names are `博客封面`, `正文配图`, and `摄影作品`. Actual field syntax and naming behavior must be checked in the installed UI before configuration changes.

| Entry | Intended target | Naming |
| --- | --- | --- |
| Blog cover | `imagebed/covers/<year>/` | Timestamp, original extension |
| Blog figure | `imagebed/figures/<year>/` | Timestamp, original extension |
| Photography | `imagebed/photography/<selected-work>/` | Preserve prepared source/role/size name |

Agent operations explicitly select the reviewed preset and exact target; manual operations select the corresponding UI entry. Both produce the same path structure. Automation must not depend on the last UI selection or silently change it.

Before applying presets, verify whether the installed PicList supports per-preset rename rules and date path expansion. If renaming is global, verify a filename-preserving photography workflow before enabling timestamp naming. Do not promise a three-preset workflow that silently renames photography files. If dynamic years are unsupported, use explicit year paths and an annual rollover check.

The intended canonical website link is the encoded jsDelivr URL rooted at `https://cdn.jsdelivr.net/gh/Suxilan/Cloud-Image-alpha@main/`. A returned raw URL may be accepted only after verifying that it identifies the same exact object; then record the canonical public link. Preserve captions, alt text, attribution, image dimensions and 500px work destinations.

Cloud-manager browsing must show the actual repository tree. The local upload history is a separate record and is not evidence of current remote paths. Do not delete or rewrite that history merely to make it look tidy. Inspect and distinguish the three UI surfaces: uploader presets, cloud manager, local album/history.

## Migration and Acceptance

### 2026-10-09 UI Preflight Follow-up

- The running local executable reports PicList `3.5.0`. Its active uploader is still GitHub, and the five previously recorded presets remain present. No preset was changed.
- A fresh Computer Use kernel reset and initialization still failed before reaching PicList: `windows sandbox failed: helper_unknown_error: setup refresh had errors`. No UI state was captured and no UI action was performed.
- The current [official configuration manual](https://piclist.cn/configure) documents the advanced filename pattern `{Y}{m}{d}-{h}{i}{s}-{ms}` needed by this specification. It also states that automatic timestamp naming takes precedence over advanced naming. These are documentation findings, not verification of the installed version or current switches.
- The [official cloud-management manual](https://www.piclist.cn/manage) distinguishes the local-upload album from browsing all cloud files. The final visual acceptance must use cloud management, not rely on the local album history.
- Still to verify in the installed UI: per-preset versus provider/global naming scope, year path expansion, preservation of photography filenames, disabled image transformations, and cloud-tree refresh behavior. Do not apply settings or begin migration on the strength of documentation alone.

### 2026-10-09 UI Retry Evidence

- Computer Use initialization and window discovery recovered on retry. PicList `3.5.0` was restored from its minimized state and inspected through its native UI.
- The local album displayed 19 historical upload entries, including failed previews for old Dianchi filenames. No album records were edited or deleted.
- `Cloud -> github-imgbed -> Cloud-Image-alpha -> imagebed` initially displayed cached `covers`, `notes`, `photos` folders and three root PNG files. Clicking the toolbar's `Force refresh file list` button replaced this stale view with the actual `content`, `covers`, `photography`, `themes` folders. Cache staleness explains the observed obsolete cloud directory display; changing remote paths alone does not refresh this view.
- The upload page selected `suxilan-covers`. Its `Single image-bed processing` panel exposes a Rename tab with auto-timestamp, manual and advanced naming controls, plus the required year/month/day/hour/minute/second/millisecond placeholders. All three rename switches were off and the format was `{filename}`. The General tab displayed EXIF removal off, format conversion off and quality 100; this alone is not proof of byte-identical upload behavior.
- Read-only inspection of the installed renderer confirms that this panel is keyed by `configId`, permitting different naming rules for individual configurations. The existing `suxilan-notes`, `suxilan-content-notes`, and `suxilan-content-papers` presets currently share one `_id`; replacement presets must have unique IDs to avoid ambiguous selection and shared processing settings. No existing IDs were changed during inspection.
- Later input failed with `failed to activate captured window`. A fresh window-list lookup and window rehydration returned the same PicList window, but activation failed again. UI input stopped after that recovery attempt, as required by the Computer Use workflow.
- Result: cloud browsing/cache-refresh and the presence of per-config naming controls are verified. Settings changes, byte-preserving upload verification, actual human UI upload, remote migration, and final UI acceptance remain unperformed. Tool availability is intermittent rather than fully restored.


### Current operational state

All 34 frozen objects were copied and verified by SHA, size and CDN response. Later, 24 superseded photographic paths were removed after verifying 14 fresh derivatives from seven masters. Previous article paths remain available. The site uses the new URLs. See the [execution and recovery inventory](IMAGEBED-LIBRARY-MAPPING.md).

The three named presets have separate IDs and skip processing for supported image types. Studio allocates the Shanghai timestamp before confirmation; PicList retains the submitted filename. For manual entry, drag the timestamp-named staged blog file or a reviewed photographic derivative into its matching preset. Check the selected year or work before submitting. Human UI upload and byte verification remain pending.

New derivative settings, storage boundaries and actual display slots are maintained in the [asset strategy](../ASSET-STRATEGY.md). Existing migrated bytes keep their legacy dimensions and encodings.

## 2026-12-04 image-library preflight

The [final cleanup inventory](IMAGEBED-FINAL-CLEANUP.md) identifies 22 candidates with verified replacements. Current inventory is 58; the proposed retained inventory is 36. The three category presets passed read-only inspection. The separate github-imgbed account remains configured.
