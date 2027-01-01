# Implementation Log

## 2026-10-06 — Notice semantics and preview fragment recovery

- Notice now renders a real, non-heading label plus an aria-hidden type icon. Five paired light/dark semantic palettes distinguish Note, Info, Tip, Warning and Danger while retaining one reading layout. These are shared production Reader styles, not a Studio approximation; authored prose is unchanged. Owner visual approval remains open.
- Fixed preview-only fragment URLs: the public-route `<base>` still resolves relative assets, but footnotes, backlinks and contents links explicitly retain the compiled preview URL and revision. Added a return-to-current-preview control that remounts the iframe without touching the source or requiring compilation.
- Validated footnote forward/back navigation in the browser, iframe remount recovery, five Notice types in light/dark and a 390 px viewport. All 59 Studio tests, Studio TypeScript, the 51-page production build, Notes/site audits and production-isolation audit pass. This is focused validation, not full Studio workflow approval.
- Astro's running Markdown processor can retain the earlier plugin implementation. Restart the existing Studio command after this renderer change; a separate temporary Astro process was used to inspect fresh output without terminating the owner's editor session.

## 2026-10-01 — Shortcode boundaries and writing syntax audit

- Replaced the paragraph-dependent Notice/poem block matcher with a dedicated AST block normalizer. It splits standalone delimiter lines without reparsing rich children, handles compact and nested blocks, slash spacing in historical closers, and block-level multi-paragraph sidenotes. Inline sidenotes remain inline; code nodes are protected.
- Added a restrained in-flow block annotation surface under art-direction guidance, not an unverified claim of restoring Hugo margin notes. No article prose was rewritten.
- Fixed quoted-selection boundaries and exclusive line-end selection. Added deletion marks, task lists, horizontal rules and automatically numbered footnotes to the icon toolbar, separating annotation controls from code/math controls.
- The production processor was exercised against compact/nested/quoted Notice, multiline and inline sidenotes, code examples and common toolbar syntax. All nine existing local Studio drafts were inspected read-only: no unprocessed Hugo shortcodes remained. The 51-page production build, Notes audit, canonical/internal-link audit and Studio-isolation audit passed. Owner visual approval and arbitrary MDX/custom-shortcode coverage remain open.

## 2026-09-30 — Extensible highlights and production-render checks

- Added twelve reading-friendly color pairs, native color pickers and validated short/full HEX input, six deduplicated recent pairs in local browser storage, and source-preserving removal of selected/enclosing mark wrappers. Code examples are excluded from removal.
- Custom backgrounds persist in Markdown as narrowly validated CSS variables, with separate light/dark values and automatically selected black/white ink. Presets use the same contract; older `mark` and named-color source remains supported. Art-direction guidance keeps advanced controls behind one compact disclosure.
- Fixed new Notice insertions to separate shortcode boundaries with blank lines. Added tests using the actual Astro-configured Markdown processor rather than testing source strings alone: Notice types, bold, math, single-paragraph sidenotes, presets and arbitrary custom colors. Multi-paragraph sidenotes and recovery of previously inserted malformed Notice source are still open.
- Browser inspection confirmed the expanded color panel and rejection of invalid HEX without inserting content. No authored article source or publishing state was changed. Owner approval and complete responsive workflow regression remain pending.

## 2026-09-30 — Visual formatting pickers

- Replaced the native select implementation after owner feedback: one heading selector (no duplicate H3), five visible highlight swatches, an 8-by-6 table-size picker with live dimensions, and compact language/Notice menus.
- Applied art-direction guidance to a unified icon toolbar with quiet hover/open states. Popup placement, dismissal and keyboard movement belong to a reusable portal component; source commands and Reader rendering remain unchanged. Removed the obsolete table-preset configuration and select-specific styles.
- Live browser inspection at desktop and 390px confirmed the color palette, table selection via arrow keys, Escape dismissal, compact wrapping and portal rendering outside the split-pane clipping region. TypeScript and all 22 Studio tests pass; owner visual approval and broader workflow regression remain open.

## 2026-09-30 — Formatting variants, not hidden tool groups

- Preserved one-click formatting controls; adjacent native dropdowns add highlight colors, the five supported Notice types, code languages, table dimensions and heading levels. The owner's clarification is explicit: richer choices within tools, not reducing the number of visible tools.
- Art-direction guidance shaped compact split controls, consistent targets and wrapping. Variant definitions, source transactions and presentation remain separate; no editor dependency or alternate renderer was added.
- Reader owns five restrained highlight colors and their dark-mode counterparts through `mark[data-color]`. Existing plain `mark` rendering is unchanged. Code blocks use safe fences around selected backticks; table blocks are separated from surrounding paragraphs.
- Studio TypeScript and all 22 unit/integration tests passed. Live Studio inspection confirmed the controls and expandable color selector. Full responsive/end-to-end rendering validation and owner visual acceptance remain pending. No article source was edited, committed or published.

## 2026-09-30 — Missing system Git must not hide Notes

- Reproduced the user's normal-shell startup: `/api/notes` returned 12 records, while `/api/status` failed with `spawn git ENOENT`. The client discarded successful content results because all three requests shared one `Promise.all`.
- Separated optional health checks from content loading. Missing Git/PicList now produces an unavailable status on the server; client-side status-request failures also cannot block the library. Git actions remain disabled without a successful Git health check.
- Studio TypeScript and 17 unit/integration tests passed. Opened the user's running `http://127.0.0.1:4331/` with the old Git-failing service still active and confirmed all 12 library entries were displayed by the updated client. No articles or system Git installation were changed. Restart loads the additional server-side degradation handling.

## 2026-09-29 — Settings, taxonomy and image-URL writing flow

- Applied the art-direction skill to a restrained tool hierarchy: preview is the primary header action, repository write/publication-candidate controls explain their effects, and metadata inputs/buttons have consistent spacing, focus and hover treatment. No visitor-facing design or article copy changed.
- Moved controlled taxonomy creation from hidden management into article settings. Added tag search, selected-state semantics, proposal invalidation, pending-operation guards and automatic selection of a confirmed new term. Creation explicitly writes the project registry; draft autosave alone does not do so.
- Added taxonomy input validation and serialized writes. A temporary-directory integration test confirms concurrent series/tag additions retain both entries and duplicate additions fail; the real registry is not modified by that test.
- Guarded overlapping open/create/write operations and retained current edits if they change during an article switch. New drafts open settings first and refresh the library.
- Image URL insertion now creates a standalone Markdown figure, rejects executable/custom schemes, handles Escape and avoids multi-line alt syntax. Browser coverage inserts an image, decodes it inside the production Reader, and opens/closes its PhotoSwipe viewer using reduced motion to avoid racing its opening animation. Images are controlled test responses, not uploads or a guarantee of third-party host availability.
- Scope remains local authoring. No remote asset mutation, publication, push or deployment; dependency advisories recorded earlier remain open.
- Final scoped checks: formatting, Studio TypeScript, 15 unit/integration tests and all four browser flows passed. Desktop/mobile settings screenshots reviewed. Earlier repeated runs exposed cold-compile waits and an intermittent missing preview mirror while multiple development servers were active. Studio dependency caches now use separate port-specific paths, but Astro's `.astro` dev content store remains shared; this is not claimed as complete multi-server isolation or proof that all intermittent synchronization issues are fixed. Prefer one active Studio while writing; keep preview synchronization on the stability follow-up list.

## 2026-09-29 — Writing workspace ergonomics

- Refined Studio into adjustable library/source/Reader panes. Added keyboard-accessible dividers, browser-local bounded preferences, source outline navigation, focus mode, writing status, font controls and shortcuts help.
- Secondary asset/management tools are hidden by default; batch checkboxes appear only in advanced management. Preview adds fit-to-pane alongside fixed responsive widths without changing compilation or Reader rendering.
- Applied the art-direction skill's restrained hierarchy to the tool workspace, not to article content. Narrow screens use an overlay sidebar and stacked panes; screenshot review caught title/action crowding, now split into separate rows and covered by a position assertion.
- Extracted outline parsing, layout preferences, divider interaction and writing status into separate modules; removed obsolete hidden hints and merged repeated style declarations. No new dependencies or renderer were introduced.
- Verified Studio TypeScript, 13 unit/integration tests and all 3 Playwright flows. Coverage includes drag/keyboard sizing and reset, persistence, outline/focus actions, 390/768px overflow and header geometry, source autosave/undo, manual compilation, public Reader content/formula parity and light/dark viewport controls. Reviewed desktop and mobile screenshots.
- Updated workspace plan, roadmap and Studio usage documentation. Public content, uploads, Git publishing and deployment were not changed. Owner workflow acceptance, broader regression coverage and previously recorded dependency advisories remain open; full repository verification was not rerun for this Studio-only change.

## 2026-09-29 — Source editor and single-renderer consolidation

- Implemented the owner-approved source/Reader split with source-only, preview-only and metadata views. CodeMirror stays mounted across view changes so undo history survives. Public styles are no longer imported into the Studio host.
- Removed the retired Milkdown component, archive codec/adapters, older CodeMirror visual decorations, editor-specific Reader CSS bridge and obsolete codec tests. Removed their exclusive direct dependencies and regenerated the npm lockfile. Historical decisions below remain evidence, not current implementation guidance.
- Added highlight/sidenote controls, heading/math shortcuts, search and source syntax highlighting, plus URL forms for links/images. Fixed selected display formulas and Notice blocks appending unwanted template text and corrected multi-selection mapping.
- Separated storage sequencing and Reader compilation into hooks. Saves and compile snapshots share a queue; compilation responses are scoped to the active article and fingerprint. Explicit writes no longer replace newer in-memory edits with an older response.
- A browser run exposed an intermittent Windows `EPERM` during atomic draft replacement. Extracted atomic writes and added bounded transient-lock retries without deleting the existing destination.
- Validation passed: Studio TypeScript; 11 unit/integration tests; two browser flows covering actual source edits, autosave/reopen, toolbar and image URL insertion, undo across views, explicit compilation, stale preview stability and real RoPE public/preview text and formula equivalence; light/dark plus 390/768/1440 preview sizing. Production build generated 51 pages; architecture, built-route, Notes rendering and Studio-isolation audits passed. The live Studio at `http://127.0.0.1:4332/` was also opened and compiled successfully.
- Added `studio/README.md`; updated the plan, roadmap and D-036. No public article, remote asset, push or deployment was changed by this work.
- Remaining: owner workflow acceptance, wider corpus/visual/failure-path coverage and dependency maintenance. npm audit reports six advisories (three high, three moderate: Fastify, Preact, YAML and transitive devalue/fast-uri/undici); no forced upgrades were performed. The complete `npm run verify` aggregate was not rerun this turn, and these scoped checks do not constitute full Studio v1 signoff.

## 2026-09-28 — Studio editing and review consolidation

- Added editable archive Highlight and Notice nodes, preserving authored highlight colors and Notice types in Markdown; exposed buttons and Ctrl/Cmd+Shift+H / Ctrl/Cmd+Shift+N.
- Replaced the 1.5-second input heuristic with document-change observation after initialization. External updates synchronize synchronously at layout commit; rapid typing no longer races an older controlled value back into the editor.
- Serialized draft saves, flushed the current document before switching articles or writing repository content, and added a direct manual website-preview action. Advanced taxonomy, Git and deletion controls are collapsed together.
- Reused public Reader tokens, theme, prose and content-unit styles inside the visual surface. Editor-specific DOM still requires a small bridge; exact full-page output remains the Astro Reader preview.
- Moved Vite's cache to the npm workspace cache and deduplicated editor kernels after an obsolete pnpm prebundle caused `InitReady` initialization failures.
- Added an isolated browser fixture that actually edits, saves, switches Source/Visual, inserts a Notice, compiles the Reader and reopens content. No published article is modified by this fixture.
- This is a scoped improvement, not full syntax parity: sidenotes, legacy internal references, arbitrary HTML/MDX, figure metadata and full-corpus editing compatibility remain open.

## 2026-09-17 — Studio mature WYSIWYG core migration opened

- Reframed Visual as a site-specific WYSIWYG Markdown editor rather than a decorated source editor. Integrated Milkdown Crepe 7.22.1 as the maintained ProseMirror interaction core while retaining CodeMirror Source, explicit Astro Review, isolated drafts, PicList planning and Git lifecycle.
- Added a Suxilan theme layer and mature fixed toolbar for headings, emphasis, lists, links, images, tables, code and LaTeX. AI features remain disabled, and local image files still pass through the separately confirmed Image assets workflow.
- Added an archive-owned visual codec that maps existing `$$` display equations to native editor LaTeX blocks and restores them without parsing equation contents. Inline math continues to use `$…$`.
- Added a recent-user-transaction gate after browser testing showed that editor initialization can normalize Markdown. Loading a Note or an internal editor transaction may no longer update a Studio draft; only keyboard, paste, drop or editor-control interaction may commit a visual change. The isolated RoPE draft modified during that test was restored from its unchanged repository source.
- Pinned the editor dependency in the existing npm workspace and removed temporary pnpm store/lock artifacts. TypeScript and all 11 Studio unit/integration tests pass. Legacy syntax adapters, full-corpus round-trip testing, final visual QA and owner workflow approval remain open.

## 2026-09-02 — Studio Markdown-native visual writing reconstruction

- Replaced the permanent library/editor/preview tri-pane with a library plus one authoring workspace. Visual, Source, Review and Metadata are explicit modes; the production Reader is no longer mounted while writing.
- Rebuilt the editor around one canonical CodeMirror Markdown document. Visual mode decorates headings, emphasis, inline code, display and inline KaTeX, tables and standalone image URLs without converting the source into HTML or a separate rich-text AST. Pasting a direct image URL in Visual mode creates canonical Markdown and immediately renders it; clicking a rendered equation, image or table reveals its source for precise editing.
- Added a structured formatting toolbar and shortcuts for headings, emphasis, lists, quotes, links, images, code, equations, tables and existing notice syntax. Every action is a deterministic Markdown transaction, so Source mode and Git retain the owner's authored text.
- Kept isolated autosave, schema validation, image planning, taxonomy, repository writes and local commit controls intact. Exact public rendering remains an explicit `Compile & review` operation and retains the last successful revision on failure.
- TypeScript passed. Real-browser checks confirmed Visual headings/equations, Source line numbers, no permanent preview iframe, and a successful manually compiled production Reader. Automated regression, full syntax coverage and owner workflow approval remain pending.
- On 2026-09-14, increased the orchestrator health-check window from 20 to 60 seconds. Astro content-store invalidation could legitimately exceed the old limit and caused the launcher to terminate otherwise healthy Studio services; the Studio UI, API and Astro site now all pass live HTTP checks after a cold content rebuild.

## 2026-08-23 — Dianchi professional surfaces rebuild started

- Opened a dedicated implementation track in `docs/plans/DIANCHI-PROFESSIONAL-SURFACES.md`.
- Recorded that the existing homepage composition is being replaced rather than treated as a near-final theme.
- Locked the first review gate to three surfaces: homepage, About/Timeline, and the Notes reader.
- Locked content authenticity: no invented biography or methodology; homepage content must resolve from collections or validated profile data.

## 2026-08-22 — Baseline and first architecture spike

- Preserved the uncommitted Astro migration at commit `2e7004a`.
- Created the vNext branch and recorded the first product/design documents.
- Installed the requested editorial visual skills and created `suxilan-art-direction`.
- Added a theme manifest and a visitor-switching prototype using the buoy photograph.
- Browser QA proved the theme state, responsive focal point, and persistence mechanism.

## 2026-08-22 — Direction correction

- The switching prototype exposed a product mistake: theme controls damaged the cover composition, and the second theme copied too much structure from the first.
- The buoy photograph remains selected as a possible second cover, but its theme design is reset to “not started.”
- Current priority is a complete re-art-direction of the Dianchi homepage, followed by Archive Core and the professional reading system.
- Added long-lived roadmap and decision logging so future adjustments remain explicit.

## 2026-08-22 — First-theme homepage rebuild

- Removed the homepage theme switch, runtime theme persistence, and the copied second-theme presentation. Pelagic remains a reference candidate only.
- Added a dedicated Dianchi Dusk art-direction document and rebuilt the homepage as an editorial archive rather than a card-based landing page.
- Generated a 3860px-wide WebP cover derivative plus a separate mobile derivative; Photography exposes the public original-image URL.
- Added `dev.cmd` so the Codex desktop bundled Node runtime can launch Astro even when `npm` is not in PowerShell `PATH`.
- Added and validated the `suxilan-imagebed` skill. It talks to PicList's local HTTP API and does not require handing GitHub credentials to Codex when PicList is already configured.
- Static production build passed for 36 routes. Browser QA passed at 1440×900 and 390×844 without horizontal overflow.

## 2026-08-22 — First-theme review correction

- User review rejected explanatory homepage copy that translated the design brief into visitor-facing slogans.
- Restored the original `记录、思考、探索` subtitle and its historical 500 ms delay / 100 ms-per-character typewriter behavior.
- Removed the invented hero statement and the invented “three worlds” explanatory section. Art direction must be communicated by composition, not self-description.
- Corrected the roadmap: the homepage is a draft under review and Phase 1 is not complete. Notes reading, content schemas, individual archive surfaces, Studio, and most operational work remain unfinished.
- PicList heartbeat is healthy on port 36677. A redacted audit found that the active uploader is still SM.MS; the saved GitHub token belongs to image-bed management, not an active GitHub upload configuration.
- Added root `AGENTS.md` so future work must preserve user voice, inspect original intent, keep progress reporting honest, and respect theme independence.
- Corrected an overgeneralization in that rule set and in `suxilan-art-direction`: `My Wilderness`, typewriter motion, and dusk/tide/paper language belong to Dianchi Dusk. The archive-wide invariant is rigorous technical substance held together with warmth, human feeling, and artistic sensitivity—not one fixed visual skin.

## 2026-08-23 — PicList GitHub image-bed operational

- Backed up PicList's existing `data.json` and created three named GitHub upload configurations: `suxilan-covers`, `suxilan-notes`, and `suxilan-photos`.
- Reused the GitHub token already stored in PicList image-bed management without printing or copying it into the project.
- Set the active uploader to GitHub and restricted the local upload service to `127.0.0.1:36677`.
- Uploaded the permanent health marker to `imagebed/notes/operation-check.svg`; PicList returned the expected GitHub Raw URL and an independent HTTP fetch returned status 200 with matching SVG content.
- Hardened the helper to reject uploads unless the GitHub image bed and one approved named configuration are selected explicitly.

## 2026-08-23 — Dianchi professional surfaces technical baseline

- Rebuilt Dianchi as a typed art-direction package with explicit `immersive`, `archive`, `reader`, and `photography` surfaces; removed the second-theme candidate from the published runtime.
- Re-curated the homepage around the original Dianchi cover, `My Wilderness`, `记录、思考、探索`, the historical typewriter timing, collection-backed Notes, real series, optional validated timeline entries, and one photography window.
- Added one schema-validated Profile source shared by the homepage, About, and Timeline. Empty fields are hidden and no biography, employment, education, or project facts were invented.
- Replaced Starlight's public page shell with a site-owned Notes reader while preserving the existing `/notes/` and `/papers/` paths. The reader now owns metadata, context, table of contents, math, code, tables, figures, notices, and mobile overflow behavior.
- Corrected five stale internal references: two now resolve to canonical historical pages and three unpublished setup-page links are represented as pending material instead of dead links.
- Production build generated 37 pages. Internal-link audit passed. Browser checks passed at 390×844, 768×1024, 1440×900, and 2560×1440; the page itself does not scroll horizontally, while wide tables and formulas retain local horizontal scrolling.
- This is a technically validated joint review baseline, not an approved or completed first-theme design.

## 2026-08-23 — Typography, dark mode, and editorial-meaning correction

- Audited the previous “technically implemented” claim and recorded the remaining typography, color-mode, information-design, accessibility, performance, and visual-approval gaps in the dedicated Dianchi plan.
- Replaced the approximately 5 MB all-language display-font payload with a self-hosted 58 KB Newsreader Latin variable subset. The theme face is limited to fixed identity/editorial headings and preloaded with non-swapping display behavior.
- Removed unshipped Inter and JetBrains Mono names from production stacks. Dynamic Chinese and technical titles use the stable UI stack; the Notes title/body/headings use a separate reader stack and no longer inherit theme display typography.
- Added complete Dianchi dark tokens for archive and reader surfaces. System preference is applied before paint, explicit preference persists, and a keyboard-accessible footer control switches light/dark without placing controls on the immersive cover.
- Redesigned the three homepage communication surfaces: lead-plus-queue Notes desk, dark research-thread ledger, and a field-record Photography gateway with place, date, archive number, gallery entry, and original access.
- Rebuilt About as an editorial profile story with current focus, evidence rows, a contextual chronology entry, and icon-led social contacts. Added an explicitly marked content template so layout can be judged without presenting draft facts as confirmed biography.
- Reframed Timeline as Chronology: a record of stages, roles, problems, and outcomes rather than a generic third navigation door.
- Production build passed for 37 pages. Browser validation passed in light and dark at the target mobile, tablet, desktop, and wide-screen widths with no page-level horizontal overflow or console errors.

## 2026-08-23 — About, update stream, and photography editorial correction

- Replaced Newsreader with self-hosted Fraunces normal/italic Latin variable subsets for the Dianchi identity and fixed editorial headings. The Notes reader remains on its own restrained reading stack.
- Made the persisted light/dark control discoverable while keeping it separate from theme selection: it sits at the archive threshold below Home's immersive cover and in global navigation on inner pages. Dianchi continues to own both palettes.
- Reduced About to identity, two short owner-editable introduction paragraphs, and immediately adjacent branded GitHub, 500px, Email, and Xiaohongshu links. Removed placeholder education, experience, projects, achievements, and chronology navigation.
- Reinterpreted Homepage Timeline correctly as `Recent Updates`: Notes, paper readings, and photography entries are merged from source data and sorted newest first.
- Used `photo-abstract-editorial` to create `photography-editorial.webp`, preserving the Dianchi source image and adding a restrained abstract memory panel. The result is now the actual Photography gateway rather than an unused visual experiment.
- Production build again generated 37 pages. Browser checks confirmed the visible mode control, persisted dark state, simplified About semantics, branded social links, update ordering, 390×844 no-overflow behavior, and complete uncropped poster presentation.

## 2026-08-23 — Typography consolidation and photography candidate review

- Audited every active font variable and usage site together with the preserved Hugo typography module. The visible inconsistency came from using the display serif, native UI sans, and metadata mono across overlapping semantic roles, plus five obsolete alias variables.
- Replaced Fraunces with self-hosted Instrument Sans variable normal/italic files. One family now owns ordinary Latin identity, display, archive, navigation-adjacent, and interface roles; the liked monospace voice is restricted to technical microcopy, and Notes remains independent.
- Removed the unused Fraunces files and approximately 10.4 MB of duplicated LXGW Bright assets from the active source tree; historical copies remain in the preserved backup.
- Removed the theme/location name from the appearance control. Public `Dianchi` references now occur only in the cover's geographic register and the matching photography record.
- Retained the vertical preserved-photo editorial as candidate C and generated two landscape 5:3 Scene Distillation candidates: A uses a continuous horizon/water rhythm; B uses staggered fragments and observation marks. All three are real local WebP files and remain unselected.
- No candidate was uploaded to the image bed. Theme runtime derivatives stay local; the truthful public original remains in the PicList-backed image bed.

## 2026-08-23 — Homepage scale, dark-surface hierarchy, and footer cleanup

- Reduced the Dianchi homepage English display scale on desktop and mobile while preserving the two-line `My Wilderness` composition and historical typewriter behavior.
- Added named theme tokens for the Notes, Research, Updates, Photography, and Footer surface roles. Dark mode now separates these sections by controlled luminance and temperature instead of rendering them as one continuous black field.
- Removed the legacy page-level footer bridge, the footer's upward white glow, gradient/glass metric pills, and duplicate dark overrides. Rebuilt the footer as an open typographic register with a ruled edge and a dedicated warm terminal surface.
- Production build generated 37 pages. Browser review passed at the default desktop viewport and 390×844 in Dark mode; the homepage has zero page-level horizontal overflow, and the temporary responsive viewport was reset after testing.

## 2026-08-29 — Dianchi visual-skill comparison set

- Generated five local review samples from the same approved Dianchi cover using `photo-abstract-editorial`, `scenes-gathered-zine-v1-3`, `scene-distillation-zine-v1-3`, `gc-minimal-zine-poster-v0-3`, and `ian-xiaohei-illustrations`.
- Preserved each skill's native visual grammar and aspect-ratio intent so the comparison exposes real differences rather than five variants of one imposed layout.
- Stored the outputs and a source-policy matrix in `docs/design-reviews/dianchi-cover-skill-samples/`. They are not selected theme assets, are not referenced by runtime code, and were not uploaded to the image bed.

## 2026-08-30 — Horizontal gathered-scene photography gateway draft

- Used the owner-selected `scenes-gathered-zine-v1-3` direction as the primary image grammar and `gc-minimal-zine-poster-v0-3` only for restrained card/poster hierarchy.
- Produced a 3:2 landscape composition that preserves the Dianchi photograph, uses one hand-torn transition, and limits the lower field to coral reflection, graphite current lines, and a small internal title.
- Stored the lossless review PNG beside the skill comparison set and generated a 1536×1024, 240 KB WebP runtime derivative. Neither file was uploaded to the image bed.
- Rebalanced the homepage Photography surface around a wider editorial image while keeping record metadata, navigation, original access, and alternative text in HTML.
- Production build generated 37 pages. Browser QA passed at the default desktop viewport and 390×844: the 3:2 artwork remains complete, the page has no horizontal overflow, and the Photography surface retains its intended darkroom contrast in both site modes.
- Status: technically validated visual draft pending owner approval; not a completed first-theme deliverable.

## 2026-08-30 — Unified Notes reading-system baseline

- Audited eleven real long-form entries and the preserved Hugo implementation. All current bodies are technical notes or paper readings; no essay or photography-journal body was fabricated for visual testing.
- Rejected a two-template split. Added one optional semantic `kind` field for truthful labels while keeping typography, body measure, figures, technical units, navigation, and responsive behavior identical across content kinds.
- Rebuilt the reader hierarchy around a stable 46rem measure, smaller mixed-language title scale, stronger text contrast, restrained section rules, and a table of contents limited to the document's major structural depth.
- Added Markdown compatibility processing for migrated Hugo Notice, sidenote, and relref syntax. Production output now contains no raw Hugo shortcodes, and historical internal references resolve to canonical Notes paths.
- Restored image width, caption, attribution, and source-link metadata as semantic figures; wide tables are keyboard-focusable local scroll regions. Listing covers are no longer repeated automatically in article headers.
- Production build generated 37 pages. Browser QA passed at 390×844, 768×1024, 1440×900, and 2560×1440 in Light/Dark across a mathematical derivation, a code/formula-heavy Transformer note, and a paper reading with figures, notices, and wide tables. Page-level horizontal overflow and console warnings/errors are zero.
- Status: technically validated unified-reader draft pending owner visual approval and later verification with a real essay or photography journal.

## 2026-08-30 — Photography journal recovery and contents navigation

- Recovered the owner-authored `关于旷野` Markdown from the preserved Hugo Photography archive instead of fabricating a journal sample. Added a validated Photography collection, `/photography/background/` detail route, and index entry while preserving the original prose and image-bed source.
- Extended the legacy Markdown compatibility layer to render Hugo poem blocks semantically in the unified reader. This real Photography journal now validates the reader's non-technical content path, without creating a second reading template.
- Expanded the desktop contents rail from one structural depth to two. The rail highlights the current section during scrolling, marks it with `aria-current`, and automatically keeps the active link visible.
- Removed the hardcoded fixed coordinate and vertical field label from the shared plain-page layout. Geographic markers now remain available only as meaningful photography/cover metadata rather than appearing on About, Notes, and Photography indiscriminately.
- Production build generated 38 pages. Browser verification confirmed the Photography index and detail route, semantic poem and figure output, two-level contents, active-section tracking, and absence of the old coordinate markers.
- Status: technically validated correction; Photography index/detail art direction and final unified-reader visual approval remain open.

## 2026-08-30 — Professional reading hierarchy and renderer hardening

- Studied the information hierarchy of current Anthropic Research, Hugging Face, PyTorch, and Google DeepMind technical articles. Adopted their shared discipline—clear provenance, restrained contents navigation, explicit evidence units—without copying corporate visual identity.
- Replaced the overloaded Notes layout with a collection-agnostic `ReadingLayout`, three focused reading components, shared reading semantics, and separate shell/prose/technical-unit style layers. Removed two unused MDX presentation components that duplicated the active Markdown compatibility path.
- Added explicit H1–H6 hierarchy, semantic header metadata, code-language registers, footnote treatment, stable formula geometry, and refined table/figure/notice behavior.
- Moved KaTeX CSS from a runtime jsDelivr dependency into the Reading layout's local build, so formulas retain correct typography offline and the rest of the site does not load equation styles.
- Repaired eight owner-authored inline formulas using unsupported legacy delimiters, one KaTeX-breaking trailing backslash, and one stray backtick. A content diff confirmed that only rendering syntax changed.
- Added `npm run audit:notes`. The audit now fails on legacy math delimiters, unmatched display delimiters, rendered KaTeX errors, or exposed Hugo shortcodes.
- Production build generated 38 pages and the rendering audit passed. Browser checks passed at 390×844, 768×1024, 1440×900, and 2560×1440 in Light/Dark with zero page-level horizontal overflow, zero console warnings/errors, and local overflow retained for long formulas, code, and tables.
- Status: technically validated professional-reader revision pending owner visual approval.

## 2026-08-30 — Notes indentation, contents rail, and cover correction

- Replaced browser-dependent outside ordered-list markers with a controlled number track and normalized first/last paragraph spacing inside list items. Long mixed Chinese/English list entries now keep the number close to the text and align wrapped lines with the text column.
- Hid the desktop contents-rail scrollbar in Firefox and Chromium while retaining its internal `overflow-y: auto`, programmatic scrolling, active-section tracking, and keyboard-accessible links.
- A first cover-led grid incorrectly interpreted “do not display a cover for uncovered Notes” as “do not display uncovered Notes.” User review rejected that interpretation and the grid. The archive was restored to its complete chronological single-column register: covered entries receive a restrained right-side image, while uncovered entries occupy the full text width without an image placeholder.
- Added a dedicated article-threshold cover component. Covered Notes and paper readings show the complete cover without cropping; uncovered articles do not render an empty cover region.
- Production build generated 38 pages and the Notes rendering audit passed. Browser checks at 1440×900 and 390×844 confirmed zero page-level horizontal overflow, hidden-but-scrollable long contents navigation, one cover on covered articles, and no cover region on uncovered articles.
- Status: technically validated correction pending owner visual review with normal image-bed connectivity.

## 2026-08-30 — Reference-informed cover plates, shared margins, and image lightbox

- Compared current Anthropic Research, Stripe Engineering, GitHub Engineering, Vercel Blog, Hugging Face Blog, and Linear article surfaces. Adopted their shared separation of stable record hierarchy from optional imagery; did not copy their cards, branding, or page chrome.
- Kept all eleven Notes in one chronological register. Replaced the rounded, shadowed thumbnail box with a wider flat technical plate that preserves each cover's intrinsic ratio. Uncovered Notes continue as full-width text rows, and failed remote covers now remove their image region instead of leaving a blank or collapsed placeholder.
- Repositioned article covers as a ruled image band between provenance and prose. Landscape and portrait covers use natural dimensions within width/viewport-height limits and are never stretched, cropped, or background-filled.
- Implemented an initial site-level native-dialog lightbox for index covers and article images. Owner review rejected its coarse interaction and the way index imagery intercepted route navigation; the later `Notes editorial reconstruction and Reader darkroom` entry records its removal and replacement.
- Aligned Notes index, Photography index, reader grid, and global navigation to the same 1180px theme wrap. At 1440px their outer edges resolve to the same 130px margins; mobile retains 16px margins without horizontal overflow.
- Production build generated 38 pages and the Notes rendering audit passed. Browser validation covered 16:9 and 2:3 synthetic image ratios, 390×844 and 1440×900, Light/Dark, modal sizing, keyboard focus restoration, all eleven Notes, and six authored covers.
- Status: technically validated visual revision pending owner review.

## 2026-08-30 — Notes editorial reconstruction and Reader darkroom

- Reopened the Notes visual baseline after owner review rejected the thumbnail-led listing and coarse site-wide modal behavior. Studied Ge Yao's publication surface together with Distill, Bartosz Ciechanowski, Anthropic, Hugging Face, Stripe, and PhotoSwipe; adopted hierarchy and interaction principles rather than their branding or component shapes.
- Rebuilt the Notes index as one chronological editorial register. Each row is one article link; optional covers occupy a large, uncropped evidence field inside that link, while uncovered entries keep the same record hierarchy without an empty image region. Index covers no longer intercept article navigation with a viewer.
- Reworked the Reader threshold into a ruled provenance/header/cover sequence and kept all covers and prose figures at intrinsic ratio. Added a thin reading-progress signal and restrained one-time viewport reveals for major sections and evidence units.
- Replaced the native-dialog/site-wide lightbox with a Reader-owned PhotoSwipe darkroom. It supports fit/zoom/pan, mouse wheel and touch gestures, a quiet toolbar, caption and original-image access, opaque scroll-locked background, Escape/close dismissal, reduced motion, and focus restoration.
- Added decoded-image staging for the Dianchi cover while preserving `My Wilderness`, the original `记录、思考、探索` typewriter behavior, and its 500 ms delay / 100 ms character timing. The page never waits behind a splash screen.
- Production build generated 38 pages and the rendered Notes audit passed. Browser QA covered Light/Dark desktop, 390×844 Notes/Reader/viewer compositions, page-level overflow, viewer role and labels, Escape dismissal, focus restoration, and console warnings/errors. No visual phase is marked complete; owner approval remains open.

## 2026-08-30 — Cover de-framing and interaction correction

- Owner review rejected the remaining technical-plate lines around Notes list covers and the Reader cover. Removed the cover-local top/bottom rules, vertical marker, tinted container, padding frame, and expansion hint; each archive record now has only one quiet separator from the next record.
- Increased list-cover width and allowed the image itself—not a framed container—to occupy the right evidence field. Covered and uncovered entries still share one chronological hierarchy, and the entire record remains the route link.
- Enlarged the Reader cover beyond the prose measure while keeping it clear of the desktop context and contents rails. It is now a non-interactive article opening; only prose figures receive PhotoSwipe enhancement.
- Browser QA confirmed the revised desktop register, a 390×844 Reader cover, zero page-level overflow, no viewer link on article covers, and a working viewer on real prose figures.

## 2026-08-30 — Reader staging, original taxonomy, and figure separation

- Git and preserved-source review confirmed that `category`, `series`, and `tags` are original archive fields, while the public Type label was introduced during the unified-reader migration. Removed Type from the header and context UI; retained content kind only as an internal schema concern.
- Removed the left metadata rail. Moved clickable category, series, and tag links beneath desktop Contents, with an in-flow mobile rendering when the sidebar is hidden.
- Rebuilt the Reader grid around a 52rem opening column and a 46rem sustained-reading measure. A cover uses the temporarily free Contents column; the Contents/taxonomy rail fades in only after the cover is passed. Articles without covers show the rail immediately.
- Removed the Notes index's first-entry enlargement so every chronological record uses the same title and cover scale. Natural image ratios remain intact.
- Increased vertical separation between prose figures, removed figure-local framing, and verified client enhancement on eight real figures: article covers remain inert while prose figures open in the PhotoSwipe darkroom.
- Compared the official Hugo Stack demo's featured-image and PhotoSwipe/gallery model. Adopted its separation of opening cover and evidence viewer, not its card shell, rounded styling, or blog-template identity.
- Production build generated 38 pages and the Notes audit passed. Browser QA covered 2048×1040 and 1440×900 Light/Dark, 390×844 mobile, covered and uncovered readers, deferred Contents, live taxonomy routes, image separation, lightbox activation, and zero page-level overflow.
## 2026-08-31 — Reader sidebar separation and archive metadata controls

- Replaced the Reader cover width arithmetic with a bounded opening-stage frame and moved the sustained-reading body/rail into its own grid.
- Split the desktop sidebar into an independently scrollable Contents outline and a persistent taxonomy record; the taxonomy no longer moves inside the outline scroller.
- Fixed double encoding of already escaped image-bed URLs (`%20` → `%2520`), restoring the original Image Retrieval Tutorials cover without uploading or replacing the asset.
- Added typed optional article resources and validated Paper/Code rendering with the paper's real arXiv and GitHub sources.
- Ranked the Technical Archive overview by current content frequency, kept legacy `World Log` as historical data without promoting it to the overview, and made every per-entry tag navigable.
- Replaced the S favicon declaration with the existing public avatar and a versioned URL to avoid retaining the stale icon cache.
- Restored cover-aware sidebar staging after owner review: on covered articles, both Contents and the independent taxonomy record remain hidden until the cover has passed the reading threshold; uncovered articles expose the sidebar immediately.
- Verified and added Paper/Code resources for CricaVPR, NetVLAD, and SuperVLAD using their official arXiv or proceedings records and author repositories. The existing verified Image Retrieval Tutorials resources remain unchanged, so all four paper-reading entries now expose the same resource controls without duplicating links in page data.

## 2026-08-31 — First-theme and Archive Core technical closure

- Opened `docs/plans/FIRST-THEME-ARCHIVE-CLOSURE.md` and kept its completion status distinct from owner visual approval.
- Rebuilt Photography as an ordered asymmetric archive instead of a masonry feed or `World Sample` display. Recovered `关于旷野` remains a journal in the unified Reader; five owner-supplied photographs use a quiet image-first detail layout with intrinsic ratios and PhotoSwipe viewing.
- Generated deterministic 2400px WebP derivatives and 4800px public JPEG candidates with metadata stripped. PicList's GitHub uploader, named configurations, and stored token are valid, but the local HTTP service was offline, so no external upload was reported.
- Added 1280px and 1920px Dianchi cover derivatives to the typed theme manifest beside the 3860px and mobile sources. Browsers now choose an appropriate asset while preserving the near-4K option.
- Added canonical metadata, seven historical route aliases, static redirects, and a local cross-domain search over Notes, Papers, and Photography. Removed Starlight from the dependency tree and pruned its orphaned lock entries.
- Reconciled the preserved checkpoint's eleven articles with the current collection. Production audits cover unresolved internal routes, canonical links, legacy shortcode leakage, and formula-render failures.
- Browser checks passed on Home, About, Notes, Photography, and Search at mobile and desktop widths without page-level horizontal overflow. Covered Readers defer both Contents and taxonomy until the opening image has passed; standalone photographs retain their natural aspect ratios.
- Status: implementation and technical validation complete for this closure track; first-theme visual completion remains pending owner approval, and five public photography uploads remain pending PicList availability.

## 2026-08-31 — PicList automation and derivative-only photography policy

- Reconfirmed from PicList's official documentation and the installed application that routine uploads do not require UI interaction: both `PicList.exe upload <path>` and the loopback HTTP API are supported. The project continues to use the API because it accepts an explicit GitHub image bed and named configuration and returns structured results.
- Generated ten metadata-stripped WebP assets for five photographs: a 1280px preview and a 2400px display derivative for each. Uploaded them through `suxilan-photos`, then independently verified every filename and byte size through the public GitHub Contents API.
- Uploaded the four Dianchi responsive cover derivatives through `suxilan-covers` under the stable `dianchi-dusk-v1-*` naming scheme. The theme manifest and the `关于旷野` Photography record now share those remote cover assets without treating theme-cover and archive membership as mutually exclusive.
- Replaced the Photography `cover/original` transition model with `preview/display/externalUrl`. Listings load preview assets, detail surfaces and lightboxes load display assets, and the external action opens the owner's 500px work page rather than a raw original file.
- Matched the supplied public 500px pages to Dianchi, Lijiang, Siguniang Mountain, and Yantian Coast using their public page titles. Red Sail and Pelagic Marker intentionally remain without external links until their 500px pages exist.
- Removed the five untracked local Photography WebP copies after successful remote verification, reducing the website workspace by roughly 3.94 MB. Private masters and temporary generation batches remain outside the repository.
- Four generic `imagebed/covers/cover-*.webp` objects were created before the stable naming correction. They are not referenced and remain untouched pending explicit deletion approval.
## 2026-08-31 — Image-bed information architecture and PicList manager repair

- Audited all 41 public blobs under `Cloud-Image-alpha/imagebed` with paths, byte sizes, and Git blob SHAs.
- Confirmed five byte-identical duplicate groups: the four generic theme-cover derivatives and the timestamp-only duplicate of the Rope cover.
- Recorded a role-owned target tree and a machine-readable, proposal-only migration manifest. No remote object was copied, moved, overwritten, or deleted.
- Changed the derivative preparation contract so future Photography filenames retain the reviewed private-master basename and place scene semantics in the record directory.
- Diagnosed PicList's upload and cloud-manager configurations separately. Upload configurations were healthy; the GitHub manager's required `githubUsername` field was empty.
- Backed up `manage.json`, supplied the missing username and page size without printing or altering its token, restarted PicList, and verified the loopback upload service returned `alive` without new authentication or rate-limit errors.
- Upgraded and validated the installed `suxilan-imagebed` skill with naming, safe-migration, and PicList troubleshooting references. The skill explicitly forbids combined copy/delete operations and secret-bearing configuration output.
- A GitHub credential was inadvertently exposed in diagnostic tool output before redaction was tightened. Remote mutation is paused; the credential must be revoked and replaced in PicList before any migration batch proceeds.

## 2026-09-01 — Image-bed reference closure and migration preflight

- Audited every current Astro image-bed URL: 32 remote blobs are actively referenced across the theme manifest, eight Notes/Papers, the Dianchi journal, and five standalone Photography records. Nine blobs are unreferenced and explicitly classified.
- Recorded `DSC_4936_merged`, `DSC_6112`, and `DSC_6199` as the three available private-master identities; recorded Snow Ridge and Rock Water as 500px-derived sources and stored all provenance as validated, non-rendered Photography metadata.
- Classified the unused MulConv Adapter diagram under CricaVPR and the unused GPT-1 title image under legacy quarantine instead of deleting them.
- Expanded the migration manifest to account for all 41 public objects: 34 verified copy targets and seven owner-approved cleanup paths. The public preflight found zero missing sources, changed SHAs, or target collisions.
- Added credential-free URL export, source-reference audit, and a Git-tree migration tool. Copy and cleanup are separate commits; the tool verifies source and target SHAs and refuses remote mutation while the PicList token still matches the exposed backup.

## 2026-09-01 — Canonical image-bed migration execution

- Honored the owner's explicit credential-rotation confirmation without reading or comparing historical tokens. Added a deliberate trust flag that keeps credentials in memory and preserves all object/SHA/deletion safeguards.
- Copied 34 audited objects into the role-owned `themes`, `photography`, `content`, `shared`, and `legacy/quarantine` tree in remote commit `10a3b21d83069afe6b0d255267088a97e625e3c8`.
- Verified 34/34 target Git blobs and 34/34 public jsDelivr responses before changing the website.
- Migrated all active theme, Photography, Notes, and Papers references to canonical URLs. Production build generated 51 pages; built-site, historical-route, Notes rendering, and rendered image-reference audits passed.
- Removed only seven exact owner-approved redundancies in remote commit `f272626de7ff22c002d50f9ed97935e5b25979c0`. Final verification found all seven absent and all 34 canonical targets intact.
- Retained the 34 legacy migration sources as a recovery layer. Deleting them remains a distinct, future Phase B batch requiring exact owner approval.

## 2026-09-01 — Image-bed legacy-source cleanup

- Received explicit approval for the previously identified 34-path legacy migration-source batch.
- Re-ran source and built-output audits; both reported zero references to every legacy path. Revalidated all 34 old-source SHAs, sizes, and corresponding canonical recovery targets before deletion.
- Removed exactly those 34 legacy paths in remote commit `6a460082facd741b94d71406ee2370c96859b8a6`. No object outside `moves[*].source` in the frozen manifest was included.
- Post-cleanup verification reports 34/34 legacy sources absent, 34/34 canonical target SHAs intact, and 34/34 public jsDelivr URLs reachable.
- The canonical image-bed tree now contains 34 classified objects. All removed paths remain recoverable from Git history; history was not rewritten.

## 2026-09-01 — Quarantine cleanup and repository consolidation audit

- Removed the sole unreferenced GPT-1 quarantine object after confirming zero runtime references and its exact blob SHA. Remote commit `7991ed2d1d7f03452f56b0358d1c0bf99abe117d` is the recovery point; the canonical image-bed tree now contains 33 objects.
- Audited the repository before structural cleanup. The current working tree contains several completed product tracks beyond commit `5226232`, so a verified milestone must precede file movement or broad deletion.
- Identified stale README/content-operation paths, missing local-cache ignore rules, one-line CSS with 1,851-character lines, ungrouped lifecycle scripts, approximately 11.3 MB of tracked non-runtime cover sources, and approximately 11.5 MB of untracked design-review raster outputs.
- Corrected documentation facts and extended `.gitignore` for local caches, test/report output, environment examples, logs, and Windows metadata. Asset removal and script relocation remain separate reviewable stages.

## 2026-09-01 — Repository consolidation implementation

- Rebuilt and audited the full 51-page Archive Core, then froze the pre-consolidation state in local commit `6ef7ec4`; no branch was pushed and no deployment was triggered.
- Separated deployable source from workstation-only recovery material. Approximately 23 MB of redundant theme covers, Pelagic candidates, generated studies, and design-review PNGs now live under ignored `artifacts/`; the only tracked Dianchi raster is the 0.23 MB homepage gateway that the runtime imports.
- Grouped scripts by lifecycle under `audit/`, `assets/`, `imagebed/`, and `migrations/`. Removed one-time migration commands from the routine npm interface and documented every retained utility in `scripts/README.md`.
- Added `.gitattributes`, `.editorconfig`, a documentation map, an aggregate `npm run verify` command, and the same build-plus-audits contract to CI and Pages build jobs.
- Kept the ignored Hugo `backup/`, the migration manifest, compatibility plugins, aliases, and all current public content. This track changes repository ownership and maintenance only; it does not approve the first theme, publish the second theme, alter visitor copy, or deploy vNext.

## 2026-09-01 — Studio-prerequisite architecture and quality hardening

- Added a strict, executable front-end quality contract: Prettier, `astro check`, seven focused Vitest cases, a source-dependency audit, production build, route/canonical audit, Notes-rendering audit, and image-bed reference audit now run through `npm run verify` and CI.
- Replaced direct collection access in pages and the footer with typed Notes and Photography access modules. Shared route and taxonomy preparation now lives beside the content semantics instead of being repeated across pages.
- Made the Dianchi package own its CSS and font preload manifest. `SiteLayout` consumes the published theme contract and no longer imports Dianchi implementation files directly.
- Added explicit component/layout props, removed obsolete presentation props, formatted source/config/scripts, and prevented formatting tools from rewriting authored content or living design documents.
- Upgraded Astro from 6.4.2 to 7.2.10 and the official Markdown integration to 7.3.0 after following the official v7 migration boundary. The complete 51-page verification contract passes with zero Astro diagnostics and zero known npm vulnerabilities.
- Audited tracked resources and ignore boundaries. The largest tracked runtime raster is approximately 240 KB; private masters, review studies, caches, build output, and local recovery material remain excluded. No remote image-bed mutation occurred.
- Applied the owner-confirmed Rock Water 500px destination to Red Sail and Pelagic Marker while preserving their independent derivative URLs and source identities.
- Jointly reviewed Home, Notes index, covered Reader, Photography index, and standalone details at 1440×900, 2560×1440, 390×844, and 768px, in Light and Dark where applicable. No page-level horizontal overflow or browser console errors were found.
- Found and fixed a real lightbox regression: the global image max-width rule constrained PhotoSwipe to thumbnail size. The viewer now exempts PhotoSwipe imagery and displays the natural 1169×345 evidence image at its correct fitted size; covers remain non-interactive.
- Corrected one RoPE emphasis delimiter boundary that was visibly leaking `**` into prose. No wording or technical content changed.
- Status: implementation and technical validation complete; final visual approval remains open and Authoring Studio has not started.

## 2026-09-01 — Notes Authoring Studio implementation opened

- Accepted Notes v1 as a local browser workstation rather than Electron/Tauri or a public CMS. Its preview must use the production Astro content and Reader pipeline.
- Limited v1 to Notes and Papers. Photography authoring remains deferred until its model is independently settled.
- Fixed the workflow boundary: ignored autosave, explicit conflict-checked repository write, controlled publication batch, selected-path local branch/commit, and no push or deployment.
- Fixed the image boundary: PicList retains credentials; every cover/figure upload requires an exact reviewed plan and independent public verification; remote delete, move and overwrite remain unavailable.

## 2026-09-01 — Notes Authoring Studio v1 implemented and technically validated

- Added a Preact/Vite/CodeMirror workstation with searchable Notes library, structured metadata and resources, 420 ms isolated autosave, Studio-only draft recovery, immutable public identifiers, controlled taxonomy, explicit repository writes, and exact-path multi-note Git batches.
- Added a loopback-only Fastify service with a per-session token, origin checks, atomic writes, lexical plus real-path containment, symlink avoidance, source-hash conflict blocking and comparison, reference-audited deletion, and local branch/commit support without push or deployment.
- Connected `.studio/render` to the Astro content collection only under `STUDIO_MODE=1`. Preview revisions wait for Astro acknowledgement, preserve the last successful render on failure, resolve relative links against the future public route, and use the production Reader in 390/768/1440 widths and forced light/dark modes.
- Added cover/figure selection, drag/drop and clipboard staging, EXIF/XMP warning, canonical destination plans, exact confirmation, PicList configuration selection, returned-object/public-URL validation, and unresolved remote-object records for partial, mismatched, or unverifiable uploads. No remote object was uploaded, moved, overwritten, or deleted during implementation.
- Added focused content, conflict, PicList containment and temporary-repository Git integration tests; added a Playwright Reader parity test; and added a production-isolation audit. CI installs the matching Chromium and now runs this complete contract through `npm run verify`.
- Technical validation passes: formatting, Astro diagnostics, Studio TypeScript, public and Studio unit tests, Playwright light/dark Reader smoke test, source architecture, 51-page production build, route/canonical audit, Notes rendering, image references, and production isolation.
- Status: implementation-complete and technically validated. Owner workflow approval remains open. Routine image upload remains disabled in practice until the two canonical PicList presets receive separately authorized marker uploads and public verification.
- Added a credential-blind PicList configurator, backed up the active local `data.json`, and created `suxilan-content-notes` (`imagebed/content/notes/`) plus `suxilan-content-papers` (`imagebed/content/papers/`) in PicList's named GitHub configuration list. The active uploader selection and all remote objects were unchanged; Studio continues to report `PicList plan only` until both marker checks are separately authorized and recorded.

## 2026-10-09 — Image-library rules and mapping prepared; execution pending

- The owner approved simplifying the target image bed to `covers/<year>/`, `figures/<year>/`, and `photography/<work>/`, with the same placement rules for manual PicList uploads and agent operations. Image bytes, formats, and the complete existing collection must be preserved.
- Prepared `docs/plans/IMAGEBED-LIBRARY-RULES.md`, the full human-readable `IMAGEBED-LIBRARY-MAPPING.md`, and `scripts/imagebed/library-migration-plan.json`. The planning-only generator uses public GitHub GETs and never reads credentials or mutates remote state.
- Froze 34 images totaling 12,383,248 bytes at remote commit `7b036aa9b2a9a296c457b0838131e38f027fe198`: 7 covers, 13 figures, and 14 photography derivatives. Every row includes its blob SHA, byte size, naming evidence, URLs, and current source references. All four dynamically assembled theme references and the new draft cover are included; the unused CricaVPR figure is retained.
- Independent validation confirmed complete one-to-one coverage, 34 unique targets, unchanged extensions, consistent total size, and unchanged remote inventory. Existing filename timestamps are retained; otherwise the earliest traceable path commit supplies a documented historical timestamp.
- Computer Use initialization failed with `windows sandbox failed: helper_unknown_error: setup refresh had errors`, including after a session reset. The owner selected preparation of rules and mapping only, with UI work deferred until tool recovery.
- Status: planning complete, execution not started. No image was downloaded, uploaded, transformed, moved, overwritten or deleted; no PicList settings or site image references were changed. Manual UI workflow verification, migration, site/UI acceptance and final skill authoring remain open. An API upload alone cannot satisfy the required human UI upload acceptance.

## 2026-09-01 — Studio preview compilation separated from autosave

- Owner testing exposed visible preview shaking. Runtime diagnostics traced it to two coupled loops: the 420 ms draft autosave rewrote Astro's active render entry and navigated the iframe through transient revision mismatches, while the preview `ResizeObserver` measured dimensions that its own child sizing could change.
- Kept fast crash-recovery autosave under `.studio/drafts/`, but removed every renderer and iframe side effect from that path. A dedicated “Compile preview” action now writes an immutable revision-addressed mirror, waits for Astro acknowledgement, and only then swaps the iframe; editing merely marks the current preview as out of date.
- The last successful preview remains visible during compilation and after compilation failure. The preview stage now observes its content box through one animation-frame update with equality guards and no internal stage scrollbar, removing the size-feedback loop.
- Clarified the portability contract after owner review: Studio source, tests, launchers, shared schemas and operating documentation are maintained in this GitHub repository; only drafts, compiled revisions, temporary assets and recovery state under `.studio/` remain machine-local. “Local” describes execution and data exposure, not source ownership.

## Image library phase one

34 destinations verified against original blob SHA, size and CDN availability. Website and Studio now use the three-category policy. Separate human UI acceptance, old-path cleanup and deployment are pending. See [execution inventory](./plans/IMAGEBED-LIBRARY-MAPPING.md).

## Seven-work photography refresh

Six records updated from supplied masters and coastal-walk added as No. 07. All 14 new CDN responses verified against local blob SHAs. Verified removal of 24 approved photography paths in image-bed commit dcf2ff965a1748be305d284b28c0b6929ee656d6. Article images and the dedicated homepage cover remain available. Website deployment is separate.

## 2026-12-04 image-library preflight

Updated the compact Dianchi cover to the master-derived 1440px preview. All 22 replacement CDN files matched the Git tree by SHA and size. Local source and build have zero references to the candidate paths. The read-only preflight preserved the live site, all 58 image files and the local PicList presets. See the [review list](plans/IMAGEBED-FINAL-CLEANUP.md).

## 2026-12-05 — Photography chapters, local preview

The homepage chapter index and gallery share the same three opening photographs. Horizons contains nine works, Encounters six and Footprints eight. Each wall opens with the lead print and continues in pairs on desktop or a single column on mobile. The Room and full-screen viewer follow the selected chapter. The earlier Chinese category links resolve to the new chapter URLs.

Chrome checks covered all 23 images at 1440 × 900 and 390 × 844 in both color modes, including row alignment, Room frame changes, full-screen keyboard navigation, focus restoration and the journal link. Seven unit tests, the 74-page build and five audits passed. Astro diagnostics still report three missing Starlight modules in the existing footer component. The sixteen new works use local preview assets. Visual approval and remote publication are pending.

### Homepage triptych and two-column walls

The local preview now shows the three chapter photographs together. At 1440px the prints share a 233.83px height across the 1180px homepage measure. Each chapter wall uses two 571.28px columns. Footprints opens with the Dianchi journal and its reading link, followed by seven prints. The 390px layout presents each work at its natural aspect ratio in a single column.

Chrome loaded all 23 photographs in both viewport sizes and color modes. Checks covered the chapter links, both outer edges, shortest-column placement, Room and PhotoSwipe sequences, Escape focus restoration and the journal route. The unit tests, production build and five audits passed. Publication and owner visual approval remain pending.

### Continuous homepage photography section

The three chapter entrances run down the page within the same measure as Selected Notes. Neighboring photographs overlap with a vertical fade. On desktop each photograph blends into the theme background toward its chapter name. The three names use locally hosted Instrument Serif Italic with the arrows aligned in a separate column. On phones the title sits at the lower edge of the picture. The section uses the same three representative images and chapter URLs. The change is available in the local preview for owner review.

### Homepage triptych restored for review

The homepage again presents the three chapter covers at equal height with Instrument Sans captions below the photographs. Mobile uses a single column with space between prints. The two-column chapter walls and the Footprints journal opening remain available in the local preview.

### Widescreen homepage chapters (Plan C)

The homepage preview now stacks three independently framed panoramic links inside the Notes measure. Each cover uses its own focal point. The narrow layout uses taller crops, and the chapter galleries retain the original aspect ratios. Owner review is pending.

## 2026-12-05 — Pages release and repository cleanup

- Published all 23 photography records. Verified the 32 new web derivatives against their CDN bytes and checked the three chapters, Room navigation and journal on the live site.
- Fixed Studio pane preferences reverting on immediate reload. Eight local repetitions passed, followed by successful remote Build check and Pages runs on `78db1d8`.
- Removed the retired photography gateway asset, unused visitor counter and MDX wrappers, stale gallery and Notes selectors, and the duplicate Hugo importer. The migration tool remains under `scripts/migrations/`; the Markdown pipeline continues to render notices and sidenotes.

## 2026-12-05 — Notes summaries and themed comments

- Restored authored cover images and summaries to Notes lists, with responsive image/text layouts.
- Restored Giscus for published Notes/Papers and About only, with verified legacy discussion mappings and separate Dianchi light/dark styles.
- Kept comments outside article content and excluded them from Studio previews. Owner approved the local result for publication; deployment verification follows the release.

## 2026-12-06 — Dianchi cover opening (local review)

- Added a 48px, 180-byte inline WebP placeholder from the approved cover, matching the desktop/mobile focal points. Preconnect and responsive image preload match the visible hero request.
- Moved cover readiness out of shared PageMotion. Loaded and decoded images fade in with a single desktop settling movement; the placeholder is removed after completion. Title tracking and the center rule animate independently of network waiting. The existing subtitle timing is preserved.
- Local checks: delayed image requests at 390/1440, reduced motion, repeat navigation, and failed image requests; typecheck, seven unit tests, 74-page build and architecture/site/Notes audits passed. Visual draft awaits owner review; not published. Real network latency improvement has not been benchmarked.

### Opening timeline refinement (local review)

- Reloads play the full 2.1-second aperture/dawn sequence even when the image is cached. Same-session internal returns use a 450ms fade. Title and rule enter at 420ms/720ms; the approved full-opening subtitle delay is now 1050ms, retaining 100ms per character.
- The shared photo scene keeps placeholder and full-resolution framing synchronized; slow downloads retain the placeholder until the decoded image completes its 550ms takeover. Completed opening animations release clipping, scaling and brightness.
- Verified cached reload, internal return, delayed image delivery and mobile overflow. This remains a local visual draft, not a published change.

### Image presentation and Room loading (local review)

- Added decoded, in-view image fades for homepage chapter photographs, gallery prints, Notes covers and article figures. Reduced-motion preferences bypass these fades; text and formulas are unchanged.
- Room retains the current frame until the requested image loads and decodes, ignores stale navigation completions, and warms the next image unless data saving is requested. Failed image requests preserve the current frame with a status message.
- Chapter changes use a short fade. Desktop/mobile rapid navigation and delayed-frame handoff passed; typecheck, build, seven unit tests and architecture/site/Notes audits passed. Local draft awaits visual approval.

### Darkroom exposure revision (local review)

- Replaced the visible-image dimming effect with offscreen-only pending exposures; initial visible images remain static. Explicit chapter changes prepare their new images before paint. Error/reduced-motion/slow-network paths release hidden states.
- Homepage chapter entrances combine aperture, exposure and delayed title reveal, releasing all temporary animation properties afterward. Gallery images stagger; Room uses a 650ms dissolve and subtle settling movement, while view changes use 320ms fades.
- Removed automatic reader-body reveal attributes; Notes/Papers body, formulas and code remain static. Theme skyline and About signature have independent quiet entrances.
- Local 390/1440 checks passed for pending-to-done states, initial visible images, rapid Room navigation, view switching, reduced motion, reader isolation and overflow. Typecheck, build, seven unit tests and architecture/site/Notes audits passed. Owner visual review remains pending.

### Owner approval for publication

The owner approved the combined cover-opening and darkroom-exposure revision for publication on 2026-12-06. The release is subject to full local verification and the Pages deployment checks.

### Post-release report reconciliation (local follow-up)

- Reproduced mobile chapter navigation overflow (404px content in a 358px container). Responsive label sizing/tracking now fits at 320px and 390px without reducing the 44px link height.
- Added the actual Marcellus font URL to homepage-only preloads. This reduces late font discovery; it does not guarantee zero fallback paint on every network.
- The reported light-mode white text was not reproduced: real toggle and reload checks at 390/1440 resolve floating navigation, Recent links and footer brand to #1e1a1d. No speculative color overrides were added.
- Corrected the roadmap to reflect the already published motion release and owner approval; Reader and Studio acceptance remain distinct. The owner approved these follow-up fixes for publication on 2026-12-06; the release is gated by full verification and Pages deployment checks.

### 2026-12-06 — Reader refinement and Studio v1.5 (local implementation)

- Reader now owns its light/dark semantic colors and accepts an optional theme colophon through the registry. Legacy inline marks use mode-aware palettes, TOC labels strip Markdown emphasis, code blocks have copy feedback, and essays use modest spacing adjustments. Only identified diagrams receive dark-mode brightness reduction; photography colors are unchanged.
- Studio defaults to a shared-pipeline Live Markdown preview, with optional proportional scroll sync and explicit production Reader compilation. Compiled refresh restores scroll through a parent-origin-checked handshake; referrer-based origin detection was rejected after Vite reload testing exposed a self-referrer race.
- Editor/cover paste and drop stage raster images locally. External imports restrict HTTPS downloads to DNS-pinned public IPv4 destinations with bounded size/time/redirects. A pending-assets panel prepares exact paths and metadata-stripped copies, confirms one batch, and persists verified replacements per item. Concurrent writes and stale manifests are rejected. No remote upload, token handling change, website publication or automatic deletion was performed.
- Visual acceptance and real PicList preset activation remain open. This entry describes local implementation, not owner approval or a published release.

Validation: full `npm run verify` passed (7 site tests, 66 Studio unit tests, 5 browser tests, 74-page production build and all audits). The final focused browser regression also covers one-step image undo/redo, the publication-to-assets-panel handoff, preset-disabled confirmation and preserved Live/production scroll. Reader screenshots at 1440×900 and 390×844 in both modes show no horizontal overflow; CricaVPR's identified pipeline resolves to brightness(0.92) in dark mode and code copying returns the exact text. Screenshots remain ignored under `artifacts/reader-v15/` and `artifacts/studio-v15-writing.png`.

### Mobile cinematic loading correction — local validation

- Reproduced the published mobile cover selecting the remote 3860px candidate at DPR 3; delayed CDN delivery left only the tiny blurred placeholder.
- Added a same-origin 1920px mobile cover with mutually exclusive mobile/desktop preloads; preserved existing focal points and desktop sources.
- Touch devices no longer hide gallery/chapter content while awaiting decode. Mobile opening uses opacity rather than full-screen filter/scale/clip animation. A 1200ms fail-open guard releases the initial title if module startup is delayed.
- Local Chromium iPhone 13 emulation with image CDN blocked: local cover loaded, title visible, all chapter links visible, no horizontal overflow. Unit tests (7), production build (74 pages), architecture/site/Notes/images/Studio-isolation audits pass. Not yet published or validated on a physical phone.

### Photography mobile loading review — 2026-12-07 (local)

- Room's load/decode wait is now bounded at 12 seconds, with a quiet loading message after 400ms, an explicit retry action on failure, and the previous frame retained while navigating. New chapters expose their first frame immediately rather than leaving every frame hidden.
- Pending frame callbacks remain request-scoped; switching chapter/view or selecting another frame supersedes previous work. Touch Room transitions avoid the extra image-scale animation. Loading feedback overlays the stage rather than moving its controls.
- Mobile browser verification covers delayed delivery, timeout, retry, three chapters, Wall/Room and image viewer. Screenshots are under `artifacts/mobile-review/`. This is local implementation and simulated-phone verification, not a published change or physical-device approval.

### Mobile release and Reader/Studio review — 2026-12-07

- Published only mobile cover/gallery fixes as `77861fb` on `main`. GitHub Build check and Pages deployment succeeded (runs 47673587280 / 47673587266). Live mobile verification with the image CDN blocked loaded the same-origin 1920px cover; gallery retry controls are present. Reader/Studio v1.5 work remains local.
- Reader TOC now uses UI sans-serif with stronger top-level link contrast; code-copy controls sit beside the language label on the right. Article frontmatter/content has not been rewritten.
- Studio opening a document establishes a persisted baseline: read-only navigation neither autosaves nor adds the note to the batch. Actual edits still save and enter the batch. Live preview mode switching was already working in the current implementation; a regression test now verifies the dark surface explicitly.
- Live preview containment protects horizontal scrolling for long formulas/code; sync moved into the toolbar and is absent in review-only mode. File selection uses accessible styled controls, cover settings show a thumbnail, common workflow labels use Chinese, and outline display strips inline Markdown markers without changing source locations.
- Added browser regression coverage for clean opening, actual-edit autosave, dark preview, horizontal formula/code scroll, sync visibility and readable outline headings. Final visual approval remains with the owner; these authoring/Reader refinements have not been published.

### WeChat mobile gallery follow-up — published 2026-12-07

Released `24f27ae` from the isolated mobile release worktree. Pages run 47675985255 and Build check 47675985211 succeeded. Live Chromium and WebKit phone simulations each verified all 23 Wall images and all 23 Room selections while blocking jsDelivr and forcing decode() never to resolve. Mobile previews now ship as verified generated Pages assets; no private masters or full-resolution image-bed files were uploaded/changed. The owner reported WeChat showing only the first image; normal-network simulations did not reproduce the exact device failure, so actual WeChat acceptance remains pending owner testing at `/photography/?v=24f27ae`.

## 2026-12-07 — 高清手机摄影交付与即时选片

- 手机采用公开 preview 原尺寸 AVIF q64/effort5；原字节 WebP 兜底，胶片条独立 160px 高 q76 WebP；未操作远端图床，未提交私有原片。
- 23 张 AVIF：总 3,818,968 B、平均 166,042 B、最大 447,187 B；WebP：总 5,866,884 B、平均 255,082 B、最大 731,844 B；缩略图：总 138,132 B、平均 6,006 B、最大 15,096 B。AVIF 实际节省约 35%，非固定 40–55%。
- 手机选片立即更新目标帧与高亮；150ms 延迟加载提示、请求序号保护、真实比例占位、相邻帧预载；单列重排批量写入。
- 完整 verify 通过；Chromium/WebKit 390×844、CDN 禁用、decode 悬挂下，23 张 Wall/Room 均通过。Fast/Slow 3G 下未下载图片快速选片即时响应，最后目标帧完成约 1.6/6.2 秒（本地节流测试，含页面进入与人为图片门控，不是线上首帧 SLA）。
- 待用户微信真机验收；模拟浏览器验证不等于真实微信内核验证。

## 2026-12-07 — 摄影馆渐进交付（本地实现，未发布）

- 用内联 LQIP → 540px fast WebP → 原 preview 尺寸 q82 WebP 替代移动 AVIF。高清任务限 2 个，并支持 5 秒超时后一次 CDN preview 回退；切帧取消不再需要的高清任务。原图床与母本未改动。
- Room 先切换选中态/画面，不等待任一图片；Wall/Room 双级失败后提供局部重试；胶片条也有内联底图，断网不显示破图图标。
- 23 张实际总量：LQIP 原字节 5,068 B、内联 data URI 7,309 B；fast 583,628 B；hd 5,104,716 B；thumb 138,132 B。未承诺固定秒开或所有屏幕点对点锐度。
- Chromium/WebKit：23 张全图片阻断底图、23 张高清失败/超时备用源、正常三层接力与 Room 连续切换通过；Chromium Slow 3G（50 KB/s、400ms）显示过渡图并允许部分帧升级，最大高清请求并发 2；重试恢复通过。
- 模拟缺少 IntersectionObserver/AbortController 时 23 张 fast 展示与 Room 可用；桌面确认仍选 display-2560。完整 verify 已通过；等待作者本地视觉审阅与微信真机验收，不代表已上线。

## 2026-12-07 — 首页共享图片组件回归修复（本地）

摄影馆新增渐进包装层误伤首页电影横幅：原图已加载，但原有负 z-index 图片被 LQIP 覆盖，新容器还改变了网格排版。非渐进用途恢复原生 picture 结构，渐进包装只在摄影馆启用。补入首页 1440/390 深浅模式回归检查，验证真实加载、图片与横幅同高、标题居中且无渐进包装残留。Chromium/WebKit 通过；尚未发布。

## 2026-12-07 — 评论区视觉精修（本地，待作者审阅）

移除回复区冷色底与外框，保留轻细左线；日期默认无下划线、身份标记去胶囊，收紧评论与代码块间距，统一辅助控件颜色并保留键盘焦点。仅修改主题评论 CSS，不改评论内容或交互。构建及站点审计通过；真实 Giscus iframe 的 1440/390px 深浅模式已核验背景、边框、日期、身份标签、焦点与横向溢出，尚未发布。

## 2026-12-07 — 图片加载调度收口（本地验证，未发布）

- Wall 改为 IntersectionObserver 300px 提前缓冲，不再在常规观察回调中逐图读取几何位置。滚出视口保留已开始的高清下载，切卷/Room 换帧仍取消失效请求；并发上限继续为 2。
- LQIP 在构建期预模糊，移除图片组件运行时 blur/scale。23 张内联 data URI 合计由 7,309 B 降至 4,881 B，fast/hd/thumb 的尺寸和质量不变。
- 首页封面手机端不再阻塞等待 decode，桌面等待上限 800ms，成功 load 后保持高清接管；字体、构图和动画设计未改。
- 7 项单测、类型检查、74 页构建及架构/站点/Notes/图片引用/Studio 隔离审计通过。Chromium/WebKit 的 23 帧图片阻断、备用源回退、正常渐进接管与快速 Room 切换通过；Chromium 50 KB/s、400ms 弱网通过。
- 新增调度回归：Chromium/WebKit 验证视口外提前请求、滚出再回不取消/不重复下载，以及 decode 悬挂时封面仍可显示。另以 CDN 阻断 + decode 悬挂复测两内核的 23 张 Wall/Room。
- 已同步至主工作区；未发布，仍待作者视觉和微信真机复测。上述浏览器功能验证不代表真实手机帧率测量。


## 2026-12-08 — Unified article migration

Owner approved a clean break: all prose lives in `src/content/articles/<slug>.md` and routes to `/notes/<slug>/`, including paper readings, essays and photography journals. Photography retains metadata only, with optional `article` references and independent detail routes. The former split article directories and redirect map are removed. Studio uses flat IDs, kind filtering and the same poem renderer in Live and compiled previews. Earlier records of legacy route compatibility are historical and superseded. Local recovery drafts remain private; pre-existing source conflicts are preserved. Technically validated with the complete npm run verify pipeline: 74 unit tests, 7 browser E2E tests, production build and all audits passed. Content comparison preserved all original prose and all 23 photographic asset references. Nine local drafts were migrated; seven existing source conflicts remain protected. No deployment or remote image operation was performed.

## 2026-12-08 — Local Giscus CSS delivery repair

Astro 7 development served the bare theme URL as an HMR JavaScript module and blocked cross-site subresources. Comments now request direct CSS in development; an exact public-stylesheet allowlist serves the three comment styles before the development guard, with Giscus-only CORS/preflight handling. Source and Studio routes retain their existing protections. Real Giscus browser verification passed in light and dark modes (expected colors, zero comment top border, no stylesheet request failures). Unit tests and production build passed; not deployed.

## 2026-12-08 — All-screen progressive image delivery (local)

- Release `d98c7f5` successfully deployed the unified article migration and comment-theme repair. The clean-install draft initialization failure was fixed and both remote workflows passed.
- This follow-up changes loading rather than the approved typography or opening choreography. Home cover now preloads generated 720px / 1280px same-origin previews (approximately 26/65 KB), then fades in the unchanged final mobile/desktop source. Photography banners and desktop Wall/Room now share progressive delivery; desktop starts with the verified same-origin preview and upgrades to remote display.
- Base images fade in over 220ms with their LQIP fading out. HD upgrades run independently of base completion, at low request priority with at most two active jobs, a 400px observation buffer, current/next Room preparation and a 30-second attempt bound. Room changes immediately on desktop as well as mobile. Per-photo retry replaces the unused global waiting/error UI. Room backing stays dark in both color modes.
- Full verify passed (77 unit tests, 7 Studio E2E tests, production build and audits). Chromium desktop/mobile passed HD-blocked, fixture-backed HD success, Fast/Slow 3G checks; WebKit passed blocked and successful upgrade checks. Existing 23-photo blocked/fallback/normal/slow gallery regression passed. CDN fixtures test ordering and failure handling, not real CDN speed or physical WeChat performance. The final removal of dead waiting UI passed type check and rebuild.
- No remote image changes or publication of this follow-up; owner visual and physical WeChat review remain open.


## 2026-12-10 — Studio publication entry (local)

Added a Chinese publication review dialog, exact article/target confirmation, full verification before push, temporary-index selected-file commits and GitHub Pages status polling. Source and draft drift, remote movement and verification failures block publication. Unrelated staged changes remain intact. Existing image-batch authorization gates remain unchanged. The article identifier is explicitly labelled; local candidate writing is separate from publication. adaLN remains an author-controlled draft; no real publication or remote image operation was performed in this implementation.

## 2026-12-10 — Studio slug clarity and draft-only deletion (local)

- The new-draft form now labels the identifier in Chinese, gives an `adaln` example, states that it becomes the filename and `/notes/<slug>/`, and lists the lowercase/digit/hyphen/underscore rule. The metadata form shows the identifier read-only with the same explanation, so the field is easy to find without implying it can be edited in place.
- The AdaLN article and its local draft were renamed from `sd` to `adaln`. Title, prose, cover and publication state are unchanged; no site references to the old route were found. The stale local verification script/backups under `.studio` were left as historical artifacts.
- Added audited deletion for isolated local drafts: the server refuses any draft that has a project source or is not `draft: true`, and the UI requires an audit, an exact `DELETE DRAFT <id>` entry, and a second confirmation before removing the draft JSON and its staged assets. Repository deletion is likewise restricted to `draft: true` content with its existing typed plus second confirmation.
- Type checks pass. The Vitest runner in this environment fails before any test executes for every pre-existing suite as well, so the new deletion guard was verified directly with a Node type-stripping run. Browser E2E, production build and owner workflow approval remain open; no deployment or remote image operation was performed.

## 2026-12-10 — Studio duplicate-instance preview diagnosis (local)

Diagnosed a stuck compile preview: two Studio instances were running in the same workspace and shared the `.astro` content store. Compiled revisions were written to `.studio/render/`, but neither Astro dev server loaded the new entries, so `/__studio/preview` kept returning 404 `Studio preview is waiting for a valid draft.` All stale processes were stopped. The orchestrator now refuses an implicit second instance when a Studio API already answers on the default port range; explicit port assignments used by E2E remain allowed. Format and Studio type checks pass. The owner should restart a single `npm run studio` from a normal terminal; no repository content or remote asset was changed by this diagnosis.

## 2026-12-10 — Studio figure captions and ordered-list numbering (local)

- The toolbar **图片 URL** form now accepts an optional **图注** alongside URL and alt. Insertions generate the site's existing `标签 || caption=图注` image title, so the Reader renders a semantic `figcaption` and the image viewer reuses it. An empty caption keeps the previous plain image form. Caption text is normalized so `||`, `;` and quotes cannot break the Markdown title. The resource panel remains limited to staging and upload confirmation.
- Ordered lists interrupted by display formulas were splitting into separate `<ol>` elements. Although Markdown emitted `start="2"` / `start="3"`, the reader's custom counter reset every list to 1. A dedicated `rehype-list-start` adapter carries authored `start` values into an inline `counter-reset`, preserving the existing marker styling. It is registered in both the public Astro processor and Studio's separate Live Markdown processor, so both previews agree with the compiled Reader.
- Added regression tests for list starts and caption generation. Format and Studio type checks pass; the Vitest runner in this environment still fails before executing any suite, so the rendering path was verified directly through both Markdown processors. No deployment or remote image operation was performed.


## 2026-12-12 — Studio publication recovery review

Publication jobs now persist in ignored `.studio/publications/`; restarting the service preserves the commit and deployment links and marks interrupted jobs for manual remote verification instead of repeating a push. Failed progress queries release the UI from its waiting state. Article-only publication now blocks changed or untracked production dependencies (including taxonomy), avoiding validation of local code that would not be included in the confirmed article commit. Five local-repository publication tests pass, including staged-file isolation, failed verification, stale plans, dependency drift and restart recovery. Actual author-confirmed remote publication remains unverified; this review did not publish content or upload images.

Full `npm run verify` passed after this review: 86 unit tests, 8 Studio browser tests, production build and all audits. Restored angle-delimited image URLs in the caption insertion helper and removed an obsolete whitespace-sensitive title assertion. Real GitHub publication, physical author acceptance and PicList live upload validation remain open.


## 2026-12-13 — Publication and draft lifecycle interaction revision (local)

Reorganized writing, preview, metadata, Article Management, global publication and advanced image/Git tools. Publication review now summarizes destination, URL and exact scope; source comparison is collapsed, task feedback survives dialog close and browser refresh, and network-progress retries do not masquerade as publication failure. Article-only confirmation includes only its used additive taxonomy entries, preserving unrelated local terms. Duplicate plan confirmation reuses one job. Draft removal uses a revision-checked review and identifier confirmation, stores ignored local recoverable backups and exposes a global restore dialog. Online withdrawal and remote image deletion remain separate unsupported operations. Owner visual review remains pending.


Verification: complete verify passed (92 unit tests, 9 browser E2E tests, build and all audits). Subsequent menu/status polish passed type checking and all 9 browser tests again; the final additive-taxonomy ordering case passed the focused 12-test publication/trash suite. Real local adaLN publication preparation now reaches exact one-file confirmation without pushing; desktop 1440 and 1280 review/management screenshots were inspected. Only the four previously authorized production dependencies were committed as `f0b4c35` and pushed; Build check and Pages deployment both succeeded (runs 49104086158 and 49104086142). adaLN was not committed or published, and no real author draft or remote image was deleted. Studio lifecycle changes remain local pending owner review.

## Studio 图片管理与发布衔接

图片管理独立于高级工具。发布前可同时审阅本地封面、正文和 HTTPS 外链，明确选择保留或转存外链。按发布副本内容合并重复项，复用本机记录时重新核对 CDN 字节。无待移除元数据时保留原始字节。PicList 支持从 Windows 开始菜单启动，首次验证使用独立清单，测试不再写入真实验证记录。

本地检查 deepmetric-1 时识别一张封面和一张外链，两张保持原始字节。草稿 SHA-256 未改变。1440px 和 390px 弹窗无横向溢出。自动测试模拟上传和部署。真实上传、部署与作者验收待确认。

## Studio 跨设备启动

主站历史中已有 adaLN（7b7468c）和深度度量学习（b1fa866）两次作者发布。补齐 Studio 写作、图片管理和发布源码，以及 Windows 启动入口、跨平台安装命令和首次启动时的摄影缓存准备。统一 Markdown 正文写入的换行符，避免 Windows 工作副本与 Git 仓库间仅换行符不同。主站仓库不接收本机编辑副本、暂存图、回收站、私有摄影原片或上传凭据。

独立检出发现 Windows 会将 TSX 和 HTML 转成 CRLF，导致发布前格式检查失败。已在 .gitattributes 固定 LF。首次安装已从公开来源校验 23 张摄影预览并生成本地衍生图。此次换机验证不上传图片。

## 2026-12-26 — 同仓库加密同步和换机验证

作者选择使用同一公开仓库内的独立密文分支，取代此前草稿只留本地的安排。主站和 Studio 由 main 恢复。草稿通过本机随机生成的独立口令恢复。同步不切分支、不使用工作区暂存区，不会把草稿放入 Astro 的内容目录。PicList 检查命令只报告预设和匹配状态。

独立 Windows 克隆运行了首次安装和两轮完整验证，最近一轮通过站点 9 项、Studio 89 项单元测试及 10 项浏览器测试。68 个 HTML 页面通过构建审计，图床远端目录核对覆盖 68 个路径。隔离的 Git 测试覆盖双机恢复、口令错误、篡改、误删缓存、回收站、离线和同稿冲突。实际草稿分支已建立并复核密文，未上传图片。真实第二台设备的作者验收和新设备的 PicList 上传验证仍待进行。

主站提交 `2fe8f22` 通过 GitHub 两项工作流，线上首页、文章、搜索、摄影和代表性静态文件可访问，Studio 与密文路径均返回 404。清理测试克隆时发现编译预览会在默认草稿目录留下编辑副本。现将浏览器测试使用的草稿、暂存图和回收站改到 `test-results/studio-workspace/`。复跑 10 项浏览器测试通过，核对默认草稿文件哈希未变，独立测试目录中存在编译产生的副本。另通过 4 项同步及回收站测试。

重新从已部署的 `6531a6c` 克隆并执行换机命令，验证隐藏输入和错误口令拒绝。一次摄影预览下载暂时失败，手动重试后成功。补充双来源退避重试并将安装完成标记提前到图片下载之前。隔离模拟了网络异常、同大小错误内容及第三次正确响应，验证仅缓存正确字节，第二次读取无需网络。

## 2026-12-26 · 体验精修与编译预览复测

首页沿用原封面、三幕标题和打字机时序。Selected Notes 主条目的日期与正文间距在 1440、1024、821 像素下由约 72、89、124 像素收至 22、15、12 像素。摄影标题悬停改用变换，Chromium 本轮记录一次布局。修复 320 像素下浏览器字号从 16 放大至 32 像素时的遮挡，补齐 404 站内链接、About 学术入口和空分类处理。

14 篇文章的手机目录逐篇跳转通过。390 像素视口下 RoPE 正文起点约为 572 像素。九张公开封面的 480 像素档合计 172430 字节，本地缩略图不回传图床。搜索以已发布文章生成，命中章节可直接跳转。摄影页使用稳定作品标识保存章节和视图，章节与视图切换可返回，逐张浏览不堆积历史记录。

独立测试复现编译文件落盘后 Astro 仍返回 404。新增一次内容刷新、版本核对和限时诊断，测试镜像移到测试工作区。Studio 模式的 Astro 服务关闭自动整页热刷新，避免已编译预览被异步导航替换。普通站点开发与 Studio 编辑器的热更新保留。浏览器测试增加窄屏可用高度、回收站弹窗和暂存图缩略图检查。

Windows 独立副本通过 `npm run verify`，站点 9 项、Studio 90 项单元测试和 11 项 Studio 浏览器测试通过，68 页构建、归档浏览器检查、公式和生产隔离检查通过。未改线上图床，未提交草稿。当前为本地技术验证，作者视觉与真机验收、远端工作流仍待确认。

## 2026-12-28 · 搜索正文与首页动效

搜索在构建时用 parse5 读取已发布文章经 Astro 渲染的 HTML，保留正文、标题、图注和行内代码，跳过公式、代码块、隐藏内容和提示框自动标签。14 篇文章的搜索页由 279687 字节降至 216593 字节。英文和数字按词边界匹配，中文保留子串搜索。Chromium 中 `RoPE` 命中两篇相关文章，排除了 SuperVLAD 中的 `improper`。新增测试覆盖混合查询、直接跳转到「前置数学理论」及返回时保留查询。

标题沿用原开场时序，改用等比缩放和透明度。1440 像素视口下，标题动画同期的页面布局次数在本次采样中从 53 次降至 4 次。1440 和 390 像素下的标题定格一致。Recent 同时进入视口的五条记录已同步淡入，Notes 筛选控件增加 0.2 秒颜色过渡。未改打字机、摄影构图或原文。

Windows 独立副本通过 `npm ci` 和 `npm run verify`，包括站点 14 项、Studio 90 项单元测试、11 项 Studio 浏览器测试、68 页构建及各项审计。Taste Skill 对本轮样式检查无失败，保留标题下方装饰线的延迟。另抽查八页时，动效检查把评论加载 15 秒后的单次提示判为定时文本，文案检查仍报告文案模板、文章用语、图注与重复奖项标题等项目。以上未改动，作者视觉、真机及线上验收仍待确认。

## 2027-01-02 · 阅读、摄影、About 与换机验证

目录和搜索从同一份渲染结果提取含公式的章节名，保留已发布锚点。桌面目录调至 12.8 与 12 像素，手机保持 14.4 像素。文章开头重复的封面让位给保留图注和出处的正文图，日期相同只列一次。摄影详情收紧无标题作品的页眉，Room 复制链接跟随当前作品并处理键盘焦点。About 的社交入口改成文字链接，手机常规宽度为两列。首页、原文和图床均未改动。

从 GitHub 的 `7494701` 新克隆，运行 `studio:setup`、构建及独立 Studio 测试，准备 23 张摄影作品的预览和 9 张文章缩略图，验证了保存与编译预览。随后在该副本验证本轮代码。Windows 的 `npm run verify` 通过 19 项站点与 90 项 Studio 单元测试、11 项 Studio 端到端测试、68 页构建和各项审计。换机说明补充了如何核对历史副本。测试使用隔离的草稿，未恢复个人密文或上传图片。

Taste Skill 对阅读目录、摄影详情、About 和手记复查了 1440、1024、768、390、320 像素宽度。保留 About 的移动端页面标识与档案标签。Chromium 另检查了 23 张作品在 Room 中的操作区布局、切图复制与历史返回。此处记录发布前的技术验证，真机与微信仍待实测。
