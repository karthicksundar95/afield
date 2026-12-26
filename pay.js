/* AFIELD payment: Razorpay Standard Checkout.

   Standard Checkout is a modal Razorpay serves from its own origin. Card, UPI and wallet
   details are typed inside that modal and never touch this site — which is why there is
   still not a single card field in this page's markup, and why there must never be one.
   Collecting a PAN here would drag the whole site into PCI DSS scope; handing off to the
   modal keeps it out.

   WHAT IS REAL HERE: the interface. The button, the modal, the amount, the buyer
   prefill, the success, failure, dismissal and retry states, and the accessible status
   messages all work against Razorpay's live SDK the moment a key is set below.

   WHAT IS NOT: a backend. Razorpay's own documentation is blunt about this — an order
   must be created server-side, and after payment the signature must be verified
   server-side, because everything the browser sees can be forged by the buyer. Those two
   calls are the only parts that cannot live in a static site. `orderEndpoint` and
   `verifyEndpoint` are where they plug in. Until they exist this runs in Razorpay's
   amount-only mode, which is fine for test keys and must NOT be used with a live key:
   a payment it reports as captured has not been verified by anyone. */

const RAZORPAY = {
  /* [NEEDS: the Key ID from Razorpay Dashboard → Settings → API Keys. Test keys begin
     rzp_test_, live keys rzp_live_. The Key SECRET belongs on the server only — if it is
     ever pasted into this file it is public, and must be regenerated.] */
  keyId: '',

  /* [NEEDS: POST {amount, currency, receipt, notes} → {id, amount, currency}.
     Creates a Razorpay Order with the secret key. Leave empty and checkout falls back to
     amount-only mode.] */
  orderEndpoint: '',

  /* [NEEDS: POST {razorpay_order_id, razorpay_payment_id, razorpay_signature} → {ok}.
     Recomputes the HMAC-SHA256 signature with the secret and confirms it matches before
     the order is treated as paid.] */
  verifyEndpoint: '',

  sdk: 'https://checkout.razorpay.com/v1/checkout.js',
  brand: 'AFIELD',
  /* [NEEDS: a hosted logo URL once the domain exists. Razorpay shows it in the modal.] */
  logo: '',
  themeColor: '#E85002',
};

/* off → no key, so the button explains itself instead of lying. test → a sandbox key, no
   money moves. live → real money, and the missing verify step becomes a blocker. */
const payMode = () => {
  if (!RAZORPAY.keyId) return 'off';
  return RAZORPAY.keyId.startsWith('rzp_live_') ? 'live' : 'test';
};
const payVerified = () => Boolean(RAZORPAY.orderEndpoint && RAZORPAY.verifyEndpoint);

/* Razorpay settles in INR by default; every other currency needs International Payments
   enabled on the account and that specific currency activated. Rather than let a shopper
   reach the modal and be refused by the gateway, the ones we have not confirmed are
   listed here and the UI offers to switch the shopper to a currency that works.
   [NEEDS: replace this with the currency list the real account actually has enabled.] */
const RAZORPAY_CURRENCIES = ['INR'];
const payCurrencyOk = (currency) => RAZORPAY_CURRENCIES.includes(currency);

/* The SDK is ~80 KB and only the checkout page can ever need it, so it is fetched on the
   first click rather than on page load. One promise, reused — a double click must not
   inject the script twice. */
let sdkLoading = null;
const loadRazorpay = () => {
  if (window.Razorpay) return Promise.resolve();
  if (sdkLoading) return sdkLoading;
  sdkLoading = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = RAZORPAY.sdk;
    s.async = true;
    s.onload = () => (window.Razorpay ? resolve() : reject(new Error('Razorpay did not load')));
    s.onerror = () => { sdkLoading = null; reject(new Error('Razorpay could not be reached')); };
    document.head.append(s);
  });
  return sdkLoading;
};

const createOrder = async (amount, currency, receipt, notes) => {
  if (!RAZORPAY.orderEndpoint) return null;      // amount-only mode
  const res = await fetch(RAZORPAY.orderEndpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ amount, currency, receipt, notes }),
  });
  if (!res.ok) throw new Error(`Order could not be created (${res.status})`);
  const order = await res.json();
  if (!order || !order.id) throw new Error('Order came back without an id');
  return order;
};

const verifyPayment = async (payload) => {
  if (!RAZORPAY.verifyEndpoint) return { ok: false, unverified: true };
  const res = await fetch(RAZORPAY.verifyEndpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Payment could not be verified (${res.status})`);
  return res.json();
};

/* Opens the modal and reports back through callbacks. Every outcome Razorpay can produce
   is one of these: paid (and separately, verified or not), failed with a reason, or
   dismissed by the buyer closing the modal. */
async function openRazorpay({ amount, currency, receipt, buyer = {}, notes = {}, onStage, onPaid, onFail, onClose }) {
  const stage = (s) => onStage && onStage(s);
  if (payMode() === 'off') throw new Error('No Razorpay key is configured');
  if (!amount || amount <= 0) throw new Error('There is nothing to pay for');

  stage('loading');
  await loadRazorpay();
  const order = await createOrder(amount, currency, receipt, notes);

  const options = {
    key: RAZORPAY.keyId,
    name: RAZORPAY.brand,
    description: receipt,
    currency: order ? order.currency : currency,
    amount: order ? order.amount : amount,
    theme: { color: RAZORPAY.themeColor },
    prefill: { name: buyer.name || '', email: buyer.email || '', contact: buyer.phone || '' },
    notes,
    retry: { enabled: true, max_count: 2 },
    modal: {
      /* Without this the buyer can close the modal and nothing ever tells this page, so
         the button would sit in its loading state for good. */
      ondismiss: () => { stage('idle'); onClose && onClose(); },
      escape: true,
      confirm_close: true,
    },
    handler: async (response) => {
      stage('verifying');
      try {
        const result = await verifyPayment(response);
        onPaid && onPaid(response, result);
      } catch (err) {
        onFail && onFail({ description: err.message, step: 'verification', payment_id: response.razorpay_payment_id });
      }
    },
  };
  if (order) options.order_id = order.id;
  if (RAZORPAY.logo) options.image = RAZORPAY.logo;

  const rzp = new window.Razorpay(options);
  /* Distinct from a throw: the modal stays open and lets them try another method, so this
     must report the reason without tearing the interface down. */
  rzp.on('payment.failed', (e) => { stage('idle'); onFail && onFail(e.error || {}); });
  stage('open');
  rzp.open();
  return rzp;
}
