/* Delhi Arbitration Weekend 2027 — site behaviour */
(() => {
  const doc = document.documentElement;
  doc.classList.add('js');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches || doc.classList.contains('a11y-still');

  /* Header: solid background once the page scrolls */
  const header = document.querySelector('.site-header');
  const onScrollHeader = () => {
    header.classList.toggle('scrolled', window.scrollY > 24);
  };
  onScrollHeader();
  window.addEventListener('scroll', onScrollHeader, { passive: true });

  /* Mobile menu */
  const menuBtn = document.querySelector('.menu-btn');
  const nav = document.getElementById('nav');
  if (menuBtn && nav) {
    const setMenu = (open) => {
      menuBtn.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('open', open);
    };
    menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  }

  /* Scroll reveal, with a small stagger for siblings that appear together */
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    const revealObserver = new IntersectionObserver((entries) => {
      let n = 0;
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.style.setProperty('--d', `${Math.min(n++, 5) * 80}ms`);
        entry.target.classList.add('seen');
        revealObserver.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    reveals.forEach((el) => revealObserver.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('seen'));
  }

  /* Active section in the navigation */
  const links = nav ? [...nav.querySelectorAll('a[href^="#"]:not(.btn)')] : [];
  const sections = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const navObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${entry.target.id}`));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => navObserver.observe(s));
  }

  /* The hero opens directly on its final state: no scroll-triggered intro and no scroll lock. */
  const hero = document.getElementById('hero');
  if (hero) {
    const stage = hero.querySelector('.hero-stage');
    const next = hero.querySelector('.hero-next');
    doc.classList.remove('hero-lock');
    if (!reduce) {
      hero.querySelectorAll('.panorama-track').forEach((track) => {
        const repeatedPanel = track.firstElementChild.cloneNode(true);
        repeatedPanel.setAttribute('aria-hidden', 'true');
        track.append(repeatedPanel);
      });
      const birds = hero.querySelector('.skyline-birds');
      if (birds) {
        const followingBirds = birds.cloneNode(true);
        followingBirds.classList.add('skyline-birds-following');
        birds.after(followingBirds);
      }
      hero.classList.add('hero-panorama-moving');
    }
    const stageVars = (current) => {
      const smooth = (v, a, b) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
      const copyIn = smooth(current, 0.48, 0.69);
      const descriptionIn = smooth(current, 0.66, 0.83);
      const actionsIn = smooth(current, 0.83, 1);
      const depth = smooth(current, 0.02, 0.58);
      [['--intro', 0], ['--copy', copyIn], ['--copy-y', `${24 * (1 - copyIn)}px`], ['--description', descriptionIn],
        ['--actions', actionsIn], ['--actions-y', `${18 * (1 - actionsIn)}px`], ['--landscape-in', smooth(current, 0.06, 0.36)],
        ['--back-y', `${24 * (1 - depth)}px`], ['--mid-y', `${38 * (1 - depth)}px`], ['--front-y', `${15 * (1 - depth)}px`],
        ['--court-settle', `${5 * smooth(current, 0.5, 0.73)}px`]]
        .forEach(([name, value]) => stage.style.setProperty(name, value));
      hero.querySelectorAll('.mon').forEach((monument) => {
        const order = Number(monument.style.getPropertyValue('--order')) || 0;
        const rise = smooth(current, 0.12 + order * 0.028, 0.46 + order * 0.028);
        monument.style.setProperty('--rise', rise);
        monument.style.setProperty('--rise-y', `${92 * (1 - rise)}px`);
      });
    };
    // The monuments rise and the title appears once on load (about 3.4 s), then the hero
    // rests on its final state. Nothing waits for a scroll and nothing holds the page.
    const FROM = 0.1;
    const DURATION = 3400;
    if (reduce || !hero.classList.contains('hero-story')) {
      stageVars(1);
    } else {
      stageVars(FROM);
      const play = () => {
        const start = performance.now();
        const tick = (now) => {
          const p = Math.min(1, (now - start) / DURATION);
          stageVars(FROM + (1 - FROM) * p);
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      };
      // Start once the hero fonts are in (the font gate shows the hero then), at the latest after 2.5 s.
      const waitFonts = () => {
        if (!doc.classList.contains('fonts-pending')) return play();
        const mo = new MutationObserver(() => { if (!doc.classList.contains('fonts-pending')) { mo.disconnect(); play(); } });
        mo.observe(doc, { attributes: true, attributeFilter: ['class'] });
      };
      waitFonts();
    }
    if (next) {
      next.hidden = false;
      next.setAttribute('aria-label', 'Continue to event details');
      next.addEventListener('click', () => {
        document.querySelector('.regbar').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      });
    }
  }

  /* Countdown to the opening day (25 February 2027, India Standard Time) */
  const countdown = document.getElementById('countdown');
  if (countdown) {
    const start = new Date('2027-02-25T00:00:00+05:30');
    const days = Math.ceil((start - new Date()) / 86400000);
    if (days > 1) {
      countdown.textContent = `${days} days to go`;
      countdown.hidden = false;
    } else if (days === 1) {
      countdown.textContent = 'Starts tomorrow';
      countdown.hidden = false;
    }
  }

  /* Gallery arrows and keyboard */
  const gallery = document.querySelector('.gallery');
  if (gallery) {
    const step = (dir) => {
      const item = gallery.querySelector('figure');
      const w = item ? item.getBoundingClientRect().width + 20 : 400;
      gallery.scrollBy({ left: dir * w, behavior: reduce ? 'auto' : 'smooth' });
    };
    document.querySelectorAll('.gal-btns .round').forEach((b) => b.addEventListener('click', () => step(Number(b.dataset.dir))));
    gallery.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });
  }
})();
