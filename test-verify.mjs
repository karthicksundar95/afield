// Behaviour checks for the AFIELD store. Run: node test-verify.mjs [group]
import { chromium } from 'playwright';
const base = new URL('.', import.meta.url).href;
const PAGES = ['index.html', 'shop.html', 'product.html?p=hukum', 'checkout.html'];
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? '✓' : '✗'} ${name}${ok ? '' : `  ${detail}`}`); };
const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));

// polls rather than sleeping a fixed time, so a busy machine does not cause false failures
const settles = (p, fn, arg) => p.waitForFunction(fn, arg, { timeout: 6000 }).then(() => true, () => false);

async function open(page, options = {}) {
  const context = await browser.newContext(options);
  const tab = await context.newPage();
  tab.problems = [];
  tab.on('pageerror', (e) => tab.problems.push(e.message));
  tab.on('requestfailed', (r) => tab.problems.push(r.url()));
  if (page) await tab.goto(base + page, { waitUntil: 'networkidle' });
  await tab.waitForTimeout(900);
  return tab;
}

/* ── Layout, on every page and width ── */
async function layout(page, width, height) {
  const p = await open(page, { viewport: { width, height } });
  const at = `${page.split('?')[0]} ${width}x${height}`;
  check(`${at} no sideways scroll`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  check(`${at} one h1`, (await p.locator('h1').count()) === 1);
  const over = await p.$$eval('.line > span, .closing-mark > span, .wl, .drop-copy h1 > span',
    (els) => els.filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1; }).map((e) => e.textContent));
  check(`${at} display type fits`, !over.length, over.join());
  await p.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 120)); }
  });
  const missed = await settles(p, () => ![...document.querySelectorAll('.tile, .card, .reveal')]
    .filter((e) => e.offsetParent !== null)
    .some((e) => !(e.classList.contains('in') || e.parentElement.classList.contains('in'))));
  check(`${at} everything reveals`, missed);
  const spill = await p.$$eval('.card-media, .stage, .thumb, .line-media', (frames) => frames.flatMap((f) => {
    const img = f.querySelector('img');
    if (!img || !img.naturalWidth) return [];
    const a = f.getBoundingClientRect(), b = img.getBoundingClientRect();
    return (b.width > a.width + 1 || b.height > a.height + 1) ? [f.className] : [];
  }));
  check(`${at} images sit inside their frame`, !spill.length, spill.join(' '));
  check(`${at} images load`, await settles(p, () => [...document.querySelectorAll('main img, dialog img[src]')].every((i) => i.naturalWidth)));
  check(`${at} no errors`, !p.problems.length, p.problems.join(' '));
  await p.context().close();
}

/* ── The home page keeps its hero and its ring ── */
async function home() {
  const p = await open('index.html', { viewport: { width: 1440, height: 900 } });
  const clash = await p.evaluate(() => {
    const a = document.querySelector('.line-front').getBoundingClientRect();
    const b = document.querySelector('.hero-foot').getBoundingClientRect();
    const c = document.querySelector('.line-back').getBoundingClientRect();
    return a.bottom > b.top + 4 || c.bottom > a.top;
  });
  check('home hero layers do not collide', !clash);

  /* ── The hero answers the pointer ───────────────────────────────────────────────────
     Two effects, and the thing worth guarding on both is not that they happen but that
     they stay inside their lane: the headline must never outgrow its measure, and the
     parallax must come back to rest. ── */
  await p.waitForTimeout(1700);                       // the entrance holds the letters inert
  check('the headline is split into letters',
    (await p.locator('.hero-title .ltr').count()) > 10
    && await p.$eval('.hero-title', (e) => e.classList.contains('wave')));
  check('letters are not synthesised into an oblique',
    await p.$eval('.hero-title .ltr', (e) => getComputedStyle(e).fontStyle === 'normal'));

  // Before the first pointermove --w is unset, and the rule falls back to the line's own
  // fitted font-stretch. That is correct, not a gap: the wave costs nothing until used.
  const atRest = await p.$$eval('.line-back .ltr',
    (ls) => ls.map((e) => parseFloat(getComputedStyle(e).getPropertyValue('--w'))
      || parseFloat(getComputedStyle(e.closest('.line')).fontStretch)));
  await p.mouse.move(300, 250);
  await p.waitForTimeout(600);
  const swell = await p.evaluate(() => {
    const l = document.querySelector('.line-back');
    const w = [...l.querySelectorAll('.ltr')].map((e) => parseFloat(getComputedStyle(e).getPropertyValue('--w')));
    const ink = [...l.querySelectorAll('.ltr')].map((e) => parseFloat(getComputedStyle(e).getPropertyValue('--o')));
    return { w, ink, over: l.scrollWidth - l.clientWidth,
             total: [...l.children].reduce((n, x) => n + x.getBoundingClientRect().width, 0),
             room: l.clientWidth };
  });
  // the letters nearest the pointer gain body, the far ones keep the fitted base
  check('letters swell under the pointer', swell.w[0] > atRest[0] + 20 && swell.w[0] > swell.w.at(-1) + 20,
    JSON.stringify(swell.w));
  check('and the far letters dim back', swell.ink[0] > swell.ink.at(-1) + 0.15, JSON.stringify(swell.ink));
  // the governor's whole job: fit() set this line to the narrowest the font goes, so the
  // wave can only widen it, and a headline that outgrows its measure hits the page edge
  check('the swollen headline still fits its measure', swell.over <= 0 && swell.total <= swell.room,
    JSON.stringify({ over: swell.over, total: Math.round(swell.total), room: swell.room }));

  // the depth layers answer the pointer as well as the scroll, and both must return
  const shifted = await p.evaluate(() => ({
    heat: document.querySelector('.heat').style.transform,
    fig: document.querySelector('.hero-figure').style.transform,
  }));
  const xOf = (t) => Number(/translate3d\(([-\d.]+)px/.exec(t)?.[1] ?? 0);
  check('pointer parallax separates the layers',
    Math.abs(xOf(shifted.heat)) > 3 && Math.sign(xOf(shifted.heat)) === -Math.sign(xOf(shifted.fig)),
    JSON.stringify(shifted));
  await p.mouse.move(720, 1400);                      // out of the hero
  check('and the layers come back to rest',
    await settles(p, () => {
      const m = /translate3d\(([-\d.]+)px/.exec(document.querySelector('.heat').style.transform);
      return m && Math.abs(Number(m[1])) < 1;
    }), 'the glow never settled');
  /* ── The loud layer ─────────────────────────────────────────────────────────────────
     extra.css and extra.js sit on top of the base and must never be load-bearing: every
     number, word and link they touch has to be right before they run, and right if they
     never run. That is what most of these check. ── */
  check('the intro removes itself rather than lingering',
    await settles(p, () => !document.querySelector('.intro')), 'the curtain never left');
  check('the rail knows where it is and what time it is in London',
    /^\d{2} \/ \d{2}$/.test((await p.textContent('.rail-index')).replace(/\s+/g, ' ').trim())
    && /^\d{2}:\d{2} LDN$/.test(await p.textContent('.rail-clock')));
  // the marquee only looks seamless if the contents are duplicated past the viewport
  const band = await p.$eval('.band-row', (r) => ({ w: r.scrollWidth, vw: innerWidth, kids: r.children.length }));
  check('the marquee is long enough to loop seamlessly', band.w > band.vw * 2 && band.kids >= 4, JSON.stringify(band));

  await p.evaluate(() => scrollTo({ top: document.querySelector('.count-strip').offsetTop - 300, behavior: 'instant' }));
  check('the counters land on the real numbers',
    await settles(p, () => [...document.querySelectorAll('[data-count]')]
      .every((e) => e.textContent.trim() === String(e.dataset.count).padStart(Number(e.dataset.pad), '0'))),
    JSON.stringify(await p.$$eval('[data-count]', (es) => es.map((e) => e.textContent))));

  // the strip travels sideways, and the document must not
  await p.evaluate(() => scrollTo({ top: document.querySelector('.archive').offsetTop, behavior: 'instant' }));
  await p.waitForTimeout(400);
  const arch = await p.evaluate(() => ({
    moved: Math.abs(Number(/translate3d\(([-\d.]+)px/.exec(document.querySelector('.archive-track').style.transform)?.[1] ?? 0)),
    doc: document.documentElement.scrollWidth - innerWidth,
  }));
  check('the archive strip moves sideways', arch.moved > 50, JSON.stringify(arch));
  check('and the page does not', arch.doc <= 0, JSON.stringify(arch));

  // the scramble rewrites a heading for a moment; what it must never do is leave it wrong
  check('scrambled headings end up as their real words',
    await settles(p, () => document.querySelector('.archive-head h2').textContent.trim() === 'The archive.'
      && document.querySelector('.index-head h2').textContent.trim() === 'The index.'
      && !document.querySelector('.scrambling')),
    await p.textContent('.archive-head h2'));
  check('the cursor exists on a mouse', (await p.locator('.cursor').count()) === 1);

  check('and so do the letters',
    await settles(p, () => [...document.querySelectorAll('.line-back .ltr')]
      .every((e) => parseFloat(getComputedStyle(e).getPropertyValue('--w')) < 70)));
  const spin = () => p.$eval('.ring', (r) => parseFloat(r.style.getPropertyValue('--spin')));
  await p.$eval('.ring-stage', (e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await p.waitForTimeout(400);
  const a = await spin();
  await p.mouse.move(720, 450); await p.mouse.down(); await p.mouse.move(920, 750, { steps: 8 });
  const tilt = await p.$eval('.ring', (r) => parseFloat(r.style.getPropertyValue('--tilt')));
  check('ring drags', (await spin()) > a + 20);
  check('ring tilt is limited', tilt < -13 && tilt > -45, tilt);
  await p.mouse.up();
  check('ring tilt springs back', await settles(p, () => Math.abs(parseFloat(document.querySelector('.ring').style.getPropertyValue('--tilt')) + 13) < 0.5));
  const b = await spin();
  await p.$eval('[data-turn="1"]', (e) => e.click());
  check('ring turns by button', await settles(p, (from) => Math.abs(parseFloat(document.querySelector('.ring').style.getPropertyValue('--spin')) - from) > 15, b));
  await p.context().close();
}

/* ── Listing: the drop reads as three colourways, the range as the rest ── */
async function listing() {
  const p = await open('shop.html', { viewport: { width: 1440, height: 900 } });
  const drift = await p.evaluate(() => {
    const out = [];
    const drop = CATALOG.find((x) => x.id === DROP.product);
    const tiles = [...document.querySelectorAll('.grid--drop .card')];
    if (tiles.length !== drop.colors.length) out.push('drop tile count');
    tiles.forEach((card) => {
      if (card.dataset.id !== drop.id) out.push(`drop tile ${card.dataset.id} is not the drop`);
      const color = drop.colors.find((c) => c.id === card.dataset.colorway);
      if (!color) { out.push(`unknown colourway ${card.dataset.colorway}`); return; }
      const h3 = card.querySelector('h3').textContent.trim();
      if (!h3.includes(color.name)) out.push(`colourway name ${color.id}`);
      if (card.querySelector('.price').textContent.trim() !== money(drop.price)) out.push(`price ${color.id}`);
      if (!card.querySelector('a').href.includes(`c=${color.id}`)) out.push(`link ${color.id}`);
    });
    const rest = [...document.querySelectorAll('#range .card')];
    if (rest.length !== restOfRange().length) out.push('range count');
    for (const card of rest) {
      const prod = CATALOG.find((x) => x.id === card.dataset.id);
      if (!prod) { out.push(`unknown ${card.dataset.id}`); continue; }
      if (prod.id === DROP.product) out.push('the drop is in the range too');
      if (card.querySelector('h3').textContent.trim() !== prod.name) out.push(`name ${prod.id}`);
      if (card.querySelector('.price').textContent.trim() !== money(prod.price)) out.push(`price ${prod.id}`);
    }
    return out;
  });
  check('listing matches the catalog', !drift.length, drift.join(' '));
  check('the drop page carries no other product', await p.evaluate(
    () => [...document.querySelectorAll('.grid--drop .card')].every((c) => c.dataset.id === DROP.product)));
  check('the live date is set, not a placeholder', await p.evaluate(
    () => { const t = document.querySelector('.drop-meta time'); return t && t.dateTime === DROP.iso && !document.querySelector('.drop-meta').textContent.includes('NEEDS'); }));
  check('the old Drop 01 label is gone', !(await p.content()).includes('Drop 01'));

  // A card's clickable overlay is absolutely positioned. If its card is not positioned,
  // the overlay resolves against the initial containing block and lands on the first
  // screenful of the page — which once put the Utility Pack link over the drop banner.
  await p.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
    scrollTo(0, 0);
  });
  await p.waitForTimeout(900);
  const stray = await p.evaluate(() => {
    const bad = [];
    for (const card of document.querySelectorAll('.card')) {
      if (getComputedStyle(card).position === 'static') bad.push(`${card.dataset.id} is not positioned`);
    }
    // nothing in the banner may lead anywhere but the banner's own links
    const own = new Set([...document.querySelectorAll('.drop a')].map((a) => a.getAttribute('href')));
    const r = document.querySelector('.drop').getBoundingClientRect();
    for (const [fx, fy] of [[0.2, 0.2], [0.3, 0.55], [0.5, 0.8], [0.75, 0.35], [0.9, 0.7]]) {
      const hit = document.elementFromPoint(r.width * fx, r.top + r.height * fy);
      const href = hit?.closest('a')?.getAttribute('href');
      if (href && !own.has(href)) bad.push(`banner at ${fx},${fy} leads to ${href}`);
    }
    return bad;
  });
  check('no card link escapes onto the banner', !stray.length, stray.join('; '));

  // the banner must not let anything sit on top of the call to action
  const clash = await p.evaluate(() => {
    const b = document.querySelector('.drop .button').getBoundingClientRect();
    const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
    return hit && hit.closest('.button') ? '' : (hit ? hit.className || hit.tagName : 'nothing');
  });
  check('nothing overlaps the drop call to action', clash === '', clash);

  // the banner film and the colourway it is showing must agree
  const film = await p.evaluate(() => {
    const v = document.querySelector('.drop-film');
    if (!v) return 'no film';
    const bad = [];
    if (!v.muted || !v.loop || !v.playsInline) bad.push('film must be muted, looping and inline');
    if (!v.getAttribute('poster')) bad.push('film has no poster');
    if (v.querySelectorAll('source').length < 2) bad.push('film needs more than one format');
    // every cue must name a real colourway, in order, inside the clip
    let last = -1;
    for (const [cid, at] of DROP.film.cues) {
      if (!findProduct(DROP.product).colors.some((c) => c.id === cid)) bad.push(`cue ${cid} is not a colourway`);
      if (at <= last) bad.push(`cue ${cid} is out of order`);
      if (at >= DROP.film.duration) bad.push(`cue ${cid} is past the end`);
      last = at;
    }
    if (colorwayAt(0) !== 'black' || colorwayAt(DROP.film.duration - 0.1) !== 'bone') bad.push('cues do not span the clip');
    return bad;
  });
  check('the banner film is set up to blend and loop', Array.isArray(film) && !film.length, String(film));

  // The banner paints the same room the film was shot in, and the whole illusion rests on
  // the drawn floor meeting the wall where the filmed one does: 85% down the figure's box.
  // If the padding, the figure height or the column ratio move, this is what catches it.
  // The film fades out over black and nothing else, because anything lit behind it gives
  // the feather something to fade to and the rectangle becomes visible. These two keep it
  // that way: the banner's own backdrop is black, and the colour wash stops well short of
  // the figure.
  const dark = await p.evaluate(() => {
    const fig = document.querySelector('.drop-figure').getBoundingClientRect();
    const run = document.querySelector('.runway');
    const wash = getComputedStyle(run, '::before').maskImage || getComputedStyle(run, '::before').webkitMaskImage;
    return { base: getComputedStyle(run).backgroundColor, wash, figLeft: fig.left,
             washEnd: innerWidth * 0.56 };
  });
  check('the banner sits on black, not on a lit room', dark.base === 'rgb(0, 0, 0)', dark.base);
  check('the colour wash is cut off before the figure', /linear-gradient/.test(dark.wash) && dark.washEnd < dark.figLeft,
    `wash ends ${Math.round(dark.washEnd)}, figure starts ${Math.round(dark.figLeft)}`);
  const feather = await p.evaluate(() => getComputedStyle(document.querySelector('.drop-film')).maskImage);
  check('the film is feathered on every edge', (feather.match(/linear-gradient/g) || []).length === 2, feather.slice(0, 60));

  // The tee flies in from one side whenever the colourway turns over, holds at the centre
  // until the next colour is due, and then leaves by the other side. It is an img inside
  // .drop-figure, same as the stills, and the stills carry `animation: none !important`
  // under .has-film — so this also guards the child combinator that keeps the two apart.
  await p.click('.drop-colors button[data-colorway="bone"]');
  check('the colour tab moves with the swirl',
    await p.$eval('.drop-colors button[data-colorway="bone"]', (b) => b.classList.contains('is-turning')));
  check('a colour change flies the tee in',
    await settles(p, () => {
      const im = document.querySelector('.drop-swirl img');
      return getComputedStyle(im).animationName === 'swirl-in' && /hukum-bone-front-flat/.test(im.src);
    }), 'waiting for swirl-in on the bone tee');
  // It must start off to one side, not grow out of the middle — that was the old move.
  const entry = await p.evaluate(() => {
    const sw = document.querySelector('.drop-swirl'), im = sw.querySelector('img');
    const a = [...im.getAnimations()].find((x) => x.animationName === 'swirl-in');
    a.currentTime = 0;
    const f = document.querySelector('.drop-figure').getBoundingClientRect();
    const r = im.getBoundingClientRect();
    return { dir: Number(getComputedStyle(sw).getPropertyValue('--dir')),
             dx: (r.left + r.width / 2) - (f.left + f.width / 2) };
  });
  // dir 1 travels left-to-right, so it must begin left of centre, and the reverse.
  check('the tee starts off to one side', Math.abs(entry.dx) > 100 && Math.sign(entry.dx) === -entry.dir,
    JSON.stringify(entry));
  // and then stops, and stays stopped — the frame is held, not looped
  await p.evaluate(() => [...document.querySelector('.drop-swirl img').getAnimations()]
    .find((a) => a.animationName === 'swirl-in')?.finish());
  await p.waitForTimeout(240);
  const held = await p.evaluate(() => {
    const sw = document.querySelector('.drop-swirl');
    const im = sw.querySelector('img');
    const a = [...im.getAnimations()].find((x) => x.animationName === 'swirl-in');
    const f = document.querySelector('.drop-figure').getBoundingClientRect();
    const r = im.getBoundingClientRect();
    return { on: sw.classList.contains('is-in'), out: sw.classList.contains('is-out'),
             opacity: getComputedStyle(im).opacity, state: a && a.playState,
             dx: Math.round((r.left + r.width / 2) - (f.left + f.width / 2)),
             dir: Number(getComputedStyle(sw).getPropertyValue('--dir')) };
  });
  check('the tee holds still at the centre once it lands',
    held.on && !held.out && Number(held.opacity) > 0.9 && held.state === 'finished' && Math.abs(held.dx) <= 2,
    JSON.stringify(held));
  // the next colour sends it out the far side first, then takes its place
  await p.click('.drop-colors button[data-colorway="pine"]');
  check('the next colour sends the last one out', await p.$eval('.drop-swirl', (el) => el.classList.contains('is-out')));
  const exit = await p.evaluate(() => {
    const sw = document.querySelector('.drop-swirl'), im = sw.querySelector('img');
    const a = [...im.getAnimations()].find((x) => x.animationName === 'swirl-out');
    a.currentTime = a.effect.getComputedTiming().activeDuration;
    const f = document.querySelector('.drop-figure').getBoundingClientRect();
    const r = im.getBoundingClientRect();
    return { dir: Number(getComputedStyle(sw).getPropertyValue('--dir')),
             dx: (r.left + r.width / 2) - (f.left + f.width / 2) };
  });
  // It leaves on the opposite side from the one it entered: same sign as its direction.
  check('and it leaves by the other side', Math.abs(exit.dx) > 100 && Math.sign(exit.dx) === exit.dir,
    JSON.stringify(exit));
  check('and then the next colour takes its place',
    await settles(p, () => {
      const im = document.querySelector('.drop-swirl img');
      return /hukum-pine-front-flat/.test(im.src) && im.closest('.drop-swirl').classList.contains('is-in');
    }), 'waiting for the pine tee to land');
  // Two in a row must not sweep the same way, or it reads as a conveyor belt.
  check('consecutive colours travel opposite ways',
    Number(await p.$eval('.drop-swirl', (el) => getComputedStyle(el).getPropertyValue('--dir'))) === -held.dir);

  // choosing a colourway swaps the garment and recolours the mesh behind it.
  // Hold the film first: it loops and drives the mesh off its own clock, so an unpaused
  // clip can roll past the picked colourway while this check waits on the transition.
  await p.evaluate(() => { const f = document.querySelector('.drop-film'); f.pause(); f.currentTime = 0; });
  // and start from a known colourway: pausing leaves the banner on whatever the film reached
  await p.click('.drop-colors button[data-colorway="black"]');
  await p.evaluate(() => document.querySelector('.drop-film').pause());
  await p.waitForTimeout(1100);
  const before = await p.$eval('.drop', (d) => getComputedStyle(d).getPropertyValue('--g1').trim());
  await p.click('.drop-colors button[data-colorway="pine"]');
  await p.evaluate(() => document.querySelector('.drop-film').pause());
  // the mesh eases to the new colour, so wait for the transition rather than reading mid-flight
  await p.waitForFunction((from) => getComputedStyle(document.querySelector('.drop')).getPropertyValue('--g1').trim() !== from, before, { timeout: 3000 }).catch(() => {});
  await p.waitForTimeout(1100);
  const after = await p.$eval('.drop', (d) => getComputedStyle(d).getPropertyValue('--g1').trim());
  check('colourway recolours the banner gradient', before !== after && after !== '', `${before} -> ${after}`);
  const onNow = await p.$$eval('.drop-figure img.is-on', (is) => is.map((i) => i.dataset.colorway).join(','));
  check('colourway swaps the garment', onNow === 'pine', onNow);
  check('only one garment shows at a time', (await p.locator('.drop-figure img.is-on').count()) === 1);

  await p.click('[data-quick="af-04"]');
  check('quick view opens from the listing', await p.$eval('.quick', (d) => d.open));
  check('quick view shows the product', (await p.textContent('#quick-title')) === 'Utility Pack');
  check('quick view links to the product page', (await p.getAttribute('.quick-more', 'href')) === 'product.html?p=af-04&c=stone');
  await p.keyboard.press('Escape');
  check('quick view closes', !(await p.$eval('.quick', (d) => d.open)));

  // a drop tile opens its own colourway
  await p.click('.grid--drop .card[data-colorway="bone"] [data-quick]');
  check('a colourway tile opens that colourway', (await p.textContent('.quick-code')).includes('Bone'));
  await p.keyboard.press('Escape');
  await p.context().close();
}

/* ── Product page ── */
async function product() {
  const p = await open('product.html?p=hukum', { viewport: { width: 1440, height: 900 } });
  check('product title comes from the catalog', (await p.textContent('#pdp-title')) === 'HUKUM Oversized Tee');
  const counts = await p.evaluate(() => Object.fromEntries(
    findProduct('hukum').colors.map((c) => [c.id, c.images.length])));
  check('the gallery shows every image of the colourway', (await p.locator('.thumb').count()) === counts.black);
  check('every colourway opens on its garment-only shot', await p.evaluate(
    () => findProduct('hukum').colors.every((c) => c.images[0].flat && c.images[1].flat)));
  await p.locator('.color-label input[value="pine"]').check();
  check('colourway switch rebuilds the gallery', (await p.locator('.thumb').count()) === counts.pine);
  check('colourway switch changes the image', (await p.getAttribute('.stage img', 'src')).includes('pine'));
  check('colourway name updates', (await p.textContent('.color-value')) === 'Pine');
  await p.click('.stage-next');
  check('next image moves the gallery', (await p.getAttribute('.stage img', 'src')).includes('pine-back'));
  // the flat print artwork is deliberately not published anywhere — it is the one asset a
  // competitor could lift and print, and the garment shots already show what it looks like
  const artOut = await p.evaluate(() => ({
    inData: CATALOG.some((pr) => pr.colors.some((c) => c.images.some((i) => i.art || /hukum-art/.test(i.src)))),
    onPage: document.querySelectorAll('[src*="hukum-art"], .artwork, .art-panel').length,
  }));
  check('the flat print artwork is not in the catalog', !artOut.inData);
  check('the flat print artwork is not on the page', artOut.onPage === 0);

  await p.locator('.size-row input[value="XL"]').check();
  await p.click('.qty-up');
  check('quantity steps up', (await p.textContent('.qty output')) === '2');
  await p.click('.add');
  check('add to bag confirms', (await p.textContent('.pdp .added')).includes('XL'));
  check('bag badge counts the items', await settles(p, () => document.querySelector('.bag-count').textContent === '2'));

  // same context, so the bag carries over
  await p.goto(base + 'checkout.html', { waitUntil: 'networkidle' });
  await p.waitForTimeout(500);
  check('checkout shows the line', (await p.locator('.line').count()) === 1);
  check('checkout names the colourway and size', (await p.textContent('.line-meta')).includes('Pine · Size XL'));
  check('checkout totals the line', (await p.textContent('.sum-subtotal')) === '£17.98');
  await p.click('.line .step[data-step="1"]');
  check('checkout quantity updates the total', await settles(p, () => document.querySelector('.sum-total').textContent === '£26.97'));

  // a change of country repriced the whole page, bag total included
  await p.selectOption('.country-picker select', 'IN');
  check('country change reprices the bag', await settles(p, () => document.querySelector('.sum-total').textContent.startsWith('₹')));
  check('country change reprices the lines', (await p.textContent('.line-price')).startsWith('₹'));
  await p.reload({ waitUntil: 'networkidle' });
  await p.waitForTimeout(400);
  check('the chosen country is remembered', (await p.inputValue('.country-picker select')) === 'IN');
  await p.selectOption('.country-picker select', 'GB');
  check('switching back restores sterling', await settles(p, () => document.querySelector('.sum-total').textContent === '£26.97'));
  const spill = await p.$$eval('.line-media', (frames) => frames.flatMap((f) => {
    const img = f.querySelector('img');
    const a = f.getBoundingClientRect(), b = img.getBoundingClientRect();
    return (!img.naturalWidth || b.width > a.width + 1 || b.height > a.height + 1) ? [img.src] : [];
  }));
  check('bag thumbnails fit their frame', !spill.length, spill.join(' '));
  /* ── Razorpay ──────────────────────────────────────────────────────────────────────
     The gateway is a modal on Razorpay's own origin, so what can be checked here is the
     gate in front of it: that it refuses to open when it cannot work, says why, and never
     asks for a card number on this site. ── */
  check('no card details are collected on this site',
    (await p.locator('input[autocomplete^="cc-"], input[name*="card" i]').count()) === 0);
  // The gate warns, it does not block: the whole flow must be walkable so that only the
  // last step, the one needing a merchant account, is the one that fails.
  // Out of the box a demo key is set, so the flow works on first open with no setup.
  check('a key is set out of the box', (await p.evaluate(() => payMode())) === 'test');
  // Cleared, the button still opens Razorpay — the gate warns, it never blocks.
  await p.evaluate(() => { RAZORPAY.keyId = ''; localStorage.removeItem('afield-rzp-key'); dispatchEvent(new Event('afield:country')); });
  check('payment stays pressable with no key set',
    !(await p.$eval('.pay-button', (b) => b.disabled)) && await p.$eval('.pay', (e) => e.dataset.pay === 'off'));
  check('and it says what will happen', /refuse the key/.test(await p.textContent('.pay-note')));
  check('the badge says there is no key', /No key/.test(await p.textContent('.pay-badge')));
  // a sandbox key in a currency the account does not take: warned about, still pressable
  await p.evaluate(() => { RAZORPAY.keyId = 'rzp_test_probe'; dispatchEvent(new Event('afield:country')); });
  check('an unsupported currency warns without blocking',
    await p.$eval('.pay', (e) => e.dataset.pay === 'currency') && !(await p.$eval('.pay-button', (b) => b.disabled)));
  await p.selectOption('.country-picker select', 'IN');
  check('a supported currency clears the warning',
    await settles(p, () => document.querySelector('.pay').dataset.pay === 'test'
      && !document.querySelector('.pay-button').disabled));
  check('test mode is labelled', (await p.textContent('.pay-badge')).includes('test'));
  check('test mode says no money moves', /no money moves/.test(await p.textContent('.pay-note')));
  // and, with the shipped default, whose key is being used
  await p.evaluate(() => { RAZORPAY.keyId = 'rzp_test_1DP5mmOlF5G5ag'; dispatchEvent(new Event('afield:country')); });
  check('the note says whose key it is', /demo key/.test(await p.textContent('.pay-note')));
  // a live key with no server to verify against is the loudest warning there is
  await p.evaluate(() => { RAZORPAY.keyId = 'rzp_live_probe'; dispatchEvent(new Event('afield:country')); });
  check('a live key without verification is warned about',
    await p.$eval('.pay', (e) => e.dataset.pay === 'unsafe') && /LIVE key/.test(await p.textContent('.pay-note')));
  // a key can be handed in by URL, so the real flow can be tried without committing one
  await p.evaluate(() => { RAZORPAY.keyId = ''; localStorage.removeItem('afield-rzp-key'); });
  check('no key means no key', (await p.evaluate(() => payMode())) === 'off');
  await p.goto(p.url().split('?')[0] + '?rzp_key=rzp_test_fromurl');
  await p.waitForTimeout(100);
  await p.evaluate(() => { RAZORPAY.keyId = ''; });   // the file's own key would win otherwise
  await p.waitForTimeout(300);
  check('a key in the URL is picked up', (await p.evaluate(() => payKey())) === 'rzp_test_fromurl');
  check('and remembered for next time',
    (await p.evaluate(() => { RAZORPAY.keyId = ''; return localStorage.getItem('afield-rzp-key'); })) === 'rzp_test_fromurl');
  await p.evaluate(() => { localStorage.removeItem('afield-rzp-key'); });
  await p.goto(p.url().split('?')[0]);
  await p.waitForTimeout(300);
  await p.evaluate(() => setCountry('GB'));
  await settles(p, () => document.querySelector('.sum-total').textContent === '£26.97');
  // the gateway is charged in the smallest unit, and the rupee has one even though prices
  // are shown rounded to whole rupees — getting this wrong undercharges by 100x
  const minor = await p.evaluate(() => ({ gb: amountMinor(899, 'GB'), in: amountMinor(899, 'IN'), jp: amountMinor(899, 'JP') }));
  check('prices convert to the gateway\'s smallest unit',
    minor.gb.amount === 899 && minor.in.amount === 95300 && minor.jp.amount === 1717,
    JSON.stringify(minor));
  // the two country controls are one fact
  check('the delivery country follows the shipping country',
    (await p.inputValue('#ship-country')) === 'GB');
  await p.selectOption('#ship-country', 'DE');
  check('and changing it back reprices everything',
    await settles(p, () => document.querySelector('.sum-total').textContent.startsWith('€')
      && document.querySelector('.country-picker select').value === 'DE'));
  await p.evaluate(() => setCountry('GB'));
  await settles(p, () => document.querySelector('.sum-total').textContent === '£26.97');
  await p.click('.line .remove');
  check('removing the last line empties the bag', await settles(p, () => !document.querySelector('.empty').hidden && document.querySelector('.checkout').hidden));
  check('empty bag resets the badge', (await p.textContent('.bag-count')) === '0');
  await p.context().close();
}

/* ── Menu and fallbacks ── */
async function menu() {
  const p = await open('shop.html', { viewport: { width: 390, height: 844 } });
  await p.click('.menu-toggle');
  check('menu opens and the page behind is inert', await p.evaluate(() => !document.querySelector('#mobile-menu').hidden && document.querySelector('#main').inert));
  await p.click('#mobile-menu a[href="checkout.html"]');
  await p.waitForLoadState('networkidle');
  check('menu link navigates', p.url().includes('checkout.html'));
  await p.context().close();
}

async function fallbacks() {
  const calm = await open('shop.html', { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  check('reduced motion shows headings', await calm.$eval('.drop-copy h1', (e) => getComputedStyle(e).clipPath === 'none'));
  check('reduced motion shows cards', await calm.$eval('.card', (e) => getComputedStyle(e).opacity === '1'));
  await calm.context().close();

  const bare = await open(null, { viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  for (const page of ['index.html', 'shop.html', 'product.html']) {
    await bare.goto(base + page);
    check(`${page} shows content without JavaScript`, await bare.locator('.tile, .card').first().evaluate((e) => getComputedStyle(e).opacity === '1'));
  }
  await bare.goto(base + 'checkout.html');
  check('checkout explains itself without JavaScript', (await bare.locator('noscript').innerText()).includes('JavaScript'));
  await bare.context().close();
}

const sizes = [[390, 844], [360, 640], [820, 1180], [1280, 640], [1440, 900], [1920, 1080]];
const only = process.argv[2];
const jobs = [
  ...PAGES.flatMap((page) => sizes.map((s) => ['layout', () => layout(page, ...s)])),
  ['home', home], ['listing', listing], ['product', product], ['menu', menu], ['fallbacks', fallbacks],
].filter(([name]) => !only || name === only);

await Promise.all([1, 2, 3].map(async () => { while (jobs.length) await jobs.shift()[1](); })); // three pages at a time
await browser.close();
console.log(failed ? `\n${failed} failed` : '\nAll passed');
process.exit(failed ? 1 : 0);
