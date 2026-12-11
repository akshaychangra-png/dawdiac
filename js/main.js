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

  /* Temporary homepage design selector. */
  const hero = document.getElementById('hero');
  const heroOptions = hero?.querySelector('.hero-options');
  if (heroOptions) {
    const requestedVersion = new URLSearchParams(location.search).get('hero');
    const version = ['1', '2', '3', '4', '5'].includes(requestedVersion) ? requestedVersion : '2';
    hero.dataset.heroVersion = version;
    heroOptions.querySelector(`a[href="?hero=${version}"]`).setAttribute('aria-current', 'true');
    heroOptions.querySelector('.hero-option-label').textContent = `V${version}`;
    heroOptions.querySelector('summary').setAttribute('aria-label', `Choose hero version, Version ${version} selected`);
    heroOptions.hidden = false;

    if (version === '1') {
      hero.querySelector('.hero-copy').before(document.getElementById('hero-editorial-backdrop').content.cloneNode(true));
      hero.querySelector('.photo-hero-visual').replaceWith(document.getElementById('hero-editorial-highlights').content.cloneNode(true));
    } else if (version === '3') {
      hero.classList.remove('photo-hero');
      if (!reduce && !matchMedia('(max-height: 520px) and (orientation: landscape)').matches) {
        hero.classList.add('hero-story');
      }
      hero.querySelector('.photo-hero-visual').replaceWith(document.getElementById('hero-live-visual').content.cloneNode(true));
      playLiveHero(hero);
    } else if (version === '4') {
      hero.querySelector('.photo-hero-visual').replaceWith(document.getElementById('hero-collage').content.cloneNode(true));
      enablePhotoGlobe(hero.querySelector('.hero-collage-scene'));
    } else if (version === '5') {
      hero.querySelector('.photo-hero-visual').replaceWith(document.getElementById('hero-photo-lanes').content.cloneNode(true));
      hero.querySelectorAll('.hero-photo-lane-track').forEach((track) => {
        const repeat = track.firstElementChild.cloneNode(true);
        repeat.setAttribute('aria-hidden', 'true');
        track.append(repeat);
      });
    } else {
      const photoTrack = hero.querySelector('.photo-hero-track');
      const repeat = photoTrack.firstElementChild.cloneNode(true);
      repeat.setAttribute('aria-hidden', 'true');
      photoTrack.append(repeat);
      photoTrack.classList.add('is-looping');
    }
  }

  function enablePhotoGlobe(globe) {
    const featured = globe.querySelector('.hero-globe-feature');
    const cards = [...globe.querySelectorAll('.hero-collage-stack img')];
    const equator = cards.slice(0, 12);
    cards.forEach((card) => {
      card.addEventListener('error', () => {
        const retryUrl = new URL(card.src);
        retryUrl.searchParams.set('retry', '1');
        card.src = retryUrl.href;
      }, { once: true });
    });
    const anglePerPhoto = 360 / equator.length;
    let featuredIndex = 0;
    let featuredAnimation;
    let pitch = 0;
    let yaw = 0;
    let drag = null;
    const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
    const motionEnabled = () => !motionPreference.matches && !doc.classList.contains('a11y-still');
    let spinFrame;
    let previousTime;
    let coastVelocity = 0;
    const rotate = (horizontal, vertical) => {
      yaw = (yaw + horizontal) % 360;
      pitch = Math.max(-32, Math.min(32, pitch + vertical));
      globe.style.setProperty('--globe-yaw', `${yaw}deg`);
      globe.style.setProperty('--globe-pitch', `${pitch}deg`);
      const index = (Math.round(-yaw / anglePerPhoto) + equator.length) % equator.length;
      if (index !== featuredIndex) {
        featuredIndex = index;
        featured.src = equator[index].src;
        featured.alt = equator[index].alt;
        featuredAnimation?.cancel();
        if (motionEnabled()) {
          featuredAnimation = featured.animate([
            { transform: 'translate(-50%, -50%) scale(0.91)', opacity: 0.72 },
            { transform: 'translate(-50%, -50%) scale(1.035)', opacity: 1, offset: 0.68 },
            { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }
          ], { duration: 340, easing: 'cubic-bezier(.2,.65,.3,1)' });
        }
      }
    };

    const spin = (now) => {
      const elapsed = previousTime === undefined ? 0 : Math.min(32, now - previousTime);
      previousTime = now;
      if (motionEnabled() && !drag && !globe.matches(':focus-visible')) {
        rotate((0.0035 + coastVelocity) * elapsed, 0);
        coastVelocity *= Math.exp(-elapsed / 165);
      }
      spinFrame = requestAnimationFrame(spin);
    };

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(spinFrame);
        previousTime = undefined;
        if (entry.isIntersecting) spinFrame = requestAnimationFrame(spin);
      }).observe(globe);
    } else {
      spinFrame = requestAnimationFrame(spin);
    }

    globe.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || drag) return;
      coastVelocity = 0;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp, velocity: 0 };
      globe.setPointerCapture(event.pointerId);
      globe.classList.add('is-dragging');
    });
    globe.addEventListener('pointermove', (event) => {
      if (drag?.id !== event.pointerId) return;
      const sensitivity = 180 / globe.clientWidth;
      const horizontal = (event.clientX - drag.x) * sensitivity;
      drag.velocity = horizontal / Math.max(10, event.timeStamp - drag.time);
      drag.time = event.timeStamp;
      rotate(horizontal, (drag.y - event.clientY) * sensitivity);
      drag.x = event.clientX;
      drag.y = event.clientY;
    });
    globe.addEventListener('lostpointercapture', (event) => {
      if (drag?.id !== event.pointerId) return;
      if (motionEnabled() && event.timeStamp - drag.time < 85) {
        coastVelocity = Math.max(-0.35, Math.min(0.35, drag.velocity));
      }
      drag = null;
      globe.classList.remove('is-dragging');
    });

    const directions = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] };
    globe.addEventListener('keydown', (event) => {
      const direction = directions[event.key];
      if (!direction) return;
      event.preventDefault();
      rotate(...direction);
    });
  }

  function playLiveHero(hero) {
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
