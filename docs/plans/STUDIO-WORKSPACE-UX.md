# Studio writing workspace — 2026-09-29

Status: implemented and under owner workflow review. This is a workspace refinement,
not another editor or renderer migration.

## Contract

- Keep CodeMirror source as the editable document and Astro Reader as the only final preview.
- Autosave and compilation remain separate. Layout changes must not compile or rewrite content.
- Borrow Overleaf's adjustable workspace organization, not its PDF-specific rendering model.
- Put writing and compilation first; reveal metadata, assets and Git operations only when needed.

## Implemented

- Adjustable library width and editor/preview ratio, pointer and keyboard controls, double-click reset.
- Local layout/font preferences with bounded values and a reset action; no document content in preferences.
- Collapsible library and source-heading outline with direct cursor navigation; fenced code is excluded.
- Focused source mode with return to the previous view.
- Cursor/selection/character status, undo/redo, search/replace and source font size.
- Preview fit-to-pane mode alongside fixed 390/768/1440px checks, manual compilation and light/dark.
- Narrow-screen sidebar overlay and vertically stacked source/preview; source-only and review remain available.
- Shortcuts reference; secondary resource/management controls collapsed by default.

## Boundaries and verification

### Follow-up: article settings and URL images

- Article settings expose controlled taxonomy creation directly, with search for existing tags,
  explicit registry-write confirmation and auto-selection on success.
- New Notes open their metadata first so a missing title does not block compilation without context.
- Preview is the primary header action; repository-draft and publication-candidate actions explain
  their local-only effects. Input spacing and button states follow a shared visual treatment.
- Overlapping open/create/write actions are guarded. Source edits made while switching remain in the
  current editor rather than being discarded. Taxonomy writes are serialized, proposals are invalidated
  after input changes, and duplicate/invalid values are rejected.
- URL image insertion produces a standalone figure. Browser tests cover successful image decoding and
  opening/closing the real Reader image viewer. Image-bed management remains outside this refinement.

Workspace preferences, Markdown outline parsing, divider interaction and writing status live in
separate modules. None owns draft persistence, compilation or public Reader styling.

Tests cover persisted/clamped preferences, heading positions, code-fence exclusion, pane adjustment,
focus/outline actions and 390/768px overflow. Existing source-save/undo/manual-compile and production
Reader parity tests remain required. Visual workflow approval is still the owner's decision.

Not included: automatic compilation, new rendering engines, remote publishing, Photography authoring,
or dependency security remediation. These are not prerequisites for evaluating this layout.
