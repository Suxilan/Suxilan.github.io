# First Theme Art Direction — Dianchi Dusk

> Status: active direction / living document  
> Scope: first homepage theme only  
> Last updated: 2026-08-22

## 1. Artistic proposition

`Dianchi Dusk` is a field record opened at the boundary between water and sky. The homepage should feel like entering a personal world before it behaves like an index: real photography establishes memory, restrained typography establishes identity, and the archive below turns that first impression into durable paths.

The theme is not a dashboard, marketing landing page, or a collage of attractive cards. It is a quiet editorial surface built from horizon, distance, paper, coordinates, and long attention.

## 2. Source-image evidence

The current cover contains three useful layers:

- a broad dusk sky that gives the title genuine negative space;
- a narrow mountain horizon and isolated bird that create scale and observation;
- a reflective water surface that carries warmth without becoming decorative texture.

The image already has a strong visual event. The interface must protect it instead of adding another competing event.

## 3. Fixed design rules

- One immersive cover; no theme selector, card stack, or control panel over the photograph.
- `My Wilderness` remains the main identity statement, with one short Chinese line and one quiet archive entry.
- The horizon remains visually uninterrupted on desktop; text lives primarily in the sky and lower edge.
- The site uses one cool tide accent and one dusk accent. Neither becomes a full-page gradient treatment.
- Sections use rules, numbering, typographic scale, and whitespace before borders, shadows, or rounded containers.
- Photography is shown large and can open the public original.
- Motion is limited to entrance, hover feedback, and image breathing; reduced-motion preferences are respected.

## 4. Homepage sequence

1. **Threshold / Cover** — identity, place, one sentence, one entrance.
2. **Selected notes** — one lead technical record followed by a compact editorial queue; content remains the evidence.
3. **Photography** — three widescreen chapter links use the approved photographs for Horizons, Encounters and Footprints. Each links directly to its chapter.
4. **Recent** — a reverse-chronological stream of published records.

## 5. Typography and color mode

- The theme imports its display, imprint, signature and caption roles from `src/themes/dianchi-dusk/typography.css`. Its homepage composition lives in the adjacent `homepage.css`. The cover pairs mixed-case Marcellus with a native Chinese sans-serif subtitle. Equal-height black navigation and footer bars frame the photograph. Mobile navigation uses the shared collapsible menu. The cover has mild saturation and contrast enhancement, a subtle warm glow and edge vignette. The three full-width photography banners carry centered Cinzel titles. Imprints use monospace, and signatures use Instrument Sans.
- Dynamic Chinese uses the stable native UI stack. Coordinates, dates, indices, and genuinely technical microcopy keep the existing native monospace stack; navigation and ordinary prose do not introduce additional families.
- Notes has an independent reader body, heading, and code stack. Theme display typography must not enter article titles or headings.
- Light and dark are two reviewed palettes within Dianchi, independent of future theme selection. The cover stays photograph-led in both modes; archive and reader surfaces change deliberately.
- The appearance control stays off the immersive cover. On Home it appears at the archive threshold immediately after the cover; on inner pages it occupies the global-navigation edge. It switches only the current theme's own light/dark pair.
- Homepage English display type uses a smaller, more editorial scale than the initial rebuild: the cover name remains the identity event, while section headings stop competing with their records.
- Dark mode uses an explicit depth sequence rather than one near-black fill: raised archive paper, a green-black research ledger, a quieter update ground, the darkest photography field, and a slightly warmer closing footer.
- The footer is a typographic archive register, not an atmospheric light effect. It uses an open ruled row with no glass pills, upward glow, or page-level footer-bridge overlay.

## 6. Responsive behavior

- Desktop preserves the full photographic field and uses its negative space deliberately.
- Mobile uses a dedicated derivative and relocates type without covering the bird or horizon.
- Numbered records collapse into readable stacked rows, not miniature desktop cards.
- Long titles retain breathing room; navigation stays efficient but visually subordinate.
- Original photographs open separately, while the page uses optimized derivatives.

## 9. Public naming boundary

The theme name is internal design-system vocabulary. `Dianchi / 滇池` may appear on the cover's geographic register and on photography records that actually describe that image or place. It must not label appearance controls, generic archive sections, navigation, or unrelated content surfaces.

## 7. Rejection criteria

Reject a revision when it:

- resembles a generic Astro/Starlight starter or SaaS landing page;
- introduces a second competing hero event;
- uses repeated rounded cards, glass panels, gradients, or animated ornaments as atmosphere;
- treats Notes, Photography, and About as visually identical content types;
- makes the cover photograph less legible or makes the interface louder than the content;
- derives a future theme by recoloring or rearranging this one.

## 8. Future themes

The selected pelagic photograph is only a reference candidate. A future theme must begin from its own visual evidence, proposition, layout grammar, typography, and interaction rhythm. It may reuse the theme contract and shared components, but it must not inherit this theme's composition by default.
