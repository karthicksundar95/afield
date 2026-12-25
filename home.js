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
