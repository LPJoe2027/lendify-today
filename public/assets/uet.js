// Microsoft Advertising (Bing) UET tag. Loads only when UET_TAG_ID is set in config.js.
(function () {
  var id = (window.LENDIFY_CONFIG || {}).UET_TAG_ID;
  if (!id) return;
  (function (w, d, t, u, o) {
    w[u] = w[u] || [], o.ts = (new Date).getTime();
    var n = d.createElement(t);
    n.src = 'https://bat.bing.net/bat.js?ti=' + o.ti + ('uetq' != u ? '&q=' + u : '');
    n.async = 1;
    n.onload = n.onreadystatechange = function () {
      var s = this.readyState;
      s && 'loaded' !== s && 'complete' !== s ||
        (o.q = w[u], w[u] = new UET(o), w[u].push('pageLoad'), n.onload = n.onreadystatechange = null);
    };
    var i = d.getElementsByTagName(t)[0];
    i.parentNode.insertBefore(n, i);
  })(window, document, 'script', 'uetq', { ti: id, enableAutoSpaTracking: true });
  // Conversion: completed application (thank-you page)
  if (/^\/thank-you\/?$/.test(location.pathname)) {
    window.uetq = window.uetq || [];
    window.uetq.push('event', 'submit_lead_form', {});
  }
})();
