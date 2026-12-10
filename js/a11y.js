/* Delhi Arbitration Weekend — accessibility preferences.
   Loaded in <head> without defer so saved display classes apply before the page paints. */
(() => {
  const KEY = 'daw-a11y';
  const doc = document.documentElement;
  const DEFAULTS = {
    font: 100, line: 100, letter: 100, scale: 100,
    contrast: false, readable: false, align: '', hideImages: false,
    links: false, titles: false, magnifier: false, mask: false, still: false, big: false,
  };
  const RANGES = {
    font: { min: 80, max: 150, step: 10 },
    line: { min: 100, max: 200, step: 25 },
    letter: { min: 100, max: 200, step: 25 },
    scale: { min: 80, max: 130, step: 10 },
  };
  const TOGGLES = ['contrast', 'readable', 'hideImages', 'links', 'titles', 'magnifier', 'mask', 'still'];
  const CLASS = {
    contrast: 'a11y-contrast', readable: 'a11y-readable', hideImages: 'a11y-hide-images',
    links: 'a11y-links', titles: 'a11y-titles', still: 'a11y-still', magnifier: 'a11y-magnifier',
  };

  let state = { ...DEFAULTS };
  try { Object.assign(state, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* ignore */ }
  const save = () => {
    try {
      const diff = {};
      Object.keys(DEFAULTS).forEach((k) => { if (state[k] !== DEFAULTS[k]) diff[k] = state[k]; });
      if (Object.keys(diff).length) localStorage.setItem(KEY, JSON.stringify(diff));
      else localStorage.removeItem(KEY);
    } catch (e) { /* ignore */ }
  };

  /* Classes on <html> (safe to set before <body> exists). */
  const applyClasses = () => {
    Object.entries(CLASS).forEach(([k, c]) => doc.classList.toggle(c, !!state[k]));
    ['left', 'center', 'right'].forEach((a) => doc.classList.toggle('a11y-align-' + a, state.align === a));
    /* On narrow screens cap the zoom so content keeps at least ~340px of layout width. */
    const z = Math.max(0.5, Math.min(state.scale / 100, state.scale > 100 ? Math.max(1, window.innerWidth / 340) : 1));
    doc.style.setProperty('--a11y-zoom', String(Math.round(z * 100) / 100));
    doc.classList.toggle('a11y-zoomed', state.scale !== 100);
    doc.classList.toggle('a11y-large', state.font >= 120 || state.scale >= 120 || state.letter >= 150);
  };
  applyClasses();

  /* ---------- Text sizing, line height and letter spacing ---------- */
  const touched = new Map(); // element -> original inline values
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'svg', 'SVG', 'IFRAME']);
  const inUi = (el) => !!el.closest('.a11y-ui');
  const textTargets = () => {
    const set = new Set();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
    });
    while (walker.nextNode()) {
      const el = walker.currentNode.parentElement;
      if (!el || SKIP.has(el.tagName) || el.closest('svg') || inUi(el)) continue;
      set.add(el);
    }
    document.body.querySelectorAll('input, button, select, textarea').forEach((el) => { if (!inUi(el)) set.add(el); });
    return [...set];
  };
  const resetText = () => {
    touched.forEach((orig, el) => {
      el.style.fontSize = orig.fs;
      el.style.lineHeight = orig.lh;
      el.style.letterSpacing = orig.ls;
    });
    touched.clear();
  };
  const applyText = () => {
    if (!document.body) return;
    resetText();
    const f = state.font / 100;
    const l = state.line / 100;
    const extraEm = ((state.letter - 100) / 100) * 0.12;
    if (f === 1 && l === 1 && extraEm === 0) return;
    const els = textTargets();
    const reads = els.map((el) => {
      const cs = getComputedStyle(el);
      const fs = parseFloat(cs.fontSize) || 16;
      const lh = cs.lineHeight === 'normal' ? fs * 1.2 : parseFloat(cs.lineHeight) || fs * 1.2;
      const ls = cs.letterSpacing === 'normal' ? 0 : parseFloat(cs.letterSpacing) || 0;
      return { fs, lh, ls };
    });
    els.forEach((el, i) => {
      const r = reads[i];
      /* The fixed header keeps one line of navigation: it grows a little, never wraps. */
      const head = !!el.closest('.site-header');
      const ff = head ? Math.min(f, 1.15) : f;
      const ll = head ? 1 : l;
      const ex = head ? 0 : extraEm;
      touched.set(el, { fs: el.style.fontSize, lh: el.style.lineHeight, ls: el.style.letterSpacing });
      const nfs = r.fs * ff;
      el.style.fontSize = nfs.toFixed(2) + 'px';
      el.style.lineHeight = (r.lh * ff * ll).toFixed(2) + 'px';
      el.style.letterSpacing = (r.ls * ff + ex * nfs).toFixed(2) + 'px';
    });
  };
  const textActive = () => state.font !== 100 || state.line !== 100 || state.letter !== 100;

  /* ---------- Reading mask ---------- */
  let maskTop; let maskBottom;
  const maskMove = (y) => {
    const band = 130;
    maskTop.style.height = Math.max(0, y - band / 2) + 'px';
    maskBottom.style.top = (y + band / 2) + 'px';
  };
  const onPointerMask = (e) => maskMove(e.touches ? e.touches[0].clientY : e.clientY);
  const setMask = (on) => {
    if (on && !maskTop) {
      maskTop = Object.assign(document.createElement('div'), { className: 'a11y-ui a11y-mask a11y-mask-top' });
      maskBottom = Object.assign(document.createElement('div'), { className: 'a11y-ui a11y-mask a11y-mask-bottom' });
      maskTop.setAttribute('aria-hidden', 'true');
      maskBottom.setAttribute('aria-hidden', 'true');
      document.body.append(maskTop, maskBottom);
      maskMove(window.innerHeight / 2);
      window.addEventListener('pointermove', onPointerMask, { passive: true });
      window.addEventListener('touchmove', onPointerMask, { passive: true });
    } else if (!on && maskTop) {
      maskTop.remove(); maskBottom.remove(); maskTop = maskBottom = null;
      window.removeEventListener('pointermove', onPointerMask);
      window.removeEventListener('touchmove', onPointerMask);
    }
  };

  /* ---------- Text magnifier ---------- */
  let lens;
  const onOver = (e) => {
    if (!state.magnifier || !lens) return;
    const el = e.target.closest('p, li, a, button, h1, h2, h3, h4, h5, h6, span, label, time, dt, dd, td, th, figcaption, blockquote, summary');
    if (!el || inUi(el)) { lens.hidden = true; return; }
    const text = (el.innerText || '').replace(/\s+/g, ' ').trim();
    if (!text) { lens.hidden = true; return; }
    lens.textContent = text.length > 320 ? text.slice(0, 317) + '…' : text;
    lens.hidden = false;
  };
  const onLensMove = (e) => {
    if (!lens || lens.hidden) return;
    const pad = 16;
    const w = lens.offsetWidth; const h = lens.offsetHeight;
    let x = e.clientX + pad; let y = e.clientY + pad;
    if (x + w > window.innerWidth - 8) x = Math.max(8, e.clientX - w - pad);
    if (y + h > window.innerHeight - 8) y = Math.max(8, e.clientY - h - pad);
    lens.style.transform = `translate(${x}px, ${y}px)`;
  };
  const setMagnifier = (on) => {
    if (on && !lens) {
      lens = Object.assign(document.createElement('div'), { className: 'a11y-ui a11y-lens', hidden: true });
      lens.setAttribute('aria-hidden', 'true');
      document.body.append(lens);
      document.addEventListener('mouseover', onOver);
      document.addEventListener('mousemove', onLensMove, { passive: true });
      window.addEventListener('scroll', () => { if (lens) lens.hidden = true; }, { passive: true });
    } else if (!on && lens) {
      lens.remove(); lens = null;
      document.removeEventListener('mouseover', onOver);
      document.removeEventListener('mousemove', onLensMove);
    }
  };

  /* ---------- Panel UI ---------- */
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const shortcut = isMac ? '⌘ + Shift + A' : 'Ctrl + Shift + A';
  const I = {
    access: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4.2" r="2.2" fill="currentColor"/><path d="M4 8.2c2.7.8 5.3 1.2 8 1.2s5.3-.4 8-1.2M12 9.4v4.8m0 0-3.2 7m3.2-7 3.2 7" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    doc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13H7z M14 3v5h5 M10 13h6 M10 17h6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>',
    big: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    mask: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="6" rx="1.5" fill="currentColor"/><rect x="3" y="15" width="18" height="6" rx="1.5" fill="currentColor"/><path d="M3 12h18" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2 2"/></svg>',
    contrast: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>',
    readable: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14M12 5v15M9 20h6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
    left: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 10h10M4 14h16M4 18h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    center: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 10h10M4 14h16M7 18h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    right: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M10 10h10M4 14h16M10 18h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    hideImages: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="m6 16 4-4 3 3 2-2 3 3M3 3l18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    links: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    titles: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14M13 5v14M5 12h8M17 9l2-1.5V19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    magnifier: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m15.5 15.5 5 5M8 10.5h5M10.5 8v5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    still: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 8.5v7M14 8.5v7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    reset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };
  const STEPPERS = [['font', 'Font Size'], ['line', 'Line Height'], ['letter', 'Letter Spacing'], ['scale', 'Content Scaling']];
  const TILES = [
    ['mask', 'Reading Mask'], ['contrast', 'High Contrast'], ['readable', 'Readable Font'],
    ['links', 'Highlight Links'], ['titles', 'Highlight Titles'], ['magnifier', 'Text Magnifier'],
    ['hideImages', 'Hide Images'], ['still', 'Stop Animations'],
  ];
  const ALIGNS = [['left', 'Align Left'], ['center', 'Align Center'], ['right', 'Align Right']];

  const build = () => {
    const root = document.createElement('div');
    root.className = 'a11y-ui a11y-root';
    root.innerHTML = `
      <button type="button" class="a11y-fab" aria-haspopup="dialog" aria-expanded="false" aria-controls="a11y-panel" title="Accessibility (${shortcut})">
        ${I.access}<span class="a11y-sr">Accessibility preferences</span>
      </button>
      <div class="a11y-panel" id="a11y-panel" role="dialog" aria-modal="false" aria-labelledby="a11y-title" hidden>
        <div class="a11y-head">
          <button type="button" class="a11y-close" aria-label="Close accessibility preferences">${I.close}</button>
          <div><h2 id="a11y-title">Accessibility Preferences</h2><p class="a11y-kbd">(${shortcut})</p></div>
        </div>
        <div class="a11y-body" data-view="main">
          <button type="button" class="a11y-statement-btn" data-go="statement">${I.doc}<span>Accessibility Statement</span></button>
          <div class="a11y-card">
            <div class="a11y-row">
              <span class="a11y-row-ico">${I.big}</span><span class="a11y-row-label" id="a11y-big-l">Oversize Widget</span>
              <button type="button" class="a11y-switch" role="switch" aria-checked="false" aria-labelledby="a11y-big-l" data-toggle="big"><span></span></button>
            </div>
            <div class="a11y-grid">
              ${STEPPERS.map(([k, label]) => `
                <div class="a11y-tile a11y-step" role="group" aria-labelledby="a11y-${k}-l">
                  <span class="a11y-tile-label" id="a11y-${k}-l">${label}</span>
                  <div class="a11y-stepper">
                    <button type="button" data-step="${k}" data-dir="-1" aria-label="Decrease ${label}">${I.down}</button>
                    <output data-out="${k}" aria-live="polite">100%</output>
                    <button type="button" data-step="${k}" data-dir="1" aria-label="Increase ${label}">${I.up}</button>
                  </div>
                </div>`).join('')}
              ${TILES.map(([k, label]) => `
                <button type="button" class="a11y-tile a11y-toggle" aria-pressed="false" data-toggle="${k}">
                  <span class="a11y-tile-ico">${I[k]}</span><span class="a11y-tile-label">${label}</span>
                </button>`).join('')}
              ${ALIGNS.map(([k, label]) => `
                <button type="button" class="a11y-tile a11y-toggle" aria-pressed="false" data-align="${k}">
                  <span class="a11y-tile-ico">${I[k]}</span><span class="a11y-tile-label">${label}</span>
                </button>`).join('')}
            </div>
          </div>
          <button type="button" class="a11y-reset">${I.reset}<span>Reset all preferences</span></button>
        </div>
        <div class="a11y-body a11y-statement" data-view="statement" hidden>
          <button type="button" class="a11y-back" data-go="main">${I.back}<span>Back to preferences</span></button>
          <h3>Accessibility Statement</h3>
          <p>The Delhi Arbitration Weekend wants this website to be usable by everyone, including people who use screen readers, keyboards, magnifiers or other assistive technology.</p>
          <p>We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA. The site supports keyboard navigation, a skip-to-content link, descriptive labels, respects your device’s reduced-motion setting and offers the preferences in this panel.</p>
          <h4>What the preferences do</h4>
          <ul>
            <li>Change text size, line height, letter spacing and overall content scale.</li>
            <li>Switch to high contrast, a more readable font, or different text alignment.</li>
            <li>Highlight links and headings, magnify text under the pointer, use a reading mask, hide images or stop animations.</li>
          </ul>
          <p>Your choices are saved on this device and apply on every page until you reset them. Open the panel at any time with <strong>${shortcut}</strong>.</p>
          <h4>Feedback</h4>
          <p>If something on this site is hard to use, please write to <a href="mailto:info@daw.ind.in">info@daw.ind.in</a> and tell us the page and the problem. We will try to fix it quickly.</p>
        </div>
      </div>
      <div class="a11y-sr" aria-live="polite" data-announce></div>`;
    document.body.append(root);

    const fab = root.querySelector('.a11y-fab');
    const panel = root.querySelector('.a11y-panel');
    const announce = root.querySelector('[data-announce]');
    const say = (msg) => { announce.textContent = ''; setTimeout(() => { announce.textContent = msg; }, 30); };

    const sync = () => {
      STEPPERS.forEach(([k]) => {
        root.querySelector(`[data-out="${k}"]`).textContent = state[k] + '%';
        root.querySelector(`[data-step="${k}"][data-dir="-1"]`).disabled = state[k] <= RANGES[k].min;
        root.querySelector(`[data-step="${k}"][data-dir="1"]`).disabled = state[k] >= RANGES[k].max;
        root.querySelector(`[data-step="${k}"]`).closest('.a11y-tile').classList.toggle('is-on', state[k] !== 100);
      });
      root.querySelectorAll('[data-toggle]').forEach((b) => {
        const on = !!state[b.dataset.toggle];
        b.setAttribute(b.getAttribute('role') === 'switch' ? 'aria-checked' : 'aria-pressed', String(on));
        b.classList.toggle('is-on', on);
      });
      root.querySelectorAll('[data-align]').forEach((b) => {
        const on = state.align === b.dataset.align;
        b.setAttribute('aria-pressed', String(on));
        b.classList.toggle('is-on', on);
      });
      root.classList.toggle('a11y-big', state.big);
    };

    const apply = (opts = {}) => {
      applyClasses();
      if (opts.text !== false) applyText();
      setMask(state.mask);
      setMagnifier(state.magnifier);
      sync();
      save();
    };

    const open = (show) => {
      panel.hidden = !show;
      fab.setAttribute('aria-expanded', String(show));
      root.classList.toggle('is-open', show);
      if (show) {
        showView('main');
        root.querySelector('.a11y-close').focus();
      } else {
        fab.focus();
      }
    };
    const showView = (v) => {
      root.querySelectorAll('[data-view]').forEach((el) => { el.hidden = el.dataset.view !== v; });
      if (v === 'statement') root.querySelector('.a11y-back').focus();
      else if (!panel.hidden && document.activeElement && document.activeElement.classList.contains('a11y-back')) root.querySelector('.a11y-statement-btn').focus();
    };

    fab.addEventListener('click', () => open(panel.hidden));
    root.querySelector('.a11y-close').addEventListener('click', () => open(false));
    root.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => showView(b.dataset.go)));

    root.addEventListener('click', (e) => {
      const step = e.target.closest('[data-step]');
      if (step) {
        const k = step.dataset.step; const r = RANGES[k];
        state[k] = Math.min(r.max, Math.max(r.min, state[k] + Number(step.dataset.dir) * r.step));
        apply({ text: ['font', 'line', 'letter'].includes(k) });
        if (k === 'scale') window.dispatchEvent(new Event('resize'));
        say(`${step.closest('.a11y-tile').querySelector('.a11y-tile-label').textContent} ${state[k]}%`);
        return;
      }
      const tog = e.target.closest('[data-toggle]');
      if (tog) {
        const k = tog.dataset.toggle;
        state[k] = !state[k];
        apply({ text: false });
        if (k === 'still' && document.getElementById('hero')) {
          save();
          sessionStorage.setItem('daw-a11y-reopen', '1');
          location.reload();
          return;
        }
        say(`${tog.textContent.trim()} ${state[k] ? 'on' : 'off'}`);
        return;
      }
      const al = e.target.closest('[data-align]');
      if (al) {
        state.align = state.align === al.dataset.align ? '' : al.dataset.align;
        apply({ text: false });
        say(`${al.textContent.trim()} ${state.align ? 'on' : 'off'}`);
      }
    });

    root.querySelector('.a11y-reset').addEventListener('click', () => {
      const hadStill = state.still;
      state = { ...DEFAULTS };
      apply();
      window.dispatchEvent(new Event('resize'));
      if (hadStill && document.getElementById('hero')) { sessionStorage.setItem('daw-a11y-reopen', '1'); location.reload(); return; }
      say('All accessibility preferences reset');
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        e.preventDefault();
        open(panel.hidden);
      } else if (e.key === 'Escape' && !panel.hidden) {
        if (!root.querySelector('[data-view="statement"]').hidden) showView('main');
        else open(false);
      }
    });
    document.addEventListener('click', (e) => {
      if (!panel.hidden && !root.contains(e.target)) open(false);
    });

    apply();
    if (sessionStorage.getItem('daw-a11y-reopen')) { sessionStorage.removeItem('daw-a11y-reopen'); open(true); }

    /* Keep text settings applied to content added later and after layout changes. */
    let t;
    const later = () => { clearTimeout(t); t = setTimeout(() => { if (textActive()) applyText(); }, 150); };
    new MutationObserver((muts) => {
      if (!textActive()) return;
      if (muts.some((m) => [...m.addedNodes].some((n) => n.nodeType === 1 && !n.closest?.('.a11y-ui')))) later();
    }).observe(document.body, { childList: true, subtree: true });
    let lastW = window.innerWidth;
    window.addEventListener('resize', () => { if (window.innerWidth !== lastW) { lastW = window.innerWidth; applyClasses(); later(); } });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
