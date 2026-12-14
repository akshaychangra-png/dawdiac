/* DAW 2027 registration form, wired to the DIAC registration API
   (see DAW_2027_Registration_API_Documentation). */
(() => {
  const form = document.getElementById('reg-form');
  if (!form) return;

  const API_BASE = 'https://diac.ind.in';
  // POST /api/daw/register needs a bearer token. It is deliberately not stored in this
  // public repository: set window.DAW_REGISTER_TOKEN (or route the call through a proxy).
  const TOKEN = window.DAW_REGISTER_TOKEN || '';
  const CONTACT = 'info@daw.ind.in';
  const PAID = { '07': 'INR 7,500', '08': 'INR 5,000' };

  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const smooth = () => (matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('a11y-still') ? 'auto' : 'smooth');
  const post = async (path, body) => {
    const res = await fetch(API_BASE + path, { method: 'POST', body });
    return res.json();
  };

  /* ---------- Countries, states and dialling codes from the API ---------- */
  let countries = [];
  const INDIA = '101';
  const fillCountries = (select) => {
    select.innerHTML = '<option value="">Select</option>' + countries.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  };
  const loadStates = async (countryId, select, keep) => {
    select.disabled = true;
    select.innerHTML = `<option value="">${countryId ? 'Loading…' : 'Choose a country first'}</option>`;
    if (!countryId) return;
    try {
      const body = new FormData();
      body.append('country_id', countryId);
      const json = await post('/api/daw/get-states', body);
      const states = (json && json.data) || [];
      select.innerHTML = '<option value="">Select</option>' + states.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
      if (!states.length) select.innerHTML = '<option value="0">Not applicable</option>';
      if (keep) select.value = keep;
      select.disabled = false;
    } catch (e) {
      select.innerHTML = '<option value="">Could not load states</option>';
    }
  };
  (async () => {
    try {
      const json = await post('/api/daw/get-countries', new FormData());
      countries = (json && json.data) || [];
    } catch (e) { countries = []; }
    if (!countries.length) {
      showAlert(`<strong>We could not load the list of countries.</strong> Please refresh the page, or write to <a href="mailto:${CONTACT}">${CONTACT}</a>.`);
      return;
    }
    fillCountries($('present_country'));
    fillCountries($('permanent_country'));
    $('mobile_no_country_code').innerHTML = '<option value="">Code</option>' + countries
      .filter((c) => c.phonecode)
      .map((c) => `<option value="${esc(c.id)}">+${esc(String(c.phonecode).replace(/^\+/, ''))} ${esc(c.name)}</option>`).join('');
    $('present_country').value = INDIA;
    $('mobile_no_country_code').value = INDIA;
    loadStates(INDIA, $('present_state'));
  })();

  ['present', 'permanent'].forEach((p) => {
    $(`${p}_country`).addEventListener('change', (e) => {
      loadStates(e.target.value, $(`${p}_state`));
      if (p === 'present' && !$('mobile_no').value && e.target.value) $('mobile_no_country_code').value = e.target.value;
    });
  });

  /* ---------- Conditional fields ---------- */
  const category = $('registrant_category');
  const syncCategory = () => {
    const fee = PAID[category.value];
    $('enrollment-field').hidden = !fee;
    $('enrollment_no').disabled = !fee;
    $('fee-note').hidden = !fee;
    if (fee) $('fee-note').innerHTML = `<strong>Registration fee: ${fee}.</strong> You will be asked to pay online after your registration is approved.`;
    else setErr($('enrollment_no'), '');
  };
  category.addEventListener('change', syncCategory);

  const syncEmpanelled = () => {
    const yes = form.querySelector('input[name=empanelled]:checked')?.value === '1';
    $('empanelled-with-field').hidden = !yes;
    $('empanelled_with').disabled = !yes;
  };
  form.addEventListener('change', (e) => { if (e.target.name === 'empanelled') syncEmpanelled(); });

  const same = $('same_address');
  const syncPermanent = () => {
    $('permanent-fields').hidden = same.checked;
    $('permanent-fields').querySelectorAll('input, select, textarea').forEach((el) => {
      el.disabled = same.checked || (el.tagName === 'SELECT' && el.id === 'permanent_state' && !$('permanent_country').value);
    });
  };
  same.addEventListener('change', syncPermanent);

  const docType = $('document_id');
  const syncDocument = () => {
    const need = !!docType.value;
    $('document').required = need;
    $('document-req').hidden = !need;
    $('document-opt').hidden = need;
    if (!need) setErr($('document'), '');
  };
  docType.addEventListener('change', syncDocument);

  /* ---------- Typing filters: drop characters a field can never contain ---------- */
  const FILTERS = {
    first_name: /[^\p{L} .'’-]/gu,
    surname: /[^\p{L} .'’-]/gu,
    nick_name: /[^\p{L} .'’-]/gu,
    present_city: /[^\p{L} .'’-]/gu,
    permanent_city: /[^\p{L} .'’-]/gu,
    designation: /[^\p{L} .,'’&()\/-]/gu,
    mobile_no: /\D/g,
    telephone: /[^\d +()-]/g,
    present_pincode: /[^\d]/g,
    permanent_pincode: /[^\d]/g,
    enrollment_no: /[^A-Za-z0-9\/ .-]/g,
  };
  Object.entries(FILTERS).forEach(([id, re]) => {
    const el = $(id);
    if (!el) return;
    el.addEventListener('input', () => {
      const clean = el.value.replace(re, '').replace(/ {2,}/g, ' ');
      if (clean !== el.value) {
        const pos = Math.max(0, el.selectionStart - (el.value.length - clean.length));
        el.value = clean;
        try { el.setSelectionRange(pos, pos); } catch (e) { /* some inputs do not support selection */ }
        const why = id === 'mobile_no' || /pincode/.test(id) ? 'Digits only, please.' : (id === 'telephone' ? 'Digits, spaces, + ( ) and - only.' : (id === 'enrollment_no' ? 'Letters, digits, / . and - only.' : 'Letters only, please. Numbers and symbols are not allowed.'));
        setTimeout(() => setErr(el, why)); // after the field's own re-check
      }
    });
  });

  /* ---------- Date of birth: day, month and year lists in a sensible age range ---------- */
  const MIN_AGE = 16; // youngest delegate (students)
  const MAX_AGE = 99; // nothing 100 or more years back
  const today = new Date();
  const thisYear = today.getFullYear();
  const latest = new Date(Date.UTC(thisYear - MIN_AGE, today.getMonth(), today.getDate()));
  const earliest = new Date(Date.UTC(thisYear - MAX_AGE - 1, today.getMonth(), today.getDate() + 1));
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const shown = $('dob_display');

  const minD = new Date(earliest.getUTCFullYear(), earliest.getUTCMonth(), earliest.getUTCDate());
  const maxD = new Date(latest.getUTCFullYear(), latest.getUTCMonth(), latest.getUTCDate());
  // Typed text DD/MM/YYYY becomes the API value YYYY-MM-DD.
  const syncDob = () => {
    const m = shown.value.trim().match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
    $('dob').value = m ? `${m[3]}-${pad(m[2])}-${pad(m[1])}` : (shown.value.trim() ? 'invalid' : '');
  };
  shown.addEventListener('input', () => {
    // Digits only, with the slashes added as you type.
    const d = shown.value.replace(/\D/g, '').slice(0, 8);
    shown.value = d.length > 4 ? `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}` : d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
    syncDob();
    if (shown.getAttribute('aria-invalid')) check($('dob'));
  });
  shown.addEventListener('blur', () => { syncDob(); if (shown.value) check($('dob')); });
  // jQuery UI calendar with month and year lists in its header.
  $('dob-hint').textContent = `Type it as DD/MM/YYYY or pick it from the calendar. You must be between ${MIN_AGE} and ${MAX_AGE} years old.`;
  const startPicker = () => {
    const jq = window.jQuery;
    if (!jq || !jq.fn.datepicker) return false;
    jq(shown).datepicker({
      dateFormat: 'dd/mm/yy',
      changeMonth: true,
      changeYear: true,
      yearRange: `${minD.getFullYear()}:${maxD.getFullYear()}`,
      minDate: minD,
      maxDate: maxD,
      defaultDate: new Date(maxD.getFullYear() - 14, 0, 1),
      showOtherMonths: true,
      selectOtherMonths: true,
      firstDay: 1,
      monthNamesShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      dayNamesMin: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
      showOn: 'focus', // typing keeps the calendar open and in step
      onSelect: () => { syncDob(); check($('dob')); shown.focus(); },
      beforeShow: (input, inst) => { setTimeout(() => inst.dpDiv.addClass('daw-cal'), 0); },
    });
    shown.closest('.dob-wrap').querySelector('.dob-btn').addEventListener('click', () => {
      const open = jq('#ui-datepicker-div').is(':visible');
      if (open) jq(shown).datepicker('hide'); else { shown.focus(); jq(shown).datepicker('show'); }
    });
    // Tapping the field again after a pick reopens the calendar.
    shown.addEventListener('click', () => { if (!jq('#ui-datepicker-div').is(':visible')) jq(shown).datepicker('show'); });
    // As soon as a whole date is typed, move the calendar to it and mark it.
    shown.addEventListener('input', () => {
      const m = shown.value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
      if (!m) return;
      const d = new Date(+m[3], +m[2] - 1, +m[1]);
      const real = d.getFullYear() === +m[3] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[1];
      if (real && d >= minD && d <= maxD) {
        const typed = shown.value;
        jq(shown).datepicker('setDate', d);
        shown.value = typed;
      } else {
        check($('dob')); // say straight away why it won't do (no such date, or outside the age range)
      }
    });
    return true;
  };
  if (!startPicker()) window.addEventListener('load', startPicker, { once: true });

  /* ---------- Photo preview ---------- */
  const photo = $('profile_photo');
  const preview = $('photo-preview');
  const resetPreview = () => { preview.style.backgroundImage = ''; preview.classList.remove('has-img'); };
  const fileError = (el) => {
    const f = el.files[0];
    if (!f) return el.required ? (el.dataset.msg || 'Please choose a file.') : '';
    const name = f.name.toLowerCase();
    if (el.id === 'profile_photo') {
      if (!/\.(jpe?g|png)$/.test(name)) return 'Please choose a JPG or PNG image.';
      if (f.size > 2 * 1024 * 1024) return 'This photo is larger than 2 MB. Please choose a smaller one.';
    } else {
      if (!/\.(pdf|docx?|png|jpe?g)$/.test(name)) return 'Please choose a PDF, DOC, DOCX, PNG or JPEG file.';
      if (f.size > 7 * 1024 * 1024) return 'This file is larger than 7 MB. Please choose a smaller one.';
    }
    return '';
  };
  photo.addEventListener('change', () => {
    resetPreview();
    const msg = fileError(photo);
    setErr(photo, msg);
    if (!msg && photo.files[0]) {
      preview.style.backgroundImage = `url("${URL.createObjectURL(photo.files[0])}")`;
      preview.classList.add('has-img');
    }
  });
  $('document').addEventListener('change', (e) => setErr(e.target, fileError(e.target)));

  /* ---------- Validation ---------- */
  function setErr(el, msg) {
    const box = $(`${el.id}-err`);
    if (box) box.textContent = msg;
    if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    if (el.id === 'dob') (msg ? shown.setAttribute('aria-invalid', 'true') : shown.removeAttribute('aria-invalid'));
    if (box) {
      const ids = new Set((el.getAttribute('aria-describedby') || '').split(' ').filter(Boolean));
      if (msg) ids.add(box.id); else ids.delete(box.id);
      if (ids.size) el.setAttribute('aria-describedby', [...ids].join(' ')); else el.removeAttribute('aria-describedby');
    }
  }
  const labelOf = (el) => (form.querySelector(`label[for="${el.id}"]`)?.textContent || 'this field').replace(/\*|\(optional\)/g, '').trim().toLowerCase();
  const validDate = (v) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
    const [y, m, day] = v.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 1, day));
    return d.getUTCFullYear() === y && d.getUTCMonth() === m - 1 && d.getUTCDate() === day && d <= latest && d >= earliest;
  };

  const NAME = /^\p{L}+(?:[ .'’-]+\p{L}+)*\.?$/u;
  const TEXTISH = /^[\p{L}\d .,'’&()\/-]+$/u;
  const ADDRESS = /^[\p{L}\d .,'’&()\/#:;-]+$/u;
  const letters = (v) => (v.match(/\p{L}/gu) || []).length;
  function rule(id, v) {
    switch (id) {
      case 'first_name':
      case 'surname':
        if (!NAME.test(v)) return 'Please use letters only. Spaces, full stops, hyphens and apostrophes are fine.';
        return v.length < 2 && id === 'surname' ? 'Please enter your full surname.' : (v.length > 50 ? 'Please keep this under 50 characters.' : '');
      case 'nick_name':
        return NAME.test(v) ? (v.length > 40 ? 'Please keep this under 40 characters.' : '') : 'Please use letters only for the name on your badge.';
      case 'dob':
        return validDate(v) ? '' : `Please choose a real date. You must be between ${MIN_AGE} and ${MAX_AGE} years old.`;
      case 'designation':
        if (!/^[\p{L} .,'’&()\/-]+$/u.test(v)) return 'Please use letters only, without numbers.';
        return letters(v) < 2 ? 'Please enter your designation, for example Advocate.' : '';
      case 'organization':
      case 'empanelled_with':
        if (!TEXTISH.test(v)) return 'Please use letters, numbers and simple punctuation only (. , & ( ) / -).';
        return letters(v) < 2 ? 'Please enter the full name.' : '';
      case 'enrollment_no':
        if (!/^[A-Za-z0-9][A-Za-z0-9\/ .-]{2,29}$/.test(v)) return 'Please enter your enrolment number as it appears on your Bar card, for example D/1234/2015.';
        return /\d/.test(v) ? '' : 'An enrolment number contains at least one digit.';
      case 'email_address':
        if (v.length > 120) return 'Please keep your email address under 120 characters.';
        return /^[A-Za-z0-9](?:[A-Za-z0-9._%+-]{0,62}[A-Za-z0-9])?@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/.test(v) && !/\.\./.test(v)
          ? '' : 'Please enter a valid email address, like name@example.com.';
      case 're_enter_email':
        return v.toLowerCase() === $('email_address').value.trim().toLowerCase() ? '' : 'The two email addresses do not match.';
      case 'mobile_no':
        if ($('mobile_no_country_code').value === INDIA) return /^[6-9]\d{9}$/.test(v) ? '' : 'Please enter a 10-digit Indian mobile number starting with 6, 7, 8 or 9.';
        return /^\d{6,15}$/.test(v) && !/^0+$/.test(v) ? '' : 'Please enter a mobile number of 6 to 15 digits, without the country code.';
      case 'telephone': {
        const digits = v.replace(/\D/g, '');
        return /^\+?[\d ()-]+$/.test(v) && digits.length >= 6 && digits.length <= 15 ? '' : 'Please enter a telephone number of 6 to 15 digits, with the area code.';
      }
      case 'present_city':
      case 'permanent_city':
        return NAME.test(v) && v.length >= 2 ? '' : 'Please enter a city name using letters only.';
      case 'present_pincode':
      case 'permanent_pincode': {
        const india = $(id.replace('pincode', 'country')).value === INDIA;
        if (india) return /^[1-9]\d{5}$/.test(v) ? '' : 'Please enter a 6-digit Indian PIN code.';
        return /^\d{3,10}$/.test(v) ? '' : 'Please enter a postal code of 3 to 10 digits.';
      }
      case 'present_address':
      case 'permanent_address':
        if (!ADDRESS.test(v)) return 'Please use letters, numbers and simple punctuation only (. , / # - ( ) : ;).';
        return v.length >= 10 && letters(v) >= 3 ? '' : 'Please enter your full address: house or building, street and area.';
      default:
        return '';
    }
  }

  function check(el) {
    if (el.disabled) { setErr(el, ''); return true; }
    const v = (el.value || '').trim();
    let msg = '';
    if (el.type === 'file') msg = fileError(el);
    else if (el.required && !v) msg = el.dataset.msg || (el.tagName === 'SELECT' ? `Please choose your ${labelOf(el)}.` : `Please enter your ${labelOf(el)}.`);
    else if (!v) msg = '';
    else msg = rule(el.id, v);
    if (!msg && el.id === 'mobile_no_country_code' && $('mobile_no').value && !v) msg = 'Please choose a country code.';
    setErr(el, msg);
    return !msg;
  }
  const fields = (root = form) => [...root.querySelectorAll('input:not([type=radio]):not([type=checkbox]), select, textarea')];

  fields().forEach((el) => {
    el.addEventListener('blur', () => { if (el.value || el.getAttribute('aria-invalid')) check(el); });
    el.addEventListener('input', () => { if (el.getAttribute('aria-invalid')) check(el); });
    el.addEventListener('change', () => { if (el.getAttribute('aria-invalid')) check(el); });
  });

  const alertBox = $('form-alert');
  function showAlert(html) { alertBox.innerHTML = html; alertBox.hidden = false; }

  form.addEventListener('reset', () => {
    setTimeout(() => {
      form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
      form.querySelectorAll('.err').forEach((el) => { el.textContent = ''; });
      alertBox.hidden = true;
      resetPreview();
      if (countries.length) {
        $('present_country').value = INDIA;
        $('mobile_no_country_code').value = INDIA;
        loadStates(INDIA, $('present_state'));
      }
      syncCategory(); syncEmpanelled(); syncPermanent(); syncDocument();
    });
  });


  /* ---------- Steps: one section at a time, Back / Next, and a clickable step bar ---------- */
  const panes = [...form.querySelectorAll('.step')];
  const stepBtns = [...form.querySelectorAll('.step-btn')];
  const backBtn = form.querySelector('.step-back');
  const nextBtn = form.querySelector('.step-next');
  const submitBtn = form.querySelector('.step-submit');
  const stepCount = form.querySelector('.step-count');
  let current = 0;
  let reached = 0;
  const stepValid = (i) => {
    const bad = fields(panes[i]).filter((el) => !check(el));
    return bad;
  };
  const scrollToForm = () => {
    const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 84;
    const top = form.getBoundingClientRect().top + window.scrollY - header - 16;
    if (window.scrollY > top + 4 || form.getBoundingClientRect().top < header) window.scrollTo({ top, behavior: smooth() });
  };
  function showStep(i, focus = true) {
    current = i;
    reached = Math.max(reached, i);
    panes.forEach((p, n) => { p.hidden = n !== i; });
    stepBtns.forEach((b, n) => {
      b.classList.toggle('is-current', n === i);
      b.classList.toggle('is-done', n < reached || (n < i));
      b.disabled = n > reached;
      if (n === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    backBtn.hidden = i === 0;
    nextBtn.hidden = i === panes.length - 1;
    submitBtn.hidden = i !== panes.length - 1;
    stepCount.textContent = `Step ${i + 1} of ${panes.length}`;
    $('step-status').textContent = `Step ${i + 1} of ${panes.length}: ${panes[i].querySelector('legend').textContent.replace(/^\d+/, '').trim()}`;
    if (focus) {
      scrollToForm();
      const first = fields(panes[i]).find((el) => !el.disabled && el.type !== 'hidden') || panes[i].querySelector('select, input');
      if (first) setTimeout(() => first.focus({ preventScroll: true }), 50);
    }
  }
  const complain = (bad) => {
    showAlert(`<strong>${bad.length === 1 ? 'One field needs' : `${bad.length} fields need`} your attention.</strong> Please check the highlighted ${bad.length === 1 ? 'field' : 'fields'} below.`);
    const el = bad[0].id === 'dob' ? shown : bad[0];
    el.focus({ preventScroll: true });
    el.closest('.f, .photo-field').scrollIntoView({ block: 'center', behavior: smooth() });
  };
  nextBtn.addEventListener('click', () => {
    const bad = stepValid(current);
    if (bad.length) { complain(bad); return; }
    alertBox.hidden = true;
    showStep(current + 1);
  });
  backBtn.addEventListener('click', () => { alertBox.hidden = true; showStep(current - 1); });
  stepBtns.forEach((b, n) => b.addEventListener('click', () => {
    if (n === current || n > reached) return;
    if (n > current) {
      for (let k = current; k < n; k++) { const bad = stepValid(k); if (bad.length) { showStep(k, false); complain(bad); return; } }
    }
    alertBox.hidden = true;
    showStep(n);
  }));
  // Enter in a text field moves on rather than submitting half a form.
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && current < panes.length - 1) { e.preventDefault(); nextBtn.click(); }
  });
  showStep(0, false);

  /* ---------- Submit ---------- */
  const btn = form.querySelector('.step-submit');
  const label = btn.querySelector('.btn-label');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    for (let k = 0; k < panes.length; k++) {
      const bad = stepValid(k);
      if (bad.length) { if (k !== current) showStep(k, false); complain(bad); return; }
    }
    alertBox.hidden = true;

    const data = new FormData(form);
    if (same.checked) {
      ['country', 'state', 'city', 'address', 'pincode'].forEach((k) => data.set(`permanent_${k}`, $(`present_${k}`).value.trim()));
    }
    if (!$('mobile_no').value) data.delete('mobile_no_country_code');
    if (!data.get('document_id')) { data.delete('document_id'); data.delete('document'); }
    if (data.get('empanelled') !== '1') data.delete('empanelled_with');
    ['first_name', 'surname', 'nick_name', 'designation', 'organization', 'present_city', 'present_address', 'present_pincode'].forEach((k) => {
      if (data.has(k)) data.set(k, String(data.get(k)).trim());
    });

    btn.disabled = true;
    label.textContent = 'Submitting…';
    try {
      const headers = TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {};
      const res = await fetch(`${API_BASE}/api/daw/register`, { method: 'POST', headers, body: data });
      let json = {};
      try { json = await res.json(); } catch (err) { /* non-JSON reply */ }
      const text = (html) => { const d = document.createElement('div'); d.innerHTML = html || ''; return d.textContent.trim(); };
      if (json.status === true) {
        done(text(json.message) || 'Your application is submitted successfully.');
      } else if (res.status === 401) {
        showAlert(`<strong>Online registration is not open yet.</strong> Please try again later, or write to <a href="mailto:${CONTACT}">${CONTACT}</a>.`);
        alertBox.focus();
      } else {
        showAlert(`<strong>${esc(text(json.message) || 'Your registration could not be submitted.')}</strong> Please correct this and submit again.`);
        alertBox.focus();
      }
    } catch (err) {
      showAlert(`<strong>We could not reach the registration server.</strong> Please check your connection and try again, or write to <a href="mailto:${CONTACT}">${CONTACT}</a>.`);
      alertBox.focus();
    } finally {
      btn.disabled = false;
      label.innerHTML = 'Submit<span class="btn-long"> registration</span>';
    }
  });

  function done(message) {
    const id = (message.match(/DAW\/[\w/]+/) || [])[0];
    $('done-title').textContent = 'Registration submitted';
    $('done-msg').innerHTML = id
      ? `Thank you. Your registration number is <strong class="reg-id">${esc(id)}</strong>. Please save it for all future communication. We will email you once your registration is reviewed.`
      : esc(message);
    $('done-actions').hidden = true;
    form.hidden = true;
    const panel = $('reg-done');
    panel.hidden = false;
    panel.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'center', behavior: smooth() });
  }

  syncCategory(); syncEmpanelled(); syncPermanent(); syncDocument();
})();
