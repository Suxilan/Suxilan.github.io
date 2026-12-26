# Suxilan Authoring Studio — Notes v1

> Status: source/Reader consolidation implemented; regression and owner workflow review tracked below  
> Started: 2026-09-01

## Product boundary

Studio is a repository-owned author workstation for the Git-native static archive. Its source code, tests, schemas, launchers and documentation belong in this repository and synchronize through GitHub across development machines. Its services and data remain local: it is not a public CMS, a second stored document model, or a desktop wrapper. `npm run studio` starts a loopback-only control service and a Studio-mode Astro development server. The browser application edits the canonical Markdown string through CodeMirror source editing with formatting controls; Review compiles that string through the same content collection, Markdown/MDX pipeline, layouts, styles, fonts, scripts, and theme surfaces as the public site.

The portability boundary is explicit: `studio/`, shared schemas, launch scripts and tests are tracked; `.studio/` contains machine-local drafts, compiled revisions, temporary assets, session recovery and failure records and is ignored. Production builds do not bundle or expose Studio, but the development tool itself is a maintained part of the project.

Notes v1 covers technical notes, paper readings, essays, metadata, controlled taxonomy, external resources, article covers and figures. Photography remains outside v1 until its authoring model has been separately approved. Studio never rewrites prose, invents content, deletes remote assets, or exposes credentials. D-039 adds owner-confirmed single-article publication and deployment status to the original local-only workflow.

## Authoring states

1. A Studio draft is autosaved under ignored `.studio/drafts/` and leaves the Git working tree untouched. Autosave never triggers Astro or replaces the visible preview.
2. Source editing and the production Reader are shown side by side by default, with source-only and preview-only views. CodeMirror owns source, history, selection, syntax highlighting and search; deterministic commands provide formatting shortcuts without serialization. “Compile & review” or Ctrl/⌘+Enter creates an immutable render revision through Astro. Editing only marks the preview stale. Autosave and compile snapshots share a serial queue; failed compilation retains the previous successful output. Studio styles never enter the preview iframe.
3. Explicit “write to project” atomically updates the selected Markdown/MDX file after source-hash conflict detection.
4. A publication batch validates selected files, shows their Git diff, creates a `studio/notes-*` branch when requested, stages only the approved paths, and creates a local commit. The advanced local commit tool remains local. The primary publication entry now follows D-039: exact single-article review, full verification, confirmed push to main and Pages status monitoring.

Withdrawal sets `draft: true`. Permanent deletion requires a reference report, exact path, diff and a second confirmation.

## Notes images

Images are staged locally, classified as `cover` or `figures`, and assigned a canonical destination under `imagebed/content/{notes,papers}/<slug>/<role>/`. Studio presents the exact upload plan before calling PicList. It requires the GitHub uploader plus the canonical `suxilan-content-notes` or `suxilan-content-papers` configuration, verifies structured success and every public URL, and only then offers Markdown/frontmatter insertion.

No remote upload is implicit. Partial success is recorded as an unresolved remote batch; Studio never performs automatic remote deletion, move, overwrite, or rollback.

The local PicList configuration now contains `suxilan-content-notes` and `suxilan-content-papers` with their fixed canonical bases. Routine uploads remain operationally gated until a separately approved harmless marker file verifies each preset's nested path, returned URL and public access. Implementation and browser testing did not mutate the remote image bed.

## Exit criteria

- Existing and new Notes survive draft recovery, source conflict detection, explicit project writes and selected-path local commits.
- Formulae, MDX, code, tables, figures, captions, notices, sidenotes, links, light/dark surfaces and responsive widths render through the public Reader.
- Studio and `.studio` are absent from a normal production build.
- PicList failure, partial success and public verification failure cannot alter authored content.
- Unit, integration, browser and existing `npm run verify` checks pass before Notes v1 is reported implementation-complete.

## Validation record

On 2026-09-01 the original local service and three-pane workstation contract passed its technical suite. Owner workflow review then established that permanent source/preview columns still made everyday writing unnecessarily indirect. On 2026-09-02 the editor shell was replaced by one writing workspace with Visual, Source, Review and Metadata surfaces. A custom CodeMirror decoration layer proved the product shape but did not provide mature WYSIWYG behavior.

On 2026-09-17 Visual began migration to Milkdown Crepe while Source remained CodeMirror and Review remained the manually compiled production Reader. The first compatibility slice integrates the mature top toolbar, headings, emphasis, lists, links, images, tables, code, inline math, and an archive codec for `$$` display math. A user-transaction gate prevents editor initialization or internal normalization from writing isolated drafts. TypeScript and the Studio unit suite pass, but legacy Notice/sidenote/relref/figure metadata/MDX adapters, full-corpus round-trip fixtures, complete browser regression and owner workflow approval remain open. Studio v1 is not implementation-complete.

This validation does not constitute owner workflow approval and does not authorize a PicList upload. Photography remains outside v1.

## Current consolidation — 2026-09-29

The owner approved returning to source/Reader separation to prioritize exact publication rendering and reliable editing. This supersedes the visual-editor mechanisms in the historical validation record above. Both visual implementations, their codec/adapters, CSS bridge and direct dependencies have been removed. Formula, Notice and multi-selection command transactions have dedicated regression tests. Image and link insertion use a URL form; the source itself remains authoritative. Owner acceptance, expanded failure-path/browser coverage and dependency-security remediation remain open.
