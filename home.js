/* AFIELD home: the portrait ring, and the headline that gains weight on scroll. */
const stage = $('.ring-stage');
const ring = $('.ring');

if (stage && ring) {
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

  addEventListener('afield:scroll', () => {
    const r = stage.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= innerHeight) return;
    scrollSpin = (r.top + r.height / 2 - innerHeight / 2) * 0.04;
    if (!running) drawRing();
  });
  drawRing();
}

/* Headline weight follows scroll */
const lines = $$('.wl');
if (lines.length) {
  const weigh = () => {
    if (calm.matches) return;
    lines.forEach((l) => {
      const p = clamp((innerHeight * 0.95 - l.getBoundingClientRect().top) / (innerHeight * 0.55), 0, 1);
      l.style.setProperty('--wg', Math.round(200 + 650 * p));
    });
  };
  addEventListener('afield:scroll', weigh);
  weigh();
}


/* ── The headline weight wave ───────────────────────────────────────────────────────
   Letters widen and brighten as the pointer passes them. The hard part is that fit()
   has already set each line's width axis so the words span the measure exactly — and
   for the big line that axis is 62, the narrowest the font goes. There is nothing left
   to borrow, so the swell can only make the line WIDER, and a line that grows past its
   measure collides with the page edge.

   So each line is measured after it is painted and the wave is governed down until it
   fits — see paint(). The big line has room for a large swell; the lower one has almost
   none and settles on a small one. Same code, two very different amplitudes, and no
   magic number in either.

   The entrance animates font-weight, and font-variation-settings would outrank it, so
   the letters stay inert until `.wave` goes on. */
const heroTitle = $('.hero-title');
if (heroTitle && !calm.matches && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const words = $$('.line > span', heroTitle);
  // one span per letter; the gaps between words are flex gaps, so nothing to split there
  const letters = words.flatMap((word) => {
    word.replaceChildren(...[...word.textContent].map((ch) => {
      const i = document.createElement('i');
      i.className = 'ltr';
      i.textContent = ch;
      return i;
    }));
    return [...word.children].map((el) => ({ el, word, line: word.parentElement }));
  });
  const lines = [...new Set(letters.map((l) => l.line))];

  const SIGMA = 210;      // px: how wide the swell is
  const AMP = 90;         // width-axis units at the peak, before the line's budget cuts it
  const DIM = 0.32;       // how far the untouched letters fall back
  let aimX = null, aimY = null, running = false;
  const cur = letters.map(() => 0);
  const tgt = letters.map(() => 0);
  const info = new Map();  // line → { base, letters }
  const gov = new Map();   // line → how much of the wave it can currently afford

  const widthOf = (line) => [...line.children].reduce((n, w) => n + w.getBoundingClientRect().width, 0);

  /* Read where every letter sits and what the fitted base is. How much the line is
     ALLOWED to swell is not calculated — see the governor in paint(). */
  const calibrate = () => {
    for (const line of lines) {
      info.set(line, { base: parseFloat(getComputedStyle(line).fontStretch) || 100,
                       letters: letters.filter((l) => l.line === line) });
      gov.set(line, 1);
    }
    letters.forEach((l) => {
      const r = l.el.getBoundingClientRect();
      l.cx = r.left + r.width / 2;
      l.cy = r.top + r.height / 2;
    });
  };

  /* The governor. The width axis is not linear in pixels, and at the narrow end it is
     not even close, so predicting the cost of a swell from a sample is guesswork that
     was out by a factor of two. Instead the line is measured after it is painted: if it
     has outgrown its measure the whole wave on that line is scaled back, and when there
     is room again it is let out. It converges in a few frames, and it cannot be wrong
     about the one thing that matters — whether the headline fits. */
  const paint = () => {
    let moving = false;
    letters.forEach((l, i) => {
      cur[i] += (tgt[i] - cur[i]) * 0.17;
      if (Math.abs(tgt[i] - cur[i]) > 0.01) moving = true;
      const { base } = info.get(l.line);
      l.el.style.setProperty('--w', clamp(base + cur[i] * gov.get(l.line), 62, 125).toFixed(1));
      // ink tracks the swell, so the lit letters read as nearer
      l.el.style.setProperty('--o', (1 - DIM + DIM * clamp(cur[i] / 30, 0, 1)).toFixed(3));
    });
    for (const line of lines) {
      const room = line.clientWidth * 0.99;
      const w = widthOf(line);
      const g = gov.get(line);
      if (w > room) { gov.set(line, Math.max(0.04, g * (room / w) * 0.97)); moving = true; }
      else if (g < 1 && w < room * 0.97) { gov.set(line, Math.min(1, g * 1.04)); moving = true; }
    }
    running = moving;
    if (moving) requestAnimationFrame(paint);
  };

  const wake = () => { if (!running) { running = true; requestAnimationFrame(paint); } };

  /* A gaussian under the pointer, then each line scaled to the budget calibrate() found.
     The vertical term is squashed, so running along a line keeps the swell with you
     rather than dropping it the moment the pointer strays off the cap height. */
  const aimAt = (x, y) => {
    for (const line of lines) {
      const { base, letters: ls } = info.get(line);
      const headroom = Math.min(AMP, 125 - base);
      ls.forEach((l) => {
        const g = x === null ? 0
          : Math.exp(-(((l.cx - x) ** 2 + ((l.cy - y) * 0.55) ** 2) / (SIGMA * SIGMA)));
        tgt[letters.indexOf(l)] = Math.min(AMP * g, headroom);
      });
    }
    wake();
  };

  const hero = heroTitle.closest('section');
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    aimX = e.clientX; aimY = e.clientY;
    aimAt(aimX, aimY);
  });
  hero.addEventListener('pointerleave', () => { aimX = aimY = null; aimAt(null, null); });
  addEventListener('resize', () => { calibrate(); if (aimX !== null) aimAt(aimX, aimY); });
  // the page scrolls under a still hero, so only the vertical positions go stale
  addEventListener('afield:scroll', () => {
    letters.forEach((l) => { l.cy = l.el.getBoundingClientRect().top + l.el.offsetHeight / 2; });
  });

  const arm = () => { calibrate(); heroTitle.classList.add('wave'); };
  document.fonts.ready.then(() => setTimeout(arm, 1500));
}
