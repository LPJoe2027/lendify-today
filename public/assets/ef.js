// Everflow click tracking for traffic that does not come through an Everflow tracking link.
// Partner traffic arrives with ?click_id={transaction_id} and is left alone.
// Paid search arrives straight on the lander (gclid / utm_source), so we record the click
// here with EF.click() and keep the returned transaction ID as click_id. The lead form sends
// click_id to Lead Prosper, whose trigger posts sold leads back to Everflow.
(function () {
  var cfg = window.LENDIFY_CONFIG || {};
  var KEY = 'lt_track';
  var store = window.LT_TRACK || {};
  try { store = JSON.parse(sessionStorage.getItem(KEY) || '{}') || store; } catch (e) {}

  if (!cfg.EF_TRACKING_DOMAIN || !cfg.EF_OFFER_ID || !cfg.EF_PARTNERS) return;
  if (store.click_id || store.clickid || store.transaction_id) return; // already attributed
  if (store.ef_tid) return;                                            // click already recorded this session

  var source = (store.utm_source || '').toLowerCase();
  if (!source && (store.gclid || store.gbraid || store.wbraid)) source = 'google';
  var affId = cfg.EF_PARTNERS[source];
  if (!affId) return;

  function save(tid) {
    if (!tid) return;
    var s = {};
    try { s = JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
    s.click_id = tid; s.ef_tid = tid;
    try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
    if (window.LT_TRACK) { window.LT_TRACK.click_id = tid; window.LT_TRACK.ef_tid = tid; }
  }

  var sdk = document.createElement('script');
  sdk.src = cfg.EF_TRACKING_DOMAIN.replace(/\/$/, '') + '/scripts/sdk/everflow.js';
  sdk.async = true;
  sdk.onload = function () {
    if (!window.EF || !EF.click) return;
    var cut = function (v) { return v ? String(v).slice(0, 200) : ''; };
    EF.click({
      offer_id: cfg.EF_OFFER_ID,
      affiliate_id: affId,
      sub1: source,                                   // google
      sub2: cut(store.utm_campaign),                  // campaign
      sub3: cut(store.utm_term),                      // keyword (from the final URL suffix)
      sub4: cut(store.utm_content),                   // ad group
      sub5: cut(store.gclid || store.gbraid || store.wbraid)
    }).then(save).catch(function () {});
  };
  document.head.appendChild(sdk);
})();
