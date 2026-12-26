/* ══════════════════════════════════════════════════════════════════════════════════════
   AFIELD — the loud layer's behaviour.

   Additive, like extra.css. Nothing here edits an existing node's structure; it only
   adds, measures and animates. Loaded after core.js, so $, $$, clamp and calm are already
   defined and are reused rather than redeclared.
   ══════════════════════════════════════════════════════════════════════════════════════ */

const loud = !calm.matches;
const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ── The intro ──────────────────────────────────────────────────────────────────────────
   Once per session, and only on the home page, which is the only place an arrival makes
   sense. The counter is tied to nothing real — pretending to measure load is a lie, and
   a fast connection would make it flash — so it simply runs for a fixed 1.5s and leaves. */
const intro = $('.intro');
if (intro) {
  let shown = false;
  try { shown = sessionStorage.getItem('afield-intro') === '1'; } catch { /* blocked */ }
  if (shown || !loud) {
    intro.remove();
  } else {
    try { sessionStorage.setItem('afield-intro', '1'); } catch { /* blocked */ }
    document.documentElement.style.overflow = 'hidden';
    const num = $('.intro-count', intro);
    const bar = $('.intro-bar span', intro);
    const log = $('.intro-log', intro);
    const lines = ['Establishing coordinates', 'Loading the archive', '51.5072° N / 0.0040° E',
                   'Crafted in Japan', 'Worn everywhere', 'Ready'];
    const t0 = performance.now();
    const RUN = 1500;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / RUN);
      const v = Math.round(k * 100);
      num.innerHTML = `${String(v).padStart(3, '0')}<i>.</i>`;
      bar.style.width = `${k * 100}%`;
      log.textContent = lines[Math.min(lines.length - 1, Math.floor(k * lines.length))];
      if (k < 1) requestAnimationFrame(step);
      else {
        intro.classList.add('out');
        document.documentElement.style.overflow = '';
        setTimeout(() => intro.remove(), 1400);
      }
    };
    requestAnimationFrame(step);
  }
}

/* ── The cursor ─────────────────────────────────────────────────────────────────────────
   Follows with a lag, and reads the nearest [data-cursor] to decide what to say. The real
   cursor is left visible: hiding it is how these end up unusable for anyone whose pointer
   has wandered, and it breaks text selection for everyone. */
if (mouse && loud) {
  const dot = document.createElement('div');
  dot.className = 'cursor';
  dot.setAttribute('aria-hidden', 'true');
  dot.innerHTML = '<span></span>';
  document.body.append(dot);
  const label = $('span', dot);
  let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y, spinning = false;

  const follow = () => {
    x += (tx - x) * 0.22;
    y += (ty - y) * 0.22;
    dot.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    spinning = Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3;
    if (spinning) requestAnimationFrame(follow);
  };
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    tx = e.clientX; ty = e.clientY;
    dot.classList.add('on');
    if (!spinning) { spinning = true; requestAnimationFrame(follow); }
    const hit = e.target.closest('[data-cursor], a, button');
    const word = hit && (hit.dataset.cursor
      || (hit.closest('[data-cursor]') && hit.closest('[data-cursor]').dataset.cursor));
    dot.classList.toggle('hot', Boolean(word));
    dot.classList.toggle('tiny', Boolean(hit) && !word);
    if (word) label.textContent = word;
  }, { passive: true });
  addEventListener('pointerdown', () => dot.classList.add('tiny'));
  addEventListener('pointerup', () => dot.classList.remove('tiny'));
  document.addEventListener('mouseleave', () => dot.classList.remove('on'));
}

/* ── The rail ───────────────────────────────────────────────────────────────────────────
   Progress, which section, and the time in London. The clock is not decoration: the drop
   is a date and a venue, and the site should look like it knows what time it is there. */
const rail = $('.rail');
if (rail) {
  const fill = $('.rail-track i', rail);
  const idx = $('.rail-index', rail);
  const clock = $('.rail-clock', rail);
  const marks = $$('main > section[id], main > section');
  const tick = () => {
    const doc = document.documentElement;
    const p = clamp(scrollY / Math.max(1, doc.scrollHeight - innerHeight), 0, 1);
    fill.style.height = `${(p * 100).toFixed(1)}%`;
    let at = 0;
    marks.forEach((s, i) => { if (s.getBoundingClientRect().top <= innerHeight * 0.45) at = i; });
    idx.innerHTML = `<b>${String(at + 1).padStart(2, '0')}</b> / ${String(marks.length).padStart(2, '0')}`;
  };
  const time = () => {
    clock.textContent = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hour12: false,
    }).format(new Date()) + ' LDN';
  };
  addEventListener('afield:scroll', tick);
  addEventListener('scroll', tick, { passive: true });
  addEventListener('resize', tick);
  tick(); time();
  setInterval(time, 15000);
}

/* ── Marquee bands ──────────────────────────────────────────────────────────────────────
   The row's contents are duplicated until they are at least twice the viewport, then the
   whole row is translated by exactly one copy's width and reset. Duplicating rather than
   guessing a distance is what keeps it seamless at every width. */
$$('.band-row').forEach((row) => {
  const one = row.firstElementChild;
  if (!one) return;
  while (row.scrollWidth < innerWidth * 2) row.append(one.cloneNode(true));
  const span = one.getBoundingClientRect().width;
  row.append(...[...row.children].map((c) => c.cloneNode(true)));   // the second lap
  if (!loud) return;
  const dir = row.dataset.dir === '-1' ? -1 : 1;
  const speed = Number(row.dataset.speed || 42);                    // px per second
  let at = dir < 0 ? -span : 0, last = performance.now();
  const run = (t) => {
    const dt = Math.min(64, t - last); last = t;
    at -= dir * speed * dt / 1000;
    if (at <= -span) at += span;
    if (at >= 0) at -= span;
    row.style.transform = `translate3d(${at.toFixed(1)}px, 0, 0)`;
    requestAnimationFrame(run);
  };
  requestAnimationFrame(run);
});

/* ── The archive strip ──────────────────────────────────────────────────────────────────
   Moves sideways as the page scrolls past it. The overflow stays inside the section —
   the document must never gain a horizontal scrollbar, which would break every phone. */
const archive = $('.archive-track');
if (archive && loud) {
  const host = archive.closest('section');
  const slide = () => {
    const r = host.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const travel = Math.max(0, archive.scrollWidth - innerWidth + 40);
    const k = clamp((innerHeight - r.top) / (innerHeight + r.height), 0, 1);
    archive.style.transform = `translate3d(${(-travel * k).toFixed(1)}px, 0, 0)`;
  };
  addEventListener('afield:scroll', slide);
  addEventListener('scroll', slide, { passive: true });
  addEventListener('resize', slide);
  slide();
}

/* ── Counting up ────────────────────────────────────────────────────────────────────────
   Tabular figures, so the digits do not jiggle while they climb.

   The final number is written in the HTML, not produced here. An element that starts at
   zero and only becomes true once it has been scrolled into view is wrong for everyone
   who never scrolls that far, for anyone with motion turned down, and for a crawler. So
   the count is an embellishment on a value that is already correct: it is zeroed at the
   instant the animation starts, and never before. */
const counters = $$('[data-count]');
if (counters.length && loud) {
  const run = (el) => {
    const to = Number(el.dataset.count);
    const pad = Number(el.dataset.pad) || String(to).length;
    const t0 = performance.now(), RUN = 1100;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / RUN);
      el.textContent = String(Math.round(to * (1 - (1 - k) ** 3))).padStart(pad, '0');
      if (k < 1) requestAnimationFrame(step);
      else el.textContent = String(to).padStart(pad, '0');
    };
    requestAnimationFrame(step);
  };
  const watch = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { watch.unobserve(e.target); run(e.target); }
  }, { threshold: 0.4 });
  counters.forEach((el) => watch.observe(el));
}

/* ── Scramble ───────────────────────────────────────────────────────────────────────────
   Headings settle out of noise on arrival. The real text never leaves the DOM: it is read
   once, the element is rewritten for the length of the animation and then restored
   exactly, so assistive technology and a crawler only ever see the words. */
const SOUP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ/\\#*0123456789';
const scramblers = $$('[data-scramble]');
if (scramblers.length && loud) {
  const play = (el) => {
    const real = el.textContent;
    const chars = [...real];
    const settleAt = chars.map((c, i) => (c.trim() ? 6 + i * 1.6 + Math.random() * 10 : 0));
    const total = Math.max(...settleAt) + 6;
    let frame = 0;
    el.classList.add('scrambling');
    const step = () => {
      frame += 1;
      el.textContent = chars.map((c, i) => {
        if (!c.trim() || frame >= settleAt[i]) return c;
        return SOUP[Math.floor(Math.random() * SOUP.length)];
      }).join('');
      if (frame < total) requestAnimationFrame(step);
      else { el.textContent = real; el.classList.remove('scrambling'); }
    };
    requestAnimationFrame(step);
  };
  const watch = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { play(e.target); watch.unobserve(e.target); }
  }, { threshold: 0.6 });
  scramblers.forEach((el) => watch.observe(el));
}
