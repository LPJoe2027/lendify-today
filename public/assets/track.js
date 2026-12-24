// Captures Everflow / affiliate tracking params on any page and keeps them for the session.
(function () {
  var KEYS = ['msclkid', 'gclid', 'gbraid', 'wbraid', 'click_id', 'clickid', 'transaction_id', 'aff_id', 'affid', 'sub1', 'sub2', 'sub3', 'sub4', 'sub5',
    'sub_id', 'subid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'oid'];
  var store = {};
  try { store = JSON.parse(sessionStorage.getItem('lt_track') || '{}') || {}; } catch (e) { store = {}; }
  var q = new URLSearchParams(location.search);
  var changed = false;
  KEYS.forEach(function (k) {
    var v = q.get(k);
    // Everflow leaves the macro text in place when it has no value
    if (v && !/^\{.*\}$/.test(v)) { store[k] = v.slice(0, 200); changed = true; }
  });
  // paid search: tag the source when the ad platform's click ID is present
  if (store.msclkid && !store.utm_source) { store.utm_source = 'bing'; changed = true; }
  if ((store.gclid || store.gbraid || store.wbraid) && !store.utm_source) { store.utm_source = 'google'; changed = true; }
  if (!store.landing_page_url) { store.landing_page_url = location.href.slice(0, 500); changed = true; }
  if (changed) { try { sessionStorage.setItem('lt_track', JSON.stringify(store)); } catch (e) {} }
  window.LT_TRACK = store;

  // carry tracking params on links to /apply
  document.addEventListener('DOMContentLoaded', function () {
    var qs = new URLSearchParams();
    ['click_id', 'aff_id', 'sub1', 'sub2', 'sub3', 'utm_source', 'utm_campaign'].forEach(function (k) { if (store[k]) qs.set(k, store[k]); });
    var s = qs.toString();
    if (!s) return;
    document.querySelectorAll('a[href^="/apply"]').forEach(function (a) {
      var u = new URL(a.getAttribute('href'), location.origin);
      qs.forEach(function (v, k) { if (!u.searchParams.has(k)) u.searchParams.set(k, v); });
      a.setAttribute('href', u.pathname + u.search);
    });
  });
})();
