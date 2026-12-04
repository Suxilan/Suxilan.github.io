# Suxilan Archive — Agent Rules

These instructions apply to the entire repository. They are project invariants, not optional style suggestions.

## Read before changing product or design

Before changing structure, content, visual design, themes, Notes, Photography, or authoring workflows, read the relevant living documents:

- `docs/PROJECT-VISION.md`
- `docs/DECISIONS.md`
- `docs/ROADMAP.md`
- `docs/DESIGN-SYSTEM.md`
- `docs/FIRST-THEME-ART-DIRECTION.md` when working on Dianchi Dusk
- `docs/ASSET-STRATEGY.md` when working with images or PicList

Check Git history and the preserved Hugo implementation before removing or replacing an existing identity element. Existing behavior may encode deliberate design intent.

## User voice and homepage content

- **Do not turn the project brief, design philosophy, product positioning, or internal rationale into visitor-facing copy.** Statements such as “技术研究为骨架，摄影与现实观察赋予气质” describe the design task; they are not homepage slogans.
- Do not invent literary, philosophical, self-promotional, or “personal brand” prose for Suxilan.
- Do not rewrite, expand, remove, or reinterpret established homepage content without explicit user approval. Visual redesign is not authorization to change the user's voice.
- Prefer original content from current data, Git history, or preserved Hugo sources. If new copy is genuinely required, present it for review before placing it in the site.
- For the **Dianchi Dusk first theme**, preserve `My Wilderness` and the original `记录、思考、探索` typewriter expression unless the user explicitly redesigns that theme. Its current historical behavior begins after 500 ms, types one character every 100 ms, shows a caret, and respects reduced-motion preferences.
- Do not generalize first-theme copy, title, typewriter motion, nature imagery, paper/tide/dusk vocabulary, layout, or typography into requirements for future themes.
- Express atmosphere through photography, composition, typography, whitespace, materials, and rhythm—not explanatory slogans.

## Themes and homepage

- Archive-wide invariants are conceptual, not a fixed visual skin: rigorous and substantial technical content must coexist with warmth, human feeling, and artistic sensitivity; content remains central; the result must feel personal rather than framework-generated.
- Theme-specific expressions may differ radically. Each theme decides how that technical rigor / human warmth tension appears through its own photography, typography, materials, composition, and motion.
- Do not place theme switching or appearance controls on the immersive homepage cover.
- A selected photograph is only a cover candidate until the user approves starting its theme design.
- Every theme requires independent art direction derived from its own image. Never create another theme by recoloring, rearranging, or “skinning” the first theme.
- Themes may share typed contracts, routes, content semantics, stable components, and the professional Notes reader. They are not required to share homepage layout, typography, material grammar, or motion.
- Draft or reference themes must not enter production runtime, visitor settings, or published theme lists.

## Completion and reporting

- Do not mark a design phase complete because the page builds or passes one responsive check.
- A design phase is complete only when its stated exit criteria pass, required surfaces are implemented, and the user has approved the result when visual judgment is part of the criterion.
- Distinguish clearly among architecture spike, prototype, visual draft, implementation-complete, technically validated, and user-approved.
- Keep `docs/ROADMAP.md` and `docs/IMPLEMENTATION-LOG.md` honest. Never rewrite partial progress as completion.
- The first-theme homepage, Notes reader, Notes index, taxonomy pages, Photography surfaces, personal archive pages, content model, and Authoring Studio are separate deliverables. Completing one does not imply completion of the others.

## Images and external operations

- Follow `docs/ASSET-STRATEGY.md` and the `suxilan-imagebed` skill for website imagery.
- Never print, commit, embed, or pass PicList/GitHub tokens in command arguments or logs.
- Verify PicList's active uploader and target path before upload. A healthy PicList server does not prove that the correct image bed is selected.
- Do not upload, overwrite, move, or delete remote images without identifying the exact files and target and obtaining authorization for that batch.
- Preserve private masters outside public repositories. Review EXIF, GPS, location, and other private metadata before publishing originals.

## Implementation discipline

- Architecture serves the experience; reducing code is not by itself a design improvement.
- Content models express meaning, components express stable presentation units, pages organize content, and theme/style layers own visual systems.
- Avoid page-specific override piles, repeated card shells, unnecessary gradients, glass effects, decorative controls, and framework-default identity.
- Treat desktop and mobile as separate compositions. Protect photography focal points, title scale, navigation, long-form reading, formula overflow, and image viewing.
- Preserve unrelated user changes and create reviewable Git milestones only after meaningful verification.
