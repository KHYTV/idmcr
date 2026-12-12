/* Language bootstrap (BLUEPRINT D4). Classic script, loaded synchronously in <head>. */
(function () {
  var d = document.documentElement, l = 'ko';
  try {
    var q = new URLSearchParams(location.search).get('lang');
    if (q === 'en' || q === 'ko') { localStorage.setItem('dcl-lang', q); l = q; }
    else { l = localStorage.getItem('dcl-lang') || 'ko'; }
  } catch (e) { /* storage blocked: keep default */ }
  if (l !== 'ko' && l !== 'en') l = 'ko';
  d.lang = l;
  d.classList.remove('no-js');
  d.classList.add('js');
  if (l !== 'ko') d.classList.add('i18n-pending');
  setTimeout(function () { d.classList.remove('i18n-pending'); }, 1500);
})();
