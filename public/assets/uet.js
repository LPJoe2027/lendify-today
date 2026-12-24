// Microsoft Advertising (Bing) UET tag. Loads only when UET_TAG_ID is set in config.js.
(function () {
  var id = (window.LENDIFY_CONFIG || {}).UET_TAG_ID;
  if (!id) return;
  (function (w, d, t, r, u) {
    var f, n, i;
    w[u] = w[u] || [];
    f = function () {
      var o = { ti: id, enableAutoSpaTracking: true };
      o.q = w[u]; w[u] = new UET(o); w[u].push('pageLoad');
    };
    n = d.createElement(t); n.src = r; n.async = 1;
    n.onload = n.onreadystatechange = function () {
      var s = this.readyState;
      if (!s || s === 'loaded' || s === 'complete') { f(); n.onload = n.onreadystatechange = null; }
    };
    i = d.getElementsByTagName(t)[0]; i.parentNode.insertBefore(n, i);
  })(window, document, 'script', '//bat.bing.com/bat.js', 'uetq');
  // Conversion: a completed application (thank-you page)
  if (/^\/thank-you\/?$/.test(location.pathname)) {
    window.uetq = window.uetq || [];
    window.uetq.push('event', 'submit_lead_form', { event_category: 'lead', event_label: 'lendify_application' });
  }
})();
