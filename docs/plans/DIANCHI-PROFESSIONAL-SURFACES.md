# Dianchi 第一主题与专业内容表面重建

> Status: technically implemented and validated / joint visual approval pending
> Started: 2026-08-23
> Scope: Dianchi homepage, About/Timeline, and the stable Notes reader baseline

## Objective

Rebuild the first public theme as an immersive photographic threshold followed by a factual professional archive. Preserve the established `My Wilderness` and `记录、思考、探索` typewriter expression, but stop using atmosphere or invented methodology as a substitute for real work, writing, and trajectory.

The three baseline surfaces are:

1. homepage — Dianchi cover followed by selected technical evidence, real profile data when supplied, and one photography window;
2. About and Timeline — one validated profile source, no invented biography;
3. Notes reader — a site-owned professional reading shell with stable technical-content behavior.

## Current problems

- The desktop cover title exceeds its safe composition and competes with the photograph.
- Navigation, cover annotations, and title use several independent alignment systems.
- The lower homepage repeats one editorial-poster grammar instead of distinguishing evidence types.
- `Working Method / Observe / Decompose / Archive` speaks for the owner without being sourced content.
- About contains no maintainable education, experience, project, or timeline model.
- Notes still reads as a skinned framework surface rather than the archive's own reader.
- Homepage note titles and summaries are duplicated in a separate data file and can drift from source content.

## Content authenticity gate

- Visitor-facing statements must come from existing owner-authored content or the validated profile source.
- Missing profile fields remain absent; the UI never fills them with samples or aspirational prose.
- Homepage selection stores content IDs and order only. Titles, summaries, taxonomy, and dates come from the content collections.
- Internal design language remains in documentation and must not become public copy.

## Implementation track

- Build a Dianchi theme manifest with assets, focal rules, font roles, surface tokens, spacing, and motion.
- Replace the homepage lower composition with factual sections sourced from Notes, profile data, taxonomy, and approved photography.
- Add a profile data template and schema; render About and Timeline from the same source.
- Replace Starlight's visible identity with a custom Notes route and reader while preserving all public paths.
- Validate 1440×900, 2560×1440, 768px, and 390×844 layouts; reduced motion; technical content overflow; keyboard access; and production build.

## Exit criteria

Implementation may be technically validated after builds and automated checks pass. The first theme remains a visual draft until the owner reviews and approves the homepage, About/Timeline, and Notes reader together.

## Verification record — 2026-08-23

- Production build: 37 static pages generated successfully.
- Public-path audit: all built internal links resolve; historical Notes and Papers routes remain generated.
- Responsive browser pass: 390×844, 768×1024, 1440×900, and 2560×1440 on homepage, About, Timeline, and a formula/table-heavy Notes article.
- Overflow behavior: no page-level horizontal movement; wide formulas and tables scroll inside their own reading containers.
- Authenticity behavior: Profile arrays may remain empty and generate no placeholder biography or fabricated timeline.
- Motion behavior: Dianchi keeps its 500 ms typewriter delay, 100 ms character interval, caret, and reduced-motion fallback.

This verification closes the implementation checklist only. It does not satisfy the visual-approval exit criterion.

## Review audit — 2026-08-23

The first joint review reopened the implementation track. The earlier technical checklist did not mean the theme package was complete. These gaps remained:

- typography roles existed only as names; several referenced fonts were not shipped, the large display face used `font-display: swap`, and theme typography leaked into the Notes reader;
- the manifest described only one light token set in CSS even though light and dark palettes are part of the theme contract;
- the homepage Notes, Series, and Photography sections shared too much index styling and the final Dianchi treatment did not explain why the photograph was being shown;
- About was structurally empty, social links lacked their brand marks, and Timeline was treated as a generic third door rather than an evidence-bearing chronology;
- joint visual approval, complete accessibility review, performance budget, photography detail pages, and the final public navigation/footer system are still outside the completed gate.

### Corrective implementation

- The first theme now owns one preloaded Instrument Sans variable family for all ordinary Latin identity, display, and interface roles, plus the retained metadata monospace. Notes owns a separate restrained reader stack and no longer inherits theme typography.
- Light/dark mode is independent of theme selection, defaults to the operating-system preference, and persists an explicit choice. Home exposes it at the archive threshold below the cover; inner pages use a compact global-navigation icon. It is not a selector for unfinished themes.
- Homepage surfaces now have distinct communication jobs: a lead-and-queue Notes desk, a dark research-series ledger, and a photographic field-record gateway with place, date, record number, archive entry, and original access.
- About is now only a concise introduction with nearby icon-led social contacts. Experience, project, achievement, and chronology modules are intentionally absent.
- The homepage Timeline is now a reverse-chronological publication stream combining Notes, paper readings, and photography updates. It is not an About chronology.
- The Photography gateway uses an actual `photo-abstract-editorial` derivative: the approved source photo remains visible above a restrained memory panel derived from the horizon, water, posts, and bird.
- Review found the preserved-photo editorial too vertically long for the homepage. It remains a candidate alongside two new 5:3 Scene Distillation variants; selection and integration are pending owner review.

### Remaining before theme approval

- owner review and replacement of the temporary About introduction;
- joint art-direction approval of homepage, About/Chronology, and Notes reader in both color modes;
- complete keyboard/screen-reader and measured color-contrast audit beyond the structural checks completed here;
- cover-image loading budget and real-network first-visit verification;
- final Photography index/detail design, public navigation/footer refinement, and expansion to the remaining archive surfaces;
- removal of the dormant Starlight package only after the custom reader baseline is approved.
