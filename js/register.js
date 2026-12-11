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

  // Digits only where the API expects numbers.
  ['mobile_no'].forEach((id) => $(id).addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\D/g, ''); }));

  // Date of birth: no future dates.
  $('dob').max = new Date().toISOString().slice(0, 10);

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
      if (!/\.(pdf|docx?)$/.test(name)) return 'Please choose a PDF, DOC or DOCX file.';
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
    return d.getUTCFullYear() === y && d.getUTCMonth() === m - 1 && d.getUTCDate() === day && d <= new Date() && y >= 1900;
  };

  function check(el) {
    if (el.disabled) { setErr(el, ''); return true; }
    const v = (el.value || '').trim();
    let msg = '';
    if (el.type === 'file') msg = fileError(el);
    else if (el.required && !v) msg = el.dataset.msg || (el.tagName === 'SELECT' ? `Please choose your ${labelOf(el)}.` : `Please enter your ${labelOf(el)}.`);
    else if (!v) msg = '';
    else if (['first_name', 'surname'].includes(el.id)) msg = /^[\p{L} .'’-]+$/u.test(v) ? '' : 'Please use letters only.';
    else if (el.id === 'dob') msg = validDate(v) ? '' : 'Please enter a valid date of birth.';
    else if (el.id === 'email_address') msg = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Please enter a valid email address, like name@example.com.';
    else if (el.id === 're_enter_email') msg = v.toLowerCase() === $('email_address').value.trim().toLowerCase() ? '' : 'The two email addresses do not match.';
    else if (el.id === 'mobile_no') msg = $('mobile_no_country_code').value === INDIA ? (/^[6-9]\d{9}$/.test(v) ? '' : 'Please enter a 10-digit Indian mobile number.') : (/^\d{6,15}$/.test(v) ? '' : 'Please enter a valid mobile number, digits only.');
    else if (el.id === 'telephone') msg = /^[0-9 +()-]{6,20}$/.test(v) ? '' : 'Please enter a valid telephone number.';
    else if (/_pincode$/.test(el.id)) msg = /^\d{3,10}$/.test(v) ? '' : 'Please enter a numeric PIN or postal code.';
    if (!msg && el.id === 'mobile_no_country_code' && $('mobile_no').value && !v) msg = 'Please choose a country code.';
    setErr(el, msg);
    return !msg;
  }
  const fields = () => [...form.querySelectorAll('input:not([type=radio]):not([type=checkbox]), select, textarea')];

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

  /* ---------- Submit ---------- */
  const btn = form.querySelector('[type=submit]');
  const label = btn.querySelector('.btn-label');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bad = fields().filter((el) => !check(el));
    if (bad.length) {
      showAlert(`<strong>${bad.length === 1 ? 'One field needs' : `${bad.length} fields need`} your attention.</strong> Please check the highlighted ${bad.length === 1 ? 'field' : 'fields'} below.`);
      bad[0].focus({ preventScroll: true });
      bad[0].closest('.f, .photo-field').scrollIntoView({ block: 'center', behavior: smooth() });
      return;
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
      label.textContent = 'Submit registration';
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
