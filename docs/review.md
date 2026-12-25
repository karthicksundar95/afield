# AFIELD — Site Review

**Date:** 2026-12-25
**Scope:** Single-page editorial preview reviewed against docs/brief.md

---

## Strengths to keep
- Dark palette (#11100f), burnt orange (#c65d2e), warm bone (#eae2d4) — strong identity
- Typographic confidence — oversized display type, tight letter-spacing
- Accessibility baseline — skip link, aria attributes, reduced-motion, focus-visible, Escape handling
- Clean vanilla JS, no dependencies
- Performance basics — fetchpriority, lazy loading, preconnect, defer

---

## Findings

### 1. [ask] Only 1 of 5 pages exists
The site is a single scrolling page. Home, Shop, Product, Stories, About are all missing. No multi-page infrastructure (templating, routing, shared components).

### 2. [ask] Zero Japanese design influence
The brief makes Japanese aesthetic central — wabi-sabi, ma (negative space), vertical text, cultural motifs. None are present. The entire visual language needs rethinking.

### 3. [ask] No e-commerce features
No product catalog, filtering, product detail, sizing, add-to-cart, or cart state. Green-field work.

### 4. [ask] No editorial/stories structure
No article listing or detail template for the Stories page.

### 5. [standard] Ticker animation missing
`.ticker div` has `width: max-content` but no CSS animation. The duplicated text is dead markup.

### 6. [standard] Hero image: empty alt, no aspect-ratio, no srcset
- Empty `alt=""` on a meaningful hero image (should describe it)
- No CSS `aspect-ratio` risks CLS on slow connections
- 2200px image sent to all viewports; needs responsive `srcset`

### 7. [standard] `<em>` used for visual styling
`h1 em, h2 em` strips italic and applies stroke outline. Screen readers announce false emphasis. Should be `<span>`.

### 8. [standard] Mobile menu lacks focus trap
Focus can tab behind the open menu into page content. Needs `inert` on main/footer or a focus trap.

### 9. [standard] 10px font size on multiple elements
Eyebrows, toplines, figcaptions, ticker, footer all use 10px — below the 12px legibility floor.

### 10. [standard] No Open Graph / Twitter Card meta
Social sharing produces a generic preview with no image. Critical for a fashion brand.

### 11. [standard] `#about` link promises nonexistent content
"GET TO KNOW AFIELD" links to a 3-line CTA, not an About section.

### 12. [opinion] System fonts flatten brand voice
Arial/Helvetica is anonymous. A considered typeface pairing would materially lift the design. DESIGN.md acknowledges this.

### 13. [opinion] Duplicate hero image in collection grid
Same Unsplash photo used for hero and first grid card, making content feel thin.

### 14. [opinion] Ticker and graphic-break feel like the same device twice
Both are full-width orange strips with small uppercase text.
