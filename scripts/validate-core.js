/*
 * Shared data validator (BLUEPRINT §6.12, D26).
 * Plain JS, no dependencies. Used by:
 *   - scripts/validate.mjs  (Node, CI)
 *   - admin/check.html      (browser, for editors)
 * Attaches to globalThis.DCLValidate.
 *
 * validate(files, opts) where files = { site: rawText, menu: rawText, ... } (raw JSON strings)
 * returns { errors: [msg], warnings: [msg], placeholders: n, refs: [{ file, field, path }] }
 * `refs` are relative file paths (menu hrefs, images) the caller must check for existence.
 * Each message is { file, id, field, ko, en }.
 */
(function (root) {
  'use strict';

  var FILES = ['site', 'menu', 'areas', 'projects', 'people', 'publications', 'tags', 'tools', 'news', 'opportunities', 'figures'];
  var ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  var DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  var MONTH_RE = /^\d{4}-\d{2}$/;
  var DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
  var ENUMS = {
    pubType: ['journal', 'conference', 'preprint', 'report', 'book', 'chapter'],
    role: ['director', 'faculty', 'postdoc', 'researcher', 'staff', 'phd', 'ms', 'undergrad', 'collaborator'],
    personStatus: ['current', 'alumni'],
    projectStatus: ['active', 'planned', 'completed'],
    newsCategory: ['notice', 'news', 'event', 'media', 'award'],
    toolKind: ['dataset', 'software', 'dashboard', 'codebook', 'instrument'],
    toolAccess: ['open', 'on-request', 'restricted'],
    oppKind: ['position', 'study'],
    figType: ['bar', 'line', 'dot', 'stat'],
    personLink: ['website', 'scholar', 'orcid', 'github', 'x', 'linkedin', 'cv', 'jbnu'],
    toolLink: ['github', 'osf', 'zenodo', 'pypi', 'cran', 'docs', 'download', 'website'],
    social: ['github', 'x', 'youtube', 'linkedin', 'bluesky', 'rss']
  };

  function validDate(s, allowMonth) {
    if (typeof s !== 'string') return false;
    if (allowMonth && MONTH_RE.test(s)) { var m = +s.slice(5, 7); return m >= 1 && m <= 12; }
    if (!DATE_RE.test(s)) return false;
    var d = new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
    return d.getMonth() === +s.slice(5, 7) - 1 && d.getDate() === +s.slice(8, 10);
  }

  function lineCol(text, err) {
    var m = /position (\d+)/.exec(err.message || '');
    var lc = /line (\d+) column (\d+)/.exec(err.message || '');
    if (lc) return { line: +lc[1], col: +lc[2] };
    if (!m) return null;
    var pos = +m[1], line = 1, col = 1;
    for (var i = 0; i < pos && i < text.length; i++) { if (text[i] === '\n') { line++; col = 1; } else col++; }
    return { line: line, col: col };
  }

  function validate(files, opts) {
    opts = opts || {};
    var today = opts.today || new Date();
    today = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    var errors = [], warnings = [], refs = [], placeholders = 0;
    var D = {};

    function E(file, id, field, ko, en) { errors.push({ file: file, id: id || '', field: field || '', ko: ko, en: en }); }
    function W(file, id, field, ko, en) { warnings.push({ file: file, id: id || '', field: field || '', ko: ko, en: en }); }

    // 1. parse
    FILES.forEach(function (name) {
      var raw = files[name];
      if (raw === undefined || raw === null) { E(name + '.json', '', '', '파일이 없습니다', 'File is missing'); return; }
      try { D[name] = JSON.parse(raw); }
      catch (err) {
        var lc = lineCol(raw, err);
        E(name + '.json', '', lc ? ('line ' + lc.line + ', col ' + lc.col) : '',
          'JSON 문법 오류' + (lc ? ' (' + lc.line + '번째 줄, ' + lc.col + '번째 칸 근처)' : '') + ': 쉼표, 따옴표, 괄호를 확인하세요',
          'JSON syntax error' + (lc ? ' (near line ' + lc.line + ', column ' + lc.col + ')' : '') + ': check commas, quotes and brackets');
      }
    });

    // generic deep checks: no "<" in text, no "<<" hints left
    function scanText(file, id, value, path) {
      if (typeof value === 'string') {
        if (value.indexOf('<<') !== -1) E(file, id, path, '템플릿 안내 문구(<<…>>)가 남아 있습니다', 'Template hint (<<…>>) left in value');
        else if (value.indexOf('<') !== -1 && path.indexOf('bibtexOverride') === -1) E(file, id, path, 'HTML 태그(<)는 쓸 수 없습니다', 'HTML (<) is not allowed in text');
      } else if (Array.isArray(value)) value.forEach(function (v, i) { scanText(file, id, v, path + '[' + i + ']'); });
      else if (value && typeof value === 'object') Object.keys(value).forEach(function (k) { scanText(file, id, value[k], path ? path + '.' + k : k); });
    }

    function checkL(file, id, obj, field, required) {
      var v = obj[field];
      if (v === null || v === undefined) { if (required) E(file, id, field, '필수 항목이 없습니다', 'Required field missing'); return; }
      if (typeof v !== 'object' || Array.isArray(v)) { E(file, id, field, '{ "ko": …, "en": … } 형식이어야 합니다', 'Must be { "ko": …, "en": … }'); return; }
      if (typeof v.ko !== 'string' || !v.ko.trim()) E(file, id, field + '.ko', '한국어(ko) 값이 비어 있습니다', 'Korean (ko) value is empty');
      if (typeof v.en !== 'string') E(file, id, field + '.en', '영어(en) 항목이 없습니다 (빈 문자열 "" 가능)', 'English (en) key missing ("" allowed)');
      else if (!v.en.trim()) W(file, id, field + '.en', '영어 번역이 비어 있어 한국어로 표시됩니다', 'English is empty; Korean will be shown');
    }
    function checkLP(file, id, obj, field) {
      var v = obj[field];
      if (!v || typeof v !== 'object' || !Array.isArray(v.ko)) { E(file, id, field, '{ "ko": [문단…], "en": [문단…] } 형식이어야 합니다', 'Must be { "ko": [...], "en": [...] }'); return; }
      if (!v.ko.length) E(file, id, field + '.ko', '한국어 문단이 비어 있습니다', 'Korean paragraphs are empty');
      if (!Array.isArray(v.en)) E(file, id, field + '.en', '영어 문단 배열이 없습니다', 'English paragraph array missing');
      else if (!v.en.length) W(file, id, field + '.en', '영어 문단이 비어 있습니다', 'English paragraphs are empty');
    }
    function enumCheck(file, id, field, value, list) {
      if (list.indexOf(value) === -1) E(file, id, field, '허용되지 않는 값 "' + value + '" (가능: ' + list.join(', ') + ')', 'Invalid value "' + value + '" (allowed: ' + list.join(', ') + ')');
    }
    function dateCheck(file, id, field, value, allowMonth, nullable) {
      if (value === null || value === undefined) { if (!nullable) E(file, id, field, '날짜가 필요합니다', 'Date required'); return; }
      if (!validDate(value, allowMonth)) E(file, id, field, '날짜 형식은 ' + (allowMonth ? 'YYYY-MM 또는 ' : '') + 'YYYY-MM-DD 입니다: "' + value + '"', 'Date must be ' + (allowMonth ? 'YYYY-MM or ' : '') + 'YYYY-MM-DD: "' + value + '"');
    }

    var ids = {};
    function collection(name) {
      var d = D[name]; if (!d) return [];
      var file = name + '.json';
      if (d.schemaVersion !== 1) E(file, '', 'schemaVersion', 'schemaVersion: 1 이 필요합니다', 'schemaVersion: 1 is required');
      if (!Array.isArray(d.items)) { E(file, '', 'items', '"items" 배열이 없습니다', '"items" array is missing'); return []; }
      var seen = {};
      d.items.forEach(function (it, i) {
        if (!it || typeof it !== 'object') { E(file, '#' + i, '', '항목이 객체가 아닙니다', 'Item is not an object'); return; }
        if (typeof it.id !== 'string' || !ID_RE.test(it.id)) E(file, it.id || '#' + i, 'id', 'id는 소문자 영문·숫자·하이픈만 씁니다 (예: researcher-a)', 'id must be lowercase letters, digits and hyphens');
        else if (seen[it.id]) E(file, it.id, 'id', 'id가 중복됩니다', 'Duplicate id');
        seen[it.id] = true;
        if (it.placeholder === true) placeholders++;
        scanText(file, it.id, it, '');
      });
      ids[name] = seen;
      return d.items;
    }
    function refCheck(file, id, field, list, target) {
      (list || []).forEach(function (r) {
        if (!ids[target] || !ids[target][r]) E(file, id, field, '"' + r + '"을(를) ' + target + '.json에서 찾을 수 없습니다', '"' + r + '" not found in ' + target + '.json');
      });
    }
    function refOne(file, id, field, value, target, nullable) {
      if (value === null || value === undefined || value === '') { if (!nullable) E(file, id, field, '필수 참조가 없습니다', 'Required reference missing'); return; }
      refCheck(file, id, field, [value], target);
    }
    function imgRef(file, id, field, path) { if (path && !/^https:\/\/[a-z0-9.-]+\.jbnu\.ac\.kr\//.test(path)) refs.push({ file: file, id: id, field: field, path: path }); }

    var areas = collection('areas'), tags = collection('tags'), people = collection('people'), projects = collection('projects'),
      pubs = collection('publications'), tools = collection('tools'), news = collection('news'), opps = collection('opportunities'), figs = collection('figures');

    areas.forEach(function (a) {
      var f = 'areas.json';
      checkL(f, a.id, a, 'name', true); checkL(f, a.id, a, 'summary', true); checkLP(f, a.id, a, 'description');
      if (!(a.color >= 1 && a.color <= 6)) E(f, a.id, 'color', 'color는 1–6 사이 숫자입니다', 'color must be 1–6');
      if (typeof a.order !== 'number') E(f, a.id, 'order', 'order는 숫자입니다', 'order must be a number');
    });
    tags.forEach(function (t) { checkL('tags.json', t.id, t, 'label', true); });
    people.forEach(function (p) {
      var f = 'people.json';
      if (!p.name || !p.name.ko) E(f, p.id, 'name.ko', '이름(ko)이 없습니다', 'Name (ko) missing');
      enumCheck(f, p.id, 'role', p.role, ENUMS.role);
      enumCheck(f, p.id, 'status', p.status, ENUMS.personStatus);
      checkL(f, p.id, p, 'title', true); checkL(f, p.id, p, 'bio', true);
      refCheck(f, p.id, 'areas', p.areas, 'areas');
      (p.links || []).forEach(function (l) { enumCheck(f, p.id, 'links.kind', l.kind, ENUMS.personLink); });
      if (p.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email)) E(f, p.id, 'email', '이메일 형식이 아닙니다', 'Invalid email');
      if (p.status === 'alumni') {
        if (!p.left) W(f, p.id, 'left', '졸업생은 left(졸업 연도)를 채워 주세요', 'Alumni should have "left"');
        if (p.email) W(f, p.id, 'email', '졸업생 이메일은 본인 동의가 있을 때만 남기세요', 'Keep alumni email only with consent');
      }
      imgRef(f, p.id, 'photo', p.photo);
    });
    projects.forEach(function (p) {
      var f = 'projects.json';
      ['title', 'summary'].forEach(function (k) { checkL(f, p.id, p, k, true); });
      ['question', 'method'].forEach(function (k) { checkL(f, p.id, p, k, false); });
      checkLP(f, p.id, p, 'description');
      if (p.summary && p.summary.ko && p.summary.ko.length > 160) W(f, p.id, 'summary.ko', '쉬운 요약은 160자 이내를 권장합니다', 'Plain summary should be ≤160 chars');
      enumCheck(f, p.id, 'status', p.status, ENUMS.projectStatus);
      dateCheck(f, p.id, 'start', p.start, true, false); dateCheck(f, p.id, 'end', p.end, true, true);
      if (p.funding) checkL(f, p.id, p, 'funding', false);
      refCheck(f, p.id, 'areas', p.areas, 'areas'); refCheck(f, p.id, 'lead', p.lead, 'people'); refCheck(f, p.id, 'members', p.members, 'people');
      refCheck(f, p.id, 'publications', p.publications, 'publications'); refCheck(f, p.id, 'tools', p.tools, 'tools');
      refCheck(f, p.id, 'news', p.news, 'news'); refCheck(f, p.id, 'tags', p.tags, 'tags');
      imgRef(f, p.id, 'image', p.image);
      if (p.image && (!p.imageAlt || !p.imageAlt.ko)) E(f, p.id, 'imageAlt', '이미지에는 한글 대체 텍스트(imageAlt)가 필요합니다', 'Images need Korean imageAlt');
      if (p.figure) refOne(f, p.id, 'figure', p.figure, 'figures', true);
    });
    pubs.forEach(function (p) {
      var f = 'publications.json';
      enumCheck(f, p.id, 'type', p.type, ENUMS.pubType);
      if (!Number.isInteger(p.year)) E(f, p.id, 'year', 'year는 정수입니다 (예: 2026)', 'year must be an integer');
      if (p.date) dateCheck(f, p.id, 'date', p.date, true, true);
      checkL(f, p.id, p, 'title', true); checkL(f, p.id, p, 'venue', true);
      checkL(f, p.id, p, 'summary', true);
      if (!p.summary || !p.summary.en || !p.summary.en.trim()) E(f, p.id, 'summary.en', '쉬운 요약은 한국어와 영어 모두 필수입니다', 'Plain summary is required in both languages');
      if (p.summarySource && (typeof p.summarySource !== 'string' || !/^https:\/\//i.test(p.summarySource))) E(f, p.id, 'summarySource', '초록 출처는 HTTPS 주소여야 합니다', 'Abstract source must be an HTTPS URL');
      if (p.abstract) checkL(f, p.id, p, 'abstract', false);
      if (['ko', 'en'].indexOf(p.lang) === -1) E(f, p.id, 'lang', 'lang은 "ko" 또는 "en"입니다', 'lang must be "ko" or "en"');
      if (!Array.isArray(p.authors) || !p.authors.length) E(f, p.id, 'authors', '저자가 없습니다', 'No authors');
      (p.authors || []).forEach(function (a, i) {
        if (a.person) refCheck(f, p.id, 'authors[' + i + ']', [a.person], 'people');
        else if (!a.name) E(f, p.id, 'authors[' + i + ']', '{ "person": id } 또는 { "name": 이름 } 형식입니다', 'Use { "person": id } or { "name": string }');
      });
      if ((p.areas || []).length > 2) W(f, p.id, 'areas', '연구 분야는 2개 이하를 권장합니다', 'At most 2 areas recommended');
      if ((p.tags || []).length > 5) W(f, p.id, 'tags', '태그는 5개 이하를 권장합니다', 'At most 5 tags recommended');
      refCheck(f, p.id, 'areas', p.areas, 'areas'); refCheck(f, p.id, 'projects', p.projects, 'projects'); refCheck(f, p.id, 'tags', p.tags, 'tags');
      if (p.doi && !/^10\.\d{4,9}\/\S+$/.test(p.doi)) E(f, p.id, 'doi', 'DOI는 "10."으로 시작합니다 (https://doi.org/ 제외)', 'DOI must start with "10." (without https://doi.org/)');
    });
    tools.forEach(function (x) {
      var f = 'tools.json';
      enumCheck(f, x.id, 'kind', x.kind, ENUMS.toolKind); enumCheck(f, x.id, 'access', x.access, ENUMS.toolAccess);
      checkL(f, x.id, x, 'name', true); checkL(f, x.id, x, 'summary', true); checkLP(f, x.id, x, 'description');
      dateCheck(f, x.id, 'released', x.released, true, false); if (x.updated) dateCheck(f, x.id, 'updated', x.updated, false, true);
      (x.links || []).forEach(function (l) { enumCheck(f, x.id, 'links.kind', l.kind, ENUMS.toolLink); });
      refCheck(f, x.id, 'maintainers', x.maintainers, 'people'); refCheck(f, x.id, 'areas', x.areas, 'areas');
      refCheck(f, x.id, 'publications', x.publications, 'publications'); refCheck(f, x.id, 'projects', x.projects, 'projects'); refCheck(f, x.id, 'tags', x.tags, 'tags');
    });
    var pinned = 0;
    news.forEach(function (n) {
      var f = 'news.json';
      enumCheck(f, n.id, 'category', n.category, ENUMS.newsCategory);
      dateCheck(f, n.id, 'date', n.date, false, false);
      checkL(f, n.id, n, 'title', true); checkL(f, n.id, n, 'summary', true); checkLP(f, n.id, n, 'body');
      if (n.pinned) pinned++;
      if (n.category === 'event') {
        if (!n.event) E(f, n.id, 'event', '행사(event)에는 event 정보가 필요합니다', 'Events need an "event" block');
        else {
          if (!DATETIME_RE.test(n.event.start || '')) E(f, n.id, 'event.start', '시작 시각은 YYYY-MM-DDTHH:mm 형식입니다', 'event.start must be YYYY-MM-DDTHH:mm');
          if (n.event.end && !DATETIME_RE.test(n.event.end)) E(f, n.id, 'event.end', '종료 시각은 YYYY-MM-DDTHH:mm 형식입니다', 'event.end must be YYYY-MM-DDTHH:mm');
          checkL(f, n.id, n.event, 'location', true);
        }
      }
      if (n.category === 'media' && !n.externalUrl) W(f, n.id, 'externalUrl', '언론 보도에는 기사 주소(externalUrl)를 넣어 주세요', 'Media items should have externalUrl');
      if (n.author) refOne(f, n.id, 'author', n.author, 'people', true);
      refCheck(f, n.id, 'people', n.people, 'people'); refCheck(f, n.id, 'projects', n.projects, 'projects');
      refCheck(f, n.id, 'publications', n.publications, 'publications'); refCheck(f, n.id, 'areas', n.areas, 'areas');
      imgRef(f, n.id, 'image', n.image);
      if (n.image && !n.imageAlt) E(f, n.id, 'imageAlt', '이미지에는 대체 텍스트(imageAlt)가 필요합니다', 'Images need imageAlt');
    });
    if (pinned > 1) E('news.json', '', 'pinned', '상단 고정(pinned: true)은 1개까지만 가능합니다 (현재 ' + pinned + '개)', 'At most one pinned item (found ' + pinned + ')');
    opps.forEach(function (o) {
      var f = 'opportunities.json';
      enumCheck(f, o.id, 'kind', o.kind, ENUMS.oppKind);
      if (typeof o.open !== 'boolean') E(f, o.id, 'open', 'open은 true 또는 false입니다', 'open must be true or false');
      dateCheck(f, o.id, 'opens', o.opens, false, true); dateCheck(f, o.id, 'closes', o.closes, false, true);
      checkL(f, o.id, o, 'title', true); checkL(f, o.id, o, 'summary', true);
      if (o.open && o.closes && validDate(o.closes)) {
        var c = new Date(+o.closes.slice(0, 4), +o.closes.slice(5, 7) - 1, +o.closes.slice(8, 10));
        if (c < today) W(f, o.id, 'closes', '마감일이 지났지만 open: true 입니다 (자동으로 숨겨집니다)', 'closes is past but open is true (auto-hidden)');
      }
      if (o.kind === 'study' && !o.irb) W(f, o.id, 'irb', '연구 참여 모집에는 IRB 승인번호를 넣어 주세요', 'Studies should list an IRB number');
    });
    figs.forEach(function (g) {
      var f = 'figures.json';
      enumCheck(f, g.id, 'type', g.type, ENUMS.figType);
      checkL(f, g.id, g, 'title', true); checkL(f, g.id, g, 'source', true);
      if (!g.labels || !Array.isArray(g.labels.ko)) E(f, g.id, 'labels', 'labels.ko 배열이 필요합니다', 'labels.ko array required');
      if (!Array.isArray(g.series) || !g.series.length || g.series.length > 4) E(f, g.id, 'series', 'series는 1–4개입니다', 'series must have 1–4 entries');
      (g.series || []).forEach(function (s, i) {
        if (!Array.isArray(s.values) || (g.labels && s.values.length !== (g.labels.ko || []).length)) E(f, g.id, 'series[' + i + '].values', '값 개수가 labels 개수와 같아야 합니다', 'values must match labels length');
        (s.values || []).forEach(function (v) { if (typeof v !== 'number') E(f, g.id, 'series[' + i + '].values', '값은 숫자여야 합니다', 'values must be numbers'); });
      });
    });

    // site
    var site = D.site;
    if (site) {
      var f = 'site.json';
      if (site.schemaVersion !== 1) E(f, '', 'schemaVersion', 'schemaVersion: 1 이 필요합니다', 'schemaVersion: 1 is required');
      scanText(f, '', site, '');
      ['name', 'tagline', 'mission', 'affiliation', 'address', 'license'].forEach(function (k) { checkL(f, '', site, k, true); });
      checkLP(f, '', site, 'intro');
      if (!validDate(site.updated)) E(f, '', 'updated', 'updated는 YYYY-MM-DD 형식입니다', 'updated must be YYYY-MM-DD');
      // Blank until the institute decides on a public address; the site hides email links meanwhile.
      if (site.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(site.email)) E(f, '', 'email', '이메일 형식이 아닙니다', 'Invalid email');
      if (site.director) refOne(f, '', 'director.person', site.director.person, 'people', false);
      if (site.testimonial) refOne(f, '', 'testimonial.person', site.testimonial.person, 'people', true);
      if (site.featured) refOne(f, '', 'featured.project', site.featured.project, 'projects', true);
      if (site.miracle) {
        ['title', 'fullName', 'description'].forEach(function (k) { checkL(f, 'miracle', site.miracle, k, true); });
        refCheck(f, 'miracle', 'publications', site.miracle.publications, 'publications');
        if (site.miracle.themes !== undefined && !Array.isArray(site.miracle.themes)) {
          E(f, 'miracle', 'themes', 'themes는 배열이어야 합니다', 'themes must be an array');
        } else (site.miracle.themes || []).forEach(function (theme, i) {
          if (!theme || typeof theme !== 'object') {
            E(f, 'miracle', 'themes[' + i + ']', '객체가 필요합니다', 'object required');
            return;
          }
          checkL(f, 'miracle.themes[' + i + ']', theme, 'title', true);
          enumCheck(f, 'miracle.themes[' + i + ']', 'icon', theme.icon, ['data', 'people', 'handshake', 'shield', 'chart', 'document', 'code', 'location']);
        });
      }
      (site.social || []).forEach(function (s) { enumCheck(f, '', 'social.kind', s.kind, ENUMS.social); });
      if (site.placeholderMode === false && placeholders > 0) E(f, '', 'placeholderMode', '출시 차단: placeholderMode가 false인데 예시 항목 ' + placeholders + '개가 남아 있습니다', 'Launch gate: placeholderMode is false but ' + placeholders + ' placeholder records remain');
    }

    // menu
    var menu = D.menu;
    if (menu) {
      var mf = 'menu.json';
      if (menu.schemaVersion !== 1) E(mf, '', 'schemaVersion', 'schemaVersion: 1 이 필요합니다', 'schemaVersion: 1 is required');
      scanText(mf, '', menu, '');
      var mids = {};
      function menuItem(it, where, depth) {
        if (!it || typeof it !== 'object') return;
        if (!ID_RE.test(it.id || '')) E(mf, it.id, where + '.id', 'id 형식 오류', 'Invalid id');
        if (mids[it.id]) E(mf, it.id, where + '.id', 'id가 중복됩니다', 'Duplicate id');
        mids[it.id] = true;
        checkL(mf, it.id, it, 'label', true);
        if (it.label && it.label.en === '') E(mf, it.id, 'label.en', '메뉴 영어 이름은 필수입니다', 'Menu English label is required');
        if (typeof it.href !== 'string' || !it.href) E(mf, it.id, 'href', '링크(href)가 없습니다', 'href missing');
        else if (/^https?:\/\//.test(it.href)) { if (it.external !== true && depth !== 'footer') W(mf, it.id, 'href', '외부 링크는 "external": true 를 넣어 주세요', 'External links should set "external": true'); }
        else if (it.href.charAt(0) === '/') E(mf, it.id, 'href', '"/"로 시작하는 주소는 쓸 수 없습니다 (상대 경로 사용)', 'Root-absolute paths are not allowed');
        else refs.push({ file: mf, id: it.id, field: 'href', path: it.href.split('#')[0].split('?')[0] });
      }
      var header = Array.isArray(menu.header) ? menu.header : [];
      if (!header.length) E(mf, '', 'header', 'header 배열이 없습니다', 'header array missing');
      var visibleTop = header.filter(function (x) { return x.visible !== false; });
      if (visibleTop.length > 6) E(mf, '', 'header', '상단 메뉴는 6개까지입니다 (현재 ' + visibleTop.length + '개)', 'At most 6 top-level items (found ' + visibleTop.length + ')');
      header.forEach(function (it) {
        menuItem(it, 'header', 1);
        var kids = (it.children || []);
        var limit = it.id === 'news' ? 5 : 4;
        if (kids.filter(function (c) { return c.visible !== false; }).length > limit) E(mf, it.id, 'children', '하위 메뉴는 ' + limit + '개까지입니다', 'At most ' + limit + ' children');
        kids.forEach(function (c) { menuItem(c, 'children', 2); if (c.children) E(mf, c.id, 'children', '메뉴는 2단계까지만 가능합니다', 'Menu depth is limited to 2'); });
      });
      if (menu.cta) menuItem(menu.cta, 'cta', 1);
      (menu.footer || []).forEach(function (g) {
        checkL(mf, g.id, g, 'heading', true);
        (g.links || []).forEach(function (l) { menuItem(l, 'footer', 'footer'); });
      });
      (menu.utility || []).forEach(function (u) { menuItem(u, 'utility', 1); });
    }

    if (placeholders > 0) W('*', '', 'placeholder', '예시 항목이 ' + placeholders + '개 있습니다 (실제 내용으로 교체 필요)', placeholders + ' placeholder records present');
    return { errors: errors, warnings: warnings, placeholders: placeholders, refs: refs };
  }

  function format(m) { return '[' + m.file + (m.id ? ' · ' + m.id : '') + (m.field ? ' · ' + m.field : '') + '] ' + m.ko + ' / ' + m.en; }

  root.DCLValidate = { FILES: FILES, validate: validate, format: format };
})(typeof globalThis !== 'undefined' ? globalThis : this);
