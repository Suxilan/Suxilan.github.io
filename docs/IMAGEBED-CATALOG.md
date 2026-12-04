# Image-bed catalogue

> Audited: 2026-09-01
> Remote mutation status: migration complete
> Baseline: 41 blobs; current canonical tree: 33 blobs

This catalogue records ownership and current source usage. It is generated from the full public tree, the current Astro source, and the preserved Hugo history. The machine-readable old/new paths, CDN URLs, and blob SHAs are in [`scripts/imagebed/imagebed-migration-manifest.json`](../scripts/imagebed/imagebed-migration-manifest.json) and can be exported with `scripts/imagebed/export-imagebed-urls.mjs`.

## Document reference ownership

| Content owner | Current assets | Target group | Reference state |
| --- | ---: | --- | --- |
| `papers/cricavpr.md` | cover, pipeline | `content/papers/cricavpr/{cover,figures}` | 2 active; MulConv figure classified here but currently unused |
| `papers/image-retrieval-tutorials.md` | one image used as cover and first figure | `content/papers/image-retrieval-tutorials/cover` | 2 references to 1 blob |
| `papers/netvlad.md` | cover, architecture, decoupling | `content/papers/netvlad/{cover,figures}` | 3 active |
| `papers/supervlad.md` | cover, comparison | `content/papers/supervlad/{cover,figures}` | 2 active |
| `notes/vlad.md` | cover | `content/notes/vlad/cover` | 1 active |
| `notes/rope.md` | cover | `content/notes/rope/cover` | 1 active |
| `notes/attention-is-all-you-need.md` | compute, Transformer, embedding, add/norm, masking, logits, top-p | `content/notes/attention-is-all-you-need/figures` plus shared Transformer evidence | 8 references to 7 blobs |
| `notes/scaled-dot-product-attention.md` | QKV projection, compute | article figures plus shared Transformer evidence | 2 active |
| Dianchi theme manifest | four responsive hero variants | `themes/dianchi-dusk/v1` | 4 active runtime blobs |
| `photography/background.md` | Dianchi preview/display/body | reuses canonical Dianchi theme derivatives | 3 references to 2 blobs |
| Five standalone Photography records | preview and display each | `photography/<record-slug>` | 10 active |

No other current Notes, Papers, About, Profile, or Photography source file references the public image bed.

## Photography identities

| Record | Stable source ID | Provenance |
| --- | --- | --- |
| `mountain-city` | `DSC_4936_merged` | private master `DSC_4936_merged.jpg` |
| `pelagic-marker` | `DSC_6112` | private master `DSC_6112.jpg` |
| `red-sail` | `DSC_6199` | private master `DSC_6199.jpg` |
| `rock-water` | `500px-ba61a82a5d7648e88a808c75d53d9e84` | 500px export; master absent locally |
| `snow-ridge` | `500px-5cabdc9ce245436dbff25154d0daa835` | 500px export; master absent locally |
| Dianchi / `background` | `background` | oldest recoverable public basename; camera-original basename unavailable |

These fields are stored in the Photography content records and validated by the content schema. They are maintenance metadata and are not automatically rendered to visitors.

## Unreferenced objects

| Object(s) | Classification | Action |
| --- | --- | --- |
| four generic `covers/cover-*` WebPs | exact duplicates of formal Dianchi variants | removed in `f272626` |
| root `20260304203058283.png` | exact duplicate of Rope cover | removed in `f272626` |
| `covers/background.jpg` | superseded Dianchi JPEG derivative | removed in `f272626` |
| `photos/background.jpg` | superseded 7.7 MB public JPEG | removed in `f272626`; recoverable from Git history |
| GPT-1 title image | no current article or runtime reference | quarantine copy removed in `7991ed2`; re-upload if a future article needs it |
| `notes/mulconvadapter20260204212435336.png` | CricaVPR MulConv Adapter figure | copy to `content/papers/cricavpr/figures` |

## URL export

Canonical public URLs now use:

```text
https://cdn.jsdelivr.net/gh/Suxilan/Cloud-Image-alpha@main/<target-path>
```

Export the complete old/new URL map without reading any credentials:

```powershell
node scripts/imagebed/export-imagebed-urls.mjs
node scripts/imagebed/export-imagebed-urls.mjs --markdown
```

All 34 target blob SHAs and public responses were verified before the site switched references.

The complete legacy source batch was removed only after source and built-output reference counts both reached zero. The canonical tree was reverified after commit `6a460082facd741b94d71406ee2370c96859b8a6`.

The single unreferenced GPT-1 quarantine object was subsequently removed with explicit approval in `7991ed2d1d7f03452f56b0358d1c0bf99abe117d`. The current tree therefore contains 33 classified objects.
