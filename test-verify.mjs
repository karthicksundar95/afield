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
  const over = await p.$$eval('.line > span, .closing-mark > span, .wl, .drop-mark > span, .drop-copy h1 > span',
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

/* ── Listing: the page and the catalog agree, and filtering works ── */
async function listing() {
  const p = await open('shop.html', { viewport: { width: 1440, height: 900 } });
  const drift = await p.evaluate(() => {
    const out = [];
    for (const card of document.querySelectorAll('.grid .card')) {
      const prod = CATALOG.find((x) => x.id === card.dataset.id);
      if (!prod) { out.push(`unknown ${card.dataset.id}`); continue; }
      if (card.querySelector('h3').textContent.trim() !== prod.name) out.push(`name ${prod.id}`);
      if (card.querySelector('.price').textContent.trim() !== money(prod.price)) out.push(`price ${prod.id}`);
      if (card.dataset.category !== prod.category) out.push(`category ${prod.id}`);
    }
    if (document.querySelectorAll('.grid .card').length !== CATALOG.length) out.push('card count');
    for (const chip of document.querySelectorAll('.chip')) {
      const key = chip.dataset.filter;
      const n = key === 'all' ? CATALOG.length : CATALOG.filter((x) => x.category === key).length;
      if (Number(chip.querySelector('.chip-n').textContent) !== n) out.push(`chip ${key}`);
    }
    return out;
  });
  check('listing matches the catalog', !drift.length, drift.join(' '));

  await p.click('[data-filter="outerwear"]');
  check('filter shows one product', (await p.locator('.grid .card:visible').count()) === 1);
  check('filter updates the count', (await p.textContent('.result-count')).trim() === '1 product');
  check('filter marks the chip', (await p.getAttribute('[data-filter="outerwear"]', 'aria-pressed')) === 'true');
  await p.click('[data-filter="all"]');
  check('filter resets', (await p.locator('.grid .card:visible').count()) === 5);

  await p.click('[data-quick="af-04"]');
  check('quick view opens from the listing', await p.$eval('.quick', (d) => d.open));
  check('quick view shows the product', (await p.textContent('#quick-title')) === 'Utility Tote');
  check('quick view links to the product page', (await p.getAttribute('.quick-more', 'href')) === 'product.html?p=af-04');
  await p.keyboard.press('Escape');
  check('quick view closes', !(await p.$eval('.quick', (d) => d.open)));
  await p.context().close();
}

/* ── Product page ── */
async function product() {
  const p = await open('product.html?p=hukum', { viewport: { width: 1440, height: 900 } });
  check('product title comes from the catalog', (await p.textContent('#pdp-title')) === 'HUKUM Oversized Tee');
  check('black colourway has four images', (await p.locator('.thumb').count()) === 4);
  await p.locator('.color-label input[value="pine"]').check();
  check('colourway switch rebuilds the gallery', (await p.locator('.thumb').count()) === 5);
  check('colourway switch changes the image', (await p.getAttribute('.stage img', 'src')).includes('pine'));
  check('colourway name updates', (await p.textContent('.color-value')) === 'Pine');
  await p.click('.stage-next');
  check('next image moves the gallery', (await p.getAttribute('.stage img', 'src')).includes('pine-back'));
  await p.locator('.thumb').nth(3).click();
  check('thumbnail opens the artwork', await p.$eval('.stage img', (i) => i.classList.contains('art')));
  check('artwork gets a light stage', await p.$eval('.stage', (s) => getComputedStyle(s).backgroundColor === 'rgb(231, 224, 211)'));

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
  check('checkout totals the line', (await p.textContent('.sum-subtotal')) === '¥19,600');
  await p.click('.line .step[data-step="1"]');
  check('checkout quantity updates the total', await settles(p, () => document.querySelector('.sum-total').textContent === '¥29,400'));
  const spill = await p.$$eval('.line-media', (frames) => frames.flatMap((f) => {
    const img = f.querySelector('img');
    const a = f.getBoundingClientRect(), b = img.getBoundingClientRect();
    return (!img.naturalWidth || b.width > a.width + 1 || b.height > a.height + 1) ? [img.src] : [];
  }));
  check('bag thumbnails fit their frame', !spill.length, spill.join(' '));
  check('payment is not connected', await p.$eval('.summary .button', (b) => b.disabled));
  check('no card details are collected', (await p.locator('input[autocomplete^="cc-"], input[name*="card" i]').count()) === 0);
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
