/* Branded dropdown list for the registration form.
   The native <select> stays in the page (it is what gets submitted, validated and read by screen readers);
   this only replaces the popup that opens from it, so it is sized and placed under the field on every screen. */
(function () {
  'use strict';
  const form = document.querySelector('.reg-form');
  if (!form) return;
  // Form dropdowns, plus the month and year dropdowns inside the date-of-birth calendar.
  const SEL = '.reg-form select, #ui-datepicker-div select';

  let panel = null, list = null, search = null, current = null, items = [], active = -1, uid = 0;

  function build() {
    panel = document.createElement('div');
    panel.className = 'ds-panel';
    panel.hidden = true;
    panel.innerHTML = '<input class="ds-search" type="text" placeholder="Type to search" aria-label="Search the list" autocomplete="off"><ul class="ds-list" role="listbox"></ul><p class="ds-empty" hidden>No matches</p>';
    document.body.appendChild(panel);
    list = panel.querySelector('.ds-list');
    search = panel.querySelector('.ds-search');
    search.addEventListener('input', () => render(search.value));
    panel.addEventListener('keydown', onKey);
    list.addEventListener('mousedown', (e) => e.preventDefault());
    list.addEventListener('click', (e) => {
      const li = e.target.closest('.ds-opt');
      if (li && !li.hasAttribute('aria-disabled')) choose(li.dataset.value);
    });
    document.addEventListener('pointerdown', (e) => {
      if (current && !panel.contains(e.target) && e.target !== current) close(false);
    }, true);
    window.addEventListener('resize', () => current && place());
    window.addEventListener('scroll', () => current && place(), { passive: true });
  }

  function render(q) {
    const needle = (q || '').trim().toLowerCase();
    list.innerHTML = '';
    items = [];
    let opts = Array.from(current.options);
    if (needle) {
      // Names that start with what was typed come first ("ind" lists India before British Indian Ocean Territory).
      const name = (o) => o.text.toLowerCase().replace(/^\+\d+\s*/, '');
      opts = opts.filter((o) => o.text.toLowerCase().includes(needle));
      opts.sort((a, b) => (name(b).startsWith(needle) ? 1 : 0) - (name(a).startsWith(needle) ? 1 : 0));
    }
    opts.forEach((o) => {
      if (o.value === '' && o.text.trim().toLowerCase() === 'select') return; // placeholder
      const li = document.createElement('li');
      li.className = 'ds-opt';
      li.id = 'ds-' + (++uid);
      li.setAttribute('role', 'option');
      li.dataset.value = o.value;
      li.textContent = o.text;
      if (o.disabled || (o.value === '' && current.required)) li.setAttribute('aria-disabled', 'true');
      if (o.value === current.value && o.value !== '') li.setAttribute('aria-selected', 'true');
      list.appendChild(li);
      items.push(li);
    });
    panel.querySelector('.ds-empty').hidden = items.length > 0;
    const sel = items.findIndex((li) => li.getAttribute('aria-selected') === 'true');
    setActive(sel >= 0 && !needle ? sel : (items.length ? 0 : -1), true);
  }

  function setActive(i, center) {
    if (items[active]) items[active].classList.remove('is-active');
    active = i;
    const li = items[i];
    if (!li) { list.removeAttribute('aria-activedescendant'); return; }
    li.classList.add('is-active');
    list.setAttribute('aria-activedescendant', li.id);
    search.setAttribute('aria-activedescendant', li.id);
    const top = li.offsetTop, bottom = top + li.offsetHeight;
    if (center) list.scrollTop = top - list.clientHeight / 2 + li.offsetHeight / 2;
    else if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
  }

  function place() {
    const r = current.getBoundingClientRect();
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    const width = Math.min(Math.max(r.width, 240), vw - 16);
    let left = Math.min(Math.max(8, r.left), vw - width - 8);
    const below = vh - r.bottom - 12, above = r.top - 12;
    const openUp = below < 220 && above > below;
    const room = Math.max(160, Math.min(320, openUp ? above : below));
    panel.style.width = width + 'px';
    panel.style.left = left + 'px';
    panel.style.setProperty('--ds-max', room + 'px');
    panel.style.top = (openUp ? r.top - 6 : r.bottom + 6) + 'px';
    panel.classList.toggle('is-up', openUp);
  }

  function open(sel) {
    if (sel.disabled) return;
    if (!panel) build();
    if (current && current !== sel) close(false);
    current = sel;
    const host = sel.closest('#ui-datepicker-div') || document.body;
    if (panel.parentNode !== host) host.appendChild(panel);
    const many = sel.options.length > 12;
    search.hidden = !many;
    search.value = '';
    list.setAttribute('aria-label', (sel.labels && sel.labels[0] ? sel.labels[0].textContent : sel.getAttribute('aria-label') || 'Options').replace('*', '').trim());
    panel.hidden = false;
    render('');
    place();
    sel.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => { panel.classList.add('is-open'); (many ? search : list).focus({ preventScroll: true }); });
  }

  function close(refocus) {
    if (!current) return;
    const sel = current;
    panel.classList.remove('is-open');
    panel.hidden = true;
    sel.setAttribute('aria-expanded', 'false');
    current = null;
    if (refocus) sel.focus({ preventScroll: true });
  }

  function choose(value) {
    const sel = current;
    const changed = sel.value !== value;
    sel.value = value;
    close(true);
    if (changed) {
      sel.dispatchEvent(new Event('input', { bubbles: true }));
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  function onKey(e) {
    if (!current) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(Math.min(items.length - 1, active + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(0, active - 1)); }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
    else if (e.key === 'End') { e.preventDefault(); setActive(items.length - 1); }
    else if (e.key === 'Enter' || (e.key === ' ' && e.target !== search)) {
      e.preventDefault();
      const li = items[active];
      if (li && !li.hasAttribute('aria-disabled')) choose(li.dataset.value);
    } else if (e.key === 'Escape') { e.preventDefault(); close(true); }
    else if (e.key === 'Tab') { close(false); }
    else if (e.target !== search && e.key.length === 1) {
      const k = e.key.toLowerCase();
      const start = active + 1;
      const order = items.slice(start).concat(items.slice(0, start));
      const hit = order.find((li) => li.textContent.trim().toLowerCase().startsWith(k));
      if (hit) setActive(items.indexOf(hit));
    }
  }

  const target = (e) => (e.target && e.target.closest ? e.target.closest(SEL) : null);
  document.addEventListener('focusin', (e) => {
    const sel = target(e);
    if (sel && !sel.hasAttribute('aria-haspopup')) { sel.setAttribute('aria-haspopup', 'listbox'); sel.setAttribute('aria-expanded', 'false'); }
  });
  // Mouse: replace the native popup.
  document.addEventListener('mousedown', (e) => {
    const sel = target(e);
    if (!sel || e.button !== 0) return;
    e.preventDefault();
    sel.focus({ preventScroll: true });
    current === sel ? close(true) : open(sel);
  });
  // Touch: open on a tap, but let a swipe that starts on the field scroll the page.
  let sx = 0, sy = 0;
  document.addEventListener('touchstart', (e) => { if (!target(e)) return; const t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    const sel = target(e);
    if (!sel) return;
    const t = e.changedTouches[0];
    if (Math.abs(t.clientX - sx) > 10 || Math.abs(t.clientY - sy) > 10) return;
    e.preventDefault();
    current === sel ? close(true) : open(sel);
  }, { passive: false });
  // Keyboard: arrows still change the value natively; these keys open the list.
  document.addEventListener('keydown', (e) => {
    const sel = target(e);
    if (!sel || current) return;
    if (e.key === 'Enter' || e.key === ' ' || (e.altKey && e.key === 'ArrowDown') || e.key === 'F4') { e.preventDefault(); open(sel); }
  });
})();
