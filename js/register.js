/* Registration form: country and state lists, photo preview, validation and submit. */
(() => {
  const form = document.getElementById('reg-form');
  if (!form) return;

  // [country, dialling code]
  const COUNTRIES = [["India","91"],["Afghanistan","93"],["Albania","355"],["Algeria","213"],["Andorra","376"],["Angola","244"],["Antigua and Barbuda","1"],["Argentina","54"],["Armenia","374"],["Australia","61"],["Austria","43"],["Azerbaijan","994"],["Bahamas","1"],["Bahrain","973"],["Bangladesh","880"],["Barbados","1"],["Belarus","375"],["Belgium","32"],["Belize","501"],["Benin","229"],["Bhutan","975"],["Bolivia","591"],["Bosnia and Herzegovina","387"],["Botswana","267"],["Brazil","55"],["Brunei","673"],["Bulgaria","359"],["Burkina Faso","226"],["Burundi","257"],["Cambodia","855"],["Cameroon","237"],["Canada","1"],["Cape Verde","238"],["Central African Republic","236"],["Chad","235"],["Chile","56"],["China","86"],["Colombia","57"],["Comoros","269"],["Congo","242"],["Costa Rica","506"],["Côte d’Ivoire","225"],["Croatia","385"],["Cuba","53"],["Cyprus","357"],["Czech Republic","420"],["Democratic Republic of the Congo","243"],["Denmark","45"],["Djibouti","253"],["Dominica","1"],["Dominican Republic","1"],["Ecuador","593"],["Egypt","20"],["El Salvador","503"],["Equatorial Guinea","240"],["Eritrea","291"],["Estonia","372"],["Eswatini","268"],["Ethiopia","251"],["Fiji","679"],["Finland","358"],["France","33"],["Gabon","241"],["Gambia","220"],["Georgia","995"],["Germany","49"],["Ghana","233"],["Greece","30"],["Grenada","1"],["Guatemala","502"],["Guinea","224"],["Guinea-Bissau","245"],["Guyana","592"],["Haiti","509"],["Honduras","504"],["Hong Kong","852"],["Hungary","36"],["Iceland","354"],["Indonesia","62"],["Iran","98"],["Iraq","964"],["Ireland","353"],["Israel","972"],["Italy","39"],["Jamaica","1"],["Japan","81"],["Jordan","962"],["Kazakhstan","7"],["Kenya","254"],["Kiribati","686"],["Kuwait","965"],["Kyrgyzstan","996"],["Laos","856"],["Latvia","371"],["Lebanon","961"],["Lesotho","266"],["Liberia","231"],["Libya","218"],["Liechtenstein","423"],["Lithuania","370"],["Luxembourg","352"],["Macau","853"],["Madagascar","261"],["Malawi","265"],["Malaysia","60"],["Maldives","960"],["Mali","223"],["Malta","356"],["Marshall Islands","692"],["Mauritania","222"],["Mauritius","230"],["Mexico","52"],["Micronesia","691"],["Moldova","373"],["Monaco","377"],["Mongolia","976"],["Montenegro","382"],["Morocco","212"],["Mozambique","258"],["Myanmar","95"],["Namibia","264"],["Nauru","674"],["Nepal","977"],["Netherlands","31"],["New Zealand","64"],["Nicaragua","505"],["Niger","227"],["Nigeria","234"],["North Korea","850"],["North Macedonia","389"],["Norway","47"],["Oman","968"],["Pakistan","92"],["Palau","680"],["Palestine","970"],["Panama","507"],["Papua New Guinea","675"],["Paraguay","595"],["Peru","51"],["Philippines","63"],["Poland","48"],["Portugal","351"],["Qatar","974"],["Romania","40"],["Russia","7"],["Rwanda","250"],["Saint Kitts and Nevis","1"],["Saint Lucia","1"],["Saint Vincent and the Grenadines","1"],["Samoa","685"],["San Marino","378"],["São Tomé and Príncipe","239"],["Saudi Arabia","966"],["Senegal","221"],["Serbia","381"],["Seychelles","248"],["Sierra Leone","232"],["Singapore","65"],["Slovakia","421"],["Slovenia","386"],["Solomon Islands","677"],["Somalia","252"],["South Africa","27"],["South Korea","82"],["South Sudan","211"],["Spain","34"],["Sri Lanka","94"],["Sudan","249"],["Suriname","597"],["Sweden","46"],["Switzerland","41"],["Syria","963"],["Taiwan","886"],["Tajikistan","992"],["Tanzania","255"],["Thailand","66"],["Timor-Leste","670"],["Togo","228"],["Tonga","676"],["Trinidad and Tobago","1"],["Tunisia","216"],["Turkey","90"],["Turkmenistan","993"],["Tuvalu","688"],["Uganda","256"],["Ukraine","380"],["United Arab Emirates","971"],["United Kingdom","44"],["United States","1"],["Uruguay","598"],["Uzbekistan","998"],["Vanuatu","678"],["Vatican City","39"],["Venezuela","58"],["Vietnam","84"],["Yemen","967"],["Zambia","260"],["Zimbabwe","263"]];
  const INDIA_STATES = ["Andaman and Nicobar Islands","Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chandigarh","Chhattisgarh","Dadra and Nagar Haveli and Daman and Diu","Delhi","Goa","Gujarat","Haryana","Himachal Pradesh","Jammu and Kashmir","Jharkhand","Karnataka","Kerala","Ladakh","Lakshadweep","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Puducherry","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal"];

  const $ = (id) => document.getElementById(id);
  const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const country = $('country'), code = $('mobile_no_country_code'), stateSel = $('state'), stateTxt = $('state_text');

  country.innerHTML = '<option value="">Select</option>' + COUNTRIES.map(([n]) => `<option>${esc(n)}</option>`).join('');
  const codes = [...new Set(COUNTRIES.map(([, c]) => c))].sort((a, b) => a - b);
  code.innerHTML = codes.map((c) => `<option value="+${c}">+${c}</option>`).join('');
  code.value = '+91';
  country.value = 'India';

  const syncState = () => {
    const india = country.value === 'India';
    stateSel.hidden = stateSel.disabled = !india;
    stateTxt.hidden = stateTxt.disabled = india;
    stateSel.required = india; stateTxt.required = !india;
    $('state-lbl').htmlFor = india ? 'state' : 'state_text';
    if (india && stateSel.options.length < 2) stateSel.innerHTML = '<option value="">Select</option>' + INDIA_STATES.map((s) => `<option>${s}</option>`).join('');
  };
  country.addEventListener('change', () => {
    syncState();
    const hit = COUNTRIES.find(([n]) => n === country.value);
    if (hit && !$('mobile_number').value) code.value = '+' + hit[1];
  });
  syncState();

  // Digits only in the phone and (Indian) postal code fields.
  $('mobile_number').addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\D/g, ''); });

  // Photo preview
  const photo = $('profile_photo'), preview = $('photo-preview');
  const resetPreview = () => { preview.style.backgroundImage = ''; preview.classList.remove('has-img'); };
  photo.addEventListener('change', () => {
    resetPreview(); setErr(photo, '');
    const f = photo.files[0];
    if (!f) return;
    const msg = photoError(f);
    if (msg) { setErr(photo, msg); return; }
    preview.style.backgroundImage = `url("${URL.createObjectURL(f)}")`;
    preview.classList.add('has-img');
  });
  const photoError = (f) => {
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return 'Please choose a JPG, PNG or WebP image.';
    if (f.size > 2 * 1024 * 1024) return 'This photo is larger than 2 MB. Please choose a smaller one.';
    return '';
  };

  // Errors
  function setErr(el, msg) {
    const holder = el.closest('.sub') || el;
    const id = el.closest('.sub') ? holder.id : (el.id === 'state_text' ? 'state' : el.id);
    const box = $(id + '-err');
    if (box) box.textContent = msg;
    const target = el.closest('.sub') ? holder : el;
    if (msg) target.setAttribute('aria-invalid', 'true'); else target.removeAttribute('aria-invalid');
    if (!el.closest('.sub') && box) {
      const ids = new Set((el.getAttribute('aria-describedby') || '').split(' ').filter(Boolean));
      msg ? ids.add(box.id) : ids.delete(box.id);
      ids.size ? el.setAttribute('aria-describedby', [...ids].join(' ')) : el.removeAttribute('aria-describedby');
    }
  }
  const labelOf = (el) => (form.querySelector(`label[for="${el.id}"]`)?.textContent || 'This field').replace(/\*|\(optional\)/g, '').trim();
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

  function check(el) {
    const v = (el.value || '').trim();
    let msg = '';
    if (el.type === 'file') msg = el.files[0] ? photoError(el.files[0]) : '';
    else if (el.type === 'checkbox' && el.id === 'authorization') msg = el.checked ? '' : 'Please tick this box to continue.';
    else if (el.required && !el.disabled && !v) msg = el.dataset.msg || (el.tagName === 'SELECT' ? `Please choose your ${labelOf(el).toLowerCase()}.` : `Please enter your ${labelOf(el).toLowerCase()}.`);
    else if (el.id === 'first_name' || el.id === 'last_name') msg = /^[\p{L} .'’-]+$/u.test(v) ? '' : 'Please use letters only.';
    else if (el.id === 'email_id') msg = emailOk(v) ? '' : 'Please enter a valid email address, like name@example.com.';
    else if (el.id === 're_enter_email_id') msg = v.toLowerCase() === $('email_id').value.trim().toLowerCase() ? '' : 'The two email addresses do not match.';
    else if (el.id === 'mobile_number') msg = code.value === '+91' ? (/^[6-9]\d{9}$/.test(v) ? '' : 'Please enter a 10-digit Indian mobile number.') : (/^\d{6,14}$/.test(v) ? '' : 'Please enter a valid mobile number.');
    else if (el.id === 'telephone' && v) msg = /^[0-9 +()-]{6,20}$/.test(v) ? '' : 'Please enter a valid telephone number.';
    else if (el.id === 'pincode') msg = country.value === 'India' ? (/^\d{6}$/.test(v) ? '' : 'Please enter a 6-digit PIN code.') : (/^[A-Za-z0-9 -]{3,12}$/.test(v) ? '' : 'Please enter a valid postal code.');
    setErr(el, msg);
    return !msg;
  }
  const checkGroup = (box, name, msg) => {
    const ok = !!form.querySelector(`input[name="${name}"]:checked`);
    setErr(box.querySelector('input'), ok ? '' : msg);
    return ok;
  };
  const fields = () => [...form.querySelectorAll('input:not([type=radio]):not([name=days]), select, textarea')].filter((el) => !el.disabled);

  fields().forEach((el) => {
    el.addEventListener('blur', () => { if (el.value || el.getAttribute('aria-invalid')) check(el); });
    el.addEventListener('input', () => { if (el.getAttribute('aria-invalid')) check(el); });
    el.addEventListener('change', () => { if (el.getAttribute('aria-invalid')) check(el); });
  });
  form.addEventListener('change', (e) => {
    if (e.target.name === 'days' && $('days').getAttribute('aria-invalid')) checkGroup($('days'), 'days', '');
    if (e.target.name === 'training_session') checkGroup($('training'), 'training_session', '');
  });

  const alertBox = $('form-alert');
  form.addEventListener('reset', () => {
    setTimeout(() => {
      form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
      form.querySelectorAll('.err').forEach((el) => { el.textContent = ''; });
      alertBox.hidden = true; resetPreview(); code.value = '+91'; country.value = 'India'; syncState();
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bad = [];
    fields().forEach((el) => { if (!check(el)) bad.push(el); });
    if (!checkGroup($('days'), 'days', 'Please choose at least one day.')) bad.push($('days').querySelector('input'));
    if (!checkGroup($('training'), 'training_session', 'Please choose Yes or No.')) bad.push($('training').querySelector('input'));
    bad.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    if (bad.length) {
      alertBox.innerHTML = `<strong>${bad.length === 1 ? 'One field needs' : bad.length + ' fields need'} your attention.</strong> Please check the highlighted ${bad.length === 1 ? 'field' : 'fields'} below.`;
      alertBox.hidden = false;
      bad[0].focus({ preventScroll: true });
      bad[0].closest('.f, .sub, .photo-field, .consent').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      return;
    }
    alertBox.hidden = true;

    const data = new FormData(form);
    data.set('mobile', `${code.value} ${$('mobile_number').value}`);
    data.set('days', [...form.querySelectorAll('input[name=days]:checked')].map((d) => d.closest('label').querySelector('.day-k').textContent).join(', '));
    const endpoint = form.dataset.endpoint;
    const btn = form.querySelector('[type=submit]');

    if (endpoint) {
      btn.disabled = true; btn.firstChild.textContent = 'Submitting…';
      try {
        const res = await fetch(endpoint, { method: 'POST', body: data });
        if (!res.ok) throw new Error(res.status);
        done(`Thank you, ${esc(data.get('first_name'))}. Your registration for Delhi Arbitration Weekend 2027 has been received. We will write to <strong>${esc(data.get('email_id'))}</strong> once it is confirmed.`, '');
      } catch (err) {
        alertBox.innerHTML = '<strong>Your registration could not be sent.</strong> Please check your connection and try again, or write to <a href="mailto:info@daw.ind.in">info@daw.ind.in</a>.';
        alertBox.hidden = false; alertBox.focus();
      } finally { btn.disabled = false; btn.firstChild.textContent = 'Submit registration'; }
      return;
    }

    // No server connected yet: hand the details over by email instead.
    const lines = [
      ['Title', 'title'], ['First name', 'first_name'], ['Last name', 'last_name'], ['Name on badge', 'nick_name'],
      ['Designation', 'designation'], ['Organisation', 'organization'], ['Registrant category', 'registrant_category'],
      ['Days attending', 'days'], ['Training sessions', 'training_session'], ['Mobile', 'mobile'], ['Telephone', 'telephone'],
      ['Email', 'email_id'], ['Country', 'country'], ['State', 'state'], ['City', 'city'], ['Postal code', 'pincode'],
      ['Address line 1', 'address_line_1'], ['Address line 2', 'address_line_2'], ['Address line 3', 'address_line_3'],
      ['Heard about DAW from', 'hear_about_event'], ['Additional information', 'remarks'],
    ].map(([k, n]) => `${k}: ${data.get(n) || '-'}`).join('\n');
    const body = `Registration for Delhi Arbitration Weekend 2027 (25–28 February 2027)\n\n${lines}\n\nAuthorisation to use these details: Yes\n${$('profile_photo').files[0] ? '\n(Please attach your profile photo to this email.)\n' : ''}`;
    const mail = `mailto:info@daw.ind.in?subject=${encodeURIComponent(`DAW 2027 registration: ${data.get('first_name')} ${data.get('last_name')}`)}&body=${encodeURIComponent(body)}`;
    done(`Thank you, ${esc(data.get('first_name'))}. Online submission is being set up. To complete your registration now, send your details to the DAW team by email. We have written the email for you.`,
      `<a class="btn btn-solid" href="${mail}">Email my registration<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></a><button class="btn btn-ghost" type="button" id="edit-reg">Edit my details</button>`);
  });

  function done(msg, actions) {
    $('done-msg').innerHTML = msg;
    $('done-actions').innerHTML = actions;
    $('done-actions').hidden = !actions;
    form.hidden = true;
    const panel = $('reg-done');
    panel.hidden = false;
    panel.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const edit = $('edit-reg');
    if (edit) edit.addEventListener('click', () => { panel.hidden = true; form.hidden = false; $('first_name').focus(); });
  }
})();
