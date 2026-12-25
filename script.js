const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width: 767px)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ── Mobile menu ── */
const toggle = $('.menu-toggle');
const menu = $('#mobile-menu');
const behind = [$('#main'), $('.footer')];

function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  $('.menu-label').textContent = open ? 'Close' : 'Menu';
  menu.hidden = !open;
  document.body.classList.toggle('menu-open', open);
  behind.forEach((el) => { el.inert = open; });
}
toggle.addEventListener('click', () => setMenu(menu.hidden));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !menu.hidden) { setMenu(false); toggle.focus(); }
});
mobile.addEventListener('change', (e) => { if (!e.matches) setMenu(false); });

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

/* ── Reveals ── */
const seen = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    e.target.classList.add('in');
    seen.unobserve(e.target);
  }
}, { threshold: 0.12 });
// a fully clipped element never intersects, so headings are watched through their parent
$$('.tile').forEach((el) => seen.observe(el));
$$('.reveal').forEach((el) => seen.observe(el.parentElement));

/* ── Header steps aside on the way down, returns on the way up ── */
const header = $('.site-header');
let lastY = scrollY;
addEventListener('scroll', () => {
  if (Math.abs(scrollY - lastY) < 6) return;
  header.classList.toggle('away', scrollY > lastY && scrollY > 200 && menu.hidden);
  lastY = scrollY;
}, { passive: true });

/* ── Ring: inertia when spun, rubber band when tilted ── */
const stage = $('.ring-stage');
const ring = $('.ring');
const cards = $$('img', ring);
cards.forEach((c, i) => c.style.setProperty('--n', i));
const REST = -13;
let spin = 0, target = null, speed = 0, tilt = REST, drag = null, scrollSpin = 0;

const rubber = (d, limit = 90) => (1 - 1 / (d * 0.55 / limit + 1)) * limit;

stage.addEventListener('pointerdown', (e) => {
  drag = { x: e.clientX, y: e.clientY, t: e.timeStamp };
  target = null; speed = 0;
  stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  const dt = Math.max(1, e.timeStamp - drag.t);
  spin += dx * 0.22;
  speed = speed * 0.6 + (dx * 0.22 * 16 / dt) * 0.4;
  drag.x = e.clientX; drag.t = e.timeStamp;
  const dy = e.clientY - drag.y;
  tilt = REST - Math.sign(dy) * rubber(Math.abs(dy)) * 0.3;
  wake();
});
const release = () => { drag = null; wake(); };
stage.addEventListener('pointerup', release);
stage.addEventListener('pointercancel', release);

$$('[data-turn]').forEach((b) => b.addEventListener('click', () => {
  const from = target ?? spin;
  target = Math.round(from / 45) * 45 - Number(b.dataset.turn) * 45;
  speed = 0;
  wake();
}));

function drawRing() {
  const total = spin + scrollSpin;
  ring.style.setProperty('--spin', `${total.toFixed(2)}deg`);
  ring.style.setProperty('--tilt', `${tilt.toFixed(2)}deg`);
  cards.forEach((c, i) => {
    const facing = Math.cos((total + i * 45) * Math.PI / 180);
    c.style.setProperty('--b', (0.62 + 0.38 * facing).toFixed(2));
  });
}

let running = false, last = 0;
function wake() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); } }
function tick(now) {
  // steps of 1/60s, so the ring feels the same at any frame rate
  const dt = clamp((now - last) / 16.67, 0, 30);
  last = now;
  const ease = (k) => (calm.matches ? 1 : 1 - (1 - k) ** dt);
  if (!drag) {
    if (target !== null) {
      spin += (target - spin) * ease(0.12);
      if (Math.abs(target - spin) < 0.05) { spin = target; target = null; }
    } else if (!calm.matches) { spin += speed * dt; speed *= 0.95 ** dt; } else speed = 0;
    tilt += (REST - tilt) * ease(0.14);
  }
  drawRing();
  running = !!drag || target !== null || Math.abs(speed) > 0.02 || Math.abs(tilt - REST) > 0.02;
  if (running) requestAnimationFrame(tick);
}

/* ── Scroll: parallax depth, ring drift, headline weight ── */
const layers = $$('[data-depth]').map((el) => ({ el, depth: Number(el.dataset.depth), host: el.closest('section') }));
const lines = $$('.wl');
let queued = false;

function onScroll() {
  queued = false;
  if (calm.matches) return;
  const vh = innerHeight;
  for (const { el, depth, host } of layers) {
    const r = host.getBoundingClientRect();
    if (r.bottom < -100 || r.top > vh + 100) continue;
    // layers in the hero start at rest; the others rest when centred
    const offset = host.id === 'top' ? -r.top : vh / 2 - (r.top + r.height / 2);
    el.style.transform = `translate3d(0, ${(offset * -depth).toFixed(1)}px, 0)`;
  }
  const s = stage.getBoundingClientRect();
  if (s.bottom > 0 && s.top < vh) {
    scrollSpin = (s.top + s.height / 2 - vh / 2) * 0.04;
    if (!running) drawRing();
  }
  lines.forEach((l) => {
    const p = clamp((vh * 0.95 - l.getBoundingClientRect().top) / (vh * 0.55), 0, 1);
    l.style.setProperty('--wg', Math.round(200 + 650 * p));
  });
}
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);
drawRing();
onScroll();

/* ── Quick view ── */
const SIZES = ['S', 'M', 'L', 'XL'];
const PRODUCTS = {
  jacket:  { desc: 'Waxed cotton canvas. Five pockets. Removable liner.', sizes: SIZES },
  tee:     { desc: '360gsm cotton. Dropped shoulder. Garment washed.', sizes: SIZES },
  tote:    { desc: 'Waxed canvas. Inner zip pocket. Leather straps.', sizes: ['One size'] },
  trouser: { desc: 'Japanese linen blend. Relaxed, tapered hem.', sizes: SIZES },
};
const quick = $('.quick');
const row = $('.size-row');
const mark = $('.size-mark');

function moveMark() {
  const label = $('input:checked', row).closest('label');
  mark.style.setProperty('--sx', `${label.offsetLeft}px`);
  mark.style.setProperty('--sw', `${label.offsetWidth}px`);
}
$$('[data-product]').forEach((button) => button.addEventListener('click', () => {
  const { desc, sizes } = PRODUCTS[button.dataset.product];
  const tile = button.closest('.tile');
  const from = $('img', tile);
  const img = $('.quick-image img');
  img.src = from.src; img.alt = from.alt;
  $('#quick-title').textContent = button.textContent;
  $('.quick-code').textContent = $('.tile-meta span', tile).textContent;
  $('.quick-price').textContent = $('.price', tile).textContent;
  $('.quick-desc').textContent = desc;
  $$('label', row).forEach((l) => l.remove());
  sizes.forEach((size, i) => {
    const label = document.createElement('label');
    const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'size', value: size, checked: i === Math.min(1, sizes.length - 1) });
    label.append(input, size);
    row.append(label);
  });
  quick.showModal();
  moveMark();
}));
row.addEventListener('change', moveMark);
$('.quick-close').addEventListener('click', () => quick.close());
quick.addEventListener('click', (e) => { if (e.target === quick) quick.close(); });
