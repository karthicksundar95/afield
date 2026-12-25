/* AFIELD shared behaviour: chrome, reveals, parallax, bag and quick view.
   Loaded on every page, after data.js. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width: 767px)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

document.body.classList.add('js');
document.documentElement.classList.remove('js');

/* ── Mobile menu ── */
const toggle = $('.menu-toggle');
const menu = $('#mobile-menu');
if (toggle && menu) {
  const behind = [$('#main'), $('.footer')].filter(Boolean);
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    $('.menu-label').textContent = open ? 'Close' : 'Menu';
    menu.hidden = !open;
    document.body.classList.toggle('menu-open', open);
    behind.forEach((el) => { el.inert = open; });
  };
  toggle.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) { setMenu(false); toggle.focus(); }
  });
  mobile.addEventListener('change', (e) => { if (!e.matches) setMenu(false); });

  /* Header steps aside on the way down, returns on the way up */
  const header = $('.site-header');
  let lastY = scrollY;
  addEventListener('scroll', () => {
    if (Math.abs(scrollY - lastY) < 6) return;
    header.classList.toggle('away', scrollY > lastY && scrollY > 200 && menu.hidden);
    lastY = scrollY;
  }, { passive: true });
}

/* ── Fit a line to its container: font width axis first, size only if that runs out ── */
function fit(el) {
  el.style.fontStretch = el.style.fontSize = '';
  const wrapsOnMobile = el.classList.contains('line-front');
  const mobileOnly = el.classList.contains('line-back');
  if (mobile.matches ? wrapsOnMobile : mobileOnly) return;
  // measure a still copy: the entrance animation changes weight, and so width
  const probe = el.cloneNode(true);
  probe.classList.add('probe');
  el.after(probe);
  const room = el.clientWidth;
  const measure = (w) => {
    probe.style.fontStretch = `${w}%`;
    const gap = parseFloat(getComputedStyle(probe).fontSize) * 0.2 * (probe.children.length - 1);
    return [...probe.children].reduce((sum, k) => sum + k.getBoundingClientRect().width, gap);
  };
  let lo = 62, hi = 125;
  const least = measure(lo);
  if (least > room) {
    el.style.fontSize = `${parseFloat(getComputedStyle(probe).fontSize) * room / least}px`;
  } else {
    for (let i = 0; i < 8; i++) {
      const mid = (lo + hi) / 2;
      if (measure(mid) > room) hi = mid; else lo = mid;
    }
  }
  el.style.fontStretch = `${lo.toFixed(1)}%`;
  probe.remove();
}
const fitAll = () => $$('[data-fit]').forEach(fit);
document.fonts.ready.then(fitAll);
document.fonts.load('900 40px Archivo').then(fitAll);
addEventListener('resize', fitAll);

/* ── Reveals. A fully clipped heading never intersects, so it is watched through its parent. ── */
const seen = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    e.target.classList.add('in');
    seen.unobserve(e.target);
  }
}, { rootMargin: '0px 0px -10% 0px' });
const watch = () => {
  $$('.tile, .card').forEach((el) => seen.observe(el));
  $$('.reveal').forEach((el) => el.parentElement && seen.observe(el.parentElement));
};
watch();

/* ── Parallax ── */
const layers = () => $$('[data-depth]').map((el) => ({ el, depth: Number(el.dataset.depth), host: el.closest('section') })).filter((l) => l.host);
let depthLayers = layers();
let queued = false;
function onScroll() {
  queued = false;
  if (calm.matches) return;
  const vh = innerHeight;
  for (const { el, depth, host } of depthLayers) {
    const r = host.getBoundingClientRect();
    if (r.bottom < -100 || r.top > vh + 100) continue;
    // a section at the top of the page starts at rest; the others rest when centred
    const offset = host.offsetTop < 10 ? -r.top : vh / 2 - (r.top + r.height / 2);
    el.style.transform = `translate3d(0, ${(offset * -depth).toFixed(1)}px, 0)`;
  }
  dispatchEvent(new Event('afield:scroll'));
}
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);
onScroll();

/* ── Size picker ── */
function placeMark(row) {
  const mark = $('.size-mark', row);
  const picked = $('input:checked', row);
  if (!mark || !picked) return;
  const label = picked.closest('label');
  mark.style.setProperty('--sx', `${label.offsetLeft}px`);
  mark.style.setProperty('--sy', `${label.offsetTop}px`);
  mark.style.setProperty('--sw', `${label.offsetWidth}px`);
}
function renderSizes(row, sizes, picked) {
  $$('label', row).forEach((l) => l.remove());
  sizes.forEach((size, i) => {
    const label = document.createElement('label');
    const input = Object.assign(document.createElement('input'), {
      type: 'radio',
      name: row.dataset.name || 'size',
      value: size,
      checked: picked ? size === picked : i === Math.min(1, sizes.length - 1),
    });
    label.append(input, size);
    row.append(label);
  });
  placeMark(row);
}
document.addEventListener('change', (e) => {
  const row = e.target.closest?.('.size-row');
  if (row) placeMark(row);
});
addEventListener('resize', () => $$('.size-row').forEach(placeMark));

/* ── Bag. Kept in the browser only; nothing is sent anywhere. ── */
const BAG_KEY = 'afield-bag';
const store = (() => {
  try {
    localStorage.setItem('afield-probe', '1');
    localStorage.removeItem('afield-probe');
    return localStorage;
  } catch {
    const m = new Map(); // private mode, or a browser that blocks storage on file://
    return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v) };
  }
})();
function readBag() {
  let lines;
  try { lines = JSON.parse(store.getItem(BAG_KEY)); } catch { return []; }
  if (!Array.isArray(lines)) return [];
  return lines.filter((l) => {
    const p = l && findProduct(l.id);
    return p && p.sizes.includes(l.size) && p.colors.some((c) => c.id === l.color)
      && Number.isInteger(l.qty) && l.qty > 0 && l.qty <= 10;
  });
}
function writeBag(lines) {
  try { store.setItem(BAG_KEY, JSON.stringify(lines)); } catch { /* storage full or blocked */ }
  paintBag();
  dispatchEvent(new Event('afield:bag'));
}
function addLine(id, color, size, qty = 1) {
  const lines = readBag();
  const hit = lines.find((l) => l.id === id && l.color === color && l.size === size);
  if (hit) hit.qty = Math.min(10, hit.qty + qty);
  else lines.push({ id, color, size, qty: clamp(qty, 1, 10) });
  writeBag(lines);
}
const bagCount = () => readBag().reduce((n, l) => n + l.qty, 0);
const bagTotal = () => readBag().reduce((n, l) => n + findProduct(l.id).price * l.qty, 0);
function paintBag() {
  const n = bagCount();
  $$('.bag-count').forEach((el) => {
    el.textContent = n;
    el.toggleAttribute('data-empty', n === 0);
  });
  $$('.bag-link').forEach((el) => {
    el.setAttribute('aria-label', n === 0 ? 'Bag, empty' : `Bag, ${n} item${n === 1 ? '' : 's'}`);
  });
}
paintBag();

/* ── Country and currency. The catalog prices in pence sterling; this decides what a
   person reads. Every price in the markup carries data-price so it can be repainted. ── */
const COUNTRY_KEY = 'afield-country';
function setCountry(code, remember = true) {
  COUNTRY = countryOf(code)[0];
  if (remember) { try { store.setItem(COUNTRY_KEY, COUNTRY); } catch { /* blocked */ } }
  document.documentElement.dataset.country = COUNTRY;
  paintPrices();
  $$('.country-picker select').forEach((sel) => { sel.value = COUNTRY; });
  dispatchEvent(new Event('afield:country'));
}
function paintPrices() {
  $$('[data-price]').forEach((el) => { el.textContent = money(Number(el.dataset.price)); });
}
$$('.country-picker').forEach((wrap) => {
  const sel = wrap.querySelector('select');
  sel.replaceChildren(...COUNTRIES.map(([code, name, currency]) => {
    const o = document.createElement('option');
    o.value = code;
    o.textContent = `${name} — ${currency}`;
    return o;
  }));
  sel.addEventListener('change', () => setCountry(sel.value));
});
setCountry(store.getItem(COUNTRY_KEY) || HOME_COUNTRY, false);

/* ── Quick view ── */
const quick = $('.quick');
if (quick) {
  const row = $('.size-row', quick);
  const open = (id, colorId) => {
    const product = findProduct(id);
    if (!product) return;
    const color = findColor(product, colorId);
    const image = color.images[0];
    const img = $('.quick-image img');
    img.src = image.src;
    img.alt = image.alt;
    img.width = image.w;
    img.height = image.h;
    img.classList.toggle('art', !!image.art);
    $('.quick-image').classList.toggle('quick-image--photo', !!image.photo);
    $('.quick-image').style.setProperty('--stage', image.stage || color.stage);
    $('.quick-code').textContent = `${product.code} · ${color.name}`;
    $('#quick-title').textContent = product.name;
    $('.quick-desc').textContent = product.blurb;
    $('.quick-price').dataset.price = product.price;
    $('.quick-price').textContent = money(product.price);
    $('.quick-more').href = `product.html?p=${product.id}&c=${color.id}`;
    $('.quick .added').textContent = '';
    renderSizes(row, product.sizes);
    quick.dataset.product = product.id;
    quick.dataset.color = color.id;
    quick.showModal();
    placeMark(row);
  };
  document.addEventListener('click', (e) => {
    const button = e.target.closest('[data-quick]');
    if (!button) return;
    e.preventDefault();
    open(button.dataset.quick, button.dataset.color);
  });
  $('.quick-add').addEventListener('click', () => {
    const product = findProduct(quick.dataset.product);
    const size = $('input:checked', row).value;
    const color = findColor(product, quick.dataset.color);
    addLine(product.id, color.id, size, 1);
    $('.quick .added').textContent = `Added — ${product.name}, ${color.name}, size ${size}`;
  });
  $('.quick-close').addEventListener('click', () => quick.close());
  quick.addEventListener('click', (e) => { if (e.target === quick) quick.close(); });
}
