# AFIELD — store preview

Open `index.html` in a browser, or serve the folder:

    python3 -m http.server 8000

Checks: `npm install` once, then `node test-verify.mjs` (add `layout`, `home`, `listing`,
`product`, `menu` or `fallbacks` to run one group).

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Home |
| `shop.html` | The HUKUM drop banner, one tile per colourway, then the rest of the range |
| `product.html?p=<id>` | Product page. Ids live in `data.js`; no id means the HUKUM tee |
| `checkout.html` | Bag and checkout |

## Files

- `data.js` — the catalog. One source of truth for every page; the tests fail if the
  hand-written cards in `shop.html` drift from it.
- `core.css` / `core.js` — tokens, chrome and the components every page shares.
- `home.css` / `home.js`, `store.css` / `store.js` — per page.
- `assets/drop/` — HUKUM photography and artwork.

Superseded files, which nothing links to any more: `styles.css` and `script.js` (now
split into `core` + `home`), and the older `base.css` and `tokens.css`. Safe to delete.

## This is a preview, not a working shop

- **Checkout is not connected.** No payment provider, no order is created, and the page
  deliberately asks for no card details. The bag is kept in your browser only; nothing is
  sent anywhere, and the delivery fields are never saved.
- **Prices and garment specs are placeholders**, priced in Japanese yen. A London drop
  probably wants pounds, plus tax, shipping and returns rules.
- Search the source for `[NEEDS:` to find every known content gap.

## Clear these rights before publishing

Prices are held in pence sterling in `data.js` and converted for display. **The exchange
rates are fixed placeholders** and will drift: a real shop prices in each currency itself,
or converts at the rate it settles at. Tax and duty are not handled at all.

The banner film (`assets/drop/hukum-walk.mp4`) is AI generated from a still of the model,
so it is synthetic footage of a real, identifiable person doing something they did not do.
A stills release will not normally cover that. Either get a release that covers synthetic
moving images of them, or shoot the walk for real and swap the file — the markup does not
care which. Nothing else on the site is AI generated: the garment shots are composites of
the supplied artwork, not inventions.

The HUKUM artwork carries the name and likeness of a real, living performer, and the
page names a real venue. Before this is published or takes any money, get written
confirmation that you hold:

1. permission to use that performer's name and likeness on merchandise, from whoever
   controls them (usually the artist, their label or the tour);
2. the rights to the artwork itself and to any typeface used in it;
3. permission to name the venue and the event;
4. releases from the model and photographer for the product photographs.

Unlicensed artist merchandise is taken down and pursued routinely, so treat this as a
blocker rather than a detail. The pages make no claim of being official, and should not
be changed to imply one unless that is actually true.

## Photography

Placeholder photographs elsewhere on the site come from Unsplash and are credited in
`assets/CREDITS.md`. They are not AFIELD products or campaign imagery. Verify each
licence and replace them before launch. The Archivo font loads from Google Fonts; there
is no third-party JavaScript.
