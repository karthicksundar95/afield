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
- `extra.css` / `extra.js` — the loud layer: intro, cursor, rail, marquee bands, index,
  count strip, spec sheet, pull quote and the sideways archive. Purely additive. Remove
  both files and the four pages are exactly the site that was there before.
- `pay.js` — Razorpay Standard Checkout: the key, the gateway's currency list, the SDK
  loader, and the order and verify endpoints that still need a server behind them.
- `home.css` / `home.js`, `store.css` / `store.js` — per page.
- `assets/drop/` — HUKUM photography and artwork.

Superseded files, which nothing links to any more: `styles.css` and `script.js` (now
split into `core` + `home`), and the older `base.css` and `tokens.css`. Safe to delete.

## This is a preview, not a working shop

- **Razorpay runs end to end; only the last step needs an account.** `pay.js` drives
  Razorpay Standard Checkout: the SDK loads, the amount and buyer are passed, the real
  modal opens with UPI, cards, netbanking and wallets, and every outcome (paid, failed,
  dismissed, unverified) is handled. The Pay button is never blocked for configuration
  reasons — only an empty bag disables it — so the whole flow can be walked and only the
  final authorisation, the part that needs a merchant account, fails.

  To try it with a real modal without committing a key, append `?rzp_key=rzp_test_…` to
  the checkout URL once; it is remembered in `localStorage` under `afield-rzp-key`. A Key
  ID is not a secret — every Razorpay site sends it to the browser. **The Key SECRET is**,
  and belongs on a server only.

  Two things cannot live in a static site and are therefore missing:
  - an **order endpoint** that creates a Razorpay Order with the secret key, and
  - a **verify endpoint** that recomputes the HMAC signature after payment.

  Until both exist the page runs in Razorpay's amount-only mode. That is fine for a test
  key. With a **live** key the page warns loudly and still opens, because that was asked
  for — but a payment no server has verified is not an order, and the browser's word for
  it can be forged, so this must not ship to real customers as it stands.
- **The card number is never asked for on this site**, and must never be. It is typed
  inside Razorpay's own window, on Razorpay's origin. Adding a card field here would pull
  the whole site into PCI DSS scope. A test enforces that no such field exists.
- **Razorpay's currency list is a guess.** `RAZORPAY_CURRENCIES` in `pay.js` lists only
  `INR`. Every other currency needs International Payments enabled on the account and that
  currency activated; outside the list the page warns that Razorpay will likely decline,
  but still lets the attempt through.
- **No order record, confirmation email or fulfilment handoff exists.** A successful
  payment shows a reference on screen and clears the bag. That is all it does.
- **Prices and garment specs are placeholders.** Tax, shipping and returns rules are still
  missing, and the exchange rates are fixed by hand.
- **Accounts, verification and order email do not exist.** The plan for them, including
  the data model, the webhook design and the consent rules, is in
  [`docs/accounts-and-email.md`](docs/accounts-and-email.md). Nothing in it is built.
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
