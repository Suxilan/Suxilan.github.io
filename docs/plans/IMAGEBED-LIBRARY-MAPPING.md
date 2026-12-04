# Image Library Migration Mapping

> Execution: all 34 destinations added in image-bed commit `c2ffa80a24c2516f76239275ddf73e06dd665f66`. All 34 CDN responses returned HTTP 200. Downloaded response bodies matched the frozen Git blob SHAs and byte lengths. Subsequent photography refresh removed 24 approved old photography paths. The 20 historical article sources remain. See [refresh inventory](../../scripts/imagebed/photography-refresh.json). The table is the pre-copy recovery and separate cleanup inventory.

- Repository: `Suxilan/Cloud-Image-alpha`, branch `main`.
- Recovery / inventory commit: `7b036aa9b2a9a296c457b0838131e38f027fe198`.
- Frozen tree: `7b036aa9b2a9a296c457b0838131e38f027fe198`.
- Images: 34; bytes: 12383248; covers: 7; figures: 13; photography: 14.
- Each row retains its exact Git blob SHA and byte size. Formats and pixels must remain unchanged.
- Timestamp source and exact source references are recorded in the machine-readable plan.
- Existing timestamp filenames retain that timestamp. Other historical blog images use the earliest known path commit in Asia/Shanghai, not a claimed capture or original upload time. Collisions receive -02, -03, etc.
- Reference counts cover current src files, including drafts and the four theme template URLs; historical documentation and backup trees are not runtime references.
- The unreferenced CricaVPR figure is retained. No asset is dropped or merged.

Rules: [Image library rules](./IMAGEBED-LIBRARY-RULES.md).
Machine-readable inventory: [library-migration-plan.json](../../scripts/imagebed/library-migration-plan.json).

| # | Current path | Planned path | Bytes | SHA | Source references |
| --- | --- | --- | ---: | --- | --- |
| 1 | `imagebed/content/notes/attention-is-all-you-need/figures/addnorm.png` | `imagebed/figures/2025/20251119-214641-000.png` | 1109897 | `3a7b80bff4bf895f7fa7f8220e741e9f51eec360` | `src/content/docs/notes/attention-is-all-you-need.md:661` |
| 2 | `imagebed/content/notes/attention-is-all-you-need/figures/embedding.png` | `imagebed/figures/2025/20251119-001644-000.png` | 139353 | `4055cac5a335a95bc161c9f43906f79055ed7f0a` | `src/content/docs/notes/attention-is-all-you-need.md:515`; `src/content/docs/notes/attention-is-all-you-need.md:611` |
| 3 | `imagebed/content/notes/attention-is-all-you-need/figures/masked_attention.png` | `imagebed/figures/2025/20251119-223300-000.png` | 265733 | `413477139cbbe353b3e2094c3265cf561601dc68` | `src/content/docs/notes/attention-is-all-you-need.md:712` |
| 4 | `imagebed/content/notes/attention-is-all-you-need/figures/ori_transformer.png` | `imagebed/figures/2025/20251117-233223-000.png` | 173948 | `b3ff285e3a4672895bc1f2fe9582fc4fbe7e0d62` | `src/content/docs/notes/attention-is-all-you-need.md:497` |
| 5 | `imagebed/content/notes/attention-is-all-you-need/figures/output_logits.png` | `imagebed/figures/2025/20251120-152706-000.png` | 214708 | `96a6f8abc4fe8c2d908694bac181ebbf4c5d5cb2` | `src/content/docs/notes/attention-is-all-you-need.md:856` |
| 6 | `imagebed/content/notes/attention-is-all-you-need/figures/topp.png` | `imagebed/figures/2025/20251120-155342-000.png` | 175247 | `abc354d9a90bb191c344c052f50e269baec551c9` | `src/content/docs/notes/attention-is-all-you-need.md:864` |
| 7 | `imagebed/content/notes/rope/cover/rope_20260304203351425.png` | `imagebed/covers/2026/20260304-203351-425.png` | 130485 | `f6ae0c89fbd768ac93b397b54c5bbe37c1b85eae` | `src/content/docs/notes/rope.md:12` |
| 8 | `imagebed/content/notes/scaled-dot-product-attention/figures/projection_qkv.png` | `imagebed/figures/2025/20251108-161206-000.png` | 76119 | `19ad735c29192fa23adcd70d15bd169d9c33a403` | `src/content/docs/notes/scaled-dot-product-attention.md:59` |
| 9 | `imagebed/content/notes/vlad/cover/netvladlayer.png` | `imagebed/covers/2026/20260126-010017-000.png` | 37687 | `0d435a6c6396c1b922711fc435170c2e7a457753` | `src/content/docs/notes/vlad.md:12` |
| 10 | `imagebed/content/papers/cricavpr/cover/20260203163858897.png` | `imagebed/covers/2026/20260203-163858-897.png` | 98393 | `a1ee37570f06ecab3348a3300b1085ce7be560b4` | `src/content/docs/papers/cricavpr.md:12` |
| 11 | `imagebed/content/papers/cricavpr/figures/20260204211105791.png` | `imagebed/figures/2026/20260204-211105-791.png` | 169968 | `dc75e753e0fa983a0ea035bcb0e03d62d723b103` | `src/content/docs/papers/cricavpr.md:93` |
| 12 | `imagebed/content/papers/cricavpr/figures/mulconvadapter20260204212435336.png` | `imagebed/figures/2026/20260204-212435-336.png` | 164970 | `fde99cae18cd1f7004128d3ccf018feceafc640e` | None; retain image |
| 13 | `imagebed/content/papers/image-retrieval-tutorials/cover/All You Need to Know About Training Image Retrieval Models.png` | `imagebed/covers/2025/20251130-165414-000.png` | 462310 | `1f406ea3c6f54d9aea9899ab85f4e139f7d9c94c` | `src/content/docs/papers/image-retrieval-tutorials.md:12`; `src/content/docs/papers/image-retrieval-tutorials.md:25` |
| 14 | `imagebed/content/papers/netvlad/cover/netvlad.png` | `imagebed/covers/2026/20260126-151848-000.png` | 654491 | `1063b71fcee43962b8d40ea9e434dbd3c0b0304e` | `src/content/docs/papers/netvlad.md:12` |
| 15 | `imagebed/content/papers/netvlad/figures/netvlad_decoupling.png` | `imagebed/figures/2026/20260126-214803-000.png` | 14780 | `15627e2991e1ef2da4c125e468c798796e0e49cc` | `src/content/docs/papers/netvlad.md:133` |
| 16 | `imagebed/content/papers/netvlad/figures/netvlad.png` | `imagebed/figures/2026/20260126-210158-000.png` | 56158 | `597c8a9774d80cc194fcf341d40a6bfd2a8e25cb` | `src/content/docs/papers/netvlad.md:107` |
| 17 | `imagebed/content/papers/supervlad/cover/supervlad_20260129172908308.png` | `imagebed/covers/2026/20260129-172908-308.png` | 202081 | `5fbcc37f48f306c647fe34eb524e243aa1fad7ff` | `src/content/docs/papers/supervlad.md:12` |
| 18 | `imagebed/content/papers/supervlad/figures/supervlad_vs_netvlad.png` | `imagebed/figures/2026/20260129-211731-000.png` | 154545 | `de78d7e3f8aa0414860b921c20f87a7a5d9999a7` | `src/content/docs/papers/supervlad.md:56` |
| 19 | `imagebed/content/shared/transformer/figures/compute_attn.png` | `imagebed/figures/2025/20251108-162230-000.png` | 331717 | `8aa17591562b01581f347cab7379e1a4dc737a72` | `src/content/docs/notes/attention-is-all-you-need.md:344`; `src/content/docs/notes/scaled-dot-product-attention.md:61` |
| 20 | `imagebed/covers/20261009163733341.png` | `imagebed/covers/2026/20261009-163733-341.png` | 160696 | `fe2c45b019271f219c512d7a7b959db2b06d5d72` | `src/content/docs/notes/sd.md:2` |
| 21 | `imagebed/photography/mountain-city/DSC_4936_merged--display--2400.webp` | `imagebed/photography/mountain-city/DSC_4936_merged--display-2400.webp` | 300816 | `35d7f571194cbc581b0935afe92d5847d4dd3377` | `src/content/photography/mountain-city.md:6` |
| 22 | `imagebed/photography/mountain-city/DSC_4936_merged--preview--1280.webp` | `imagebed/photography/mountain-city/DSC_4936_merged--preview-1280.webp` | 80666 | `d153b1516a0415bd30b2e044dbf9595b335bebbd` | `src/content/photography/mountain-city.md:5` |
| 23 | `imagebed/photography/pelagic-marker/DSC_6112--display--2400.webp` | `imagebed/photography/pelagic-marker/DSC_6112--display-2400.webp` | 1087290 | `95671cb43a70b699debd046bf48500776fef884e` | `src/content/photography/pelagic-marker.md:6` |
| 24 | `imagebed/photography/pelagic-marker/DSC_6112--preview--1280.webp` | `imagebed/photography/pelagic-marker/DSC_6112--preview-1280.webp` | 255272 | `f84b9179b51e7e95b37152145a31b5ae326164cb` | `src/content/photography/pelagic-marker.md:5` |
| 25 | `imagebed/photography/red-sail/DSC_6199--display--2400.webp` | `imagebed/photography/red-sail/DSC_6199--display-2400.webp` | 413126 | `f9171e1706d71e691b01953cf42c69fbed545884` | `src/content/photography/red-sail.md:6` |
| 26 | `imagebed/photography/red-sail/DSC_6199--preview--1280.webp` | `imagebed/photography/red-sail/DSC_6199--preview-1280.webp` | 112434 | `46c75bd215cbb05245e40170a5e0974069735c0e` | `src/content/photography/red-sail.md:5` |
| 27 | `imagebed/photography/rock-water/500px-ba61a82a5d7648e88a808c75d53d9e84--display--2400.webp` | `imagebed/photography/rock-water/500px-ba61a82a5d7648e88a808c75d53d9e84--display-2400.webp` | 1575410 | `509e3959710cc9d70f396d71d1158cc4e16d962c` | `src/content/photography/rock-water.md:6` |
| 28 | `imagebed/photography/rock-water/500px-ba61a82a5d7648e88a808c75d53d9e84--preview--1280.webp` | `imagebed/photography/rock-water/500px-ba61a82a5d7648e88a808c75d53d9e84--preview-1280.webp` | 403312 | `cf2bd2c4228a45e05ea58385d230cc11811aaa49` | `src/content/photography/rock-water.md:5` |
| 29 | `imagebed/photography/snow-ridge/500px-5cabdc9ce245436dbff25154d0daa835--display--2400.webp` | `imagebed/photography/snow-ridge/500px-5cabdc9ce245436dbff25154d0daa835--display-2400.webp` | 423988 | `1a58467adbc505a4782df740b9e2ac52868a28ab` | `src/content/photography/snow-ridge.md:6` |
| 30 | `imagebed/photography/snow-ridge/500px-5cabdc9ce245436dbff25154d0daa835--preview--1280.webp` | `imagebed/photography/snow-ridge/500px-5cabdc9ce245436dbff25154d0daa835--preview-1280.webp` | 99074 | `1ae66a8bc07978d8118585480595bae8cb7e1840` | `src/content/photography/snow-ridge.md:5` |
| 31 | `imagebed/themes/dianchi-dusk/v1/background--hero--1280.webp` | `imagebed/photography/dianchi-dusk/background--hero-1280.webp` | 78142 | `5e89e447695dfed6eea6d4f778058ff98e8bcf5e` | `src/content/photography/background.md:9`; `src/themes/dianchi-dusk/index.ts:15` |
| 32 | `imagebed/themes/dianchi-dusk/v1/background--hero--1920.webp` | `imagebed/photography/dianchi-dusk/background--hero-1920.webp` | 157950 | `2d44e3ed9f0e47037792395d79b3f997236f2c38` | `src/content/photography/background.md:10`; `src/content/photography/background.md:27`; `src/themes/dianchi-dusk/index.ts:16` |
| 33 | `imagebed/themes/dianchi-dusk/v1/background--hero--3860.webp` | `imagebed/photography/dianchi-dusk/background--hero-3860.webp` | 2404628 | `0d3523c1f0456ebb3a7b3a5b1517f8220878e647` | `src/themes/dianchi-dusk/index.ts:17` |
| 34 | `imagebed/themes/dianchi-dusk/v1/background--hero-mobile--1440.webp` | `imagebed/photography/dianchi-dusk/background--hero-mobile-1440.webp` | 197854 | `250f45bc8af944880bf3e06eeb0d8765ce4d9308` | `src/themes/dianchi-dusk/index.ts:18` |

## Execution Gates

- [x] Freeze every current object and generate a collision-free one-to-one mapping.
- [ ] Verify PicList UI naming, per-preset paths and cloud-manager browsing.
- [ ] Verify no configuration applies image conversion, compression, watermarking or resizing.
- [x] Copy mapped objects without changing their bytes; verify SHA, size and public URLs.
- [x] Replace literal links and template URLs, preserving all article text and image metadata.
- [x] Update Studio upload planning and both upload entry points to the same rules.
- [x] Build and audit site references; review desktop/mobile images.
- [ ] Verify the exact old-path cleanup batch and its recovery commit before separate cleanup.
- [ ] Refresh cloud-manager folders; inspect all three categories and photo records in PicList.
- [ ] Complete a human PicList UI upload and independently verify the resulting bytes and URL.
- [ ] Write and validate the unified skill only after the workflow has passed.
