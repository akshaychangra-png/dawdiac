/* Delhi Arbitration Weekend 2027: inner pages and new homepage sections */
(() => {
  /* Day tabs (Calendar page and homepage "At a Glance") */
  document.querySelectorAll('[role="tablist"]').forEach((list) => {
    const tabs = [...list.querySelectorAll('[role="tab"]')];
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) {
          panel.hidden = !on;
          panel.classList.toggle('show', on);
        }
      });
      if (focus) tab.focus();
      tab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    };
    tabs.forEach((t, i) => {
      t.tabIndex = t.getAttribute('aria-selected') === 'true' ? 0 : -1;
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); select(tabs[(i + 1) % tabs.length], true); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); select(tabs[(i - 1 + tabs.length) % tabs.length], true); }
      });
    });
  });

  /* Media gallery: show more + lightbox (one grid per edition year; the lightbox stays within that year).
     On the Gallery page also: edition cards update the photo count, and Grid / Masonry / Slideshow views. */
  const grids = [...document.querySelectorAll('.media-grid')];
  const box = document.querySelector('.lightbox');
  const band = document.querySelector('.gal-band');
  const view = () => (band ? band.dataset.view : 'grid');
  if (grids.length && box) {
    const pic = box.querySelector('img');
    const cap = box.querySelector('p');
    let set = [];
    let at = 0;
    let opener = null;
    const show = (i) => {
      at = (i + set.length) % set.length;
      pic.src = set[at].dataset.full;
      pic.alt = set[at].querySelector('img').alt;
      cap.textContent = `${at + 1} / ${set.length}`;
    };
    const open = (buttons, i, from) => {
      set = buttons;
      opener = from;
      show(i);
      box.hidden = false;
      requestAnimationFrame(() => box.classList.add('open'));
      document.body.style.overflow = 'hidden';
      box.querySelector('.lb-close').focus();
    };
    const close = () => {
      box.classList.remove('open');
      document.body.style.overflow = '';
      setTimeout(() => { box.hidden = true; }, 250);
      if (opener) opener.focus();
    };
    grids.forEach((grid) => {
      const buttons = [...grid.querySelectorAll('button')];
      const scope = grid.closest('.gal-panel') || document;
      const more = scope.querySelector('[data-more]');
      const step = Number(grid.dataset.step) || 24;
      const refreshMore = () => { if (more) more.hidden = !buttons.some((b) => b.hidden); };
      if (more) {
        more.addEventListener('click', () => {
          buttons.filter((b) => b.hidden).slice(0, step).forEach((b) => { b.hidden = false; });
          refreshMore();
        });
      }
      refreshMore();

      /* Slideshow: a large photo above the thumbnails of the same year */
      const stage = scope.querySelector && scope.querySelector('.gal-show');
      let cur = 0;
      const stageImg = stage && stage.querySelector('.gs-open img');
      const stageCap = stage && stage.querySelector('.gs-cap');
      const setStage = (i, scroll) => {
        if (!stage) return;
        cur = (i + buttons.length) % buttons.length;
        const b = buttons[cur];
        stageImg.src = b.dataset.full;
        stageImg.alt = b.querySelector('img').alt;
        stageImg.style.animation = 'none'; void stageImg.offsetWidth; stageImg.style.animation = '';
        stageCap.textContent = `${cur + 1} / ${buttons.length}`;
        buttons.forEach((x) => x.classList.toggle('is-current', x === b));
        if (scroll) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      };
      if (stage) {
        stage.querySelector('.gs-prev').addEventListener('click', () => setStage(cur - 1, true));
        stage.querySelector('.gs-next').addEventListener('click', () => setStage(cur + 1, true));
        stage.querySelector('.gs-open').addEventListener('click', (e) => open(buttons, cur, e.currentTarget));
        stage.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowRight') { e.preventDefault(); setStage(cur + 1, true); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); setStage(cur - 1, true); }
        });
        grid.stageInit = () => { if (!stageImg.getAttribute('src')) setStage(0); };
      }
      buttons.forEach((b, i) => b.addEventListener('click', () => {
        if (stage && view() === 'slideshow') setStage(i, true);
        else open(buttons, i, b);
      }));
    });
    box.querySelector('.lb-close').addEventListener('click', close);
    box.querySelector('.lb-prev').addEventListener('click', () => show(at - 1));
    box.querySelector('.lb-next').addEventListener('click', () => show(at + 1));
    box.addEventListener('click', (e) => { if (e.target === box) close(); });
    document.addEventListener('keydown', (e) => {
      if (box.hidden) return;
      if (e.key === 'Escape') close();
      /* Keep Tab and Shift+Tab inside the viewer while it is open */
      if (e.key === 'Tab') {
        const f = [...box.querySelectorAll('button:not([disabled])')].filter((b) => b.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (!box.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
      if (e.key === 'ArrowRight') show(at + 1);
      if (e.key === 'ArrowLeft') show(at - 1);
    });
  }

  if (band) {
    const initStages = () => { if (view() === 'slideshow') grids.forEach((g) => g.stageInit && g.stageInit()); };
    band.querySelectorAll('.gal-views [data-view]').forEach((btn, i, all) => {
      btn.addEventListener('click', () => {
        band.dataset.view = btn.dataset.view;
        all.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        initStages();
      });
    });
    /* Edition cards: keep the count, the edition line and the caps line in step with the selected year */
    const cards = [...band.querySelectorAll('.gal-ed')];
    const count = band.querySelector('[data-gal-count]');
    const ed = band.querySelector('[data-gal-ed]');
    const meta = band.querySelector('[data-gal-meta]');
    const title = (t) => t.replace(/\b\w/g, (c) => c.toUpperCase());
    const sync = () => {
      const c = cards.find((x) => x.getAttribute('aria-selected') === 'true') || cards[0];
      const { year, count: n, ed: e } = c.dataset;
      count.textContent = `${n} Photographs`;
      ed.textContent = `DAW ${year} · ${title(e)}`;
      meta.textContent = `DAW ${year} · ${e} · ${n} photographs`;
      initStages();
    };
    const mo = new MutationObserver(sync);
    cards.forEach((c) => mo.observe(c, { attributes: true, attributeFilter: ['aria-selected'] }));
    sync();
  }

  /* Video library: load the YouTube player only when asked */
  document.querySelectorAll('[data-yt]').forEach((b) => {
    b.addEventListener('click', () => {
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`;
      f.title = b.getAttribute('aria-label') || 'Video';
      f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      f.allowFullscreen = true;
      b.replaceWith(f);
    });
  });

  /* Sticky jump links: highlight the section in view */
  const jump = document.querySelector('.jump');
  if (jump && 'IntersectionObserver' in window) {
    const links = [...jump.querySelectorAll('a')];
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((a) => {
          const on = a.getAttribute('href') === `#${en.target.id}`;
          a.classList.toggle('on', on);
          if (on) a.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
        });
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    links.forEach((a) => { const s = document.querySelector(a.getAttribute('href')); if (s) io.observe(s); });
  }
})();

/* DIAC photo carousel: swipe or scroll, arrows, dots, keyboard, gentle autoplay. */
(() => {
  document.querySelectorAll('.diac-carousel').forEach((root) => {
    const track = root.querySelector('.dc-track');
    const slides = [...track.querySelectorAll('.dc-slide')];
    const dots = [...root.querySelectorAll('.dc-dot')];
    const count = root.querySelector('.dc-count');
    const play = root.querySelector('.dc-play');
    const total = slides.length;
    const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('a11y-still');
    let index = 0;
    let timer = 0;
    let paused = false; // paused by the visitor
    let hold = false;   // paused by hover, focus or touch
    let visible = false;

    const go = (i, smooth = true) => {
      index = (i + total) % total;
      track.scrollTo({ left: slides[index].offsetLeft, behavior: smooth && !still() ? 'smooth' : 'auto' });
    };
    const sync = () => {
      const i = Math.round(track.scrollLeft / track.clientWidth);
      if (i < 0 || i >= total) return;
      index = i;
      count.textContent = `${i + 1} / ${total}`;
      dots.forEach((d, n) => (n === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
    };
    let raf = 0;
    track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(sync); }, { passive: true });

    root.querySelector('.dc-prev').addEventListener('click', () => go(index - 1));
    root.querySelector('.dc-next').addEventListener('click', () => go(index + 1));
    dots.forEach((d, n) => d.addEventListener('click', () => go(n)));
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
      else if (e.key === 'Home') { e.preventDefault(); go(0); }
      else if (e.key === 'End') { e.preventDefault(); go(total - 1); }
    });

    const schedule = () => {
      clearInterval(timer); timer = 0;
      if (!paused && !hold && visible && !still() && !document.hidden) timer = setInterval(() => go(index + 1), 5000);
    };
    if (!still()) {
      play.hidden = false;
      play.addEventListener('click', () => {
        paused = !paused;
        play.classList.toggle('is-paused', paused);
        play.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow');
        schedule();
      });
      root.addEventListener('mouseenter', () => { hold = true; schedule(); });
      root.addEventListener('mouseleave', () => { hold = false; schedule(); });
      root.addEventListener('focusin', () => { hold = true; schedule(); });
      root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget)) { hold = false; schedule(); } });
      track.addEventListener('touchstart', () => { paused = true; play.classList.add('is-paused'); play.setAttribute('aria-label', 'Play slideshow'); schedule(); }, { passive: true });
      document.addEventListener('visibilitychange', schedule);
      new IntersectionObserver(([en]) => { visible = en.isIntersecting; schedule(); }, { threshold: 0.4 }).observe(root);
    }
    window.addEventListener('resize', () => go(index, false));
  });
})();

/* Maps: hide the drawn marker once the visitor starts moving the map, since it marks the starting centre. */
(() => {
  const maps = [...document.querySelectorAll('[data-map]')];
  if (!maps.length) return;
  window.addEventListener('blur', () => {
    setTimeout(() => {
      const active = document.activeElement;
      maps.forEach((m) => { if (active && m.contains(active) && active.tagName === 'IFRAME') m.classList.add('is-active'); });
    });
  });
})();

/* Register page: after the hero has played, glide gently down to the form. */
(() => {
  // Register glides to its form; every other page glides to the first section under its hero.
  const hero = document.querySelector('main > .page-hero');
  let form = document.getElementById('reg-form');
  if (!form && hero) {
    form = [...hero.parentElement.children].find((el) => el !== hero && el.offsetHeight > 0 && getComputedStyle(el).display !== 'none') || null;
  }
  if (!form || location.hash) return;
  const doc = document.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || doc.classList.contains('a11y-still')) return;
  let cancelled = false;
  const cancel = () => { cancelled = true; };
  const opts = { passive: true, once: true };
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((t) => window.addEventListener(t, cancel, opts));
  const startY = window.scrollY;
  setTimeout(() => {
    if (cancelled || Math.abs(window.scrollY - startY) > 4 || form.hidden) return;
    const header = parseFloat(getComputedStyle(doc).getPropertyValue('--header-h')) || 84;
    const target = Math.max(0, form.getBoundingClientRect().top + window.scrollY - header - 32);
    const from = window.scrollY;
    const distance = target - from;
    if (distance < 40) return;
    const duration = Math.min(1300, 700 + distance * 0.35);
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const prev = doc.style.scrollBehavior;
    doc.style.scrollBehavior = 'auto';
    const t0 = performance.now();
    const step = (now) => {
      if (cancelled) { doc.style.scrollBehavior = prev; return; }
      const t = Math.min(1, (now - t0) / duration);
      window.scrollTo(0, from + distance * ease(t));
      if (t < 1) requestAnimationFrame(step);
      else doc.style.scrollBehavior = prev;
    };
    requestAnimationFrame(step);
  }, 900);
})();

/* Footer sky: start from the background colour of whatever sits just above it, so there is no visible band. */
(() => {
  const foot = document.querySelector('.foot-home');
  if (!foot) return;
  const clear = (c) => !c || c === 'transparent' || /rgba\(.*,\s*0\)$/.test(c);
  // The page wrapper, then its last top-level section: whichever paints a background last wins.
  const above = foot.previousElementSibling;
  let colour = '';
  let last = above && above.lastElementChild;
  while (last && (/fixed|absolute/.test(getComputedStyle(last).position) || getComputedStyle(last).display === 'none')) last = last.previousElementSibling;
  [above, last].forEach((el) => {
    if (!el) return;
    const bg = getComputedStyle(el).backgroundColor;
    if (!clear(bg)) colour = bg;
  });
  foot.style.setProperty('--foot-top', colour || getComputedStyle(document.body).backgroundColor || '#fff');
})();
