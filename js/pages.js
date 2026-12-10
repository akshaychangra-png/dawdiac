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

  /* Media gallery: show more + lightbox */
  const grid = document.querySelector('.media-grid');
  if (grid) {
    const buttons = [...grid.querySelectorAll('button')];
    const more = document.querySelector('[data-more]');
    const step = Number(grid.dataset.step) || 24;
    const refreshMore = () => { if (more) more.hidden = !buttons.some((b) => b.hidden); };
    if (more) {
      more.addEventListener('click', () => {
        buttons.filter((b) => b.hidden).slice(0, step).forEach((b) => { b.hidden = false; });
        refreshMore();
      });
    }
    refreshMore();

    const box = document.querySelector('.lightbox');
    const pic = box.querySelector('img');
    const cap = box.querySelector('p');
    let at = 0;
    let opener = null;
    const show = (i) => {
      at = (i + buttons.length) % buttons.length;
      pic.src = buttons[at].dataset.full;
      pic.alt = buttons[at].querySelector('img').alt;
      cap.textContent = `${at + 1} / ${buttons.length}`;
    };
    const open = (i, from) => {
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
    buttons.forEach((b, i) => b.addEventListener('click', () => open(i, b)));
    box.querySelector('.lb-close').addEventListener('click', close);
    box.querySelector('.lb-prev').addEventListener('click', () => show(at - 1));
    box.querySelector('.lb-next').addEventListener('click', () => show(at + 1));
    box.addEventListener('click', (e) => { if (e.target === box) close(); });
    document.addEventListener('keydown', (e) => {
      if (box.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') show(at + 1);
      if (e.key === 'ArrowLeft') show(at - 1);
    });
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
