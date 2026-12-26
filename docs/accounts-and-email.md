# AFIELD — Accounts, orders and email

**Status: plan only. Nothing in this document is built.**
Decided 2026-12-26: accounts are **required to buy**; all five emails are in scope.

---

## 1. The shape of the problem

AFIELD is a static site. Four HTML pages, three stylesheets, four scripts, no build step
and no server. Everything on this plan needs one thing the site cannot currently have:

> **A place to keep a secret.**

A database password, an email provider's API key and Razorpay's Key Secret all have the
same property — the moment they reach a browser they are public. This is why the checkout
stops where it does today, and why accounts, verification and order email are the *same*
piece of work as finishing payment, not three separate ones.

There is no partial version of this. A "login" implemented in `localStorage` is not a
login; anyone can type one line in the console and be anybody.

### What exists today

| Piece | State |
| --- | --- |
| Catalog | `data.js`, hand-maintained, one source of truth |
| Bag | `localStorage`, per-browser, cleared on payment |
| Delivery form | Collected, validated, **never sent anywhere** |
| Razorpay | Modal opens and completes on a test key. **No order created, no signature verified** |
| Accounts | None |
| Email | None |
| Order record | None |

---

## 2. Recommended stack

Platform-neutral where it can be, concrete where being vague would waste time.

| Need | Recommendation | Why |
| --- | --- | --- |
| Auth | **Supabase Auth** | Email+password, verification, reset and sessions already built and audited. Writing your own password storage is the single easiest way to end up in a breach notification |
| Database | **Supabase Postgres** | Comes with it. Row Level Security means a buyer can read their own orders and nobody else's, enforced by the database rather than by remembering to filter |
| Server code | **Supabase Edge Functions** | Four endpoints, below. Anywhere that runs server code works — Netlify, Vercel, Cloudflare Workers — but staying in one platform avoids a second set of credentials |
| Transactional email | **Resend** or **Postmark** | Both do domain verification properly and are honest about deliverability. Postmark is stricter and has the better reputation; Resend has the nicer API |
| Marketing email | **Keep it separate** | Even if the same provider sends both, the consent record and the unsubscribe state live in *your* database. See §7 |

**Alternatives, briefly.** Firebase is equivalent and fine. A self-rolled stack on
serverless functions is more control and considerably more work, most of it security work
you will not enjoy. Shopify gives you all of this on day one and takes the custom checkout
away in exchange — a real option if the shop matters more than the site does.

---

## 3. Data model

Six tables. `auth.users` is Supabase's own; everything else is yours.

```
profiles                     one row per user, keyed to auth.users.id
  id                uuid     PK, = auth.users.id
  full_name         text
  phone             text     nullable; Razorpay prefill
  created_at        timestamptz

addresses                    a user may keep several
  id                uuid     PK
  user_id           uuid     FK → profiles.id, on delete cascade
  line1, city, postcode, country_code
  is_default        bool

orders
  id                uuid     PK
  reference         text     UNIQUE, human-facing, e.g. AFIELD-7K2P9Q
  user_id           uuid     FK → profiles.id
  email             text     copied at order time, NOT joined live
  status            text     see the state machine in §6
  currency          char(3)
  amount_minor      int      the smallest unit, as amountMinor() produces
  address           jsonb    SNAPSHOT, not a FK
  razorpay_order_id text     UNIQUE
  razorpay_payment_id text
  carrier, tracking_number, tracking_url
  created_at, paid_at, shipped_at, delivered_at

order_items
  id, order_id, product_id, colorway, size, qty
  unit_amount_minor int      SNAPSHOT of the price paid
  product_name      text     SNAPSHOT

email_log                    idempotency, and proof of what was sent
  id, order_id, user_id, kind, to_address, provider_message_id
  sent_at           timestamptz
  UNIQUE (order_id, kind)    ← stops duplicate sends on webhook retry

marketing_consent            NOT a boolean on profiles. An audit trail
  id, email, user_id
  state             text     pending | confirmed | unsubscribed
  source            text     'checkout-optin' | 'footer-form' | ...
  ip, user_agent             evidence that consent was given
  consented_at, confirmed_at, unsubscribed_at
  token             uuid     for the confirm and unsubscribe links
```

### Three details that matter more than they look

**Snapshot the price, the address and the product name.** An order says what was bought
at what price to what address *on that day*. If `order_items` joins live to the catalog,
then raising the tee to £12 silently rewrites every past receipt, and a buyer who later
edits their address changes where last month's parcel went. Snapshots make an order a
record rather than a view.

**Snapshot the email too.** The confirmation must go where they said, not wherever the
account points after they change it.

**`UNIQUE (order_id, kind)` in `email_log` is the whole duplicate-email defence.** Razorpay
retries webhooks. Without that constraint, a retry sends a second "order confirmed".

### Row Level Security

On by default, on every table. The policies are short:

- `orders`, `order_items`, `addresses`, `profiles` — a user may `select` rows where
  `user_id = auth.uid()`. No client-side `insert` or `update` at all.
- Orders are written **only** by the webhook function, which uses the service role key and
  bypasses RLS. A browser must never be able to create or alter an order; it would be able
  to invent a paid one.

---

## 4. Server endpoints

Four. All of them hold secrets; none of their code reaches the browser.

| Endpoint | Method | Does |
| --- | --- | --- |
| `/order/create` | POST | Validates the bag **against the server's own prices**, creates a Razorpay Order with the Key Secret, writes a `pending` row, returns `{ id, amount, currency }` |
| `/payment/verify` | POST | Recomputes `HMAC_SHA256(order_id \| payment_id, key_secret)` and compares. Belt to the webhook's braces, so the success page can be honest immediately |
| `/razorpay/webhook` | POST | **The source of truth.** Verifies the `X-Razorpay-Signature` header, marks the order paid, sends the confirmation |
| `/order/ship` | POST | Admin only. Sets carrier + tracking, sends the shipped email |

### Never trust the amount from the browser

`/order/create` receives a list of product ids, colourways, sizes and quantities — and
*recomputes* the total from the server's copy of the catalog. It must not accept a total.
A browser that can name its own price will.

This means `data.js` stops being the single source of truth for price. Either the server
imports the same file, or prices move into the database and `data.js` is generated from it.
The second is correct; the first is fine until there are more than a few products.

### The webhook is the source of truth, not the browser

Razorpay's `handler` callback runs in the buyer's tab. They can close it the instant the
payment succeeds, lose signal in the O2 car park, or have the page crash. The money still
moves. If the confirmation email is sent from `handler`, that buyer is charged and hears
nothing — and this is not an edge case at a concert drop, it is a Saturday night.

So: `handler` updates the *screen*. The `payment.captured` webhook updates the *database*
and sends the *email*. The webhook must be idempotent, because Razorpay retries it.

```
browser handler ──→ "Paid." on screen, optimistic, verified by /payment/verify
razorpay webhook ──→ order.status = paid, email_log insert, confirmation sent
```

---

## 5. Auth flows

### Signup (required before checkout, as decided)

```
/account/signup
  ↓ email + password + full name
  ↓ Supabase createUser  →  user exists, email_confirmed_at = null
  ↓ VERIFICATION EMAIL sent
  ↓ buyer clicks the link
  ↓ email_confirmed_at set, session issued
  ↓ returned to wherever they were — the bag survives in localStorage
```

**Gate the pay button on `email_confirmed_at`, not merely on having an account.** An
unverified address is an address that cannot receive the order confirmation, which makes
the order unsupportable. A verified-but-unconfirmed state should say exactly that and offer
to resend.

### Sign in, and the rest

- Sign in — email + password, rate limited (§9).
- Password reset — "forgot password" → emailed link → set new. One-time, expiring token.
- Session — Supabase's httpOnly refresh cookie. **Never a JWT in `localStorage`;** any XSS
  on the page then owns the account permanently.
- Sign out — clears the session, leaves the bag alone.

### The conversion problem, and the variant

A required account inserts signup *and* an email round-trip between a person wanting a tee
and paying for it, on a phone, probably at night. Expect to lose a double-digit percentage
of buyers there.

**The variant, if the numbers come back bad.** Take the order with email only, create the
account from the completed order, and put "set your password" in the confirmation email.
Identical data, same tables, no barrier. The only change is *when* `auth.users` is written
and whether the pay button checks for a session. Worth keeping in mind while building so
the gate stays one condition in one place.

---

## 6. Order states

```
pending ──→ paid ──→ shipped ──→ delivered
   │          │
   │          └──→ refunded
   └──→ failed        (Razorpay refund webhook)
   └──→ abandoned     (pending and older than 24h)
```

Each arrow that sends an email is listed in §7. `pending → abandoned` is a scheduled job,
not a trigger, and it must never email anybody.

---

## 7. The emails

Five, and the split between the first four and the last one is a legal one, not a
stylistic one.

| # | Email | Fires on | Type | Consent needed |
| --- | --- | --- | --- | --- |
| 1 | Verify your email | signup | Transactional | No |
| 2 | Order confirmed | `payment.captured` webhook | Transactional | No |
| 3 | On its way | `/order/ship` | Transactional | No |
| 4 | Delivered | carrier webhook, or manual | Transactional | No |
| 5 | Mailing list | double opt-in | **Marketing** | **Yes, explicit** |

**Transactional email needs no consent and must carry no marketing.** A "while you're
here, shop the next drop" strip in the order confirmation converts it into a marketing
email in the eyes of UK PECR, and the exemption is gone. Keep them clean.

### Content, briefly

1. **Verify** — one button, nothing else. Link expires in 24h. Plain text alternative.
2. **Order confirmed** — reference, line items with the colourway and size, the price *as
   paid* in the currency paid, delivery address, and what happens next. No tracking link
   yet; say so rather than leaving a silence.
3. **On its way** — carrier, tracking number, tracking URL, and the same reference.
4. **Delivered** — short. This is the right and only place to invite them to the mailing
   list, as an unticked link, because the transaction is complete.
5. **Mailing list** — see below.

### Marketing: double opt-in, and why bother

1. Checkbox at checkout or in the footer. **Unticked.** Never pre-ticked, never bundled
   into the terms.
2. A row in `marketing_consent` with `state = pending`, plus IP, user agent and timestamp.
3. A confirmation email with a tokenised link.
4. Clicked → `confirmed`. Not clicked → it stays `pending` and **you never market to them.**
5. Every marketing send carries a one-click unsubscribe, which sets `unsubscribed`.

Single opt-in is legal in more places than it used to be, but double opt-in is what gives
you a defensible record per address and keeps the list clean enough to stay out of spam
folders. For a list built in one night off a concert, both matter.

### Deliverability — do this before writing a single email

**You do not have a domain yet.** Nothing here works until you do.

- Send from a **subdomain**: `mail.afield.example`, not the root. A reputation problem on
  marketing then cannot take your order confirmations down with it.
- **SPF**, **DKIM** and **DMARC** records, all three, before the first send. DMARC at
  `p=none` to begin, tightened once reports look clean.
- Separate subdomains or streams for transactional and marketing, so their reputations are
  independent.
- Plain-text alternative on every email. HTML-only is a spam signal.
- A real reply-to that someone reads. `noreply@` on an order confirmation is a support
  failure dressed as a policy.

---

## 8. What changes in this repo

| File | Change |
| --- | --- |
| `pay.js` | `orderEndpoint` and `verifyEndpoint` filled in; the demo key replaced |
| `store.js` | Pay gated on a verified session; the success path reads the server's order, not the browser's guess |
| `core.js` | Session state, header account link, sign-out |
| **new** `auth.js` | Signup, signin, reset, resend verification |
| **new** `account.html` | Sign in / sign up / reset, one page, three states |
| **new** `orders.html` | Order history and a single order view |
| `checkout.html` | A sign-in gate above the delivery form; the marketing checkbox, unticked |
| `data.js` | Prices move server-side; this becomes a generated file or a display-only cache |
| `test-verify.mjs` | Gate, session and consent states. The "no card fields" check stays and still must pass |

The visual language is already set — see `DESIGN.md`. Account pages use the same type
scale, the same squircle fields as the delivery form, and the orange full stop. They should
not look like a bolted-on auth screen.

---

## 9. Security, non-negotiable

- **No secret in the browser.** Key Secret, service role key, email API key: server only.
  The Razorpay *Key ID* is public by design and may stay in `pay.js`.
- **Verify the Razorpay webhook signature** on every call, before reading the body. An
  unverified webhook endpoint lets anyone on the internet mark any order paid.
- **Verify the payment signature** too — `HMAC_SHA256(order_id | payment_id)` against the
  secret.
- **Recompute every amount server-side.** Never from the request.
- **RLS on every table**, written as "a user sees their own rows", and orders written only
  by the service role.
- **Rate limit** signin, signup, password reset and resend-verification. Per IP and per
  address. Without it, the reset endpoint is a free email cannon pointed at strangers.
- **Timing-safe comparison** for every token and signature.
- **Still no card fields on this site.** Razorpay's modal collects the card on its own
  origin, which is what keeps AFIELD out of PCI DSS scope. A test enforces it. Do not add
  one "temporarily".
- Store no card data, ever, in any form, including the last four digits unless Razorpay
  hands them over for display.

### Data protection

Addresses and order history are personal data under UK GDPR.

- Say what is kept and for how long, in a privacy notice that exists before launch.
- Account deletion must actually delete — profile and addresses go, orders are retained for
  tax but stripped to the minimum.
- Marketing consent is per address with an audit trail (§3), not a boolean someone can flip.

---

## 10. Build order

Each step leaves the site working.

1. **Domain, DNS, SPF/DKIM/DMARC.** Blocks everything. Do it first; propagation is slow.
2. **Supabase project, schema, RLS.** No UI yet.
3. **`/order/create` and `/payment/verify`.** Finishes the existing checkout. Still no
   accounts — and at this point real orders can be taken.
4. **`/razorpay/webhook` + order confirmation email.** Now a buyer who closes the tab is
   still looked after.
5. **Auth: signup, verification, signin, reset.** Pages, then the checkout gate.
6. **`/order/ship` + shipped email.** Needs a minimal admin screen or a database client.
7. **Delivered email.**
8. **Marketing double opt-in and unsubscribe.** Last, because it is the only one nobody is
   waiting on.

Steps 1–4 are the ones that matter. A drop can run on them alone.

---

## 11. Still open

- **No domain.** Pick it before anything else.
- **Who fulfils?** Shipped and delivered emails need a source — a person with an admin
  screen, or a carrier integration. This is unanswered and it decides step 6.
- **Which currencies can the Razorpay account actually take?** `RAZORPAY_CURRENCIES` in
  `pay.js` is a guess of `INR` alone. The shop prices in nine currencies.
- **Who answers support email?** The reply-to has to go somewhere real.
- **Refunds and returns policy.** Needed before taking money, not after.
- **The rights blockers in `README.md` are unchanged** — the performer's name and likeness,
  the artwork, the venue, and the AI-generated footage of an identifiable person. None of
  this plan touches them, and none of it can ship until they are cleared.
