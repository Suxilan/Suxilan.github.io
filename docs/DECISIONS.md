# Decision Log

## D-001 — Product identity

The project is a personal digital archive connecting technical thought, photography, and personal trajectory. It is not a theme demo or a combination of blog, docs, and portfolio templates.

## D-002 — Framework direction

Keep Astro as the static, Git-native base. Starlight may remain temporarily for migration, but it will not own site identity or final layout.

## D-003 — Theme independence

Each theme is an independently art-directed package derived from its own cover. Themes share a compatibility contract, content schemas, routes, settings interface, and stable Notes reader; they are not required to share homepage composition, materials, or visual grammar.

The archive-wide invariant is the coexistence of rigorous technical substance and warm, human, aesthetically sensitive expression. Dianchi-specific copy, `My Wilderness`, typewriter motion, dusk/tide/paper metaphors, and composition remain first-theme decisions rather than automatic requirements for future themes.

## D-004 — Theme controls

Do not place theme or appearance switching controls on the immersive homepage cover. A future low-interference settings surface may expose only reviewed `published` themes. Draft and reference covers never enter visitor controls.

## D-005 — Implementation order correction

Selecting the buoy photograph did not authorize designing the second theme. The early Pelagic implementation was an architecture spike and is not an approved design. It must be removed from the homepage runtime and retained only as an unstyled future reference until the first theme is complete.

## D-006 — Photography assets

Keep photographic originals outside the website repository. Serve reviewed web derivatives for page performance and allow explicit original viewing in Photography. Default to stripping GPS and exposing only approved metadata.

## D-007 — Image bed

The existing source is `Suxilan/Cloud-Image-alpha/imagebed`, operated through PicList. Prefer PicList's local API or executable so GitHub credentials remain in PicList. Do not store tokens in the website repository, skills, command arguments, or logs.

## D-008 — Writing and release

Author in a local Studio using the production renderer. Drafts use branches and CI artifacts; GitHub Pages remains the production host. Legacy content is republished only after review, and historical URLs receive explicit compatibility mappings.

## D-009 — Internal rationale is not public copy

Product positioning and art-direction language guide implementation; they are not visitor-facing slogans. Do not invent a voice for the owner or explain the intended atmosphere in homepage prose. Preserve established copy and request approval before introducing new narrative text.

## D-010 — Approval-aware completion

A successful build, responsive check, or first visual composition is not completion. Visual phases remain drafts until their full exit criteria pass and the owner approves the result. Progress reports must distinguish prototypes, technical validation, and approved design.

## D-011 — Professional evidence before theme rhetoric

The Dianchi cover remains immersive, but the homepage after the threshold is organized around source-backed Notes, profile facts, projects, trajectory, and approved photography. Theme language may shape composition and materials; it may not invent methodology, biography, or a public persona.

Homepage curation stores references and order rather than duplicate titles or summaries. About and Timeline share one validated profile source. Empty profile fields do not render.

## D-012 — Typography ownership and color mode

Every theme owns its identity/display typography, interface text role, metadata role, and both light and dark palettes. A font name may enter a production stack only when the project ships it or intentionally relies on an identified native fallback. Theme fonts must not leak into Notes reading headings or body text.

The active theme owns the homepage stylesheet and typography roles. Dianchi uses Instrument Sans for the mixed-case cover title, section headings and signatures, native sans serif for the Chinese caption, and Cinzel for the homepage photography chapter titles. Technical microcopy retains the existing monospace role; dynamic Chinese falls through to the stable UI stack. Notes keeps its separate restrained reading stack. Light/dark preference is independent of theme choice. The control stays off the immersive cover: Home exposes it at the archive threshold, while inner pages keep it in global navigation.

## D-013 — About and chronology are editorial records

About introduces the person through a concise profile story, current focus, selected evidence, and contact identities. Chronology exists to make stages, roles, problems, and outcomes inspectable; it is not a generic navigation door and is not automatically equivalent to a résumé. Temporary layout content must be visibly marked as a template until confirmed.

## D-014 — About is concise; Timeline is a publication stream

This supersedes D-013 for the current public surfaces. About is limited to a short owner-authored introduction and nearby icon-led social links. It does not need to display a résumé, project ledger, achievements, chronology, or placeholder professional evidence.

On the homepage, `Timeline` means recent publication activity: Notes, paper readings, photography posts, and future archive entries merged from their source collections and sorted newest first. It is not a personal-life chronology. The unused `/about/timeline/` route may remain for compatibility until routing cleanup, but it is not linked from About or Home.

## D-015 — Dianchi photography gateway uses a preserved-photo editorial

The first-theme photography gateway uses `photo-abstract-editorial`: the approved photograph remains materially intact while a restrained, source-derived memory panel supplies the artistic transition into Photography. Poster skills may influence composition, but the website must not replace photographic evidence with a decorative redraw.

## D-016 — Theme names are internal; visual candidates remain candidates

The theme identifier and name are implementation vocabulary, not recurring visitor-facing decoration. The location name appears publicly only when it identifies the cover photograph or a photography record; appearance controls, archive sections, navigation, and general metadata remain location-neutral.

The vertical preserved-photo editorial remains a valid asset but is not accepted as the homepage gateway because its 2:3 geometry produces excessive page height. Two 5:3 `scene-distillation-zine` candidates are stored beside it for review. They are illustrative interpretations and must be paired with access to the truthful source photograph. No candidate enters the homepage until the owner selects it.

## D-017 — Dark hierarchy and footer closure are theme surfaces

Dianchi dark mode does not invert the Light palette into a continuous near-black page. Its homepage sections use a deliberate luminance and temperature sequence: raised archive surface, green-black research ledger, quiet update ground, darkest photography field, and a warmer terminal footer. These roles belong to the theme package and must be expressed through named tokens rather than page-local dark overrides.

The former footer treatment combined a page-level bridge gradient, an upward white glow, glass-like metric pills, and another footer background. Those stacked layers obscured the content-to-footer boundary in Light and collapsed in Dark. The footer is now an open typographic register separated by rules and its own surface. Broad footer glow, blur, and cross-section overlay are not part of Dianchi's current material grammar.

## D-018 — The Dianchi photography gateway uses a horizontal gathered-scene composition

This supersedes D-015 for the current homepage gateway. The selected visual direction keeps the approved photograph truthful, uses one visibly hand-torn boundary to enter a sparse paper-and-pencil memory field, and borrows only the restrained hierarchy and negative space of editorial cards and posters. It does not turn the whole webpage into a poster.

The generated artwork contains only its internal image-title mark. Record metadata, navigation, original-image access, accessibility text, and responsive behavior remain live HTML. The 3:2 landscape derivative is integrated as a visual draft and remains subject to owner review; it is not uploaded to the image bed or marked approved by implementation alone.

## D-019 — Notes uses one stable reader across content kinds

Paper readings, technical notes, essays, and photography journals share one professional long-form reading system. Content kind may alter the truthful document label, archive filtering, and available metadata; it does not select another typography, body measure, technical-content grammar, or decorative page skin.

The reader's restrained artistic character comes from proportion, whitespace, rules, scarce accent color, and the relationship between text and evidence. Formulas, code, tables, figures, captions, notices, sidenotes, and citations retain the same semantic and responsive rules across kinds. A future real essay or photography journal must validate the same system; no fabricated sample is used as evidence of completion.

## D-020 — Contextual markers and navigation must carry meaning

Coordinates and field-record labels are content metadata, not global decoration. They may appear with a photograph or location record when they identify real approved context, but they must not float across About, Notes indexes, or unrelated archive pages. The generic fixed coordinate and vertical field label are therefore removed from the shared plain-page layout.

Long-form contents navigation exposes the document's principal heading depth and one subordinate depth. It tracks the current section while scrolling and keeps the active entry visible inside the contents rail; deeper headings remain in the article hierarchy without turning the rail into a full document dump.

The recovered owner-authored `关于旷野` Markdown is a Photography journal entry. It lives in the Photography collection and uses the same stable long-form reader as technical writing, while its archive route and truthful photographic metadata remain Photography-owned.

## D-021 — Professional reading is provenance plus evidence

The professional Notes baseline follows the shared information discipline observed in Anthropic, Hugging Face, PyTorch, and Google DeepMind technical publishing: establish content type, title, deck, publication provenance, and a bounded contents outline before asking the reader to process dense evidence. This is an information-design principle, not authorization to copy a corporate layout or visual identity.

The reading implementation is divided into semantic derivation, shell composition, continuous prose, and evidence-bearing units. Formula correctness is enforced at source and rendered-output levels. Source edits may repair Markdown/KaTeX delimiters, unmatched syntax, and emphasis markers; they may not silently rewrite explanations or technical claims.

## D-022 — Note covers are optional archive evidence

The main Technical Archive always preserves the complete chronological record. An authored `cover` may accompany its entry, but a missing cover removes only the image region: it must not hide the article or generate a decorative placeholder. Index composition remains a restrained archive first, not a cover gallery.

Covered entries repeat their cover once at the article threshold while preserving the complete image ratio, so paper diagrams, title pages, and technical illustrations are not cropped. This cover is distinct from an evidence figure inside the prose and does not acquire an invented caption or source.

## D-023 — Archive images keep their ratio and remain secondary to records

The Notes index keeps one chronological reading order whether or not an entry has a cover. A cover occupies a restrained auxiliary plate with no forced aspect ratio, crop, or inflated card treatment; entries without a cover retain the same textual hierarchy and use the available width. This follows the mixed-media archive discipline seen in mature engineering publications rather than turning Notes into a gallery.

Notes and Photography index surfaces align to the theme's shared page wrap. The reader shell uses the same outer edges while keeping its independent body measure and side rails. Article covers sit after title provenance and before prose and preserve intrinsic ratio within a viewport-bounded area.

Index imagery remains route navigation: clicking a Notes cover enters the Note, and clicking a Photography cover enters its journal or detail page. Article covers are large, quiet opening images rather than interactive evidence and do not open a viewer. Image enlargement belongs to prose figures and Photography detail imagery, which use one keyboard-operable PhotoSwipe darkroom with fit/zoom/pan, captions, original access, Escape dismissal, reduced-motion support, and focus restoration. A listing must never unexpectedly intercept navigation with a lightbox.

## D-024 — Reader staging follows authored metadata and reading phase

`category`, `series`, and `tags` are owner-authored archive metadata and remain navigable. They belong beneath the desktop contents rail, with an in-flow mobile fallback when the rail is unavailable. The migration-added `kind` field may remain an internal content-model distinction, but `Technical Note`, `Paper Reading`, or another derived Type label must not appear as if it were original owner-authored metadata.

The Reader uses a wide opening stage and a narrow sustained-reading measure. When a cover exists, it may occupy the main column plus the temporarily unused contents column; the contents/taxonomy rail stays hidden until the reader passes the cover, then enters as a sticky navigation aid. Without a cover, the rail is available from the opening viewport. Notes index records share one typographic and image scale—the newest entry is ordered first but is not visually inflated merely because it is first.

## D-025 — Reader navigation separates outline from classification

The desktop Reader sidebar contains two independent regions. `Contents` owns the only internal scroll area and dynamically follows the active heading. Owner-authored category, series, and tags form a separate persistent record beneath it and never move with the contents scroller. The sidebar begins structurally after the optional cover rather than being hidden with cover-dependent width calculations.

When a cover exists, the complete sidebar remains visually absent while the cover still occupies the reading viewport and enters only after the cover has passed the reading threshold. This visibility staging affects the sidebar as a whole; once present, taxonomy remains independent from Contents scrolling. Articles without a cover expose the sidebar immediately.

Article covers use an explicit opening-stage container bounded by the Reader frame; no component may synthesize cover width by adding guessed sidebar and gutter values. Already encoded image-bed URLs are preserved instead of being encoded twice. Notes may expose optional typed external resources such as Paper, Code, Repository, Demo, or Dataset; absent resources render nothing.

The Technical Archive header is a frequency-ranked overview rather than a complete taxonomy dump. Individual record tags remain navigable. Low-frequency legacy labels such as `World Log` stay valid historical metadata and retain their archive route, but do not automatically occupy the primary index overview.

## D-026 — Photography is an ordered image archive, not a sample wall

The Photography index uses an asymmetric editorial grid with one explicit reading order. It may borrow the visual breathing room of a masonry layout, but it does not become an endless feed, a card collection, or a `World Sample` display. Images keep their intrinsic ratio; interface framing and metadata remain subordinate.

Photography journals with owner-authored prose continue through the stable Reader. Standalone photographs receive a dedicated image-first detail surface and may open the shared PhotoSwipe darkroom. Missing location, date, camera, or narrative fields remain absent. Previously supplied cover candidates may appear as photographs, but doing so does not publish or begin their themes.

## D-027 — Public photography uses derivatives plus a 500px destination

Full-resolution photography JPEGs remain private and do not enter the website repository or the public GitHub image bed. `Cloud-Image-alpha/imagebed` stores only metadata-stripped web derivatives: a lightweight preview for archive listings and a larger display version for the detail surface. The explicit external action points to the owner's 500px work page and does not promise or expose a raw original file.

Theme-cover and Photography membership are independent dimensions. A photograph may supply a theme cover and still remain a first-class Photography record. Runtime cover derivatives belong under `covers/<theme-id>/`; Photography derivatives belong under `photos/`, even when both derive from the same private master.

## D-028 — Public assets preserve source identity and migrate in two phases

This supersedes the legacy `covers/`, `notes/`, and `photos/` directory convention for newly prepared assets. Semantic record names classify directories; they do not replace the identity of a photographic master. Public photo derivatives retain a reviewed original basename or private-catalogue asset ID, followed by an explicit derivative role and size. A theme derivative and a Photography derivative from the same master therefore remain traceable without becoming the same runtime object.

The target tree separates identity assets, theme runtime art, Photography records, article-owned content, shared evidence, operational checks, and legacy quarantine. Existing URLs stay live until a manifest-driven copy has passed blob-SHA, size, public-URL, build, and reference verification. Deleting old paths is a separate owner-approved batch; no tool may combine copy and deletion into an apparent rename.

## D-029 — Repository weight follows runtime responsibility

The website repository owns source code, authored content and metadata, small identity assets, shipped fonts, and deterministic visual assets that are actively required by the build. Private photographic masters, large source photographs, unselected visual studies, generated comparison batches, caches, and local recovery archives live outside the tracked tree.

An image is not kept locally merely because a page once used it, and it is not uploaded publicly merely to avoid making a storage decision. Runtime derivatives belong in the classified image bed; a small generated artwork may remain tracked when it is an intentional, build-required part of the approved composition. Before removing any large tracked source, verify its runtime references, canonical remote derivatives, and a recoverable private or Git-history source.

Operational scripts are grouped by lifecycle: routine audits, asset preparation, image-bed operations, and completed migrations. A completed migration manifest remains immutable evidence; one-time mutation helpers should not masquerade as routine authoring commands. Mechanical formatting, file relocation, and behavior changes are separate review steps.

## D-030 — Local artifacts are recovery material, not deployable source

After the Archive Core passed production, route, Notes, and image-reference audits, local commit `6ef7ec4` froze the complete pre-consolidation state. Redundant tracked theme-cover copies and the unpublished Pelagic candidate were then moved into ignored, role-specific `artifacts/` directories. They remain available on this workstation and in Git history, but the site build does not depend on them.

The only tracked Dianchi raster outside the public image bed is the small gathered-scene Photography gateway that is imported by the homepage. Design-review PNGs and unselected generated studies remain local. This reduces repository weight without treating local movement as authorization for remote deletion, theme publication, or second-theme implementation.

## D-031 — Front-end quality uses dependency direction and executable boundaries

The archive does not imitate backend object-oriented structure merely to claim SOLID compliance. Astro pages are composition roots; typed content-access modules own collection reads and filtering; pure helpers own derivation; components own stable presentation units; layouts own page shells; theme packages own their manifests, fonts, tokens, light/dark surfaces, and art direction. Pages may not bypass the access layer, and public layouts may not import a concrete theme implementation.

These boundaries are executable rather than aspirational. `npm run verify` checks formatting, Astro/TypeScript diagnostics, focused unit tests, source architecture, the production build, canonical and historical routes, Notes rendering, and image-bed references. Dependencies use exact versions and a declared Node floor. The project moves to Astro 7.2.10 before Studio work because the official v7 migration passes the complete 51-page contract and removes all known npm audit findings; no forced security fix or unverified major upgrade is accepted.

Visual quality remains a separate judgment. Passing the quality gate proves that public behavior and boundaries are technically stable; it does not approve Dianchi, Notes, or Photography art direction on the owner's behalf.

## D-032 — Studio v1 is a local Notes workstation using the production renderer

Authoring Studio v1 is a repository-owned, loopback-only browser application coordinated with an Astro development server. Its source, tests, launchers and shared schemas are tracked and portable across the owner's development machines; only `.studio` runtime state is machine-local and ignored. It does not reproduce Markdown rendering in its own preview: Studio-mode content mirrors enter the same Astro collection and are rendered by the same Reader layout and plugins as public Notes. Studio code and routes do not enter normal production builds.

Autosave belongs to ignored `.studio` state and does not compile or refresh the Reader. Preview uses an explicit Overleaf-style compile action that creates a revision-addressed render mirror; edits mark the visible revision stale, compilation failure preserves the last successful preview, and opening a Note does not silently start a renderer. Repository content changes only through an explicit, conflict-checked write. Publication batches may create a local `studio/notes-*` branch and exact-path commit, but Studio v1 does not push or deploy.

## D-033 — Studio writing is Markdown-native visual editing, not a second document model

Studio's primary surface is a custom Typora-style editor. Visual and Source modes are two presentations of the same CodeMirror Markdown string: Visual mode renders headings, emphasis, code, equations, tables and image URLs in place; Source mode reveals the complete Markdown/MDX text. Toolbar actions are deterministic text transactions against that source. Studio must not introduce a rich-text AST, HTML round-trip, block database, or serializer that can rewrite owner-authored formulas, shortcodes, MDX, comments or Git diffs.

The production Reader is a separate Review mode, not a permanently mounted third column. Review remains manually compiled through Astro and is the authority for final rendering parity. Visual mode optimizes writing speed and structural comprehension; it is never allowed to claim production equivalence or replace the Reader validation path.

The first release covers Notes, Papers and their article-owned images. Photography authoring is deliberately deferred until its content and publishing model are approved. The interface must not expose a disabled or speculative Photography product.

PicList remains the credential boundary for image uploads. Studio presents an exact target plan, requires explicit confirmation, verifies every returned public object, and never deletes, moves or overwrites a remote object.

## D-034 — Studio uses a mature WYSIWYG engine behind an archive-owned Markdown contract

D-033 correctly established canonical Markdown, a separate Source escape hatch, and the production Reader as final authority, but its custom CodeMirror-decoration implementation did not reach the interaction stability or writing efficiency expected of a Typora-class editor. The implementation mechanism is therefore superseded: Visual uses Milkdown Crepe's maintained ProseMirror editor core for selections, history, clipboard behavior, block operations, tables, code blocks, images, and inline/block LaTeX. Source remains CodeMirror, and Review remains an explicit compile through Astro.

This does not authorize a generic editor to redefine the Archive's syntax. An archive-owned codec and compatibility suite bridge the public Markdown dialect to visual nodes and back. Visual initialization and internal normalization are forbidden from writing a draft; only a recent user input transaction may update canonical Markdown. Existing `$$` display math is mapped to the editor's native LaTeX block without interpreting equation contents and is restored on serialization. Legacy Notice, sidenote, relref, figure metadata, MDX and other custom forms require explicit adapters or a protected-source fallback before Visual may claim complete coverage.

The persisted document remains Markdown rather than HTML, JSON, a block database, or ProseMirror state. Any syntax that cannot round-trip safely remains editable in Source and renderable in Review; it must not be silently simplified. The mature engine supplies editing behavior, while the Archive owns syntax compatibility, theming, content management, PicList, draft safety, and Git lifecycle.

## D-035 — Studio prioritizes editing and publication review

The primary workflow is selecting an article, editing it, reviewing the production Reader and explicitly saving it. Taxonomy maintenance, Git batches and deletion are secondary tools, collapsed under advanced management. Studio shares public prose styles and adds semantic adapters only for authored constructs that need editing behavior. A matching color palette alone is not rendering parity.

The D-034 timing heuristic is superseded by editor document-change observation after initialization, with explicit suppression for external controlled updates. Draft writes are serialized, and explicit repository writes flush the current editor snapshot first. Acceptance must exercise real edits and reopen the saved result; checking that a math node exists is insufficient.

## D-036 — One renderer, source-first editing

The owner-approved Overleaf-style workflow supersedes the visual-editor mechanisms in D-033 through D-035. CodeMirror edits canonical Markdown/MDX with deterministic formatting commands; the isolated Astro Reader is the only rendered review surface. Studio does not maintain a parallel visual AST, serializer, prose-style bridge or approximation of the public renderer. Both earlier visual engines and their exclusive dependencies are removed rather than hidden behind dormant modes.

Split, source-only and preview-only views share mounted editor state so switching does not discard undo history. Autosave stays separate from explicit compilation. A serial storage queue orders draft saves and compile snapshots; preview results are tied to article identity and content fingerprints. Compiler failure retains the last successful revision. Browser tests must exercise editing, saving, reopening, toolbar actions and comparison against public Reader content, not only mounting an editor.

## D-037 — Live writing preview and confirmed staged-image publishing

Studio v1.5 supersedes the manual-preview-only restriction in D-032/D-036. Markdown remains the sole source of truth. The default Live pane uses the same Markdown, math and legacy-block plugins and Reader styles inside a script-disabled iframe; it is a writing aid, not a claim of full Astro/MDX parity. Explicit compilation and Ctrl/⌘+Enter still use the real production Reader. Proportional bidirectional scroll synchronization is optional; compiled refresh restores the last reading position through an origin-checked message bridge.

Pasted, dropped and explicitly imported external images remain in ignored `.studio/assets/staging/`. Publishing requires a concrete per-batch manifest, metadata choice and user confirmation. Each verified upload replaces only matching image destinations and the cover URL in an atomic draft save. Failure leaves that reference staged. Unresolved local assets block repository writes; public builds never serve Studio assets. Actual PicList uploads still require the existing separately verified presets. Reader typography/colors are owned by Reader semantic tokens; a theme may optionally supply a colophon resource through its typed contract.


## D-038 — Unified article storage and routes

Owner approved a clean break: all prose lives in `src/content/articles/<slug>.md` and routes to `/notes/<slug>/`, including paper readings, essays and photography journals. Photography retains metadata only, with optional `article` references and independent detail routes. The former split article directories and redirect map are removed. Studio uses flat IDs, kind filtering and the same poem renderer in Live and compiled previews. Earlier records of legacy route compatibility are historical and superseded. Local recovery drafts remain private; pre-existing source conflicts are preserved. Technically validated with the complete npm run verify pipeline: 74 unit tests, 7 browser E2E tests, production build and all audits passed. Content comparison preserved all original prose and all 23 photographic asset references. Nine local drafts were migrated; seven existing source conflicts remain protected. No deployment or remote image operation was performed.


## D-039 — Explicit article publication from Studio

Studio exposes a confirmed single-article publication plan targeting the public repository main branch. Preparing a plan writes the validated article as a local publication candidate; confirmation runs full verification, creates a commit containing only that article and pushes without force. A private temporary Git index protects unrelated staged work. Source/draft changes or remote advancement invalidate the plan. Git credentials stay in the existing credential helper. Public GitHub Actions status and the article link distinguish pushed, deployed and live states; polling failure never claims success. Images retain their separate exact-batch approval and unresolved staged references block preparation. This is a local authoring feature; deployment of the implementation and a real owner-confirmed publication remain separate acceptance steps.


## D-040 — Authoring lifecycle separates writing, local state and online results

The global publication entry and persistent task summary own online progress independently of the selected article. Editing and preview remain the primary work surface; explicit repository writes and draft removal live in Article Management. A local publication candidate is labelled as a project manuscript, never as proof of deployment. Review shows scope, destination and optional source comparison before confirmation. The publisher projects only new taxonomy entries used by the selected article onto the remote registry, preserving other drafts' additions locally; registry edits/deletions and application changes require separate synchronization. Duplicate confirmations reuse the existing job.

Draft removal is a revision-checked, reversible local operation: inspect the exact scope, type the article identifier and move to ignored local trash. The trash preserves manuscript and staged-image bytes and refuses to overwrite same-name work on restore. It neither withdraws an online article nor deletes remote images. Pending, blocked, failed and successful actions have separate visible feedback; closing the progress dialog does not cancel confirmed work. Technical tests do not replace owner approval of the revised interaction and visual design.

## D-041 — Encrypted draft sync in the public site repository

The owner chose an independent recovery code and a dedicated `studio-drafts` branch in the same repository. The only file in that branch is an authenticated encrypted snapshot. Each connected clone remembers the random key locally. The site continues to build from main. A frontmatter draft flag alone would expose the source through public Git history.

The editor writes locally first. Each clone compares local and remote records against its last successful sync. A conflicting edit stops the sync and preserves both copies. A stale editorial copy on a new device goes to local history. Previously published assets stay in the public image bed. Uploads require separate per-batch approval. Temporary images, private masters, credentials and PicList verification stay on the original device.

## D-042 — Preserve the opening figure and published section links

The Reader omits the separate cover when the same image opens the body, optionally after a single heading. The body figure keeps its caption, attribution and viewer. Intervening prose or a different image retains the separate cover. The Notes index still uses the declared cover.

The outline and search results share one plain-text rendering of math in headings. The original heading IDs remain stable for existing links. Search accepts ordinary digits and typographic subscripts.
