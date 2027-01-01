# vNext Transformation Roadmap

This roadmap is a living plan. Update status and decisions as implementation changes; do not rewrite history to make the project appear linear.

## North star

Build a long-lived personal digital archive in which technical study, photography, and personal trajectory share one identity while preserving distinct reading states. Architecture, visual design, and authoring operations must make continued growth easier.

## Current status

The Dianchi site is live on GitHub Pages with 23 photographs across three chapters. Notes covers/summaries and themed Giscus comments shipped in `eaa1661`; the owner-approved cinematic opening and gallery exposures shipped in `ec1d742` on 2026-12-06. Both remote workflows and live smoke checks passed. Mobile chapter-label and cover-font preload follow-ups are locally verified and owner-approved for publication on 2026-12-06. The Studio and Reader have automated coverage. Owner writing-flow review and the two Studio PicList preset upload checks remain open.

2026-12-08 update: `d98c7f5` deployed unified article routes, Studio authoring updates and the local comment CSS fix; both remote workflows and live route/CSS checks passed. All-screen progressive image loading and the Room backing fix are locally validated follow-ups, not yet published; physical WeChat and owner visual review remain pending.

Legend: `[x]` complete, `[>]` in progress, `[ ]` not started.

## Phase 0 — Preserve and align

- [x] Preserve the Astro migration as `codex/astro-migration-checkpoint`.
- [x] Establish `codex/vnext-archive-core`.
- [x] Record product vision, information architecture, design system, and content operations.
- [x] Install visual design skills and create `suxilan-art-direction`.
- [x] Select a possible second cover without approving a second theme design.

## Phase 1 — Complete the first theme and homepage

- [x] Rebuild the homepage and professional public surfaces under the dedicated [`Dianchi professional surfaces plan`](./plans/DIANCHI-PROFESSIONAL-SURFACES.md); implementation is complete and remains subject to the visual-approval exit criterion.
- [x] Preserve a near-4K desktop cover derivative and a separate mobile derivative.
- [x] Keep theme selection off the immersive cover; expose Dianchi's own light/dark pair through a compact global-navigation control.
- [x] Replace duplicated and invented homepage copy with collection-backed technical evidence, validated profile data, and approved photography.
- [x] Validate desktop and mobile composition, reduced motion, image focal point, static build, internal links, and horizontal overflow at the four target viewports.
- [x] Owner approved the current homepage and cinematic presentation for publication (`ec1d742`, 2026-12-06). Subsequent defect fixes remain tracked separately; this approval does not close Studio workflow acceptance or every Reader content case.

Exit criterion: the homepage feels complete as one independent theme even if no other theme exists.

## Phase 2 — Archive Core

- [x] Remove Starlight as the public site identity, page-layout kernel, and runtime dependency while retaining required reading capabilities.
- [x] Establish typed content collections for Notes, Profile, and Photography, including journal and standalone-photograph formats, ordered gallery sequencing, public-original metadata, and sanitized web derivatives.
- [x] Implement canonical routes, seven historical aliases with redirects, generated taxonomy routes, and cross-domain search.
- [>] Implement the stable professional Notes reader baseline; the unified renderer, technical units, editorial index, restrained page motion, and Reader-only image viewer are technically validated. Owner visual approval is still required, so this deliverable is not complete.
- [x] Implement distinct Notes index, Reader, taxonomy, About, Photography index, photography-journal, and standalone-photograph surfaces. Visual approval remains a theme-level exit criterion rather than an implementation gap.

## Phase 3 — Content and photography

- [x] Publish the approved 23-work photography collection across Horizons, Encounters and Footprints. The homepage and gallery use reviewed public derivatives, including the Footprints journal.
- [x] Account for all eleven articles in the preserved Hugo checkpoint and render remaining Hugo syntax through an explicit compatibility layer.
- [x] Implement figures, captions, source attribution, Notice, sidenotes, poem blocks, math, code, tables, and legacy relref handling with a production-output audit.
- [x] Build photography journals and standalone samples with derivative viewing and 500px destinations. Six records and both detail modes are implemented; all web derivatives are uploaded, and the owner-confirmed shared 500px work destination is applied to Rock Water, Red Sail, and Pelagic Marker.
- [x] Apply an explicit metadata allow-list and strip EXIF/GPS from generated web and public derivatives before upload.

## Phase 4 — Authoring and operations

- [>] Image library: 34 verified byte-identical copies in three categories. Runtime references migrated and PicList presets configured. Seven photography works now use fresh master-derived images, including coastal-walk. The 24 approved superseded photography paths were removed. Human UI upload, article-source cleanup and site deployment remain open. See [execution inventory](./plans/IMAGEBED-LIBRARY-MAPPING.md).

- [>] October 6 focused fixes: five semantic Notice variants and compiled-preview fragment navigation/recovery are implemented and regression checked. Owner writing-flow and visual acceptance remain open.

- [>] September 29 workspace refinement: adjustable panes, library/outline sidebar, focus mode, writing status, fit-width Reader preview and collapsed management tools are implemented. See [`Studio workspace UX`](./plans/STUDIO-WORKSPACE-UX.md); owner workflow acceptance remains open.
- [>] Article-settings refinement: taxonomy creation is available beside the selectors, selected tags remain visible while searching, new drafts begin with metadata, and image-URL insertion is checked in the actual Reader. Next acceptance is the owner's first complete new-article workflow; image management and deployment are not part of this refinement.

- [>] Complete the repository-owned, local-runtime Notes Authoring Studio. The secure service, content lifecycle and manually compiled production Reader review are implemented. The owner-approved source/Reader split replaces both visual engines; format buttons, shortcuts, source-safe saves and manual compilation are implemented. Broader regression coverage, dependency security remediation and owner workflow approval remain open. The track is recorded in [`plans/AUTHORING-STUDIO-NOTES-V1.md`](./plans/AUTHORING-STUDIO-NOTES-V1.md); Photography authoring is explicitly deferred.
- [x] Add Notes metadata/resources forms, controlled taxonomy, responsive light/dark Reader preview, isolated autosave, explicit project writes, image planning, conflict diffs, audited deletion, and selected-path local Git commits.
- [>] Complete source-editor writing ergonomics and supported-syntax regression coverage. Source editing plus production Reader preview supersedes the earlier Typora-style engine plan (D-036). Toolbar commands cover common Markdown, formulas, Notice and sidenotes; broader MDX/legacy edge cases and owner acceptance remain open.
- [>] Complete owner workflow review and separately authorize one harmless PicList marker upload for each canonical Studio preset before enabling routine Studio uploads.
- [x] Establish, secure, and validate the PicList-backed image-bed workflow with named GitHub configurations for covers, Notes, and Photography; a real upload and public URL verification passed.
- [x] Reorganize the historical image bed under the source-identity naming contract. All 34 canonical targets are live and publicly verified, every current site reference uses them, seven redundancies and 34 migrated legacy sources were removed in separate approved commits, and Photography source identities are recorded.
- [x] Establish the canonical `suxilan-content-notes` and `suxilan-content-papers` local PicList presets with fixed content-domain bases. Legacy intake presets remain only for recovery and are no longer accepted by Studio; routine upload activation still waits on the separately authorized marker checks above.
- [x] Consolidate the repository after the Archive Core build: local commit `6ef7ec4` freezes the pre-cleanup state; runtime/review assets are separated, scripts are lifecycle-grouped, line-ending/editor rules are explicit, and build plus three audits form the CI verification contract.
- [x] Harden the Studio prerequisite architecture: content access, theme loading, route data preparation, component props, formatting, Astro checks, unit tests, source-boundary audits, and dependency security now pass one `npm run verify` gate. Astro 7.2.10 and its official Markdown integration pass the same 51-page output audits with zero known npm vulnerabilities at that checkpoint. The 2026-09-29 audit now reports six advisories (three high, three moderate); this is an open dependency-maintenance item, not a current clean-audit claim.
- [ ] Add CI artifacts, Giscus adapter, RSS, sitemap, social cards, and privacy-friendly analytics.

## Phase 5 — Additional themes and cutover

- [ ] Start a second theme only after the first theme and theme contract pass review.
- [ ] Derive the second theme independently from its selected cover; do not reuse the first theme's layout grammar by default.
- [ ] Complete production build, historical-link audit, visual regression, accessibility, and performance rehearsal.
- [ ] Cut over to vNext in one deployment after both themes are independently complete.

## 2026-12-04 image-library preflight

Image library preflight: the [22-path cleanup list](plans/IMAGEBED-FINAL-CLEANUP.md) is ready for review. Current inventory is 58 files; target is 36. Publication, deletion and Studio live upload activation remain pending.

## Reader / Studio v1.5 — 2026-12-06 local review

- [>] Reader mode-aware marks, semantic colors, diagram glare control, clean TOC, code copying, essay rhythm and optional theme colophon implemented. Desktop/mobile validation is separate from owner visual approval.
- [>] Live Markdown plus explicit production Reader preview, preserved scroll, cursor image staging, external-image import, exact batch confirmation and staged-reference publication gate implemented. Real uploads remain gated by the two PicList preset checks; no remote images were changed in this work.

#### 2026-12-07 mobile release / authoring review follow-up

Mobile loading recovery shipped in `77861fb`; Pages and Build check passed and live mobile cover delivery was verified. Reader/Studio v1.5 review fixes remain local pending owner review. PicList preset activation and real confirmed-batch upload validation remain open; simulated UI/tests do not close these items.

### 2026-12-07 移动摄影加载增量

渐进交付（内联底图 / fast / hd）、限流、超时回退与局部重试已本地实现并进行故障模拟验证。尚未发布，待作者视觉审阅与微信真机复测；不据此关闭第一主题或移动端体验的整体验收。


## 2026-12-08 — Unified article migration

Owner approved a clean break: all prose lives in `src/content/articles/<slug>.md` and routes to `/notes/<slug>/`, including paper readings, essays and photography journals. Photography retains metadata only, with optional `article` references and independent detail routes. The former split article directories and redirect map are removed. Studio uses flat IDs, kind filtering and the same poem renderer in Live and compiled previews. Earlier records of legacy route compatibility are historical and superseded. Local recovery drafts remain private; pre-existing source conflicts are preserved. Technically validated with the complete npm run verify pipeline: 74 unit tests, 7 browser E2E tests, production build and all audits passed. Content comparison preserved all original prose and all 23 photographic asset references. Nine local drafts were migrated; seven existing source conflicts remain protected. No deployment or remote image operation was performed.


## 2026-12-10 — Studio publication closure

- [>] Single-article publication review, verification, selected-file commit/push and deployment progress implemented locally. Owner-confirmed real publication and PicList preset/live upload acceptance remain open.
- [>] Slug guidance and draft-only deletion implemented locally: clear new-draft identifier form, read-only identifier in metadata, audited two-step deletion limited to drafts. Owner workflow review and browser E2E remain open; the current Vitest runner fails before executing any suite in this environment.
- [>] Studio figure captions and ordered-list numbering implemented locally: the toolbar image URL form has an optional caption that generates the site's existing `figcaption` syntax, and authored list starts survive display-formula interruptions in both Live Markdown and the compiled Reader. Owner visual review and browser E2E remain open.


## 2026-12-13 — Studio lifecycle usability revision

- [>] Global publication review/task feedback, article-dependent additive taxonomy publication, dedicated Article Management, local reversible trash and restore implemented. Local automated verification and owner interaction review are distinct; real confirmed image uploads and author-triggered online publication remain open.

## Studio 文章图片管理

- [>] 已实现文章图片清单、外链选择转存、同图复用、预设验证入口、逐项进度与发布审阅衔接。本机已有两个预设的验证记录。深度度量学习的封面和正文配图均已记录发布地址与校验值，已提交的文章引用两张图片。预设验证不跨设备共享。

## Studio 换机与云端同步

- [>] 已发布文章随主站 main 共享。换机入口支持快进更新、首次安装、摄影预览缓存重建和独立口令恢复。同仓库 studio-drafts 分支只接收加密后的文本草稿和编辑副本。暂存图片、Git 登录与 PicList 验证按设备独立管理。作者实际换机体验仍待验收。

## 2026-12-26 · 阅读、写作与摄影体验复核

- [>] 首页与档案页已实现窄屏排版、文字对比度、有效返回链接及交互动效调整。保留滇池封面和原文，等待作者视觉验收。
- [>] Notes 已实现手机章节导航、可折叠分类、按标识与正文搜索、章节直达和列表缩略图。Photography 支持按作品恢复 Room、复制链接与历史导航。浏览器模拟已验证，真机体验待确认。
- [>] Studio 单栏写作、独立测试镜像、编译版本确认及失败诊断已落地。Windows 独立副本已验证，后续需观察 GitHub 上的 Linux 构建及实际换机流程。

## 2026-12-28 · 搜索与首页动效复核

- [>] 搜索索引已改用已发布文章的渲染正文，补充中英文匹配与章节跳转回归。封面标题改用缩放和透明度，Recent 取消逐条延迟，Notes 筛选控件支持悬停与键盘焦点过渡。Windows 独立副本验证通过，作者视觉、真机及远端验收待确认。

## 2027-01-02 · 阅读、摄影与换机复核

- [>] 上轮 `7494701` 已获准发布并通过 GitHub 构建与部署。本轮已实现公式章节名与搜索、桌面目录字号、文章首图与日期去重、摄影详情、Room 分享及 About 链接调整。已获发布授权，当前记录的是 Windows 本地验证结果。真机和微信内置浏览器待验。
- [>] 在同一台 Windows 电脑上从 GitHub 重新克隆，验证了安装、公开资产准备、建站、Studio 写作和编译预览。加密恢复和冲突处理通过隔离测试。真实的第二台设备、个人口令恢复与 PicList 配置仍需换机核对。
