/* Entdecken – Sprachen
   Deutsch steht direkt in den Seiten. Englisch und Schwedisch kommen über ?lang=en bzw. ?lang=sv.
   Übersetzt wird über den deutschen Text als Schlüssel: gemeinsame Texte stehen unten in GEMEINSAM,
   seitenspezifische in window.TEXTE der jeweiligen Seite (vor dieser Datei einbinden).
   Elemente mit data-t="schluessel" bekommen ihren Inhalt als HTML aus der Liste (für Absätze mit Links).
   In Skripten: t('Deutscher Text', {zahl: 3}) – {zahl} wird ersetzt. */
(function () {
  var q = new URLSearchParams(location.search).get('lang');
  var L = q === 'en' || q === 'sv' ? q : 'de';

  var GEMEINSAM = {
    en: {
      '← Zur Übersicht': '← Back to overview', '← Zur Startseite': '← Back to the home page',
      'Impressum': 'Legal notice', 'Datenschutz': 'Privacy', 'Nutzungsbedingungen': 'Terms',
      'Angaben ohne Gewähr.': 'No guarantee of accuracy.', 'Uhr': '', 'Sprache': 'Language'
    },
    sv: {
      '← Zur Übersicht': '← Till översikten', '← Zur Startseite': '← Till startsidan',
      'Impressum': 'Impressum', 'Datenschutz': 'Dataskydd', 'Nutzungsbedingungen': 'Villkor',
      'Angaben ohne Gewähr.': 'Uppgifterna lämnas utan garanti.', 'Uhr': '', 'Sprache': 'Språk'
    }
  };
  var eigene = (window.TEXTE || {})[L] || {};
  var D = Object.assign({}, GEMEINSAM[L] || {}, eigene);
  var LOC = {de: 'de-DE', en: 'en-GB', sv: 'sv-SE'}[L];

  function t(s, werte) {
    var r = L === 'de' ? s : (Object.prototype.hasOwnProperty.call(D, s) ? D[s] : s);
    if (werte) r = r.replace(/\{(\w+)\}/g, function (_, k) { return werte[k] !== undefined ? werte[k] : '{' + k + '}'; });
    return r;
  }
  // Uhrzeit: im Deutschen „14:05 Uhr“, sonst nur „14:05“
  function uhrzeit(d) { return d.toLocaleTimeString(LOC, {hour: '2-digit', minute: '2-digit'}) + (L === 'de' ? ' Uhr' : ''); }
  // Link innerhalb von rutoso.de in der gewählten Sprache
  function link(href) {
    if (L === 'de' || !href) return href;
    if (href === '/' ) return '/' + L + '/';
    if (/^\/entdecken\//.test(href) && !/[?&]lang=/.test(href)) return href.replace(/(#.*)?$/, function (h) { return (href.indexOf('?') < 0 ? '?' : '&') + 'lang=' + L + h; });
    return href;
  }
  window.SPRACHE = {L: L, LOC: LOC, t: t, uhrzeit: uhrzeit, link: link};
  window.t = t;

  document.documentElement.lang = L;
  if (L !== 'de') {
    document.title = t(document.title);
    var md = document.querySelector('meta[name="description"]'); if (md) md.content = t(md.content);
    // Textknoten
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {acceptNode: function (n) {
      var p = n.parentNode && n.parentNode.nodeName; return p === 'SCRIPT' || p === 'STYLE' ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }});
    var liste = []; while (w.nextNode()) liste.push(w.currentNode);
    liste.forEach(function (n) {
      var roh = n.nodeValue, s = roh.trim();
      if (s && Object.prototype.hasOwnProperty.call(D, s)) n.nodeValue = roh.replace(s, D[s]);
    });
    // Attribute
    ['title', 'aria-label', 'placeholder', 'alt'].forEach(function (a) {
      document.querySelectorAll('[' + a + ']').forEach(function (e) { var v = e.getAttribute(a); if (Object.prototype.hasOwnProperty.call(D, v)) e.setAttribute(a, D[v]); });
    });
    // Ganze Absätze
    document.querySelectorAll('[data-t]').forEach(function (e) { var k = e.getAttribute('data-t'); if (Object.prototype.hasOwnProperty.call(D, k)) e.innerHTML = D[k]; });
    // Stand-Datum
    document.querySelectorAll('.stand').forEach(function (e) {
      var d = new Date(e.dataset.datum + 'T12:00:00');
      e.textContent = ' · ' + (L === 'en' ? 'Updated: ' : 'Uppdaterad: ') + d.toLocaleDateString(LOC, {day: 'numeric', month: 'short', year: 'numeric'});
    });
    // Hinweis, dass die Rechtstexte deutsch sind
    var f = document.querySelector('footer');
    if (f) { var h = document.createElement('span'); h.textContent = L === 'en' ? '(legal texts in German)' : '(juridiska texter på tyska)'; f.appendChild(h); }
  }
  // Links in der gewählten Sprache halten
  document.querySelectorAll('a[href]').forEach(function (a) { var h = a.getAttribute('href'); var n = link(h); if (n !== h) a.setAttribute('href', n); });

  // Sprachumschalter oben rechts, wie auf den übrigen Seiten
  var kopf = document.querySelector('header');
  if (kopf) {
    var st = document.createElement('style');
    st.textContent = 'header{position:relative}.sprachen{position:absolute;top:.7rem;right:max(1.25rem,calc((100% - 52rem)/2));display:flex;gap:.3rem;font-size:.85rem}.sprachen a,.sprachen strong{color:#fff;text-decoration:none;padding:.1rem .45rem;border-radius:.4rem}.sprachen a{opacity:.8}.sprachen a:hover,.sprachen a:focus-visible{opacity:1;background:rgba(255,255,255,.15);outline:none}.sprachen strong{background:rgba(255,255,255,.2);font-weight:600}';
    document.head.appendChild(st);
    var nav = document.createElement('nav'); nav.className = 'sprachen'; nav.setAttribute('aria-label', t('Sprache'));
    [['de', 'DE', 'Deutsch'], ['en', 'EN', 'English'], ['sv', 'SV', 'Svenska']].forEach(function (s) {
      var e;
      if (s[0] === L) { e = document.createElement('strong'); }
      else { e = document.createElement('a'); var u = new URL(location.href); if (s[0] === 'de') u.searchParams.delete('lang'); else u.searchParams.set('lang', s[0]); e.href = u.pathname + u.search + u.hash; e.hreflang = s[0]; e.lang = s[0]; }
      e.textContent = s[1]; e.title = s[2]; nav.appendChild(e);
    });
    kopf.appendChild(nav);
  }
})();
