# Dianchi Dusk — Unified Visual Redesign Specification

> Status: Owner-approved aesthetic direction (2026-12-03) — Ready for implementation & visual verification  
> Scope: Public visual system (`dianchi-dusk` theme tokens, global shell/nav/footer, Homepage, Photography index & detail, Notes index & taxonomy, Notes reader shell harmony, Search, and About graceful留白)  
> Reference photograph: `src/assets/background.jpg` (Kunming Dianchi at winter dusk)

---

## 1. Motivation & Design Diagnosis

The owner is dissatisfied with the previous public homepage because it feels **fragmented ("散装") and generic ("大众")**:
1. **Disjointed color system & jarring light/dark alternation**: The cover photograph (`src/assets/background.jpg`) is composed of *misty mauve sky → coral-apricot sunset horizon → deep obsidian-slate lake water with faint rose reflections*. Yet the previous `theme.css` injected an unrelated teal/cyan (`#24545a`, `#a9cbc7`, `#17201f` dark green) and alternated harshly between white, dark green, beige, pure black, and warm gray bands down the homepage.
2. **Clashing, shouting typography**: `Instrument Sans` compressed to `font-stretch: 86%–88%` with heavy weights (`620`–`650`), tight negative tracking (`-0.055em`), and `font-weight: 800` uppercase monospace eyebrows clashed against calm CJK text and the quiet poetic photograph.
3. **Duplicated sections & generic blog artifacts**:
   - The homepage stacked three repetitive numbered ledgers (`01 / NOTES`, `02 / SERIES`, `03 / UPDATES`) with overlapping articles.
   - An awkward `APPEARANCE · LIGHT / DARK` strip interrupted the cover-to-content transition.
   - The bottom Photography section reused the exact same Dianchi cover photo as a torn-paper collage (`photography-gateway-gathered.webp`) with a glassmorphism caption bar (`backdrop-filter: blur(10px)`), hiding the owner's five other landscape photographs.
   - The footer narrowed to `56rem` (misaligned with `1180px`) and displayed a generic blog metrics bar (`RUN / WORDS / LOGS / VIEWS`).
   - Top navigation used generic rounded pill hover boxes (`border-radius: 999px`) and pointed prominently to an almost-empty `About` page.

---

## 2. Core Aesthetic Goal & Guiding Principles

**One Dusk, From Horizon to Footer.**  
Every public page, section, typeface, hairline, hover state, and motion curve must belong unmistakably to the atmosphere of `src/assets/background.jpg`.

1. **Dark-First Dusk Gallery (Direction A — Owner Approved)**:
   - Default color mode when a visitor has no saved preference in `localStorage` MUST be `'dark'` (a warm, deep obsidian dusk-lake canvas, NOT sterile `#000000` and NOT teal/green).
   - The bottom edge of the cover photograph dissolves seamlessly into the dark lake canvas of the page below — zero hard cutoff, zero alternating bright-white / dark-green stripes!
   - Retain `ColorModeToggle` so visitors (especially when reading long Notes) can freely switch to Light mode. Light mode must be **equally cohesive**: one continuous warm dusk-mist paper canvas (`#F5EFEA` / `#EFE9E2`) with zero jarring dark slabs interrupting it.
2. **100% Cover-Derived Palette (Eliminate Foreign Teal/Green)**:
   - **Dark Mode (`[data-mode='dark']`, default)**:
     - `--theme-immersive-bg`: `#0C0D10`
     - `--theme-archive-bg`: `#0E0F13` (deep obsidian dusk lake)
     - `--theme-archive-surface`: `#13141A` (quiet raised dusk surface, barely perceptible step)
     - `--theme-updates-bg`: `#0E0F13` (same unified canvas — NO alternating stripes)
     - `--theme-ledger-bg`: `#13141A`
     - `--theme-field-bg`: `#0B0C10` (darkroom surface for photo detail)
     - `--theme-footer-bg`: `#0E0F13`
     - `--theme-reader-bg`: `#101116` (calm low-glare reading ground)
     - `--theme-reader-surface`: `#16171E` (code blocks / quiet callouts)
     - `--theme-ink`: `#EFE7E0` (warm dusk cream — never harsh `#FFFFFF`)
     - `--theme-ink-soft`: `#C8BCB4` (secondary prose)
     - `--theme-muted`: `#8E8288` (distant mountain mauve-gray)
     - `--theme-faint`: `#635960`
     - `--theme-line`: `rgba(239, 231, 224, 0.10)` (crisp 1px horizon hairline)
     - `--theme-line-strong`: `rgba(239, 231, 224, 0.22)`
     - `--theme-dusk`: `#E39276` (horizon coral-apricot sunset glow — the scarce signature accent)
     - `--theme-tide`: `#D4A59A` (soft rose-mist link/interactive tone, replacing foreign cyan/teal!)
     - `--theme-cool`: `#B8A8AE` (pale dusk mist highlight)
   - **Light Mode (warm dusk-mist paper, equally unified)**:
     - `--theme-archive-bg`: `#F5EFEA`
     - `--theme-archive-surface`: `#EFE8E1`
     - `--theme-updates-bg`: `#F5EFEA`
     - `--theme-ledger-bg`: `#EFE8E1`
     - `--theme-field-bg`: `#111216` (photo darkroom detail canvas remains dark for truthful photo viewing)
     - `--theme-footer-bg`: `#F5EFEA`
     - `--theme-reader-bg`: `#F7F3EE`
     - `--theme-reader-surface`: `#EFE9E2`
     - `--theme-ink`: `#1D191B` (deep warm plum-charcoal)
     - `--theme-ink-soft`: `#463E42`
     - `--theme-muted`: `#7A6E74`
     - `--theme-faint`: `#9C9096`
     - `--theme-line`: `rgba(29, 25, 27, 0.11)`
     - `--theme-line-strong`: `rgba(29, 25, 27, 0.24)`
     - `--theme-dusk`: `#B85E45` (terracotta sunset glow)
     - `--theme-tide`: `#8A4D43` (deep rose-earth interactive ink)
     - `--theme-cool`: `#8C7A82`
   - Synchronize `src/styles/tokens.css` and `src/styles/archive-surface.css` with these exact dusk tones so **no foreign `#164a52`, `#24545a`, `#9bc8c2`, or green-tinted gradients remain anywhere in the public shell**. Replace the two-tone radial background tint in `archive-surface.css` with either a flat unified canvas or an ultra-subtle dusk-horizon atmosphere (`rgba(227, 146, 118, 0.03)` max) so every page feels clean and gallery-grade.
3. **Calm, Cultured Typography (Zero Compressed Shouting)**:
   - Keep the lightweight self-hosted `Instrument Sans Theme` (normal + italic, ~120 KB total; do NOT load the 5.5 MB `LXGWBright` files).
   - **Remove all aggressive compression (`font-stretch: 86%–88%`) and heavy weights (`620–800`) on headings and metadata!**
   - Display headings: `font-stretch: 100%`, `font-weight: 450` (to `500`), `letter-spacing: -0.02em`, `line-height: 1.05`.
   - Section / item titles: `font-weight: 480–520`, generous breathing room.
   - Monospace metadata (dates, indices, coordinates): `font-weight: 400`, `0.72rem`, quiet tracking `0.06em–0.1em`, muted mauve color (`--theme-muted`), never loud `font-weight: 800`.
   - Keep the Notes Reader prose and heading font stacks (`--font-reader-body`, `--font-reader-heading`) independent, crisp, and comfortable for sustained CJK/Latin technical reading.
4. **Unified Micro-Design Language ("个人小巧思" — Born Solely From the Cover)**:
   No academic jargon (never introduce VPR / image retrieval gimmicks). Derive every recurring motif from the three visual landmarks in `src/assets/background.jpg`:
   - **Motif A — The Distant Shore Light (远岸微光)**: Inspired by the single tiny warm light glowing on the far Dianchi horizon. A crisp `4px` warm coral-apricot dot (`var(--theme-dusk)`) with a whisper-subtle warm halo (`0 0 10px color-mix(in srgb, var(--theme-dusk) 55%, transparent)`) serves as:
     - the active-page indicator in `SiteNav` (replacing generic pill outlines);
     - a gentle illumination cue beside hovered list items in Notes & Homepage Writing;
     - a delicate marker on section labels.
   - **Motif B — The Horizon & Post Mark (地平线与孤杆)**: Replace the generic rotated diamond `site-mark::before` with a clean minimal inline SVG / CSS mark: a thin horizontal horizon stroke intersected by a delicate vertical post line — unmistakably echoing the photograph.
   - **Motif C — Horizon Hairline Sweep**: Hovering links, articles, or navigation items animates a whisper-thin `1px` horizon line smoothly from left to right using one universal water-calm easing (`cubic-bezier(0.22, 1, 0.36, 1)`).
   - **Motif D — Unified Water-Calm Motion**: Every entrance reveal, hover shift, image clarity lift, and top scroll-progress hairline shares the exact same slow, calm easing curve (`cubic-bezier(0.22, 1, 0.36, 1)`), with full `prefers-reduced-motion: reduce` support.

---

## 3. Page-by-Page Design Specification

### 3.1 Global Navigation (`src/components/SiteNav.astro`)
- **Primary Navigation Links**: Streamline to **3 curated destinations + Search icon**:
  - `Home` (`/`)
  - `Notes` (`/notes/`)
  - `Photography` (`/photography/`)
  - Search icon (`/search/`)
  - *(Intentionally remove `About` from top-level navigation while profile bio/avatar are still empty — see §3.6.)*
- **Hero Variant (`variant="hero"` on homepage cover)**:
  - Floating cleanly at top of cover, aligned to `var(--theme-wrap)` (`1180px`).
  - **NO appearance/color-mode toggle on the cover** (strict `AGENTS.md` rule).
  - Remove rounded pill borders and background boxes on hover (`border-radius: 999px`). Use clean text opacity transition + subtle coral shore-light dot on active page + thin horizon hover underline.
- **Plain / Inner Variant (`variant="plain"` on Notes, Photography, Search, About, Reader)**:
  - Sticky top bar (`position: sticky; top: 0; z-index: 40`) with subtle frosted dusk canvas (`color-mix(in srgb, var(--theme-archive-bg) 86%, transparent)` + `backdrop-filter: blur(12px)`) and a crisp `1px` bottom horizon hairline (`var(--theme-line)`).
  - Contains `Suxilan` mark (left) and `Home · Notes · Photography · Search · ColorModeToggle` (right), styled cleanly without circular glass bubbles — `ColorModeToggle` should be a minimalist, borderless or hairline-subtle icon button matching the Search icon's exact scale and poise.

### 3.2 Homepage (`src/pages/index.astro` + `src/styles/home.css`)
Replace the previous 5 fragmented sections with **one seamless 3-act journey** in the same unified dusk tone:

1. **Act 1 — Immersive Cover (`archive-threshold`)**
   - Full-viewport (`100svh`) Dianchi dusk photograph with responsive desktop/mobile derivatives preserved.
   - **Preserve `My Wilderness` and `记录、思考、探索`** with the exact historical typewriter behavior (`500 ms` delay, `100 ms` per character, blinking caret, `prefers-reduced-motion` immediate text).
   - Refined typography: `My Wilderness` rendered in calm, spacious editorial proportions (`font-weight: 420`, `font-stretch: 100%`, `em` in graceful italic `font-weight: 380` or `400`, no heavy squeezing). `记录、思考、探索` in clean, airy tracking (`0.14em`).
   - Keep the ultra-quiet geographic register (`24.80°N · DIANCHI · 102.67°E`) subtly positioned without competing with the horizon or bird.
   - **Seamless Water-Dissolve Transition**: At the bottom `22%` of the cover, blend smoothly via a multi-stop vertical gradient directly into `var(--theme-archive-bg)` (`#0E0F13` in dark mode; in light mode, keep the dark lake bottom rich and transition cleanly at the threshold).
   - Bottom scroll cue: minimal `Scroll ↓` / `↓` anchored cleanly to `#writing` without heavy boxed bars.
   - **Remove** the awkward `.home-appearance` (`APPEARANCE · LIGHT / DARK`) strip below the cover! Instead, provide a quiet, tasteful **sticky scrolled header** on the homepage that fades in smoothly ONLY after the visitor scrolls past the cover (`IntersectionObserver` on `[data-hero]` — completely absent while the cover is in view, so zero controls ever appear on the immersive cover!), giving effortless navigation + Light/Dark toggle once inside the page.

2. **Act 2 — Writing & Notes (`#writing`)**
   - **Eliminate duplication**: Remove the separate `02 / Research Threads` dark-green block AND the duplicate `03 / Recent Updates` section. Merge their purpose into ONE crisp, gallery-grade **asymmetric two-column layout** (`~28%` left sticky rail, `~72%` right editorial list — collapsing cleanly to 1 column on mobile):
     - **Left column**:
       - Quiet kicker `01 · WRITING` with the subtle shore-light dot.
       - Calm heading `Writing & Notes` (no shouting display scale — around `clamp(1.75rem, 2.8vw, 2.4rem)`, weight `450`).
       - Clean series index links below (sourced from `homeCuration.featuredSeries` via `allNotes`): displayed as quiet, clickable hairline rows or compact inline index (`VPR-Series · 2`, `VLAD族系 · 3`, `Transformer · 2`, `DL&Math · 2`) linking directly to `/series/.../`.
       - Quiet action link: `All notes ↗` (`/notes/`).
     - **Right column**:
       - A single curated list of **6 entries** (combining `homeCuration.selectedNotes` first, then filling up to 6 with the newest remaining published notes without duplicates — every entry appears **at most once**!).
       - Each row is separated by a `1px` horizon hairline:
         - Left: quiet monospace date (`YYYY.MM`)
         - Center: article title (calm weight `480`, crisp warm cream ink), optional one-line summary (`--theme-muted`, clamped gracefully to 2 lines), and subtle metadata (`Category · Series · X min`)
         - Right: delicate `↗` that glides slightly up-right on hover while the shore-light dot gently illuminates and the row hairline softly brightens to `var(--theme-dusk)` tint.
         - No bloated giant "lead dispatch" font (`4rem`) that breaks balance; every entry shares one refined, confident typographic scale.

3. **Act 3 — Photography Gallery (`#photography`)**
   - **Retire `photography-gateway-gathered.webp` from the homepage** (keep the file untouched in `src/assets/` for now so we don't delete tracked recovery assets unnecessarily, or remove only its unused import from `index.astro`).
   - Display the owner's **actual photography collection** directly from `getPublishedPhotography()` in the same unified dark-dusk gallery canvas!
   - **Curated Asymmetric 3 + 2 Gallery Spread** (plus the `关于旷野` journal entry cleanly accessible):
     - Section header aligned to the exact same `1180px` grid: `02 · PHOTOGRAPHY` · `Photography` on left, `All photographs ↗` (`/photography/`) on right.
     - Showcase all 6 published photography entries in a **deliberate, breathable asymmetric editorial layout** (e.g., Row 1: 2 spacious balanced frames or 3-column rhythm; Row 2: 3 frames; or a curated 12-column asymmetric spread where landscape photos preserve their **natural aspect ratio** with zero cropping and generous gaps).
     - Each frame:
       - Clean borderless image directly on the dusk canvas (`background: var(--theme-archive-surface)` subtle placeholder), NO glassmorphism box, NO heavy drop shadow, NO repeated card border.
       - Hover: gentle `scale(1.018)` + slight luminance/clarity lift over `0.85s var(--theme-ease)`.
       - Below each image: ultra-clean minimal caption row — index (`01`), title (`关于旷野`, `城市与群山`, `水面标记`, `雪线`, `红帆`, `岩岸`), and truthful metadata if present (e.g., `昆明滇池` / `Journal` / `Photograph`), with subtle `↗` on hover. Clicking enters its canonical `/photography/<slug>/` page (never hijacking navigation with a lightbox).

4. **Graceful Room for Future Academic / Personal Content (留白原则)**
   - Do **NOT** invent biography prose, education placeholders, or "coming soon" boxes.
   - Keep `src/content/profile/suxilan.yml` intact; if `profile.data.bio` is populated in the future, a minimal personal statement can render cleanly, while remaining completely absent today so there is zero empty awkwardness.

### 3.3 Unified Site Footer (`src/components/SiteFooter.astro` + `src/styles/footer.css`)
- Aligned to the **exact `var(--theme-wrap)` (`1180px`)** container width.
- Separated from page content by a single crisp `1px` horizon hairline (`var(--theme-line)`), sitting on the exact same unified canvas (`var(--theme-footer-bg)`).
- **Remove** the old blog-template metrics (`RUN`, `WORDS`, `LOGS`, `VIEWS` and `Busuanzi` visible clutter from the footer; you may remove `<Busuanzi />` from `SiteLayout.astro` if unused elsewhere so no dead pending `0` counters or third-party script noise remain).
- Clean single-row editorial layout (stacking gracefully on mobile):
  - **Left**: `Suxilan` · `© 2026`
  - **Center**: Clean typographic links sourced from `getProfile()` (`GitHub ↗`, `500px ↗`, `小红书 ↗`, `Email ↗`) plus a quiet `About` link (`/about/`) so `/about/` remains gracefully reachable without occupying top-level nav!
  - **Right**: Minimal `ColorModeToggle` (or subtle mode label) + `Top ↑` smooth back-to-top anchor.

### 3.4 Inner Pages Cohesion
1. **Photography Index (`/photography/`) & Detail (`/photography/[...slug]/`)** (`src/styles/photography.css`, `src/pages/photography.astro`, `src/layouts/PhotographyDetailLayout.astro`):
   - Match the exact unified dusk dark/light palette, calm display weights (`450`, `font-stretch: 100%`), shore-light kickers, and borderless gallery presentation.
   - Refine `.photo-page__header` and `.photo-board` spacing & hover states so transitioning from Homepage → Photography feels 100% seamless.
   - Preserve the PhotoSwipe darkroom viewer on standalone detail pages and `在 500px 查看 ↗` links.
2. **Notes Index (`/notes/`) & Taxonomy Pages** (`src/styles/notes-list.css`, `src/pages/notes/index.astro`, `src/components/NoteCard.astro`):
   - Inherit the exact dusk dark/light palette (zero leftover teal `#164a52` / `#9bc8c2`), calm heading weight (`450`, `font-stretch: 100%`), crisp horizon hairlines, and shore-light hover feedback.
   - Preserve complete chronological order, optional uncropped covers (no forced aspect crop, no lightbox on index covers), and clickable category/series/tag links.
3. **Notes Reader (`src/layouts/ReadingLayout.astro`, `src/styles/reading-shell.css`, `reading-prose.css`, `reading-units.css`)**:
   - **Keep all reading mechanics untouched**: `46rem` measure, opening cover staging, two-level sticky TOC + persistent taxonomy rail, KaTeX math, code blocks, 5 semantic Notice variants, sidenotes, poem blocks, tables, and PhotoSwipe darkroom.
   - Update only color-token harmony where needed (e.g., reading progress bar uses the dusk sunset gradient `var(--theme-dusk)` → `var(--theme-tide)` instead of teal, active TOC border & link accents use dusk palette, clean high-contrast dark & light reading grounds).
4. **Search (`/search/`) & About (`/about/`)** (`src/styles/search.css`, `src/styles/profile.css`, `src/pages/about.astro`):
   - Align typography weights (`450`, `font-stretch: 100%`), colors, and horizon hairlines to the exact same dusk design language.
   - On `/about/`, when `data.bio` is empty, make the layout calm, balanced, and dignified (no awkward huge blank left/right void: render `Suxilan`, `@Suxilan`, and the clean Contact links in a composed, centered-or-balanced editorial card/register with generous breathing room, while staying ready to display `bio`, `current`, `interests`, `education`, `experience`, and `projects` automatically whenever populated in `suxilan.yml`).

---

## 4. Architecture, Safety & Verification Constraints

1. **Strict `AGENTS.md` compliance**:
   - Never fabricate personal prose, slogans, or fake bio copy.
   - Keep `My Wilderness` and `记录、思考、探索` typewriter timing intact (`500 ms` delay, `100 ms` per char, caret, `prefers-reduced-motion`).
   - Keep the immersive homepage cover free of theme/appearance controls.
   - Never touch `studio/`, `.studio/`, article Markdown bodies, or remote image-bed files.
2. **Strict architecture boundaries (`scripts/audit/audit-source-architecture.mjs`)**:
   - Read collections ONLY via `src/lib/*` (never direct `getCollection()` in `.astro` pages/components).
   - `src/layouts/SiteLayout.astro` must NOT reference concrete theme CSS or hardcode `data-theme="dianchi-dusk"`.
   - `src/themes/dianchi-dusk/theme.css` MUST retain `html[data-theme='dianchi-dusk']` and `html[data-theme='dianchi-dusk'][data-mode='dark']` and all required tokens (`--theme-immersive-bg`, `--theme-archive-bg`, `--theme-reader-bg`, `--theme-field-bg`, `--font-theme-identity`).
3. **Mandatory Verification Gate** (run after edits):
   - `npm run format` (or verify `npm run format:check` passes)
   - `npm run check`
   - `npm run test`
   - `npm run audit:architecture`
   - `npm run build`
   - `npm run audit:site`
   - `npm run audit:notes`
   - `npm run audit:images`
   - `npm run audit:studio-isolation`
4. **Responsive & Accessibility Gate**:
   - Zero page-level horizontal overflow at `390×844`, `768×1024`, `1440×900`, and `2560×1440`.
   - Full keyboard focus visibility (`:focus-visible`) and `prefers-reduced-motion: reduce` support.
   - Both Dark (default) and Light modes maintain strong WCAG-friendly text contrast across every public surface.
