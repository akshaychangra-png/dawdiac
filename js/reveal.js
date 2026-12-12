/* Scroll loading and word-by-word headings, ported from the Wowbook to Xero site
   (app/quickbooks-desktop-to-xero/reveal.js and scroll-reveal.js).
   1. Each section rises and unmasks as it enters the viewport.
   2. Inside it, the eyebrow, intro text and buttons follow one after another.
   3. Cards in a row then come in one by one.
   4. Headings reveal word by word: each word rises out of a mask and sharpens from a blur,
      and the big section headings scale up with the scroll position (--v from 0 to 1).
   Classes are added here, so without JavaScript nothing is hidden. Reduced motion and
   the Stop Animations setting skip all of it. */
(() => {
  const doc = document.documentElement;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || doc.classList.contains('a11y-still');
  if (!('IntersectionObserver' in window) || still()) return;
  doc.classList.add('xr-on');

  const SECTIONS = 'main > section:not(.hero):not(.regbar), .site-footer .foot-body';
  const TEXT = ':is(.eyebrow, .v6-about-kicker, .reg-kicker, h2 + p, .lead, .section-head > p, .row-head > p, .v6-earlier, .btn-row, .actions, .gal-btns, .tl-years, .v6-more, .archive-note)';
  const ITEMS = [
    '.fact', '.tile', '.pt-card', '.cm-chair', '.cm-card', '.session', '.person', '.card',
    '.tl-set', '.ed-list > li', '.photo-wide', '.map', '.reg-copy', '.foot-grid > div',
  ].join(',');
  const HEADS = 'main > section:not(.hero) h2:not(.v6-hide), main h3.cm-head, .pt-eyebrow';
  const SCRUB = 'main > section:not(.hero) .section-head h2, main > section:not(.hero) .center-head h2, #patrons h2, main h3.cm-head, #editions h2, #register h2';

  // Word-by-word heading: wrap each word (also inside <em> and <span>) in a mask.
  let wordIndex = 0;
  const wrapWords = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === 3) {
        const parts = child.textContent.split(/(\s+)/);
        const frag = document.createDocumentFragment();
        parts.forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const outer = document.createElement('span');
          outer.className = 'reveal-word';
          const inner = document.createElement('span');
          inner.style.setProperty('--i', wordIndex++);
          inner.textContent = part;
          outer.appendChild(inner);
          frag.appendChild(outer);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === 1 && child.tagName !== 'BR' && child.tagName !== 'SVG' && child.tagName !== 'IMG') {
        wrapWords(child);
      }
    });
  };
  const heads = [...document.querySelectorAll(HEADS)].filter((h) => h.offsetParent !== null || h.closest('details'));
  heads.forEach((h) => {
    if (h.classList.contains('reveal-text')) return;
    const label = h.textContent.replace(/\s+/g, ' ').trim();
    wordIndex = 0;
    const line = document.createElement('span');
    line.className = 'reveal-row';
    while (h.firstChild) line.appendChild(h.firstChild);
    h.appendChild(line);
    wrapWords(line);
    h.setAttribute('aria-label', label);
    h.querySelectorAll('.reveal-word').forEach((w) => w.setAttribute('aria-hidden', 'true'));
    h.classList.add('reveal-text');
  });
  const headObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      headObserver.unobserve(entry.target);
    });
  }, { threshold: 0.4, rootMargin: '0px 0px -8% 0px' });
  heads.forEach((h) => headObserver.observe(h));

  // Sections, their text, and the cards inside them.
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const node = entry.target;
      node.classList.add('xr-in');
      if (node.dataset.xrRow) node.querySelectorAll(':scope > .xr-item').forEach((item) => item.classList.add('xr-in'));
      observer.unobserve(node);
    }
  }, { threshold: 0.1, rootMargin: '0px 0px -10% 0px' });

  document.querySelectorAll(SECTIONS).forEach((section) => {
    section.classList.add('xr');
    section.querySelectorAll(TEXT).forEach((node, index) => {
      if (node.closest('.reveal-text')) return;
      node.style.setProperty('--xr-t', Math.min(index, 5));
      node.classList.add('xr-text');
    });
    observer.observe(section);
  });

  // Cards are revealed with the row that holds them.
  const rows = new Map();
  document.querySelectorAll(ITEMS).forEach((node) => {
    if (node.closest('.hero')) return;
    const row = node.parentElement;
    const index = rows.get(row) ?? 0;
    rows.set(row, index + 1);
    node.style.setProperty('--xr-i', index % 8);
    node.classList.add('xr-item');
  });
  rows.forEach((_, row) => { row.dataset.xrRow = '1'; observer.observe(row); });

  // Scroll-scrubbed headings: --v is 0 when the heading's top meets the viewport bottom and
  // reaches 1 once it is 45% of the way up the screen.
  const scrub = [...document.querySelectorAll(SCRUB)];
  scrub.forEach((node) => node.classList.add('xr-scrub'));
  let frame = 0;
  // Anything already scrolled past (a quick fling can skip the observer) is shown at once.
  let pending = [...document.querySelectorAll('.xr, .reveal-text'), ...rows.keys()];
  const catchUp = (vh) => {
    pending = pending.filter((node) => {
      if (node.getBoundingClientRect().top >= vh * 0.9) return true;
      if (node.classList.contains('reveal-text')) node.classList.add('is-in');
      else {
        node.classList.add('xr-in');
        if (node.dataset.xrRow) node.querySelectorAll(':scope > .xr-item').forEach((item) => item.classList.add('xr-in'));
      }
      return false;
    });
  };
  const update = () => {
    frame = 0;
    const vh = innerHeight;
    if (pending.length) catchUp(vh);
    for (const node of scrub) {
      const top = node.getBoundingClientRect().top;
      if (top > vh * 1.2 || top < -vh) continue;
      node.style.setProperty('--v', Math.min(1, Math.max(0, (vh - top) / (vh * 0.55))).toFixed(3));
    }
  };
  const onScroll = () => { frame ||= requestAnimationFrame(update); };
  update();
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);

  // If Stop Animations is switched on later, show everything at once.
  new MutationObserver(() => {
    if (!doc.classList.contains('a11y-still')) return;
    document.querySelectorAll('.xr, .xr-item').forEach((n) => n.classList.add('xr-in'));
    document.querySelectorAll('.reveal-text').forEach((n) => n.classList.add('is-in'));
  }).observe(doc, { attributes: true, attributeFilter: ['class'] });
})();
