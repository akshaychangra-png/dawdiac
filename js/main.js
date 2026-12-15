/* Delhi Arbitration Weekend 2027 — site behaviour */
(() => {
  const doc = document.documentElement;
  doc.classList.add('js');

  /* Design review changes (formerly the Version 6 preview), now the only design. */
  const isV6 = doc.classList.contains('v6');
  if (isV6) {
    // Previous editions as a timeline: pick a year, the photos above change.
    const tl = document.querySelector('[data-v6-timeline]');
    if (tl) {
      const links = { 2023: ['https://dhcdiac.nic.in/daw/', 'DAW 2023'], 2024: ['https://daw.ind.in/2024/', 'DAW 2024'], 2025: ['https://daw.ind.in/', 'DAW 2025'] };
      const tabs = [...tl.querySelectorAll('.tl-year')];
      const link = tl.querySelector('[data-tl-link]');
      const pick = (tab, focus) => {
        tabs.forEach((t) => {
          const on = t === tab;
          t.setAttribute('aria-selected', on);
          t.tabIndex = on ? 0 : -1;
          document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
        });
        const y = tab.querySelector('b').textContent;
        link.href = links[y][0];
        link.firstChild.textContent = `Visit the ${links[y][1]} website`;
        if (focus) tab.focus();
      };
      tabs.forEach((t, i) => {
        t.addEventListener('click', () => pick(t));
        t.addEventListener('keydown', (e) => {
          const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
          if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); }
        });
      });
      pick(tabs.find((t) => t.getAttribute('aria-selected') === 'true'));
    }
    // Previous editions: each year's photos drift slowly in a loop.
    document.querySelectorAll('.tl-set').forEach((set) => {
      const imgs = [...set.querySelectorAll(':scope > img')];
      if (imgs.length < 2) return;
      const track = document.createElement('div');
      track.className = 'tl-track';
      imgs.forEach((img) => track.appendChild(img));
      imgs.forEach((img) => { const c = img.cloneNode(); c.alt = ''; c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });
      track.style.setProperty('--n', imgs.length);
      set.classList.add('tl-marquee');
      set.appendChild(track);
    });
  }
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

  /* Homepage hero: the live flight across Delhi. */
  const flight = document.querySelector('#hero .hero-flight');
  if (flight) startHeroFlight(flight);

  /* Version 6: a live, layered flight across Delhi built from the site's own drawings. */
  function startHeroFlight(scene) {
    const clouds = scene.querySelector('.fl-clouds');
    if (clouds) scene.parentElement.prepend(clouds);
    const toggle = scene.querySelector('.hero-video-toggle');
    const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || doc.classList.contains('a11y-still');
    let paused = still();
    let offscreen = false;
    const sync = () => {
      scene.classList.toggle('is-paused', paused || offscreen);
      toggle.classList.toggle('is-paused', paused);
      toggle.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
    };
    toggle.addEventListener('click', () => { paused = !paused; sync(); });
    // Stop Animations in the accessibility menu pauses it too.
    new MutationObserver(() => { if (still() && !paused) { paused = true; sync(); } }).observe(doc, { attributes: true, attributeFilter: ['class'] });
    const syncClouds = () => clouds?.classList.toggle('is-paused', scene.classList.contains('is-paused'));
    new MutationObserver(syncClouds).observe(scene, { attributes: true, attributeFilter: ['class'] });
    // Rest while the hero is off screen.
    new IntersectionObserver(([e]) => { offscreen = !e.isIntersecting; sync(); }).observe(scene);
    sync();
    if (!paused) playFlightIntro(scene);
  }

  /* First load: the scene rises into place the way the earlier version 3 hero did
     (same 3.4 s timeline, smoothstep easing, layer depths and staggered monument rise),
     then the flight starts moving from exactly where it rests, so there is no jump. */
  function playFlightIntro(scene) {
    const smooth = (v, a, b) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    const layers = [['.fl-far', 24], ['.fl-main', 38], ['.fl-front', 15]]
      .map(([sel, y]) => [scene.querySelector(sel), y]).filter(([el]) => el);
    const items = [];
    scene.querySelectorAll('.fl-main .fl-panel').forEach((panel) => {
      [...panel.querySelectorAll('.fl-item')]
        .sort((a, b) => parseFloat(a.style.left) - parseFloat(b.style.left))
        .forEach((item, order) => items.push([item, order]));
    });
    const FROM = 0.1;
    const DURATION = 3400;
    const frame = (current) => {
      const depth = smooth(current, 0.02, 0.58);
      const landscape = smooth(current, 0.06, 0.36);
      layers.forEach(([el, y]) => {
        el.style.translate = `0 ${(y * (1 - depth)).toFixed(2)}px`;
        el.style.opacity = landscape.toFixed(3);
      });
      items.forEach(([item, order]) => {
        const rise = smooth(current, 0.12 + order * 0.028, 0.46 + order * 0.028);
        item.style.translate = `0 ${(92 * (1 - rise)).toFixed(2)}px`;
        item.style.opacity = rise.toFixed(3);
      });
    };
    const finish = () => {
      layers.forEach(([el]) => { el.style.translate = ''; el.style.opacity = ''; });
      items.forEach(([item]) => { item.style.translate = ''; item.style.opacity = ''; });
      scene.classList.remove('fl-intro');
    };
    scene.classList.add('fl-intro');
    frame(FROM);
    let start = 0;
    const tick = (now) => {
      // Start the clock on the first visible frame (a prerendered page waits until it is shown).
      if (!start) start = now;
      const p = Math.min(1, (now - start) / DURATION);
      if (doc.classList.contains('a11y-still')) return finish();
      frame(FROM + (1 - FROM) * p);
      if (p < 1) requestAnimationFrame(tick); else finish();
    };
    requestAnimationFrame(tick);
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

/* Watch the sessions: hover to flick through a year's sessions, click to play the first one here. */
(() => {
  const frames = document.querySelectorAll('.wv-frame[data-yt]');
  if (!frames.length) return;
  const still = () => document.documentElement.classList.contains('a11y-still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  frames.forEach((b) => {
    const img = b.querySelector('img');
    const ids = (b.dataset.reel || '').split(',').filter(Boolean);
    let i = 0, timer = 0;
    // Warm the preview frames so the flick-through doesn't flash blank.
    const warm = () => ids.slice(1).forEach((id) => { new Image().src = `https://i.ytimg.com/vi/${id}/mqdefault.jpg`; });
    const start = () => {
      if (timer || still() || ids.length < 2) return;
      warm();
      b.classList.add('is-previewing');
      timer = setInterval(() => {
        i = (i + 1) % ids.length;
        img.src = `https://i.ytimg.com/vi/${ids[i]}/${i ? 'mqdefault' : 'hqdefault'}.jpg`;
      }, 1100);
    };
    const stop = () => {
      clearInterval(timer); timer = 0; i = 0;
      b.classList.remove('is-previewing');
      img.src = `https://i.ytimg.com/vi/${ids[0] || b.dataset.yt}/hqdefault.jpg`;
    };
    b.addEventListener('pointerenter', start);
    b.addEventListener('pointerleave', stop);
    b.addEventListener('focus', start);
    b.addEventListener('blur', stop);
    b.addEventListener('click', () => {
      stop();
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`;
      f.title = b.getAttribute('aria-label') || 'Video';
      f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      f.allowFullscreen = true;
      f.className = 'wv-player';
      b.replaceWith(f);
    });
  });
})();

/* Patron cards: tap to show or hide the quote on touch screens */
document.addEventListener('click', function (e) {
  if (e.target.closest && e.target.closest('.pt-has-quote')) return;
  document.querySelectorAll('.pt-has-quote.is-open').forEach(function (c) { c.classList.remove('is-open'); });
});
document.querySelectorAll('.pt-has-quote').forEach(function (card) {
  card.addEventListener('click', function () {
    if (!matchMedia('(hover: none)').matches) return;
    var open = !card.classList.contains('is-open');
    document.querySelectorAll('.pt-has-quote.is-open').forEach(function (c) { c.classList.remove('is-open'); });
    card.classList.toggle('is-open', open);
    if (document.activeElement === card) card.blur();
  });
  card.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); card.classList.toggle('is-open'); } });
});

