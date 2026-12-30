'use strict';
// DigitalOcean Function: POST /api/lead/submit
// Validates the Lendify form, maps it to the Lead Prosper campaign fields (same values
// Sea of Loans sends), and posts it to Lead Prosper's direct_post endpoint.
// Env (set on the functions component in App Platform): LP_CAMPAIGN_ID, LP_SUPPLIER_ID,
// LP_KEY (secret), LP_TEST ("1" = flag leads as test), LP_ENDPOINT (optional).

const PAY_FREQ = { WEEKLY: '1', BIWEEKLY: '2', TWICEMONTHLY: '3', MONTHLY: '4' };
const INCOME_TYPE = { EMPLOYMENT: '1', BENEFITS: '2' };
const ACCOUNT_TYPE = { CHECKING: '1', SAVING: '2', SAVINGS: '2' };
const CONTACT_TOD = { MORNING: '1', AFTERNOON: '2', EVENING: '3', ANYTIME: '4' };

const digits = (s) => String(s ?? '').replace(/\D/g, '');
const clean = (s, max = 200) => String(s ?? '').trim().slice(0, max);
const yn = (v) => (String(v).toUpperCase() === 'YES' || v === true || v === 'true' ? 'true' : 'false');


function abaValid(a) {
  if (!/^\d{9}$/.test(a)) return false;
  const d = a.split('').map(Number);
  return (3 * (d[0] + d[3] + d[6]) + 7 * (d[1] + d[4] + d[7]) + (d[2] + d[5] + d[8])) % 10 === 0;
}

function age(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const now = new Date();
  let a = now.getUTCFullYear() - y;
  if (now.getUTCMonth() + 1 < m || (now.getUTCMonth() + 1 === m && now.getUTCDate() < d)) a--;
  return a;
}

function addDays(iso, n) { const t = new Date(iso + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
function addMonths(iso, n) {
  const t = new Date(iso + 'T12:00:00Z'); const day = t.getUTCDate();
  t.setUTCDate(1); t.setUTCMonth(t.getUTCMonth() + n);
  const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  t.setUTCDate(Math.min(day, last)); return t.toISOString().slice(0, 10);
}
function endOfMonth(iso) { const t = new Date(iso + 'T12:00:00Z'); return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).toISOString().slice(0, 10); }
// Same rule Sea of Loans produced in LP: semimonthly pays the 1st/15th style -> next one 14ish days out
function payAfterNext(next, freq) {
  switch (freq) {
    case '1': return addDays(next, 7);
    case '2': return addDays(next, 14);
    case '3': { const d = Number(next.slice(8, 10)); return d < 15 ? next.slice(0, 8) + '15' : d === 15 ? endOfMonth(next) : addMonths(next.slice(0, 8) + '01', 1); }
    case '4': return addMonths(next, 1);
    default: return '';
  }
}

function mapLead(b, headers) {
  const errors = [];
  const need = (cond, field, message) => { if (!cond) errors.push({ field, message }); };

  const phone = digits(b.phone).replace(/^1(\d{10})$/, '$1');
  let phoneWork = digits(b.work_phone).replace(/^1(\d{10})$/, '$1');
  if (!/^\d{10}$/.test(phoneWork)) phoneWork = phone;
  const ssn = digits(b.ssn);
  const zip = digits(b.zip).slice(0, 5);
  const aba = digits(b.routing_number);
  const acct = digits(b.account_number);
  const state = clean(b.state, 2).toUpperCase();
  let dob = clean(b.dob, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) && b.birth_date_year) {
    dob = `${b.birth_date_year}-${String(b.birth_date_month).padStart(2, '0')}-${String(b.birth_date_day).padStart(2, '0')}`;
  }
  const income = String(b.income_source || '').toUpperCase();
  const freq = PAY_FREQ[String(b.pay_frequency || '').toUpperCase()] || '';
  const next = clean(b.next_pay_date, 10);
  const monthsEmployed = income === 'BENEFITS' ? (b.months_employed_ben || b.months_employed) : b.months_employed;
  const monthsAtAddress = b.months_at_address !== undefined && b.months_at_address !== ''
    ? Number(b.months_at_address) : Number(b.ma_years || 0) * 12 + Number(b.ma_months || 0);
  const monthsAtBank = b.months_at_bank !== undefined && b.months_at_bank !== ''
    ? Number(b.months_at_bank) : Number(b.mb_years || 0) * 12 + Number(b.mb_months || 0);

  need(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean(b.email)), 'email', 'Please enter a valid email address.');
  need(clean(b.first_name) && clean(b.last_name), 'first_name', 'Please enter your name.');
  need(/^[2-9]\d{9}$/.test(phone), 'phone', 'Please enter a valid phone number.');
  need(/^\d{5}$/.test(zip), 'zip', 'Please enter a valid ZIP code.');
  need(/^[A-Z]{2}$/.test(state), 'zip', 'Please enter a valid ZIP code.');
  need(state !== 'NY', 'zip', "Sorry, we can't accept requests from New York residents.");
  need(clean(b.address).length > 3, 'address', 'Please enter your street address.');
  need(/^\d{4}-\d{2}-\d{2}$/.test(dob) && age(dob) >= 18 && age(dob) < 100, 'birth_date_year', 'Please check your date of birth.');
  need(/^\d{9}$/.test(ssn), 'ssn', 'Please check your Social Security number.');
  need(INCOME_TYPE[income], 'income_source', 'Please choose your income source.');
  need(freq, 'pay_frequency', 'Please choose how often you are paid.');
  need(/^\d{4}-\d{2}-\d{2}$/.test(next), 'next_pay_date', 'Please choose your next pay date.');
  need(abaValid(aba), 'routing_number', 'Please check your routing number.');
  need(/^\d{4,17}$/.test(acct), 'account_number', 'Please check your account number.');
  need(Number(b.loan_amount) >= 100, 'loan_amount', 'Please choose a loan amount.');
  need(Number(b.monthly_income) > 0, 'monthly_income', 'Please choose your monthly income.');

  const ip = headers['do-connecting-ip'] || headers['cf-connecting-ip'] || (headers['x-forwarded-for'] || '').split(',')[0].trim();

  const lead = {
    first_name: clean(b.first_name, 50),
    last_name: clean(b.last_name, 50),
    email: clean(b.email, 120).toLowerCase(),
    phone,
    date_of_birth: dob,
    address: clean(b.address, 120),
    city: clean(b.city, 60),
    state,
    zip_code: zip,
    ip_address: ip,
    user_agent: clean(headers['user-agent'], 400),
    landing_page_url: clean(b.landing_page_url || b.page_url, 500),
    trustedform_cert_url: clean(b.xxTrustedFormCertUrl, 300),
    tcpa_text: clean(b.consent_text, 1500),
    bank_name: clean(b.bank_name, 80),
    drivers_license_number: clean(b.drivers_license_number, 25).toUpperCase().replace(/[\s-]/g, ''),
    drivers_license_state: clean(b.drivers_license_state, 2).toUpperCase(),
    employer_name: income === 'BENEFITS' ? (clean(b.employer_name, 80) || 'Benefits') : clean(b.employer_name, 80),
    phone_work: phoneWork,
    next_pay_date: next,
    pay_after_next_date: next && freq ? payAfterNext(next, freq) : '',
    aba_routing: aba,
    account_no: acct,
    months_at_employer: String(Number(monthsEmployed) || 0),
    months_at_address: String(monthsAtAddress || 0),
    months_at_bank: String(monthsAtBank || 0),
    net_monthly_income: String(Number(b.monthly_income) || 0),
    requested_loan_amount: String(Number(b.loan_amount) || 0),
    ssn,
    pay_frequency: freq,
    income_type: INCOME_TYPE[income] || '',
    account_type: ACCOUNT_TYPE[String(b.bank_account_type || '').toUpperCase()] || '1',
    preferred_contact_tod: CONTACT_TOD[String(b.best_time_to_call || '').toUpperCase()] || '',
    active_military: yn(b.active_military),
    home_owner: yn(b.home_owner),
    direct_deposit: yn(b.direct_deposit),
    click_id: clean(b.click_id || b.clickid || b.transaction_id, 100),
    lp_subid1: clean(b.sub_id || b.subid || b.sub1 || b.utm_source, 100),
    msclkid: clean(b.msclkid, 100),
    lp_subid2: 'lendify.today',
  };
  return { lead, errors };
}


// Decline exit path (offerwall / credit score CTA). Consumers no lender buys go here,
// with their info prefilled so the rotating offers can prepop. AffiliateReferenceID carries
// our click ID back on the exit-path partner's conversion pixel.
const EXIT_BASE = 'https://secure.rspcdn.com/xprr/red/PID/16422/SID/';
function exitUrl(b, lead) {
  const sid = (v) => encodeURIComponent(String(v || '').replace(/[,/\s]+/g, '_').slice(0, 60));
  const source = b.aff_id || b.affid || b.utm_source || 'direct';
  const ref = lead.click_id || b.lead_ref || '';
  const st = lead.state, zip = lead.zip_code, addr = lead.address;
  const q = new URLSearchParams({
    AffiliateReferenceID: ref,
    fname: lead.first_name, custfname: lead.first_name,
    lname: lead.last_name, custlname: lead.last_name,
    email: lead.email, phone: lead.phone,
    address: addr, custaddress: addr,
    city: lead.city, state: st, province: st,
    zip, custzip: zip, postalcode: zip, zipcode: zip,
  });
  // SID: site, traffic source, campaign (same layout on all four loan landers)
  return EXIT_BASE + [sid('lendify'), sid(source), sid(b.utm_campaign || b.sub1 || '')].join(',') + '?' + q.toString();
}

function reply(body, statusCode = 200) {
  return { statusCode, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }, body };
}

async function main(args) {
  const method = String(args.__ow_method || args.http?.method || 'post').toLowerCase();
  if (method !== 'post') return reply({ error: 'method_not_allowed' }, 405);
  const headers = Object.fromEntries(Object.entries(args.__ow_headers || args.http?.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));

  // body: web:raw gives __ow_body (maybe base64); otherwise params are merged into args
  let b = {};
  if (typeof args.__ow_body === 'string' && args.__ow_body) {
    let raw = args.__ow_body;
    if (!raw.trim().startsWith('{')) { try { raw = Buffer.from(raw, 'base64').toString('utf8'); } catch {} }
    try { b = JSON.parse(raw); } catch { return reply({ error: 'bad_request' }, 400); }
  } else {
    b = Object.fromEntries(Object.entries(args).filter(([k]) => !k.startsWith('__ow_') && k !== 'http'));
  }

  if (b['bot-field']) return reply({ ok: true });

  const { lead, errors } = mapLead(b, headers);
  if (errors.length) return reply({ error: 'invalid', field: errors[0].field, message: errors[0].message }, 422);

  const env = process.env;
  if (!env.LP_CAMPAIGN_ID || !env.LP_SUPPLIER_ID || !env.LP_KEY) {
    console.log('lead not sent: Lead Prosper env vars missing');
    return reply({ error: 'not_configured' }, 500);
  }
  const payload = { lp_campaign_id: String(env.LP_CAMPAIGN_ID), lp_supplier_id: String(env.LP_SUPPLIER_ID), lp_key: String(env.LP_KEY), ...lead };
  if (env.LP_TEST === '1' || env.LP_TEST === 'true') payload.lp_action = 'test';

  let lp = {};
  try {
    const r = await fetch(env.LP_ENDPOINT || 'https://api.leadprosper.io/direct_post', {
      method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(payload),
    });
    lp = await r.json().catch(() => ({}));
  } catch (e) {
    console.log('Lead Prosper post failed', String(e));
    return reply({ error: 'upstream', redirect_url: exitUrl(b, lead) });
  }
  // outcome only, never the lead
  console.log('lp result', JSON.stringify({ status: lp.status, code: lp.code, lead_id: lp.lead_id, message: lp.message }));

  const status = String(lp.status || '').toUpperCase();
  const redirect = lp.redirect_url || lp.redirect || (lp.data && lp.data.redirect_url) || '';
  if (status === 'ACCEPTED') return reply({ ok: true, lead_id: lp.lead_id, redirect_url: /^https?:\/\//i.test(redirect) ? redirect : undefined });
  // not sold (no buyer, error or duplicate) -> decline exit path
  if (lp.lead_id) b.lead_ref = 'lp' + lp.lead_id;
  const declined = status === 'DUPLICATED' || status === 'DUPLICATE' ? 'duplicate' : 'rejected';
  return reply({ error: declined, redirect_url: exitUrl(b, lead) });
}

module.exports = { main, mapLead, exitUrl };
