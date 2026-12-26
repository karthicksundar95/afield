/* AFIELD store: catalog filtering, the product page and the bag. */

const say = (msg) => { const s = $('#status'); if (s) s.textContent = msg; };
/* ── Drop banner: the mesh behind the tee takes the colourway it is showing ── */
const dropBanner = $('.drop');
if (dropBanner) {
  const drop = findProduct(DROP.product);
  // direct children only: the swirling tee is an img in here as well
  const figures = $$('.drop-figure > img', dropBanner);
  const swirl = $('.drop-swirl', dropBanner);
  const swirlImg = swirl && $('img', swirl);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  // The tee flies in one side, holds at the centre, and leaves by the other side when the
  // next colour is due. So this is a small state machine, not a one-shot: if one is
  // already resting it has to be sent away first, and the next one waits in `queued`.
  let queued = null;
  // Which way the next one travels. Flipped only as a tee lands, never while one is
  // leaving — the exit has to carry on the way its own entry came in.
  let dir = 1;
  const landTee = (flat) => {
    queued = null;
    swirlImg.src = flat.src;
    dir = -dir;
    swirl.style.setProperty('--dir', String(dir));
    swirl.classList.remove('is-out', 'is-in');
    void swirl.offsetWidth;   // without this the browser coalesces both and nothing replays
    swirl.classList.add('is-in');
  };
  const sendRound = (color) => {
    if (!swirl || calm.matches) return;
    const flat = color.images.find((i) => i.flat);
    if (!flat) return;
    const tab = $(`.drop-colors button[data-colorway="${color.id}"]`, dropBanner);
    if (tab) { tab.classList.remove('is-turning'); void tab.offsetWidth; tab.classList.add('is-turning'); }
    // one is resting: send it out the far side, and come back for this one
    if (swirl.classList.contains('is-in') && !swirl.classList.contains('is-out')) {
      queued = flat;
      swirl.classList.add('is-out');
      return;
    }
    if (swirl.classList.contains('is-out')) { queued = flat; return; }
    landTee(flat);
  };
  if (swirl) {
    swirlImg.addEventListener('animationend', (e) => {
      if (e.animationName !== 'swirl-out') return;
      swirl.classList.remove('is-out', 'is-in');
      if (queued) landTee(queued);
    });
    $('.drop-colors', dropBanner).addEventListener('animationend', (e) => {
      e.target.closest('button')?.classList.remove('is-turning');
    });
  }

  const paint = (id, turn = true) => {
    const color = findColor(drop, id);
    if (turn && dropBanner.dataset.colorway !== color.id) sendRound(color);
    dropBanner.dataset.colorway = color.id;
    const [g1, g2, g3] = color.glow;
    dropBanner.style.setProperty('--g1', g1);
    dropBanner.style.setProperty('--g2', g2);
    dropBanner.style.setProperty('--g3', g3);
    figures.forEach((img) => img.classList.toggle('is-on', img.dataset.colorway === color.id));
    const link = $('.drop-figure', dropBanner);
    link.href = `product.html?p=${drop.id}&c=${color.id}`;
    link.setAttribute('aria-label', `${drop.name}, ${color.name} — see the product`);
    $$('.drop-colors button', dropBanner).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.colorway === color.id)));
  };
  const film = $('.drop-film', dropBanner);
  const calmHere = calm;

  $('.drop-colors', dropBanner).addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    paint(b.dataset.colorway);
    // the film holds the colourways in sequence, so jump to where this one starts
    if (film && dropBanner.classList.contains('has-film')) {
      try { film.currentTime = cueFor(b.dataset.colorway) + 0.15; film.play(); } catch { /* not seekable yet */ }
    }
  });
  paint(dropBanner.dataset.colorway || drop.colors[0].id, false);

  if (film && !calmHere.matches) {
    // the mesh behind the film follows the shirt the film is showing
    film.addEventListener('timeupdate', () => {
      // only while the film is the thing on screen — otherwise it would overrule a
      // colour the person picked themselves and the stills would fight the clock
      if (!dropBanner.classList.contains('has-film')) return;
      const next = colorwayAt(film.currentTime);
      if (next !== dropBanner.dataset.colorway) paint(next);
    });
    const showFilm = () => dropBanner.classList.add('has-film');
    if (film.readyState >= 2) showFilm();            // already buffered, no event coming
    else film.addEventListener('loadeddata', showFilm, { once: true });
    film.play().catch(() => { /* a browser that will not autoplay keeps the stills */ });
  } else if (film) {
    film.removeAttribute('autoplay');
    film.pause();
  }
}

/* ── Product page ── */
const pdp = $('.pdp');
if (pdp) {
  const params = new URLSearchParams(location.search);
  const product = findProduct(params.get('p')) || CATALOG[0];
  const opening = findColor(product, params.get('c'));
  const stageEl = $('.stage');
  const stageImg = $('.stage img');
  const thumbs = $('.thumbs');
  const sizeRow = $('.pdp .size-row');
  const qtyOut = $('.qty output');
  let color = opening;
  let index = 0;
  let qty = 1;

  const show = (i) => {
    index = (i + color.images.length) % color.images.length;
    const image = color.images[index];
    stageImg.src = image.src;
    stageImg.alt = image.alt;
    stageImg.width = image.w;
    stageImg.height = image.h;
    stageEl.classList.toggle('stage--photo', !!image.photo);
    stageEl.style.setProperty('--stage', image.stage || color.stage);
    $$('.thumb', thumbs).forEach((b, n) => b.setAttribute('aria-current', String(n === index)));
    $('.stage-count').textContent = `${index + 1} / ${color.images.length}`;
  };

  const buildThumbs = () => {
    thumbs.replaceChildren();
    color.images.forEach((image, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'thumb';
      button.style.setProperty('--thumb', image.stage || color.stage);
      button.setAttribute('aria-label', `View image ${i + 1}: ${image.alt}`);
      const img = document.createElement('img');
      Object.assign(img, { src: image.src, alt: '', width: image.w, height: image.h, loading: 'lazy' });
      button.append(img);
      button.addEventListener('click', () => show(i));
      thumbs.append(button);
    });
  };

  const setColor = (next) => {
    color = next;
    buildThumbs();
    show(0);
    $('.color-value').textContent = color.name;
  };

  // copy
  document.title = `${product.name} — AFIELD`;
  $('.crumb-current').textContent = product.name;
  $('.pdp-code').textContent = product.code;
  $('#pdp-title').textContent = product.name;
  $('.pdp-price').dataset.price = product.price;
  $('.pdp-price').textContent = money(product.price);
  $('.pdp-blurb').textContent = product.blurb;

  // colourways
  const colorRow = $('.colors');
  colorRow.replaceChildren();
  product.colors.forEach((c, i) => {
    const label = document.createElement('label');
    label.className = 'color-label';
    label.style.setProperty('--c', c.swatch);
    const input = Object.assign(document.createElement('input'), {
      type: 'radio', name: 'colorway', value: c.id, checked: c.id === opening.id,
    });
    const dot = document.createElement('i');
    const name = document.createElement('span');
    name.className = 'visually-hidden';
    name.textContent = c.name;
    label.append(input, dot, name);
    input.addEventListener('change', () => setColor(c));
    colorRow.append(label);
  });
  $('.colors-field').hidden = product.colors.length < 2;

  renderSizes(sizeRow, product.sizes);
  $('.sizes').hidden = product.sizes.length < 2 && product.sizes[0] === 'One size';

  // specs
  const specs = $('.specs');
  specs.replaceChildren();
  product.specs.forEach(([title, body], i) => {
    const d = document.createElement('details');
    d.className = 'spec';
    d.open = i === 0;
    const s = document.createElement('summary');
    s.textContent = title;
    const p = document.createElement('p');
    p.textContent = body;
    d.append(s, p);
    specs.append(d);
  });

  setColor(opening);

  $('.stage-prev').addEventListener('click', () => show(index - 1));
  $('.stage-next').addEventListener('click', () => show(index + 1));
  stageEl.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
  });

  const paintQty = () => {
    qtyOut.value = qty;
    $('.qty-down').disabled = qty <= 1;
    $('.qty-up').disabled = qty >= 10;
  };
  $('.qty-down').addEventListener('click', () => { qty = Math.max(1, qty - 1); paintQty(); });
  $('.qty-up').addEventListener('click', () => { qty = Math.min(10, qty + 1); paintQty(); });
  paintQty();

  $('.add').addEventListener('click', () => {
    const size = $('input:checked', sizeRow)?.value || product.sizes[0];
    addLine(product.id, color.id, size, qty);
    $('.pdp .added').textContent = `Added to bag — ${color.name}, size ${size}, ${qty}`;
  });

  $$('.related .card').forEach((c) => { c.hidden = c.dataset.id === product.id; });

  // The stage is flat colour behind a cut-out, or a photograph that fills it.
  stageEl.classList.toggle('stage--photo', !!color.images[0].photo);
}

/* ── Checkout ── */
const checkout = $('.checkout');
if (checkout) {
  const linesEl = $('.lines');
  const empty = $('.empty');
  const paidEl = $('.paid');
  const page = $('.checkout-page');
  // Once a payment goes through the bag is cleared, and an empty bag normally means
  // "nothing here yet". This is what tells the two apart.
  let paid = false;

  const render = () => {
    const lines = readBag();
    const any = lines.length > 0 && !paid;
    checkout.hidden = !any;
    empty.hidden = any || paid;
    if (paidEl) paidEl.hidden = !paid;
    page.dataset.state = paid ? 'paid' : (lines.length ? 'full' : 'empty');
    linesEl.replaceChildren();

    lines.forEach((line, i) => {
      const product = findProduct(line.id);
      const color = findColor(product, line.color);
      const image = color.images[0];

      const row = document.createElement('article');
      row.className = 'line';
      row.dataset.index = i;

      const media = document.createElement('div');
      media.className = image.photo ? 'line-media line-media--photo' : 'line-media';
      media.style.setProperty('--tile', color.stage);
      const img = document.createElement('img');
      Object.assign(img, { src: image.src, alt: '', width: image.w, height: image.h, loading: 'lazy' });
      media.append(img);

      const body = document.createElement('div');
      const h3 = document.createElement('h3');
      const link = document.createElement('a');
      link.href = `product.html?p=${product.id}`;
      link.textContent = product.name;
      h3.append(link);
      const meta = document.createElement('p');
      meta.className = 'line-meta';
      meta.textContent = `${product.code} · ${color.name} · Size ${line.size}`;

      const controls = document.createElement('div');
      controls.className = 'line-controls';
      controls.innerHTML = `
        <div class="qty">
          <button type="button" class="step" data-step="-1" aria-label="Reduce quantity"${line.qty <= 1 ? ' disabled' : ''}>–</button>
          <output aria-label="Quantity">${line.qty}</output>
          <button type="button" class="step" data-step="1" aria-label="Increase quantity"${line.qty >= 10 ? ' disabled' : ''}>+</button>
        </div>
        <button type="button" class="remove">Remove</button>`;
      body.append(h3, meta, controls);

      const end = document.createElement('div');
      end.className = 'line-end';
      const price = document.createElement('p');
      price.className = 'line-price price';
      price.dataset.price = product.price * line.qty;
      price.textContent = money(product.price * line.qty);
      end.append(price);

      row.append(media, body, end);
      linesEl.append(row);
    });

    const subtotal = bagTotal();
    $('.sum-items').textContent = `${bagCount()} item${bagCount() === 1 ? '' : 's'}`;
    for (const el of [$('.sum-subtotal'), $('.sum-total')]) {
      el.dataset.price = subtotal;
      el.textContent = money(subtotal);
    }
  };

  // a change of country repaints every price, these included
  addEventListener('afield:country', render);

  linesEl.addEventListener('click', (e) => {
    const row = e.target.closest('.line');
    if (!row) return;
    const lines = readBag();
    const i = Number(row.dataset.index);
    const line = lines[i];
    if (!line) return;
    if (e.target.closest('.remove')) {
      const product = findProduct(line.id);
      lines.splice(i, 1);
      writeBag(lines);
      say(`Removed ${product.name} from your bag`);
      return;
    }
    const step = e.target.closest('.step');
    if (step) {
      line.qty = clamp(line.qty + Number(step.dataset.step), 1, 10);
      writeBag(lines);
      say(`Quantity ${line.qty}`);
    }
  });

  /* ── Paying, through Razorpay's own window ──────────────────────────────────────────
     The button has four jobs and they are not the same job: say why it cannot be pressed,
     open the modal, survive every way the modal can end, and never claim an order exists
     when nothing server-side has confirmed one. ── */
  /* The delivery country and the shipping country are the same fact, so they are the
     same value. Changing either changes both, and with them every price on the page and
     the currency the gateway is asked for. */
  const shipCountry = $('#ship-country');
  if (shipCountry) {
    shipCountry.replaceChildren(...COUNTRIES.map(([code, name]) => {
      const o = document.createElement('option');
      o.value = code; o.textContent = name; return o;
    }));
    const sync = () => { shipCountry.value = COUNTRY; };
    sync();
    addEventListener('afield:country', sync);
    shipCountry.addEventListener('change', () => setCountry(shipCountry.value));
  }

  const payBox = $('.pay', checkout);
  const payButton = $('.pay-button', checkout);
  if (payBox && payButton && typeof openRazorpay === 'function') {
    const payState = $('.pay-state', payBox);
    const payNote = $('.pay-note', payBox);
    const payBadge = $('.pay-badge', checkout);
    const form = $('#delivery');
    let busy = false;

    // The label lives in its own span so swapping it can never disturb the arrow.
    const label = document.createElement('span');
    const arrow = $('svg', payButton);
    payButton.replaceChildren(label, arrow);
    const stage = (s) => {
      busy = s !== 'idle';
      label.textContent = ({ loading: 'Opening Razorpay…', open: 'Waiting for Razorpay…', verifying: 'Confirming payment…' })[s] || payButton.dataset.label;
      arrow.hidden = busy;
      gate();
    };

    /* What the state of play is, in words. This WARNS; it does not block. The button
       opens Razorpay whatever shape the configuration is in, because the point of the
       integration is that the whole flow can be walked — the SDK loads, the order is
       requested, the modal opens, the methods are listed — and only the last step, the
       one that needs a real merchant account, is allowed to fail. Refusing earlier would
       hide exactly the part worth seeing. The only thing that truly disables the button
       is an empty bag. */
    function gate() {
      const { currency, amount } = amountMinor(bagTotal());
      const mode = payMode();
      let reason = '';
      if (mode === 'off') {
        payBox.dataset.pay = 'off';
        reason = 'No Razorpay key is set, so the window will open and then refuse the key. ' +
          'Add one in pay.js, or append ?rzp_key=rzp_test_… to this page’s URL once to try the real flow.';
      } else if (!payCurrencyOk(currency)) {
        payBox.dataset.pay = 'currency';
        reason = `This account is set up for ${RAZORPAY_CURRENCIES.join(', ')} and your bag is priced in ${currency}, ` +
          'so Razorpay will likely decline. Switch the delivery country at the foot of the page, ' +
          'or enable international payments on the account.';
      } else if (mode === 'live' && !payVerified()) {
        payBox.dataset.pay = 'unsafe';
        reason = 'A LIVE key is set and there is no server to verify payments against. Real money can move, ' +
          'and nothing here can confirm it did. [NEEDS: the order and verify endpoints in pay.js before launch.]';
      } else {
        payBox.dataset.pay = payVerified() ? 'ready' : 'test';
        reason = payVerified() ? ''
          : 'Test mode, on Razorpay’s public demo key: the window opens for real and accepts test cards and test UPI, '
            + 'but no money moves, nothing reaches AFIELD, and no order is recorded server-side. '
            + '[NEEDS: AFIELD’s own key in pay.js.]';
      }
      payNote.textContent = reason;
      payNote.hidden = !reason;
      if (payBadge) {
        payBadge.hidden = false;
        payBadge.textContent = { off: 'No key — demo flow', test: 'Razorpay test mode', live: 'Live payments' }[mode];
        payBadge.dataset.mode = mode;
      }
      payButton.disabled = busy || amount <= 0;
    }
    addEventListener('afield:country', gate);
    addEventListener('afield:bag', gate);

    payButton.addEventListener('click', async () => {
      if (busy) return;
      // The delivery address is ours to collect, so it is checked here; the card is
      // Razorpay's to collect, so it is not checked here at all.
      if (form && !form.reportValidity()) {
        payState.textContent = 'Fill in the delivery details first.';
        return;
      }
      const { currency, amount } = amountMinor(bagTotal());
      const receipt = `AFIELD-${Date.now().toString(36).toUpperCase()}`;
      payState.textContent = '';
      try {
        await openRazorpay({
          amount, currency, receipt,
          buyer: { name: form?.name?.value, email: form?.email?.value },
          notes: { items: String(bagCount()), drop: DROP.name },
          onStage: stage,
          onClose: () => { payState.textContent = 'Payment window closed. Nothing was charged.'; },
          onFail: (err) => {
            stage('idle');
            payState.textContent = `Payment didn't go through${err.description ? ` — ${err.description}` : ''}. Nothing was charged. You can try again.`;
          },
          onPaid: (res, result) => {
            stage('idle');
            paid = true;
            writeBag([]);                       // this fires afield:bag, which re-renders
            if (paidEl) {
              $('.paid-ref', paidEl).textContent = result && result.unverified
                ? `Razorpay reference ${res.razorpay_payment_id}. This payment has not been verified by a server, so it is not a confirmed order.`
                : `Order ${receipt} · Razorpay reference ${res.razorpay_payment_id}.`;
            }
            say('Payment complete');
            page.scrollIntoView({ behavior: 'smooth', block: 'start' });
          },
        });
      } catch (err) {
        stage('idle');
        payState.textContent = `Razorpay couldn't be opened — ${err.message}.`;
      }
      if (payMode() === 'off') {
        payState.textContent = 'Razorpay is open. It will refuse the key at the last step, because none is set — ' +
          'every step before that one is the real thing.';
      }
    });

    stage('idle');
  }

  addEventListener('afield:bag', render);
  render();
}
