/* ─── JS CLASS (gates CSS animations) ────────────────────────── */
document.documentElement.classList.add('js');
// Move to body once body exists
document.addEventListener('DOMContentLoaded', () => {
  document.body.classList.add('js');
  document.documentElement.classList.remove('js');
});

/* ─── MOBILE MENU ─────────────────────────────────────────────── */
const menuButton  = document.querySelector('.menu-toggle');
const mobileMenu  = document.querySelector('#mobile-menu');
const menuLabel   = document.querySelector('.menu-label');

function getFocusableElements(container) {
  return Array.from(
    container.querySelectorAll(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  );
}

function setMenuOpen(open) {
  menuButton.setAttribute('aria-expanded', String(open));
  mobileMenu.hidden = !open;
  menuLabel.textContent = open ? 'Close' : 'Menu';
  document.body.classList.toggle('menu-open', open);

  if (open) {
    const focusable = getFocusableElements(mobileMenu);
    if (focusable.length) focusable[0].focus();
  }
}

menuButton.addEventListener('click', () => {
  setMenuOpen(menuButton.getAttribute('aria-expanded') !== 'true');
});

mobileMenu.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenuOpen(false);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    setMenuOpen(false);
    menuButton.focus();
  }
});

mobileMenu.addEventListener('keydown', (event) => {
  if (event.key !== 'Tab') return;
  const focusable = getFocusableElements(mobileMenu);
  if (!focusable.length) return;
  const first = focusable[0];
  const last  = focusable[focusable.length - 1];
  if (event.shiftKey) {
    if (document.activeElement === first) { event.preventDefault(); last.focus(); }
  } else {
    if (document.activeElement === last)  { event.preventDefault(); first.focus(); }
  }
});

window.matchMedia('(min-width: 768px)').addEventListener('change', (event) => {
  if (event.matches) setMenuOpen(false);
});

/* ─── HEADER SCROLL STATE ─────────────────────────────────────── */
const header = document.querySelector('.site-header');
if (header) {
  const observer = new IntersectionObserver(
    ([entry]) => header.classList.toggle('scrolled', !entry.isIntersecting),
    { threshold: 0, rootMargin: '-80px 0px 0px 0px' }
  );
  const hero = document.querySelector('.hero');
  if (hero) observer.observe(hero);
}

/* ─── HERO CONTENT REVEAL ─────────────────────────────────────── */
// Trigger eyebrow + hero-bottom reveal shortly after page load
document.addEventListener('DOMContentLoaded', () => {
  const heroContent = document.querySelector('.hero-content');
  const eyebrow     = heroContent && heroContent.querySelector('.eyebrow');
  const heroBtm     = heroContent && heroContent.querySelector('.hero-bottom');

  // Small delay so kinetic lines animate first
  if (eyebrow || heroBtm) {
    requestAnimationFrame(() => {
      setTimeout(() => {
        if (eyebrow) eyebrow.classList.add('hero-revealed');
        if (heroBtm) heroBtm.classList.add('hero-revealed');
      }, 450);
    });
  }
});

/* ─── MASKED SCROLL REVEAL (IntersectionObserver) ────────────── */
document.addEventListener('DOMContentLoaded', () => {
  const revealTargets = document.querySelectorAll('.mask-reveal');
  if (!revealTargets.length) return;

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
  );

  revealTargets.forEach((el) => revealObserver.observe(el));
});

/* ─── PARALLAX ────────────────────────────────────────────────── */
// Respect prefers-reduced-motion & only on desktop (>= 768px)
(function initParallax() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile       = () => window.innerWidth < 768;

  if (prefersReduced) return;

  const heroImage  = document.querySelector('.hero-image');
  const heroJp     = document.querySelector('#hero-jp');
  const closingJp  = document.querySelector('#closing-jp');

  let ticking = false;
  let lastScrollY = 0;

  function applyParallax() {
    if (isMobile()) {
      // Reset transforms on mobile
      if (heroImage)  heroImage.style.transform  = '';
      if (heroJp)     heroJp.style.transform     = 'translateY(-50%)';
      if (closingJp)  closingJp.style.transform  = 'translate(-50%, -50%)';
      document.querySelectorAll('.product-image-wrap').forEach(w => w.style.removeProperty('--parallax-y'));
      ticking = false;
      return;
    }

    const scrollY = lastScrollY;

    // Hero image — 50% scroll speed (moves slower = parallax depth)
    if (heroImage) {
      const heroEl    = heroImage.closest('.hero');
      const heroRect  = heroEl ? heroEl.getBoundingClientRect() : null;
      if (heroRect && heroRect.bottom > 0) {
        // scrollY relative to hero top
        const offset = scrollY * 0.5;
        heroImage.style.transform = `translateY(${offset}px)`;
      }
    }

    // Hero 道 kanji — 30% speed, opposite direction for depth
    if (heroJp) {
      const offset = scrollY * -0.3;
      // Preserve the existing translateY(-50%) + add parallax
      heroJp.style.transform = `translateY(calc(-50% + ${offset}px))`;
    }

    // Closing 間 kanji — subtle parallax
    if (closingJp) {
      const closingEl   = closingJp.closest('.closing');
      const closingRect = closingEl ? closingEl.getBoundingClientRect() : null;
      if (closingRect) {
        // Distance from viewport center
        const relativeScroll = closingRect.top - window.innerHeight / 2;
        const offset = relativeScroll * -0.12;
        closingJp.style.transform = `translate(-50%, calc(-50% + ${offset}px))`;
      }
    }

    // Product images — very slight parallax (5% speed) via wrapper
    // Apply to .product-image-wrap to avoid fighting with img scale on hover
    document.querySelectorAll('.product-image-wrap').forEach((wrap) => {
      const rect = wrap.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < window.innerHeight) {
        const relativePos = rect.top - window.innerHeight / 2;
        const offset = relativePos * 0.05;
        wrap.style.setProperty('--parallax-y', `${offset}px`);
      }
    });

    ticking = false;
  }

  function onScroll() {
    lastScrollY = window.scrollY;
    if (!ticking) {
      requestAnimationFrame(applyParallax);
      ticking = true;
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  // Initial run
  requestAnimationFrame(applyParallax);

  // Re-run on resize (debounced)
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      lastScrollY = window.scrollY;
      requestAnimationFrame(applyParallax);
    }, 100);
  });
})();
