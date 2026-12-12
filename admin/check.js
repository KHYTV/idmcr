/* Browser runner for scripts/validate-core.js (same rules as CI). */
(function () {
  'use strict';
  var V = window.DCLValidate;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function item(m) {
    var li = el('li');
    li.append(el('span', 'check-where', m.file + (m.id ? ' · ' + m.id : '') + (m.field ? ' · ' + m.field : '')));
    li.append(el('span', null, m.ko), document.createElement('br'), el('span', 'muted', m.en));
    li.lastChild.setAttribute('lang', 'en');
    return li;
  }
  async function run() {
    var summary = document.getElementById('summary');
    summary.textContent = '검사 중… / Checking…';
    var files = {};
    await Promise.all(V.FILES.map(async function (n) {
      try { var r = await fetch('../data/' + n + '.json', { cache: 'no-store' }); files[n] = r.ok ? await r.text() : null; }
      catch (e) { files[n] = null; }
    }));
    var res = V.validate(files, { today: new Date() });
    await Promise.all(res.refs.map(async function (r) {
      try { var x = await fetch('../' + r.path, { method: 'HEAD', cache: 'no-store' }); if (!x.ok) throw 0; }
      catch (e) { res.errors.push({ file: r.file, id: r.id, field: r.field, ko: '파일을 찾을 수 없습니다: ' + r.path, en: 'File not found: ' + r.path }); }
    }));
    var E = document.getElementById('errors'), W = document.getElementById('warnings');
    E.replaceChildren(); W.replaceChildren();
    res.errors.forEach(function (m) { E.append(item(m)); });
    res.warnings.forEach(function (m) { W.append(item(m)); });
    if (!res.errors.length) E.append(el('li', null, '없음 / None'));
    if (!res.warnings.length) W.append(el('li', null, '없음 / None'));
    summary.replaceChildren(el('p', res.errors.length ? 'summary-bad' : 'summary-ok',
      '오류 ' + res.errors.length + '개, 경고 ' + res.warnings.length + '개, 예시 항목 ' + res.placeholders + '개 / ' +
      res.errors.length + ' errors, ' + res.warnings.length + ' warnings, ' + res.placeholders + ' placeholders'));
  }
  document.getElementById('run').addEventListener('click', run);
  run();
})();
