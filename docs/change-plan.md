# AFIELD — Change Plan

**Mode:** Improve (redesign)
**Direction:** Japanese-themed streetwear store, Uniqlo-level ambition

---

## Changes

| # | Change | Why (finding) | Pages / files | Risk | Done when |
|---|---|---|---|---|---|
| 1 | Japanese aesthetic redesign via Hallmark | No Japanese influence exists (#2) | All pages, DESIGN.md, styles.css | High — replaces current visual language | Hero section built, DESIGN.md updated, user approves before/after |
| 2 | Build Home page | Only 1 page exists (#1) | index.html, styles.css | Med | Hero, featured products, brand teaser, editorial preview all present |
| 3 | Build Shop page | No catalog (#3) | shop.html, styles.css | Med | Product grid with category filtering, sort, responsive layout |
| 4 | Build Product page | No product detail (#3) | product.html, styles.css | Med | Image gallery, sizing, description, add-to-cart UI, related products |
| 5 | Build Stories page | No editorial structure (#4) | stories.html, styles.css | Low | Article listing grid, article detail template |
| 6 | Build About page | #about link goes nowhere (#11) | about.html, styles.css | Low | Brand story, philosophy, team/values section |
| 7 | Shared header/footer/nav | Single-page has no routing (#1) | All pages, script.js | Med | Consistent nav across all pages, mobile menu works everywhere |
| 8 | Fix ticker | Dead markup (#5) | styles.css | Low | Animated marquee or removed |
| 9 | Responsive images + hero a11y | No srcset, empty alt, no aspect-ratio (#6) | All pages | Low | srcset on all images, descriptive alts, aspect-ratio on hero |
| 10 | Fix semantic markup | `<em>` misuse (#7) | All pages | Low | Outline text uses `<span>` not `<em>` |
| 11 | Mobile menu focus trap | No focus trap (#8) | script.js | Low | Focus trapped when menu is open |
| 12 | Bump min font size to 12px | 10px below legibility (#9) | styles.css | Low | No text below 12px |
| 13 | Add social meta / OG tags | Missing (#10) | All pages | Low | OG image, title, description on every page |

## Not changing
- Brand name AFIELD — user confirmed keep
- Dark overall mood — user confirmed keep
- Vanilla JS approach (no frameworks) — works, no reason to change

## Changed since
- Color palette and homepage design: replaced from the user's references (2026-12-25). See DESIGN.md. Earlier version in archive/2026-12-25-dusk

## Added 2026-12-25 — store pages
- `shop.html`, `product.html` and `checkout.html` built in the existing black-and-orange
  system; stylesheet and script split into shared (`core`) and per-page files.
- Drop 01 added to `data.js`, which is now the single catalog for every page.
- Bag kept in `localStorage`; checkout deliberately collects no payment details.

## Revised 2026-12-25 — drop page and product photography
- "Drop 01" retired: the drop is named HUKUM everywhere, and the shop lists it as three
  colourway tiles, nothing else. The rest of the range sits in its own section below.
- Category filter removed — five products across two sections do not need one.
- The live date is set: 15.01.2027, The O2, Greenwich, London.
- Banner rebuilt as a two-column grid, so the call to action no longer sits under the
  oversized mark. Choosing a colourway swaps the garment and eases the mesh behind it to
  that colourway, through `@property` registered custom properties.
- The four staple cut-outs were dropped for photographs shot on dark backgrounds, used
  whole and filling their tiles. `assets/tee|jacket|tote|trouser.webp` deleted.
  AF-04 renamed Utility Tote → Utility Pack to match what the photograph shows.
- Wordmark reset lower case in branding orange with the AF underscored; the sign-off mark
  is the same wordmark at scale, filled with a travelling brushed-metal sheen.

## Revised 2026-12-25 — currency, identity and copy
- Prices moved to pence sterling with a country picker in the footer (13 countries, 9
  currencies, choice remembered in `localStorage`). Tees are £8.99; the other three were
  converted from their yen placeholders. Rates are hand-fixed — see README.
- Wordmark redrawn as an `af` squircle lockup rather than an underlined word, and the
  sign-off mark follows it.
- Drop copy rewritten as a pitch to people going to the show, not a spec sheet. The
  "limited run" eyebrow is gone.
- The banner garment is now a link to the colourway it is showing, and the banner
  degrades to a single still image without scripting.

## Redirects
- `#collection` → `/shop.html`
- `#story` → `/stories.html`
- `#world` → `/about.html`
- `#about` → `/about.html`

## Build order
1. **Sample** — Hallmark redesign: Japanese-themed hero section → new DESIGN.md (Stop 4: user approves)
2. **Structure** — Shared header/footer, page shells, nav routing
3. **Home** — Redesigned landing with featured products, brand teaser
4. **Shop** — Catalog grid with filtering
5. **Product** — Detail page template
6. **Stories** — Editorial listing + article template
7. **About** — Brand philosophy page
8. **Standards fixes** — srcset, alts, semantic markup, focus trap, font sizes, OG tags, ticker
9. **Review + polish** — Final website-review pass, critique-and-repair
