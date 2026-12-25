# AFIELD website: creative direction and action plan

**Status:** Planning only. No website has been built. Approve the creative direction and resolve the launch decisions below before implementation.

## 1. Creative direction

### Recommended concept: After Hours, Beyond Borders

An editorial streetwear storefront that feels like stepping into AFIELD's world after dark: cinematic movement, confident typography, tactile garment details and warm light emerging from near-black surroundings. It should feel international and contemporary, with Tamil influence expressed through genuine stories and collaborators rather than decorative stereotypes.

The mood is **dark, human, refined and quietly energetic**. The store should sell clothing clearly, not resemble a music-video landing page that hides the products.

**Two directions to consider before approval:**

1. **After Hours, Beyond Borders — recommended:** night-street campaign imagery, warm practical light, dramatic scale and an editorial shopping experience.
2. **The Quiet Studio:** a more restrained, product-first interpretation, using controlled shadows, garment close-ups, cacao surfaces and less atmospheric photography.

Both use the same AFIELD brand system. Choose the balance of cinematic mood versus product visibility before design.

### Reference interpretation

- **Hestory:** The homepage observed has an immersive street-photography hero, oversized type, floating navigation, a clear shop action, product-led sections and people-focused content. Translate that confident, image-led browsing rhythm to AFIELD, but create original layouts, copy, imagery and interactions; do not reproduce the site or its assets.
- **Supplied images:** Draw from the orange-lit portrait and night street atmosphere, the close-up fabric and label texture, the black packaging with warm-orange details, and the editorial poster/grid composition. These are mood references only: do not copy the photos, other brands' marks, layouts or artwork.
- **Brand book takes precedence:** It specifies a black-first editorial store, restrained orange accents, understated voice and respectful cultural storytelling. Avoid making the entire site orange or borrowing the reference images' unrelated logos and typography.

## 2. Visual system

| Element | Direction |
| --- | --- |
| Background | Void Black `#11100F`; use deeper shadows in imagery without making the interface unreadable. |
| Main text | Warm Bone `#EAE2D4` on dark surfaces. |
| Secondary surfaces | Dark Cacao `#302720` for selected panels and product information. |
| Signature accent | Burnt Orange `#C65D2E` for selected actions and details, not a default full-page background. Check each text/background pairing for contrast. |
| Supporting neutral | Smoked Taupe `#75695D` for non-critical details; avoid low-contrast small text. |
| Seasonal accent | Vital Olive `#A4B64E` only if a future collection calls for it. |
| Typography | Bold contemporary grotesk for display; Inter or an appropriately licensed neutral sans for body copy. A restrained serif is optional for long-form stories, not the main identity. |
| Logo | Approved uppercase AFIELD wordmark, solid and undistorted; target at least 120px wide on screen. Develop a distinctive A. monogram for smaller uses. Follow the brand-book clear-space rules. |
| Layout | Mobile-first, 8px spacing rhythm, generous negative space, asymmetric editorial crops balanced by a predictable shopping grid. Avoid a repetitive card-template look. |
| Motion | Gentle image reveals and useful interaction feedback; no scroll hijacking, distracting glitches or autoplay audio. Respect reduced-motion settings. |

**Imagery brief:** Commission or license original images of real people in movement, garment front/back and fit views, close-up fabric details, lived-in urban settings and collaborators. Use deep shadows, natural skin tones, restrained saturation and selective warm light. Ensure products remain visible; provide mobile-specific crops. Secure commercial usage rights and credit creators as appropriate.

**Voice:** Short, clear, warm and quietly confident. “MADE TO MOVE BEYOND.” is the core line. Avoid forced slang, fake scarcity and unsubstantiated claims.

## 3. Homepage blueprint

1. **Navigation:** AFIELD wordmark; Shop, Collections, Stories and About; visible search, account and bag. On mobile, make menu and bag obvious and easy to tap.
2. **Campaign hero:** Full-bleed original campaign photograph or a muted, optional film with a still-image fallback. One short headline, one supporting line and a prominent **Shop the collection** action. Keep the text readable over the image.
3. **Collection / product feature:** A concise collection introduction followed by an image-led product selection with real names, prices, variants and availability. Link to the full shop.
4. **Brand statement:** A spacious, typographic interlude explaining the idea of movement, roots and individuality in AFIELD's own voice.
5. **Stories:** One editorial feature pairing a human portrait or garment detail with a short introduction and a clear link to the full story. Credit real contributors.
6. **Community:** Real, permissioned creator or customer imagery and stories when available; omit rather than invent testimonials or follower numbers.
7. **Newsletter and footer:** Clearly labelled email signup with honest consent and feedback; include verified contact, delivery, returns, privacy and social links.

Use the inspiration site's clear progression from campaign to products to people, but vary composition and spacing to make the AFIELD experience distinct.

## 4. Store experience to design

- **Shop / collections:** Real product imagery, prices and availability, plus useful filters and sorting if the catalogue warrants them. Preserve filter state and provide a clear empty state.
- **Product detail:** Front, back, close-up, on-body and fit imagery; actual price, available sizes, stock, size guide, fabric, weight where known, care, fit notes, delivery and returns. Clearly distinguish unselected, unavailable and sold-out variants.
- **Bag and checkout:** Add/update/remove items, show accurate totals and shipping information when known, and continue to a real secure checkout. Never simulate a successful purchase.
- **Stories / About:** Editorial pages with dates, credits and captions where relevant. Check Tamil language, context and cultural references with fluent or knowledgeable collaborators.
- **Search, account and customer care:** Scope and functionality depend on the chosen commerce platform. Do not present nonfunctional controls as finished features.

## 5. Phased action plan

### Phase 0 — Confirm the brief

- Approve one concept and the desired level of darkness.
- Decide launch scope: editorial preview, browsable catalogue or fully transactional store; agree which pages and integrations are essential.
- Confirm target market, currency, shipping regions, brand assets, collection details, product photography and content ownership.
- Choose a commerce platform, payment/fulfilment approach and technology stack based on these requirements; do not assume a platform before the decision.

**Deliverable:** approved scope, content inventory and decisions.

### Phase 1 — Design before implementation

- Create a moodboard and original visual direction from the approved concept and the brand book.
- Design desktop and mobile homepage wireframes, followed by key shop and product-page designs.
- Define typography, colour tokens, responsive grid, navigation, button states, image treatment and accessibility requirements.
- Review a representative design with the owner and revise before writing the storefront.

**Deliverable:** approved responsive designs and a concise design system.

### Phase 2 — Build the storefront

- Inspect the actual project and its conventions; select or set up the agreed stack only after approval.
- Implement responsive navigation, homepage, shop, product pages, stories and footer according to the agreed scope.
- Connect real catalogue, inventory, bag, checkout, search and newsletter services where included. Handle loading, empty and error states explicitly.
- Use approved assets, accurate copy and real policies; label any temporary content as draft and remove it before launch.

**Deliverable:** working staging site with the agreed shopping journey.

### Phase 3 — Validate and launch

- Test at 375px, 768px, 1280px and 1920px, a short laptop viewport, and 200% zoom; check real mobile devices when available.
- Verify menu, links, search, product variants, bag, newsletter and checkout end-to-end, including errors and out-of-stock cases.
- Check semantic headings, image alt text, keyboard navigation, visible focus, reduced motion, captions, 44px touch targets and WCAG AA contrast, including orange actions.
- Optimize image formats and sizes, reserve media dimensions to prevent layout shift, and assess Core Web Vitals with real measurements.
- Verify pricing, shipping, returns, privacy, contact details, analytics consent, legal requirements and commercial rights; run the project's build and relevant tests.
- Conduct visual and usability review, fix findings, get owner approval and deploy.

**Deliverable:** verified production launch and a documented list of any remaining limitations.

## 6. Decisions and assets needed

- Concept choice, launch scope, target audience/market, currency and desired launch timing.
- Approved AFIELD wordmark/monogram and licensed fonts; trademark, domain and social-handle checks are still required.
- Real catalogue: product names, images, prices, variants, stock, sizes, fit, materials, care and product descriptions.
- Original campaign photography/film, permissions, contributor credits and editorial stories.
- Commerce platform and payment, shipping, returns, tax and fulfilment arrangements.
- Verified customer-service contacts, privacy/cookie terms, newsletter provider and analytics consent requirements.

## 7. Tooling notes for the build

- The local **UI/UX Pro Max** plugin was consulted for design guidance. Its generic generated style and palette suggestions did not fit AFIELD's brief; the brand book and the direction above take precedence.
- **21st.dev discovery was unavailable** in this session. Use the supplied references and local guidance now; revisit discovery if it becomes available.
- The website-development workflow calls for Astryx guidance when applicable and an Unslop visual-quality review after implementation. Neither is represented as completed here: this is a plan, not a built or tested site. Do not install or impose a framework before the stack decision.

## Reference sources

- AFIELD Digital & Social Brand Guidelines, version 1.0, supplied by the owner.
- [Hestory homepage](https://www.hestory.com/) — observed for overall storefront and hero direction, not for copying.
- Seven owner-supplied reference images — visual mood and texture only; rights and ownership must be confirmed before any commercial reuse.
