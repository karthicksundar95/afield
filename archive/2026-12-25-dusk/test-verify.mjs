import { chromium } from 'playwright';

const URL = 'http://localhost:8080';
const errors = [];
const warnings = [];
const passed = [];

function pass(msg) { passed.push(msg); console.log(`  ✓ ${msg}`); }
function fail(msg) { errors.push(msg); console.error(`  ✗ ${msg}`); }
function warn(msg) { warnings.push(msg); console.warn(`  ⚠ ${msg}`); }

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  // Collect console errors
  const jsErrors = [];
  page.on('pageerror', (err) => jsErrors.push(err.message));
  page.on('console', (msg) => { if (msg.type() === 'error') jsErrors.push(msg.text()); });

  // Track failed resources
  const failedResources = [];
  page.on('requestfailed', (req) => failedResources.push(`${req.url()} - ${req.failure()?.errorText}`));

  console.log('\n═══ AFIELD SITE VERIFICATION ═══\n');

  // Navigate
  console.log('Loading page...');
  const response = await page.goto(URL, { waitUntil: 'networkidle', timeout: 30000 });
  if (response.ok()) pass('Page loads successfully (HTTP ' + response.status() + ')');
  else fail('Page failed to load: HTTP ' + response.status());

  // Wait a beat for animations
  await page.waitForTimeout(2000);

  // ─── 1. JS ERRORS ───
  console.log('\n── JavaScript Errors ──');
  if (jsErrors.length === 0) pass('No JavaScript errors');
  else jsErrors.forEach(e => fail('JS Error: ' + e));

  // ─── 2. FAILED RESOURCES ───
  console.log('\n── Failed Resources ──');
  if (failedResources.length === 0) pass('All resources loaded');
  else failedResources.forEach(r => fail('Failed: ' + r));

  // ─── 3. HERO IMAGE ───
  console.log('\n── Hero Image ──');
  const heroImg = await page.$('.hero-image');
  if (heroImg) {
    const src = await heroImg.getAttribute('src');
    if (src.includes('photo-1523398002811-999ca8dec234')) pass('Hero uses original image');
    else fail('Hero image is wrong: ' + src);

    const naturalWidth = await heroImg.evaluate(el => el.naturalWidth);
    if (naturalWidth > 0) pass('Hero image loaded (' + naturalWidth + 'px wide)');
    else fail('Hero image did not load (naturalWidth=0)');
  } else fail('Hero image element not found');

  // ─── 4. FONTS ───
  console.log('\n── Fonts ──');
  const h1Font = await page.$eval('h1', el => getComputedStyle(el).fontFamily);
  if (h1Font.includes('Space Grotesk')) pass('H1 uses Space Grotesk: ' + h1Font);
  else fail('H1 missing Space Grotesk: ' + h1Font);

  const bodyFont = await page.$eval('body', el => getComputedStyle(el).fontFamily);
  if (bodyFont.includes('Noto Sans')) pass('Body uses Noto Sans: ' + bodyFont);
  else fail('Body missing Noto Sans: ' + bodyFont);

  // ─── 5. KEY ELEMENTS EXIST ───
  console.log('\n── Key Elements ──');
  const checks = [
    ['.wordmark', 'Wordmark'],
    ['.desktop-nav', 'Desktop nav'],
    ['.hero', 'Hero section'],
    ['.hero-title-wrap', 'Hero title wrapper (chromatic aberration)'],
    ['.kinetic-line', 'Kinetic typography lines'],
    ['.ticker-track', 'Animated ticker'],
    ['.product-grid', 'Product grid'],
    ['.product-card', 'Product cards'],
    ['.manifesto-mark', 'Manifesto "A." mark'],
    ['.hanko', 'Hanko stamp'],
    ['.sashiko-bg', 'Sashiko background texture'],
    ['.hero-jp', 'Hero 道 kanji'],
    ['.manifesto-jp', 'Manifesto 根 kanji'],
    ['.closing-jp', 'Closing 間 kanji'],
    ['.world-grid', 'World/editorial grid'],
    ['.footer-brand', 'Footer brand wordmark'],
    ['.mask-reveal', 'Mask reveal elements'],
    ['.outline-text', 'Outline/stroke text'],
  ];
  for (const [sel, name] of checks) {
    const el = await page.$(sel);
    if (el) pass(name + ' exists');
    else fail(name + ' MISSING (' + sel + ')');
  }

  // ─── 6. PRODUCT CARDS ───
  console.log('\n── Product Cards ──');
  const cards = await page.$$('.product-card');
  if (cards.length === 4) pass('4 product cards');
  else fail('Expected 4 product cards, found ' + cards.length);

  // Force lazy images to load by removing loading="lazy" and triggering load
  await page.$$eval('.product-card img[loading="lazy"]', imgs => {
    imgs.forEach(img => {
      img.removeAttribute('loading');
      const src = img.src;
      img.src = '';
      img.src = src;
    });
  });
  await page.waitForTimeout(3000);

  // Check product images loaded
  for (let i = 0; i < cards.length; i++) {
    const img = await cards[i].$('img');
    if (img) {
      const nw = await img.evaluate(el => el.naturalWidth);
      if (nw > 0) pass('Product ' + (i+1) + ' image loaded');
      else fail('Product ' + (i+1) + ' image failed to load');
    }
  }

  // Check prices are in yen
  const prices = await page.$$eval('.product-price', els => els.map(e => e.textContent));
  const allYen = prices.every(p => p.includes('¥'));
  if (allYen) pass('All prices in ¥: ' + prices.join(', '));
  else fail('Some prices not in ¥: ' + prices.join(', '));

  // ─── 7. ANIMATIONS & EFFECTS ───
  console.log('\n── Animations & Effects ──');

  // Ticker animation
  const tickerAnim = await page.$eval('.ticker-track', el => getComputedStyle(el).animationName);
  if (tickerAnim !== 'none') pass('Ticker animation active: ' + tickerAnim);
  else fail('Ticker animation not running');

  // Wordmark breathe animation
  const wordmarkAnim = await page.$eval('.wordmark', el => getComputedStyle(el).animationName);
  if (wordmarkAnim !== 'none') pass('Wordmark breathe animation active');
  else fail('Wordmark breathe animation not running');

  // Chromatic aberration pseudo-elements (now on kinetic-line spans)
  const hasChromatic = await page.$eval('.kinetic-line > span', el => {
    const before = getComputedStyle(el, '::before');
    const after = getComputedStyle(el, '::after');
    return before.content !== 'none' && after.content !== 'none';
  });
  if (hasChromatic) pass('Chromatic aberration pseudo-elements present');
  else fail('Chromatic aberration pseudo-elements missing');

  // Kinetic typography - check .js class is on body
  const hasJsClass = await page.$eval('body', el => el.classList.contains('js'));
  if (hasJsClass) pass('.js class on body (animation gate)');
  else fail('.js class missing on body');

  // Mask reveal - check at least one is revealed (above fold ones)
  await page.waitForTimeout(1500);
  const revealedCount = await page.$$eval('.mask-reveal.revealed', els => els.length);
  const totalReveals = await page.$$eval('.mask-reveal', els => els.length);
  if (revealedCount > 0) pass(revealedCount + '/' + totalReveals + ' mask-reveals triggered');
  else warn('No mask-reveals triggered yet (may need scroll)');

  // Hero mesh gradient
  const heroBg = await page.$eval('.hero', el => getComputedStyle(el).backgroundImage);
  if (heroBg.includes('radial-gradient')) pass('Hero mesh gradient present');
  else fail('Hero mesh gradient missing');

  // Closing mesh gradient
  const closingBg = await page.$eval('.closing', el => getComputedStyle(el).backgroundImage);
  if (closingBg.includes('radial-gradient')) pass('Closing mesh gradient present');
  else fail('Closing mesh gradient missing');

  // ─── 8. LAYOUT CHECKS ───
  console.log('\n── Layout ──');

  // Hero fills viewport
  const heroHeight = await page.$eval('.hero', el => el.getBoundingClientRect().height);
  if (heroHeight >= 700) pass('Hero height: ' + Math.round(heroHeight) + 'px (fills viewport)');
  else fail('Hero too short: ' + Math.round(heroHeight) + 'px');

  // Product grid is 4 columns
  const gridCols = await page.$eval('.product-grid', el => getComputedStyle(el).gridTemplateColumns);
  const colCount = gridCols.split(' ').length;
  if (colCount === 4) pass('Product grid: 4 columns');
  else fail('Product grid has ' + colCount + ' columns: ' + gridCols);

  // Footer metallic gradient
  const footerBg = await page.$eval('.footer-brand', el => getComputedStyle(el).backgroundImage);
  if (footerBg.includes('gradient')) pass('Footer brand has metallic gradient');
  else fail('Footer brand gradient missing');

  // Sashiko texture
  const sashikoBg = await page.$eval('.sashiko-bg', el => getComputedStyle(el).backgroundImage);
  if (sashikoBg.includes('repeating-linear-gradient')) pass('Sashiko texture applied');
  else fail('Sashiko texture missing');

  // ─── 9. ACCESSIBILITY ───
  console.log('\n── Accessibility ──');

  // Skip link
  const skipLink = await page.$('.skip-link');
  if (skipLink) pass('Skip link present');
  else fail('Skip link missing');

  // All images have alt
  const imgsWithoutAlt = await page.$$eval('img:not([alt])', els => els.length);
  if (imgsWithoutAlt === 0) pass('All images have alt attributes');
  else fail(imgsWithoutAlt + ' images missing alt');

  // aria-labels on nav
  const navLabel = await page.$eval('.desktop-nav', el => el.getAttribute('aria-label'));
  if (navLabel) pass('Desktop nav has aria-label: ' + navLabel);
  else fail('Desktop nav missing aria-label');

  // Mobile menu hidden by default
  const menuHidden = await page.$eval('#mobile-menu', el => el.hidden);
  if (menuHidden) pass('Mobile menu hidden by default');
  else fail('Mobile menu not hidden');

  // ─── 10. META / SEO ───
  console.log('\n── Meta / SEO ──');
  const ogTitle = await page.$eval('meta[property="og:title"]', el => el.content).catch(() => null);
  if (ogTitle) pass('OG title: ' + ogTitle);
  else fail('OG title missing');

  const ogImage = await page.$eval('meta[property="og:image"]', el => el.content).catch(() => null);
  if (ogImage && ogImage.includes('photo-1523398002811-999ca8dec234')) pass('OG image uses original photo');
  else if (ogImage) fail('OG image wrong: ' + ogImage);
  else fail('OG image missing');

  // ─── 11. SCROLL TEST (trigger parallax + reveals) ───
  console.log('\n── Scroll Behavior ──');
  await page.evaluate(() => window.scrollTo(0, 1500));
  await page.waitForTimeout(500);

  const revealedAfterScroll = await page.$$eval('.mask-reveal.revealed', els => els.length);
  if (revealedAfterScroll > revealedCount) pass('More reveals after scroll: ' + revealedAfterScroll + '/' + totalReveals);
  else warn('No new reveals after scrolling to 1500px');

  // ─── 12. MOBILE VIEWPORT ───
  console.log('\n── Mobile Layout (375px) ──');
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(500);

  const menuToggleVisible = await page.$eval('.menu-toggle', el => getComputedStyle(el).display !== 'none');
  if (menuToggleVisible) pass('Menu toggle visible on mobile');
  else fail('Menu toggle hidden on mobile');

  const desktopNavHidden = await page.$eval('.desktop-nav', el => getComputedStyle(el).display === 'none');
  if (desktopNavHidden) pass('Desktop nav hidden on mobile');
  else fail('Desktop nav still showing on mobile');

  const mobileGridCols = await page.$eval('.product-grid', el => getComputedStyle(el).gridTemplateColumns);
  const mobileColCount = mobileGridCols.split(' ').length;
  if (mobileColCount === 2) pass('Product grid: 2 columns on mobile');
  else fail('Product grid has ' + mobileColCount + ' columns on mobile');

  // ─── SUMMARY ───
  console.log('\n═══════════════════════════════════');
  console.log(`  PASSED:   ${passed.length}`);
  console.log(`  WARNINGS: ${warnings.length}`);
  console.log(`  ERRORS:   ${errors.length}`);
  console.log('═══════════════════════════════════\n');

  if (errors.length > 0) {
    console.log('FAILURES:');
    errors.forEach(e => console.log('  - ' + e));
    console.log('');
  }

  await browser.close();
  process.exit(errors.length > 0 ? 1 : 0);
})();
