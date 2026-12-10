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

  /* One downward scroll starts the timed hero sequence. */
  const hero = document.getElementById('hero');
  if (hero && !reduce) {
    const stage = hero.querySelector('.hero-stage');
    const intro = hero.querySelector('.hero-intro');
    const copy = hero.querySelector('.hero-copy');
    const actions = copy.querySelector('.hero-cta');
    const description = copy.querySelector('.hero-sub');
    const next = hero.querySelector('.hero-next');
    hero.querySelectorAll('.panorama-track').forEach((track) => {
      const repeatedPanel = track.firstElementChild.cloneNode(true);
      repeatedPanel.setAttribute('aria-hidden', 'true');
      track.append(repeatedPanel);
    });
    const monuments = [...hero.querySelectorAll('.mon')];
    const birds = hero.querySelector('.skyline-birds');
    const followingBirds = birds.cloneNode(true);
    followingBirds.classList.add('skyline-birds-following');
    birds.after(followingBirds);
    const shortLandscape = window.matchMedia('(max-height: 520px) and (orientation: landscape)');
    const clamp = (value) => Math.max(0, Math.min(1, value));
    const smooth = (value, start, end) => {
      const t = clamp((value - start) / (end - start));
      return t * t * (3 - 2 * t);
    };
    const travel = () => hero.offsetHeight - stage.offsetHeight;
    const set = (element, name, value) => element.style.setProperty(name, value);
    const duration = 4400;
    let frame = 0;
    let startedAt;
    let complete = false;
    let followAnchor = Boolean(location.hash && !['#hero', '#top'].includes(location.hash));
    let previousY = window.scrollY;
    let touchStartY;

    function paint(now) {
      const current = startedAt === undefined ? 0 : clamp((now - startedAt) / duration);
      complete = current === 1;

      const introOut = smooth(current, 0, 0.17);
      const settle = smooth(current, 0.50, 0.73);
      const copyIn = smooth(current, 0.48, 0.69);
      const descriptionIn = smooth(current, 0.66, 0.83);
      const actionsIn = smooth(current, 0.83, 1);
      set(stage, '--intro', 1 - introOut);
      set(stage, '--intro-y', `${-35 * introOut}px`);
      set(stage, '--copy', copyIn);
      set(stage, '--copy-y', `${24 * (1 - copyIn)}px`);
      intro.style.visibility = introOut === 1 ? 'hidden' : '';
      copy.style.visibility = copyIn < 0.02 ? 'hidden' : '';
      set(stage, '--description', descriptionIn);
      set(stage, '--actions', actionsIn);
      set(stage, '--actions-y', `${18 * (1 - actionsIn)}px`);
      description.style.visibility = descriptionIn < 0.02 ? 'hidden' : '';
      actions.style.visibility = actionsIn < 0.02 ? 'hidden' : '';
      actions.toggleAttribute('inert', !complete);
      set(stage, '--landscape-in', smooth(current, 0.06, 0.36));

      const depth = smooth(current, 0.02, 0.58);
      set(stage, '--back-y', `${24 * (1 - depth)}px`);
      set(stage, '--mid-y', `${38 * (1 - depth)}px`);
      set(stage, '--front-y', `${15 * (1 - depth)}px`);
      set(stage, '--court-settle', `${5 * settle}px`);

      monuments.forEach((monument) => {
        const order = Number(monument.style.getPropertyValue('--order'));
        const reveal = smooth(current, 0.12 + order * 0.028, 0.46 + order * 0.028);
        set(monument, '--rise', reveal);
        set(monument, '--rise-y', `${92 * (1 - reveal)}px`);
      });

      lock();
      next.hidden = startedAt !== undefined && !complete;
      next.setAttribute('aria-label', complete ? 'Continue to event details' : 'Reveal the Delhi skyline');
      frame = startedAt !== undefined && !complete ? requestAnimationFrame(paint) : 0;
    }

    const queue = () => {
      if (!frame && !shortLandscape.matches) frame = requestAnimationFrame(paint);
    };
    const configure = () => {
      hero.classList.toggle('hero-story', !shortLandscape.matches);
      if (shortLandscape.matches) {
        cancelAnimationFrame(frame);
        frame = 0;
        intro.style.visibility = '';
        copy.style.visibility = '';
        description.style.visibility = '';
        actions.style.visibility = '';
        actions.removeAttribute('inert');
        next.hidden = true;
      } else {
        queue();
      }
    };
    const startSequence = () => {
      if (startedAt === undefined) {
        startedAt = performance.now();
        hero.classList.add('hero-panorama-moving');
      }
      queue();
    };
    // On phones the stage is not sticky (it scrolls with the page), so the reveal
    // starts on the first scroll but never holds or snaps the page back.
    const pinned = () => getComputedStyle(stage).position === 'sticky' && travel() > 8;
    // Phones: block page panning from load until the intro has played.
    function lock() {
      doc.classList.toggle('hero-lock', !complete && !followAnchor && !shortLandscape.matches && !pinned() && window.scrollY <= 10);
    }
    const holdForReveal = () => {
      if (complete || shortLandscape.matches) return false;
      if (!pinned()) {
        // Phones: hold the page at the top until the intro has played.
        if (followAnchor || window.scrollY > 10) return false;
        startSequence();
        return true;
      }
      const bounds = hero.getBoundingClientRect();
      if (bounds.top > 8 || bounds.bottom < stage.offsetHeight - 8) return false;
      followAnchor = false;
      startSequence();
      return true;
    };
    // Cancel downward input before the browser can move past the sticky stage.
    // The scroll listener below still handles scrollbar and programmatic movement.
    window.addEventListener('wheel', (event) => {
      if (!event.ctrlKey && event.deltaY > 0 && Math.abs(event.deltaY) >= Math.abs(event.deltaX) && holdForReveal()) {
        event.preventDefault();
      }
    }, { capture: true, passive: false });
    window.addEventListener('touchstart', (event) => {
      touchStartY = event.touches.length === 1 ? event.touches[0].clientY : undefined;
    }, { passive: true });
    window.addEventListener('touchmove', (event) => {
      if (touchStartY === undefined || event.touches.length !== 1 || event.target.closest('.a11y-ui, .nav')) return;
      const dy = touchStartY - event.touches[0].clientY;
      if (!pinned()) {
        // Cancel from the very first move so the browser never starts a scroll it has to undo.
        if (!complete && !shortLandscape.matches && !followAnchor && window.scrollY <= 10) {
          if (event.cancelable) event.preventDefault();
          if (dy > 6) holdForReveal();
        }
        return;
      }
      if (dy > 12 && holdForReveal()) event.preventDefault();
    }, { capture: true, passive: false });
    window.addEventListener('keydown', (event) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      if (event.target.closest('input, textarea, select, button, a, [contenteditable], [role="button"]')) return;
      if (['ArrowDown', 'PageDown', 'End', ' '].includes(event.key) && holdForReveal()) event.preventDefault();
    });

    const onHeroScroll = () => {
      const y = window.scrollY;
      const downward = y > previousY;
      previousY = y;
      const bounds = hero.getBoundingClientRect();
      if (bounds.top >= 0) followAnchor = false;
      if (shortLandscape.matches || followAnchor || complete || !downward || bounds.top >= 0) return;

      const start = y + bounds.top;
      startSequence();
      if (!pinned()) return;

      // Keep the sticky stage on screen while the reveal runs.
      const limit = start + travel() * 0.99;
      if (y > limit) window.scrollTo({ top: limit, behavior: 'instant' });
    };
    next.addEventListener('click', () => {
      if (complete) {
        document.querySelector('.regbar').scrollIntoView({ behavior: 'smooth' });
      } else {
        const top = window.scrollY + hero.getBoundingClientRect().top;
        startSequence();
        window.scrollTo({ top: top + travel() * 0.45, behavior: 'smooth' });
      }
    });
    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href^="#"]');
      if (link) { followAnchor = true; doc.classList.remove('hero-lock'); }
    });
    window.addEventListener('scroll', onHeroScroll, { passive: true });
    window.addEventListener('resize', queue);
    shortLandscape.addEventListener('change', configure);
    configure();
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
