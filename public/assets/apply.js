// Lendify apply flow. Field names and order match the Sea of Loans form, so the same
// server mapping works for both and Lead Prosper sees identical data.
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  document.getElementById('yr').textContent = new Date().getFullYear();

  var CONSENT = 'By clicking "AGREE AND SUBMIT," I agree to the Terms of Use and Privacy Policy, including mandatory arbitration. ' +
    'I consent to receive marketing calls and texts from Lendify and its marketing partners at the number provided, including via automatic dialing systems, ' +
    'even if on a Do-Not-Call registry. Carrier and data rates may apply; consent is not required to purchase. ' +
    'I give written consent to the Credit Authorization and permit third-party Service Providers, and their partners, to obtain consumer reports about me under the Fair Credit Reporting Act.';

  var STATES = [['AL','Alabama'],['AK','Alaska'],['AZ','Arizona'],['AR','Arkansas'],['CA','California'],['CO','Colorado'],['CT','Connecticut'],['DE','Delaware'],['DC','District of Columbia'],['FL','Florida'],['GA','Georgia'],['HI','Hawaii'],['ID','Idaho'],['IL','Illinois'],['IN','Indiana'],['IA','Iowa'],['KS','Kansas'],['KY','Kentucky'],['LA','Louisiana'],['ME','Maine'],['MD','Maryland'],['MA','Massachusetts'],['MI','Michigan'],['MN','Minnesota'],['MS','Mississippi'],['MO','Missouri'],['MT','Montana'],['NE','Nebraska'],['NV','Nevada'],['NH','New Hampshire'],['NJ','New Jersey'],['NM','New Mexico'],['NY','New York'],['NC','North Carolina'],['ND','North Dakota'],['OH','Ohio'],['OK','Oklahoma'],['OR','Oregon'],['PA','Pennsylvania'],['RI','Rhode Island'],['SC','South Carolina'],['SD','South Dakota'],['TN','Tennessee'],['TX','Texas'],['UT','Utah'],['VT','Vermont'],['VA','Virginia'],['WA','Washington'],['WV','West Virginia'],['WI','Wisconsin'],['WY','Wyoming']];
  var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

  function opts(list) { return list.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join(''); }
  function range(a, b) { var r = []; for (var i = a; i <= b; i++) r.push(i); return r; }
  function choice(name, items, two) {
    return '<input type="hidden" name="' + name + '"><div class="opts' + (two ? ' two' : '') + '">' +
      items.map(function (i) { return '<button type="button" class="opt" data-name="' + name + '" data-val="' + i[0] + '">' + i[1] + '</button>'; }).join('') + '</div>';
  }
  function input(name, label, attrs) {
    return '<div class="field"><label class="f" for="' + name + '">' + label + '</label><input class="in" id="' + name + '" name="' + name + '" ' + (attrs || '') + '></div>';
  }
  function select(name, label, html, attrs) {
    return '<div class="field"><label class="f" for="' + name + '">' + label + '</label><select class="in" id="' + name + '" name="' + name + '" ' + (attrs || '') + '>' + html + '</select></div>';
  }

  function payDates() {
    var out = ['<option value="">Select a date</option>'], d = new Date();
    d.setHours(12, 0, 0, 0);
    for (var i = 1; i <= 45; i++) {
      d.setDate(d.getDate() + 1);
      var w = d.getDay();
      if (w === 0 || w === 6) continue;
      var iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      out.push('<option value="' + iso + '">' + d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) + '</option>');
    }
    return out.join('');
  }

  var amountItems = [500, 1000, 1500, 2000, 2500, 3000, 4000, 5000].map(function (a) { return [a, '$' + a.toLocaleString()]; });
  var yearOpts = '<option value="">Year</option>' + range(1926, new Date().getFullYear() - 18).reverse().map(function (y) { return '<option>' + y + '</option>'; }).join('');

  // Each step: id, title, hint, html, auto (choice step that advances on click), check(), skip()
  var STEPS = [
    { title: 'How much would you like to borrow?', hint: 'Choose an amount between $500 and $5,000.', auto: true,
      html: choice('loan_amount', amountItems, true) },
    { title: "What's your email address?", hint: "We'll send your request status here.",
      html: input('email', 'Email', 'type="email" autocomplete="email" inputmode="email" placeholder="you@example.com"') },
    { title: "What's your name?", hint: 'Enter it as it appears on your ID.',
      html: '<div class="row c2">' + input('first_name', 'First name', 'autocomplete="given-name"') + input('last_name', 'Last name', 'autocomplete="family-name"') + '</div>' },
    { title: "What's your phone number?", hint: 'Lenders may call or text to complete your request.',
      html: input('phone', 'Mobile phone', 'type="tel" autocomplete="tel-national" inputmode="numeric" placeholder="(555) 555-5555" data-mask="phone"') +
        input('work_phone', 'Work phone (optional)', 'type="tel" inputmode="numeric" placeholder="(555) 555-5555" data-mask="phone"') },
    { title: "What's the best time to reach you?", auto: true,
      html: choice('best_time_to_call', [['MORNING', 'Morning'], ['AFTERNOON', 'Afternoon'], ['EVENING', 'Evening']]) },
    { title: 'Where do you live?', hint: 'Your home address. P.O. boxes are not accepted.',
      html: input('zip', 'ZIP code', 'inputmode="numeric" autocomplete="postal-code" maxlength="5" placeholder="12345"') +
        '<div class="small" id="zipcity" style="margin:-8px 0 12px"></div>' +
        input('address', 'Street address', 'autocomplete="street-address" placeholder="123 Main St"') },
    { title: 'How long have you lived there?',
      html: '<div class="row c2">' + select('ma_years', 'Years', range(0, 40).map(function (y) { return '<option value="' + y + '">' + y + (y === 1 ? ' year' : ' years') + '</option>'; }).join('')) +
        select('ma_months', 'Months', range(0, 11).map(function (m) { return '<option value="' + m + '">' + m + (m === 1 ? ' month' : ' months') + '</option>'; }).join('')) + '</div>' +
        '<input type="hidden" name="months_at_address">' },
    { title: "What's your date of birth?", hint: 'You must be at least 18.',
      html: '<div class="row c3">' + select('birth_date_month', 'Month', '<option value="">Month</option>' + MONTHS.map(function (m, i) { return '<option value="' + (i + 1) + '">' + m + '</option>'; }).join(''), 'autocomplete="bday-month"') +
        select('birth_date_day', 'Day', '<option value="">Day</option>' + range(1, 31).map(function (d) { return '<option>' + d + '</option>'; }).join(''), 'autocomplete="bday-day"') +
        select('birth_date_year', 'Year', yearOpts, 'autocomplete="bday-year"') + '</div>' },
    { title: "What's your Social Security number?", hint: 'Lenders use it to verify your identity. It is encrypted when sent.',
      html: input('ssn', 'Social Security number', 'inputmode="numeric" autocomplete="off" placeholder="XXX-XX-XXXX" data-mask="ssn" data-tf-sensitive="true"') },
    { title: "What's your driver's license or state ID?",
      html: select('drivers_license_state', 'Issuing state', '<option value="">Select state</option>' + opts(STATES)) +
        input('drivers_license_number', 'License or ID number', 'autocomplete="off" data-tf-sensitive="true"') },
    { title: 'Are you active-duty military, or a dependent of someone who is?', auto: true,
      html: choice('active_military', [['NO', 'No'], ['YES', 'Yes']], true) },
    { title: "What's your main source of income?", auto: true,
      html: choice('income_source', [['EMPLOYMENT', 'Job income'], ['BENEFITS', 'Benefits (Social Security, disability, pension)']]) },
    { title: 'Where do you work?', skip: function (v) { return v.income_source !== 'EMPLOYMENT'; },
      html: input('employer_name', 'Employer name', 'autocomplete="organization"') +
        select('months_employed', 'How long have you worked there?', '<option value="">Select</option><option value="3">Less than 6 months</option><option value="9">6 to 12 months</option><option value="24">1 to 3 years</option><option value="48">More than 3 years</option>') },
    { title: 'How long have you received benefits?', auto: true, skip: function (v) { return v.income_source !== 'BENEFITS'; },
      html: choice('months_employed_ben', [['3', 'Less than 6 months'], ['9', '6 to 12 months'], ['24', '1 to 3 years'], ['48', 'More than 3 years']]) },
    { title: "What's your monthly income after taxes?", auto: true,
      html: choice('monthly_income', [['1500', 'Under $1,750'], ['2000', '$1,750 to $2,250'], ['2500', '$2,250 to $2,750'], ['3000', '$2,750 to $3,250'],
        ['3500', '$3,250 to $3,750'], ['4000', '$3,750 to $4,500'], ['5000', '$4,500 to $5,500'], ['6000', 'Over $5,500']], true) },
    { title: 'How often are you paid?', auto: true,
      html: choice('pay_frequency', [['WEEKLY', 'Every week'], ['BIWEEKLY', 'Every other week'], ['TWICEMONTHLY', 'Twice a month'], ['MONTHLY', 'Once a month']], true) },
    { title: "When's your next payday?",
      html: select('next_pay_date', 'Next pay date', payDates()) },
    { title: 'What type of bank account do you have?', auto: true,
      html: choice('bank_account_type', [['CHECKING', 'Checking'], ['SAVING', 'Savings']], true) },
    { title: 'Is your pay direct deposited?', auto: true,
      html: choice('direct_deposit', [['YES', 'Yes'], ['NO', 'No']], true) },
    { title: 'How long have you had this bank account?',
      html: '<div class="row c2">' + select('mb_years', 'Years', range(0, 40).map(function (y) { return '<option value="' + y + '">' + y + (y === 1 ? ' year' : ' years') + '</option>'; }).join('')) +
        select('mb_months', 'Months', range(0, 11).map(function (m) { return '<option value="' + m + '">' + m + (m === 1 ? ' month' : ' months') + '</option>'; }).join('')) + '</div>' +
        '<input type="hidden" name="months_at_bank">' },
    { title: 'How would you rate your credit?', auto: true,
      html: choice('credit_rating', [['GREAT', 'Excellent (720+)'], ['GOOD', 'Good (660 to 719)'], ['FAIR', 'Fair (600 to 659)'], ['POOR', 'Poor (under 600)']], true) },
    { title: "What's the loan for?",
      html: select('loan_purpose', 'Loan purpose', '<option value="">Select</option>' + opts([['EMERGENCY_SITUATION', 'Emergency'], ['AUTO_REPAIR', 'Auto repair'], ['MEDICAL_EXPENSES', 'Medical expenses'],
        ['HOME_IMPROVEMENT', 'Home improvement'], ['MAJOR_PURCHASE', 'Major purchase'], ['MOVING', 'Moving'], ['CREDIT_CARD_CONSOLIDATION', 'Credit card consolidation'],
        ['DEBT_CONSOLIDATION', 'Debt consolidation'], ['OTHER', 'Other']])) +
        '<label class="f">Do you have $10,000 or more in unsecured debt?</label>' + choice('unsecured_debt', [['NO', 'No'], ['YES', 'Yes']], true) },
    { title: 'Do you own or rent your home?', auto: true,
      html: choice('home_owner', [['YES', 'Own'], ['NO', 'Rent']], true) },
    { title: 'Do you own a car with a clear title?', hint: 'A paid-off vehicle in your name.', auto: true,
      html: choice('auto_title', [['YES', 'Yes'], ['NO', 'No']], true) },
    { title: 'Where should the money go?', hint: 'If you are approved, the lender deposits funds into this account.', last: true,
      html: select('bank_choice', 'Bank', '<option value="">Loading banks…</option>') +
        '<input type="hidden" name="bank_name">' +
        '<div class="field" id="bank_other_wrap" style="display:none"><label class="f" for="bank_name_other">Bank or credit union name</label><input class="in" id="bank_name_other" name="bank_name_other" autocomplete="off" placeholder="e.g. Chime, Varo, local credit union"></div>' +
        select('bank_state', 'State where you opened the account', '<option value="">Select state</option>' + opts(STATES)) +
        '<div class="field" id="bank_loc_wrap" style="display:none"><label class="f" for="bank_location">Which area?</label><select class="in" id="bank_location" name="bank_location"></select></div>' +
        input('routing_number', 'Routing number (9 digits)', 'inputmode="numeric" autocomplete="off" maxlength="9" data-tf-sensitive="true"') +
        '<div class="small" id="routing_hint" style="margin:-8px 0 12px"></div>' +
        input('account_number', 'Account number', 'inputmode="numeric" autocomplete="off" maxlength="17" data-tf-sensitive="true"') +
        '<div class="consent" id="consentbox"></div>' }
  ];

  // render
  var box = $('#steps');
  STEPS.forEach(function (s, i) {
    var el = document.createElement('div');
    el.className = 'fstep'; el.dataset.i = i;
    el.innerHTML = '<h2>' + s.title + '</h2>' + (s.hint ? '<p class="hint">' + s.hint + '</p>' : '') + s.html +
      '<div class="err" role="alert"></div><div class="nav">' +
      (s.auto ? '' : '<button type="button" class="btn next">' + (s.last ? 'AGREE AND SUBMIT' : 'Continue') + '</button>') +
      (i > 0 ? '<button type="button" class="btn ghost back">← Back</button>' : '') + '</div>';
    box.appendChild(el);
  });
  $('#consentbox').innerHTML = CONSENT.replace('Terms of Use', '<a href="/terms" target="_blank">Terms of Use</a>')
    .replace('Privacy Policy', '<a href="/privacy" target="_blank">Privacy Policy</a>')
    .replace('Credit Authorization', '<a href="/terms#credit" target="_blank">Credit Authorization</a>');
  $('#consent_text').value = CONSENT;

  var form = $('#leadForm');
  var f = function (n) { return form.elements[n]; };
  var val = function (n) { var e = f(n); return e ? String(e.value || '').trim() : ''; };
  var digits = function (s) { return String(s || '').replace(/\D/g, ''); };
  function values() { var v = {}; new FormData(form).forEach(function (x, k) { v[k] = String(x).trim(); }); return v; }

  // masks
  $$('[data-mask]').forEach(function (inp) {
    inp.addEventListener('input', function () {
      var d = digits(inp.value);
      if (inp.dataset.mask === 'phone') {
        d = d.replace(/^1/, '').slice(0, 10);
        inp.value = d.length > 6 ? '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6) : d.length > 3 ? '(' + d.slice(0, 3) + ') ' + d.slice(3) : d;
      } else if (inp.dataset.mask === 'ssn') {
        d = d.slice(0, 9);
        inp.value = d.length > 5 ? d.slice(0, 3) + '-' + d.slice(3, 5) + '-' + d.slice(5) : d.length > 3 ? d.slice(0, 3) + '-' + d.slice(3) : d;
      }
    });
  });
  ['zip', 'routing_number', 'account_number'].forEach(function (n) { f(n).addEventListener('input', function () { this.value = digits(this.value); }); });

  // zip lookup
  var zipOk = false;
  f('zip').addEventListener('input', function () {
    var z = this.value; zipOk = false; $('#zipcity').textContent = ''; $('#city').value = ''; $('#state').value = '';
    if (z.length !== 5) return;
    fetch('https://api.zippopotam.us/us/' + z).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.places || !j.places[0] || f('zip').value !== z) { $('#zipcity').textContent = "We couldn't find that ZIP code."; return; }
      var p = j.places[0]; $('#city').value = p['place name']; $('#state').value = p['state abbreviation'];
      $('#zipcity').textContent = p['place name'] + ', ' + p['state abbreviation'];
      zipOk = true;
    }).catch(function () { zipOk = true; });
  });

  function abaValid(a) {
    if (!/^\d{9}$/.test(a)) return false;
    var d = a.split('').map(Number);
    return (3 * (d[0] + d[3] + d[6]) + 7 * (d[1] + d[4] + d[7]) + (d[2] + d[5] + d[8])) % 10 === 0;
  }


  // ---- bank dropdown + routing lookup ----
  var BANKS = {}, ROUTING = {};
  var STATE_NAMES = {}; STATES.forEach(function (s) { STATE_NAMES[s[0]] = s[1]; });
  var bankSel = f('bank_choice'), locSel = f('bank_location'), routing = f('routing_number'), hint = $('#routing_hint');
  var autoRouting = '';
  function syncBankName() {
    var c = bankSel.value;
    f('bank_name').value = c === 'OTHER' ? val('bank_name_other') : c;
  }
  function setRouting(aba, label) {
    if (routing.value && routing.value !== autoRouting) return; // never overwrite what the person typed
    routing.value = aba || '';
    autoRouting = aba || '';
    hint.textContent = aba ? 'Filled in for ' + label + '. Please check it against your checks or banking app.' : '';
  }
  function locationsFor(bank, st) {
    var locs = BANKS[bank] ? Object.keys(BANKS[bank]) : [];
    if (locs.length === 1) return locs;
    var name = STATE_NAMES[st] || '';
    var m = locs.filter(function (l) { return name && (l === name || l.indexOf(name + ' ') === 0 || l.indexOf(name + ',') === 0 || l.indexOf(name + ' -') === 0 || l.indexOf(name + ' –') === 0); });
    if (!m.length && name) m = locs.filter(function (l) { return /^All other/i.test(l); });
    return m;
  }
  function updateBank() {
    var bank = bankSel.value;
    $('#bank_other_wrap').style.display = bank === 'OTHER' ? '' : 'none';
    syncBankName();
    var wrap = $('#bank_loc_wrap');
    wrap.style.display = 'none'; locSel.innerHTML = '';
    if (!bank || bank === 'OTHER') { setRouting('', ''); return; }
    var locs = locationsFor(bank, val('bank_state'));
    if (locs.length === 1) { setRouting(BANKS[bank][locs[0]], bank + (locs[0] === 'All Locations' ? '' : ' (' + locs[0] + ')')); return; }
    if (locs.length > 1) {
      locSel.innerHTML = '<option value="">Select area</option>' + locs.map(function (l) { return '<option>' + l + '</option>'; }).join('');
      wrap.style.display = ''; setRouting('', ''); return;
    }
    setRouting('', '');
    if (val('bank_state')) hint.textContent = "We don't have a routing number for " + bank + ' in that state. Please enter it from your checks or banking app.';
  }
  bankSel.addEventListener('change', updateBank);
  f('bank_state').addEventListener('change', updateBank);
  f('bank_name_other').addEventListener('input', syncBankName);
  locSel.addEventListener('change', function () {
    var b = bankSel.value, l = locSel.value;
    if (b && l && BANKS[b]) setRouting(BANKS[b][l], b + ' (' + l + ')');
  });
  routing.addEventListener('input', function () {
    if (routing.value !== autoRouting) { autoRouting = ''; hint.textContent = ''; }
    var b = ROUTING[routing.value];
    if (routing.value.length === 9 && b && bankSel.value !== b && BANKS[b]) {
      bankSel.value = b; $('#bank_other_wrap').style.display = 'none'; syncBankName();
      hint.textContent = 'That routing number belongs to ' + b + '.';
    }
  });
  fetch('/assets/banks.json').then(function (r) { return r.json(); }).then(function (j) {
    BANKS = j.banks || {}; ROUTING = j.routing || {};
    bankSel.innerHTML = '<option value="">Select your bank</option>' +
      Object.keys(BANKS).map(function (b) { return '<option>' + b.replace(/&/g, '&amp;') + '</option>'; }).join('') +
      '<option value="OTHER">Other bank or credit union</option>';
  }).catch(function () {
    bankSel.innerHTML = '<option value="">Select your bank</option><option value="OTHER">Other bank or credit union</option>';
  });

  // validation per step index
  function check(i) {
    var bad = function (n, msg) { if (n && f(n)) { f(n).classList.add('bad'); f(n).focus(); } return msg; };
    $$('.in.bad').forEach(function (e) { e.classList.remove('bad'); });
    switch (i) {
      case 1: if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(val('email'))) return bad('email', 'Please enter a valid email address.'); break;
      case 2:
        if (!/^[A-Za-z][A-Za-z' .-]{0,39}$/.test(val('first_name'))) return bad('first_name', 'Please enter your first name.');
        if (!/^[A-Za-z][A-Za-z' .-]{0,39}$/.test(val('last_name'))) return bad('last_name', 'Please enter your last name.');
        break;
      case 3:
        if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(digits(val('phone')))) return bad('phone', 'Please enter a valid 10-digit phone number.');
        if (val('work_phone') && !/^[2-9]\d{9}$/.test(digits(val('work_phone')))) return bad('work_phone', 'Please enter a valid work phone or leave it blank.');
        break;
      case 5:
        if (!/^\d{5}$/.test(val('zip')) || !$('#state').value) return bad('zip', 'Please enter a valid ZIP code.');
        if ($('#state').value === 'NY') return bad('zip', "Sorry, we can't accept requests from New York residents.");
        if (val('address').length < 4 || !/\d/.test(val('address'))) return bad('address', 'Please enter your street address.');
        if (/p\.?\s*o\.?\s*box/i.test(val('address'))) return bad('address', 'Please enter a street address, not a P.O. box.');
        break;
      case 6: f('months_at_address').value = Number(val('ma_years')) * 12 + Number(val('ma_months')); break;
      case 7: {
        var m = Number(val('birth_date_month')), d = Number(val('birth_date_day')), y = Number(val('birth_date_year'));
        if (!m) return bad('birth_date_month', 'Please choose a month.');
        if (!d) return bad('birth_date_day', 'Please choose a day.');
        if (!y) return bad('birth_date_year', 'Please choose a year.');
        var dt = new Date(y, m - 1, d);
        if (dt.getMonth() !== m - 1) return bad('birth_date_day', 'That date does not exist.');
        var now = new Date(), age = now.getFullYear() - y - ((now.getMonth() < m - 1 || (now.getMonth() === m - 1 && now.getDate() < d)) ? 1 : 0);
        if (age < 18) return bad('birth_date_year', 'You must be at least 18.');
        $('#dob').value = y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
        break;
      }
      case 8: {
        var s = digits(val('ssn'));
        if (!/^\d{9}$/.test(s) || /^(000|666|9)/.test(s) || s.slice(3, 5) === '00' || s.slice(5) === '0000') return bad('ssn', 'Please enter a valid Social Security number.');
        break;
      }
      case 9:
        if (!val('drivers_license_state')) return bad('drivers_license_state', 'Please choose the issuing state.');
        if (!/^[A-Za-z0-9 -]{4,20}$/.test(val('drivers_license_number'))) return bad('drivers_license_number', 'Please enter your license or ID number.');
        break;
      case 12:
        if (val('employer_name').length < 2) return bad('employer_name', 'Please enter your employer.');
        if (!val('months_employed')) return bad('months_employed', 'Please choose how long you have worked there.');
        break;
      case 16: if (!val('next_pay_date')) return bad('next_pay_date', 'Please choose your next pay date.'); break;
      case 19: f('months_at_bank').value = Number(val('mb_years')) * 12 + Number(val('mb_months')); break;
      case 21:
        if (!val('loan_purpose')) return bad('loan_purpose', 'Please choose a loan purpose.');
        if (!val('unsecured_debt')) return 'Please answer the unsecured debt question.';
        break;
      case 24:
        syncBankName();
        if (!val('bank_choice')) return bad('bank_choice', 'Please choose your bank.');
        if (val('bank_name').length < 2) return bad('bank_name_other', 'Please enter your bank name.');
        if (!val('bank_state')) return bad('bank_state', 'Please choose a state.');
        if (!abaValid(val('routing_number'))) return bad('routing_number', 'Please check your 9-digit routing number.');
        if (!/^\d{4,17}$/.test(val('account_number'))) return bad('account_number', 'Please enter your account number.');
        break;
    }
    var st = STEPS[i];
    if (st.auto) { var hid = $('.fstep[data-i="' + i + '"] input[type=hidden]'); if (hid && !hid.value) return 'Please choose an option.'; }
    return '';
  }

  // navigation
  var cur = 0, history = [];
  var visible = function () { var v = values(); return STEPS.map(function (s, i) { return s.skip && s.skip(v) ? -1 : i; }).filter(function (i) { return i >= 0; }); };
  function show(i) {
    $$('.fstep').forEach(function (e) { e.classList.toggle('active', Number(e.dataset.i) === i); });
    cur = i; $('#form_step').value = i;
    var vis = visible(), pos = vis.indexOf(i) + 1, pct = Math.round((pos - 1) / vis.length * 100);
    $('#bar').style.width = Math.max(pct, 3) + '%';
    $('#stepno').textContent = 'Step ' + pos + ' of ' + vis.length;
    $('#pct').textContent = pct + '% complete';
    var first = $('.fstep.active .in'); if (first && window.innerWidth > 700) first.focus();
    window.scrollTo(0, 0);
  }
  function next() {
    var el = $('.fstep.active .err'), msg = check(cur);
    el.textContent = msg; if (msg) return;
    if (STEPS[cur].last) return submit();
    var v = values(), n = cur + 1;
    while (n < STEPS.length && STEPS[n].skip && STEPS[n].skip(v)) n++;
    history.push(cur); show(n);
  }
  box.addEventListener('click', function (e) {
    var o = e.target.closest('.opt');
    if (o) {
      var step = o.closest('.fstep');
      $$('.opt[data-name="' + o.dataset.name + '"]', step).forEach(function (x) { x.classList.remove('sel'); });
      o.classList.add('sel'); f(o.dataset.name).value = o.dataset.val;
      if (STEPS[cur].auto) setTimeout(next, 150);
      return;
    }
    if (e.target.closest('.next')) return next();
    if (e.target.closest('.back') && history.length) show(history.pop());
  });
  form.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); next(); } });

  // preselect amount from the home page
  var qa = new URLSearchParams(location.search).get('amount');
  if (qa) { var b = $('.opt[data-name="loan_amount"][data-val="' + qa + '"]'); if (b) { b.classList.add('sel'); f('loan_amount').value = qa; history.push(0); show(1); } else show(0); }
  else show(0);

  var sending = false;
  function submit() {
    if (sending) return; sending = true;
    var btn = $('.fstep.active .next'); btn.disabled = true; btn.textContent = 'Finding a lender…';
    $('#consent_timestamp').value = new Date().toISOString();
    $('#tcpa_consent').value = 'YES';
    var data = values();
    var t = window.LT_TRACK || {};
    Object.keys(t).forEach(function (k) { if (!data[k]) data[k] = t[k]; });
    data.page_url = location.href;
    if (!/^\d{10}$/.test(digits(data.work_phone))) data.work_phone = data.phone;
    data.drivers_license_number = String(data.drivers_license_number || '').toUpperCase().replace(/[\s-]/g, '');
    data.sub_id = data.sub_id || data.subid || data.sub1 || data.utm_source || '';
    data.click_id = data.click_id || data.clickid || data.transaction_id || '';
    var tf = document.querySelector('[name=xxTrustedFormCertUrl]'); if (tf) data.xxTrustedFormCertUrl = tf.value;
    var tok = document.querySelector('[name=xxTrustedFormToken]'); if (tok) data.xxTrustedFormToken = tok.value;
    var ping = document.querySelector('[name=xxTrustedFormPingUrl]'); if (ping) data.xxTrustedFormPingUrl = ping.value;

    fetch('/api/lead/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (j) {
        try { sessionStorage.removeItem('lt_track'); } catch (e) {}
        if (j && j.redirect_url && /^https?:\/\//i.test(j.redirect_url)) { location.href = j.redirect_url; return; }
        if (j && j.error && j.error !== 'rejected' && j.field) {
          sending = false; btn.disabled = false; btn.textContent = 'AGREE AND SUBMIT';
          $('.fstep.active .err').textContent = j.message || 'Please check your information and try again.'; return;
        }
        location.href = '/thank-you/';
      })
      .catch(function () { location.href = '/thank-you/'; });
  }
})();
