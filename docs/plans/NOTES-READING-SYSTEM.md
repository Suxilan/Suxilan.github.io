# Notes 统一阅读系统重建

> Status: editorial reconstruction technically validated / owner visual approval pending
> Started: 2026-08-30
> Scope: all long-form Notes, paper readings, essays, and future photography journals

## Objective

Build one stable reading system whose first priority is sustained reading and technical accuracy. Paper readings, technical notes, essays, and photography journals do not receive separate visual skins. Their natural differences come from content density, heading depth, figures, formulas, code, and prose—not from switching templates.

The reader should feel precise without becoming a documentation product, and authored without decorating every paragraph. Artistic character is carried by proportion, whitespace, rules, restrained accent color, image treatment, and the rhythm between text and evidence.

## Professional publishing references

The redesign studies information hierarchy rather than copying a corporate visual identity:

- [Anthropic research article](https://www.anthropic.com/research/engineering-challenges-interpretability): a quiet category/title/date/deck sequence, followed by direct problem-led sections.
- [Hugging Face Transformers v5](https://huggingface.co/blog/transformers-v5): a deep but navigable H2/H3 structure in which code, quotations, diagrams, and implementation evidence remain close to the claim they support.
- [PyTorch technical article](https://pytorch.org/blog/quantization-in-practice/): an explicit two-level contents outline, practical examples, figures, and references for a long instructional article.
- [Google DeepMind research article](https://deepmind.google/blog/accelerating-mathematical-and-scientific-discovery-with-gemini-deep-think/): author and reading-time provenance, a concise deck, and evidence figures integrated into the research narrative.
- [Ge Yao publication page](https://geyuyao.com/publication/ge2026prism/): authored publication pacing, restrained entry animation, and a strong separation between record information and visual evidence.
- [Distill](https://distill.pub/): stable long-form measure and technical evidence placed next to the claims it explains.
- [Bartosz Ciechanowski](https://ciechanow.ski/): reader-led pacing in which diagrams and interactive evidence remain subordinate to explanation.
- [PhotoSwipe](https://photoswipe.com/): mature fit/zoom/pan, responsive image loading, keyboard behavior, and zoom transitions used as the interaction core rather than rebuilding fragile image-viewer mechanics locally.

Shared lesson: professional reading comes from provenance, hierarchy, stable measure, and evidence placement. It does not require copying corporate chrome, adding decorative cards, or turning a personal archive into a documentation portal.

## Current-state audit

- Eleven technical/paper entries and the recovered owner-authored `关于旷野` Photography journal now use the same real production renderer.
- The body measure remains approximately 46rem. Header provenance is now expressed as a compact semantic metadata definition list rather than an undifferentiated footer row.
- The table of contents exposes the principal heading depth and one subordinate depth, highlights the active section, and scrolls internally without moving the reading viewport.
- The Notes index, Photography index, global navigation, and reader shell now share the same horizontal page edges. The body measure remains independently optimized for reading.
- Authored covers and prose figures preserve intrinsic ratio and stay inside viewport-bounded image areas. Index covers remain part of their article links; they do not open a viewer.
- Reader covers are enlarged, non-interactive opening images. Prose figures open in a dedicated PhotoSwipe darkroom with fit/zoom/pan, captions, original-image access, Escape dismissal, reduced-motion behavior, and focus restoration.
- The former left metadata rail has been removed. Original `category`, `series`, and `tags` links live below desktop Contents and in an in-flow mobile fallback. The migration-added Type label is no longer visitor-facing.
- Covered readers defer Contents until the cover has passed and use the released sidebar width for the opening image. Uncovered readers expose Contents immediately.
- Every Notes index record now uses the same title and cover scale; chronological position does not create a special oversized lead entry.
- H1 through H6 now have explicit roles. Previously unstyled H5/H6 headings no longer fall back to browser defaults in dense technical notes.
- Code blocks expose their source language when meaningful; figures, tables, quotations, notices, sidenotes, footnotes, and formulas each have one restrained evidence grammar.
- Display formulas, tables, and code own their horizontal overflow. The page remains width-stable on mobile.
- Eight legacy `\\(…\\)` inline formulas, one malformed display formula, and one stray Markdown backtick were corrected without changing prose or mathematical claims.
- `scripts/audit/audit-rendered-notes.mjs` rejects legacy math delimiters, unmatched display delimiters, KaTeX parse errors, and exposed Hugo shortcodes after every production build.

## Unified reading rules

1. One body measure, heading hierarchy, figure grammar, citation grammar, and interaction model serves every long-form entry.
2. Content semantics may change archive filtering and available metadata; they do not select another typography or page template.
   The optional `kind` field distinguishes internal content kinds for future operations, but it is not displayed as owner-authored metadata. Existing public taxonomy continues to come from `category`, `series`, and `tags`.
3. The table of contents shows the document's major structural depth and one subordinate depth, not every heading.
4. Formulas, code, tables, figures, notices, and sidenotes are evidence-bearing reading units. Their design must clarify boundaries and provenance without turning them into cards.
5. Images preserve aspect ratio. Optional width, caption, source, and source link remain author-controlled metadata with safe rendering rules.
   An explicitly authored entry cover may appear once at the article threshold and beside its Technical Archive record. It preserves its full ratio and remains visually distinct from captioned evidence figures in the article flow. Entries without covers remain in the archive but receive neither an image region nor a generated visual placeholder.
6. Theme influence is limited to the reader background, surrounding shell, rules, and scarce accents. Body measure and technical-content behavior remain stable across themes.
7. Mobile is a separate composition: side rails disappear, headings scale down, and only formulas/tables/code receive local horizontal scrolling.

## Implementation track

- Repair legacy Hugo shortcodes during Markdown processing without rewriting visitor-facing prose.
- Convert supported image metadata into semantic figures and wrap wide tables in keyboard-focusable scroll regions.
- Reduce title scale, strengthen text contrast, simplify the table of contents to major headings, and rebalance the three-column reader shell.
- Establish one restrained editorial grammar for section openings, figures, notices, code, tables, quotations, and references.
- Replace generic card/thumbnail listing patterns with one chronological editorial register whose optional covers remain secondary evidence.
- Stage cached and uncached homepage/reader media through decoded-image and intersection states, without introducing a blocking splash screen or replaying showpiece motion on every scroll.
- Validate against a mathematical derivation, a long Transformer article, and a paper reading with figures/tables.
- Validate future essay and photography-journal behavior only after a real owner-authored sample exists; do not fabricate one for design approval.

## Code boundaries

- `ReadingLayout.astro` only composes the site shell, context rail, article, and contents rail.
- `components/reading/` owns header provenance, archive context, and contents interaction as independent presentation units.
- `lib/reading.ts` owns content-kind labels, back-link semantics, and table-of-contents derivation.
- `reading-shell.css`, `reading-prose.css`, and `reading-units.css` separately own page composition, continuous prose, and evidence-bearing technical units.
- `ImageViewer.astro` owns Reader-only viewer behavior; `image-viewer.css` owns its darkroom presentation. Index components never import viewer behavior.
- `PageMotion.astro` and `motion.css` own shared progressive reveal and reading-progress behavior; individual page components only declare meaningful reveal/media hooks.
- KaTeX structure and CSS are both built locally; the reader no longer depends on a third-party stylesheet at runtime.
- `remark-legacy-hugo.mjs` remains a migration compatibility adapter; `rehype-reading-assets.mjs` remains the semantic figure/table adapter. Neither owns visual styling.
- Starlight remains an installed migration dependency until the owner approves the reader baseline, but it has no public layout or runtime identity.

## Acceptance criteria

- No Hugo shortcode syntax is visible in rendered articles.
- No legacy `\\(…\\)` delimiters or KaTeX error nodes survive the production audit.
- Historical internal links resolve to canonical Notes/Papers paths.
- Figure captions, sources, and approved width metadata render semantically and responsively.
- The page itself never scrolls horizontally; wide technical material scrolls only within its own region.
- Long titles, major-section navigation, formulas, code, tables, figures, notices, and sidenotes remain readable in Light/Dark at 390px, 768px, 1440px, and 2560px widths.
- Keyboard focus, link contrast, heading semantics, alternative text, and reduced-motion behavior pass review.
- Reader covers remain non-interactive and uncropped. Prose images open by pointer or keyboard, close by button or Escape, and restore focus. Notes/Photography index images continue to navigate to their entries.
- Consecutive prose figures retain visible reading-space separation and never visually merge into one accidental white panel.
- Covered readers hide the desktop Contents rail until the cover is passed; uncovered readers show it immediately. Taxonomy links remain reachable on desktop and mobile.
- Completion requires owner visual approval using real content.
