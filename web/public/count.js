// Counts page views with Vercel Web Analytics. Nothing after # or ? is sent, because it can hold someone's film or payment number.
(function () {
  if (!/(^|\.)getfilmdesk\.com$/.test(location.hostname)) return;
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  window.va('beforeSend', function (event) { return Object.assign({}, event, { url: event.url.split(/[?#]/)[0] }); });
  var s = document.createElement('script'); s.defer = true; s.src = '/_vercel/insights/script.js'; document.head.appendChild(s);
})();
