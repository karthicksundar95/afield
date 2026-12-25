/* AFIELD store: catalog filtering, the product page and the bag. */

const say = (msg) => { const s = $('#status'); if (s) s.textContent = msg; };
/* ── Listing: category filter ── */
const filters = $('.filters');
if (filters) {
  const cards = $$('.grid .card');
  const count = $('.result-count');
  const empty = $('.empty-filter');
  const apply = (key) => {
    let shown = 0;
    for (const card of cards) {
      const match = key === 'all' || card.dataset.category === key;
      card.hidden = !match;
      if (match) { shown++; card.classList.add('in'); }
    }
    $$('.chip', filters).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === key)));
    count.textContent = `${shown} ${shown === 1 ? 'product' : 'products'}`;
    empty.hidden = shown > 0;
  };
  filters.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (chip) apply(chip.dataset.filter);
  });
}

/* ── Product page ── */
const pdp = $('.pdp');
if (pdp) {
  const product = findProduct(new URLSearchParams(location.search).get('p')) || CATALOG[0];
  const stageEl = $('.stage');
  const stageImg = $('.stage img');
  const thumbs = $('.thumbs');
  const sizeRow = $('.pdp .size-row');
  const qtyOut = $('.qty output');
  let color = product.colors[0];
  let index = 0;
  let qty = 1;

  const show = (i) => {
    index = (i + color.images.length) % color.images.length;
    const image = color.images[index];
    stageImg.src = image.src;
    stageImg.alt = image.alt;
    stageImg.width = image.w;
    stageImg.height = image.h;
    stageImg.classList.toggle('art', !!image.art);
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
      img.classList.toggle('art', !!image.art);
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
      type: 'radio', name: 'colorway', value: c.id, checked: i === 0,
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

  setColor(product.colors[0]);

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

  // the artwork panels belong to the printed drop only
  const artwork = $('.artwork');
  if (artwork) artwork.hidden = product.id !== 'hukum';
  $$('.related .card').forEach((c) => { c.hidden = c.dataset.id === product.id; });
}

/* ── Checkout ── */
const checkout = $('.checkout');
if (checkout) {
  const linesEl = $('.lines');
  const empty = $('.empty');
  const page = $('.checkout-page');

  const render = () => {
    const lines = readBag();
    const any = lines.length > 0;
    checkout.hidden = !any;
    empty.hidden = any;
    page.dataset.state = any ? 'full' : 'empty';
    linesEl.replaceChildren();

    lines.forEach((line, i) => {
      const product = findProduct(line.id);
      const color = findColor(product, line.color);
      const image = color.images[0];

      const row = document.createElement('article');
      row.className = 'line';
      row.dataset.index = i;

      const media = document.createElement('div');
      media.className = 'line-media';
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
      price.textContent = money(product.price * line.qty);
      end.append(price);

      row.append(media, body, end);
      linesEl.append(row);
    });

    const subtotal = bagTotal();
    $('.sum-items').textContent = `${bagCount()} item${bagCount() === 1 ? '' : 's'}`;
    $('.sum-subtotal').textContent = money(subtotal);
    $('.sum-total').textContent = money(subtotal);
  };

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

  addEventListener('afield:bag', render);
  render();
}
