// publications.html (BLUEPRINT §4.7): search + facets + year groups + citations + deep links
import { h, lt, clear, announce, debounce, focusKey, restoreFocus, externalLink } from '../lib/dom.js';
import { t, tr, getLang, today } from '../lib/i18n.js';
import { loadData } from '../lib/data.js';
import { getParams, getList, setParams, personHref } from '../lib/url.js';
import { buildIndex, textOf, tokenize, filterItems, facetCounts } from '../lib/list.js';
import { withData, chipGroup, searchBox, selectBox, exampleBadge, badge, isNew, authorList, disclosure, citeBlock, emptyState, resultCount, token, publicationCover } from '../lib/components.js';
import { apa, bibtex } from '../lib/cite.js';
import { PUB_TYPES, SEARCH_DEBOUNCE_MS, EARLIER_YEARS } from '../lib/config.js';

let D, chipsEl, resultsEl, panel, first = true;
const cutoff = () => today().getFullYear() - EARLIER_YEARS;
const bucket = (p) => (p.year < cutoff() ? 'earlier' : String(p.year));
const FACETS = [
  { key: 'type', values: (p) => [p.type] },
  { key: 'area', values: (p) => p.areas || [] },
  { key: 'year', values: (p) => [bucket(p)] },
  { key: 'person', values: (p) => (p.authors || []).filter((a) => a.person).map((a) => a.person) },
  { key: 'hasData', values: (p) => [p.data ? '1' : '0'] },
  { key: 'hasCode', values: (p) => [p.code ? '1' : '0'] }
];

export async function render(ctx) {
  await withData(ctx.root, ['publications', 'people', 'areas', 'site', 'tags'], loadData, (data) => { D = data; build(ctx.root); });
  if (first) addEventListener('hashchange', () => focusHash(true));
  focusHash(first);
  first = false;
}

function state() {
  const p = getParams();
  const has = new Set(getList(p, 'has'));
  return {
    type: new Set(getList(p, 'type')), area: new Set(getList(p, 'area')), year: p.year || '', person: p.person || '',
    has, q: p.q || '', sort: ['oldest', 'title'].includes(p.sort) ? p.sort : 'newest'
  };
}
function facetState(s) {
  return { type: s.type, area: s.area, year: new Set(s.year ? [s.year] : []), person: new Set(s.person ? [s.person] : []),
    hasData: new Set(s.has.has('data') ? ['1'] : []), hasCode: new Set(s.has.has('code') ? ['1'] : []) };
}
function push(s, opts) {
  setParams({ type: [...s.type], area: [...s.area], year: s.year, has: [...s.has], person: s.person, q: s.q, sort: s.sort === 'newest' ? '' : s.sort }, opts);
}

function build(root) {
  buildIndex(D.publications, (p) => textOf(p.title, p.summary, p.abstract, p.venue, String(p.year),
    (p.authors || []).map((a) => (a.person ? (D.peopleById.get(a.person) || {}).name : a.name)),
    (p.tags || []).map((tg) => (D.tagsById.get(tg) || {}).label), (p.areas || []).map((a) => (D.areasById.get(a) || {}).name)));
  const s = state();
  const search = searchBox({
    value: s.q, placeholder: t('filter.searchPubs'), key: 'pubs',
    onInput: debounce((v) => { const n = state(); n.q = v.trim(); push(n); update(true); }, SEARCH_DEBOUNCE_MS)
  });
  chipsEl = h('div', { class: 'pub-filters' });
  panel = h('details', { class: 'filter-panel', open: matchMedia('(min-width:768px)').matches },
    h('summary', null, t('filter.panel')), h('div', { class: 'filter-bar' }, search, chipsEl));
  matchMedia('(min-width:768px)').addEventListener('change', (e) => { if (e.matches) panel.open = true; });
  resultsEl = h('div');
  root.append(h('div', { class: 'container section' }, panel, resultsEl));
  update(false);
}

function update(doAnnounce) {
  const key = focusKey();
  const s = state();
  const fs = facetState(s);
  const tokens = tokenize(s.q);
  const toggle = (k) => (v) => { const n = state(); n[k].has(v) ? n[k].delete(v) : n[k].add(v); push(n, { push: true }); update(true); };
  const counts = (k) => facetCounts(D.publications, FACETS, fs, tokens, k);
  const tc = counts('type'), ac = counts('area'), dc = counts('hasData'), cc = counts('hasCode');

  const years = [...new Set(D.publications.map(bucket))].filter((y) => y !== 'earlier').sort((a, b) => b - a);
  const hasEarlier = D.publications.some((p) => bucket(p) === 'earlier');
  const activeCount = s.type.size + s.area.size + (s.year ? 1 : 0) + s.has.size + (s.person ? 1 : 0) + (s.q ? 1 : 0);
  panel.querySelector('summary').textContent = t('filter.panel') + (activeCount ? ` (${activeCount})` : '');

  clear(chipsEl).append(
    chipGroup({ legend: t('filter.type'), key: 'type', selected: s.type, onToggle: toggle('type'), options: PUB_TYPES.map((x) => ({ value: x, label: t('pub.type.' + x), count: tc.get(x) || 0 })) }),
    chipGroup({ legend: t('filter.area'), key: 'area', selected: s.area, onToggle: toggle('area'),
      options: [...D.areas].sort((a, b) => a.order - b.order).map((a) => ({ value: a.id, label: tr(a.name), count: ac.get(a.id) || 0, area: a.color })) }),
    chipGroup({ legend: t('filter.availability'), key: 'has', selected: s.has, onToggle: toggle('has'),
      options: [{ value: 'data', label: t('filter.hasData'), count: dc.get('1') || 0 }, { value: 'code', label: t('filter.hasCode'), count: cc.get('1') || 0 }] }),
    h('div', { class: 'filter-row' },
      selectBox({ id: 'year', label: t('filter.year'), value: s.year, onChange: (v) => { const n = state(); n.year = v; push(n, { push: true }); update(true); },
        options: [{ value: '', label: t('filter.yearAll') }, ...years.map((y) => ({ value: y, label: y })), ...(hasEarlier ? [{ value: 'earlier', label: t('filter.earlier') }] : [])] }),
      selectBox({ id: 'sort', label: t('filter.sort'), value: s.sort, onChange: (v) => { const n = state(); n.sort = v; push(n, { push: true }); update(true); },
        options: [{ value: 'newest', label: t('filter.sortNewest') }, { value: 'oldest', label: t('filter.sortOldest') }, { value: 'title', label: t('filter.sortTitle') }] })));

  let list = filterItems(D.publications, FACETS, fs, tokens);
  const lang = getLang();
  const dateKey = (p) => String(p.year) + (p.date || '');
  if (s.sort === 'title') list.sort((a, b) => tr(a.title).localeCompare(tr(b.title), lang));
  else list.sort((a, b) => (s.sort === 'oldest' ? 1 : -1) * dateKey(a).localeCompare(dateKey(b)));

  const reset = () => { setParams({}, { push: true }); const i = document.getElementById('search-pubs'); if (i) i.value = ''; update(true); };
  const person = s.person && D.peopleById.get(s.person);
  const toks = [
    person ? token(t('filter.person', { name: tr(person.name) }), () => { const n = state(); n.person = ''; push(n, { push: true }); update(true); }) : null,
    ...[...s.type].map((v) => token(t('pub.type.' + v), () => toggle('type')(v))),
    ...[...s.area].map((v) => token(tr((D.areasById.get(v) || {}).name) || v, () => toggle('area')(v))),
    s.year ? token(s.year === 'earlier' ? t('filter.earlier') : s.year, () => { const n = state(); n.year = ''; push(n, { push: true }); update(true); }) : null,
    ...[...s.has].map((v) => token(t(v === 'data' ? 'filter.hasData' : 'filter.hasCode'), () => toggle('has')(v))),
    s.q ? token(t('filter.query', { q: s.q }), () => { const n = state(); n.q = ''; push(n, { push: true }); const i = document.getElementById('search-pubs'); if (i) i.value = ''; update(true); }) : null
  ];
  clear(resultsEl).append(h('div', { class: 'result-bar' }, resultCount(list.length, D.publications.length),
    activeCount ? h('button', { type: 'button', class: 'btn btn--ghost', 'data-focus-key': 'clear', on: { click: reset } }, t('filter.clear')) : null,
    h('div', { class: 'tokens' }, toks)));

  if (!list.length) resultsEl.append(emptyState(t('state.empty'), h('button', { type: 'button', class: 'btn btn--secondary', on: { click: reset } }, t('filter.clear'))));
  else if (s.sort === 'title') resultsEl.append(h('section', { class: 'year-group', 'aria-labelledby': 'grp-title' }, h('h2', { id: 'grp-title' }, t('filter.sortTitle')), h('div', { class: 'research-card-grid' }, list.map(pubArticle))));
  else {
    const groups = new Map();
    list.forEach((p) => { const k = bucket(p); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); });
    for (const [k, items] of groups) {
      const label = k === 'earlier' ? t('filter.earlier') : k;
      resultsEl.append(h('section', { class: 'year-group', 'aria-labelledby': 'year-' + k }, h('h2', { id: 'year-' + k }, label), h('div', { class: 'research-card-grid' }, items.map(pubArticle))));
    }
  }
  restoreFocus(panel, key);
  if (doAnnounce) announce(list.length === D.publications.length ? t('filter.countAll', { n: list.length }) : t('filter.count', { n: list.length, total: D.publications.length }));
  addJsonLd(list);
}

function pubArticle(p) {
  const lang = getLang();
  const target = p.doi ? 'https://doi.org/' + p.doi : p.url || '';
  const venueBits = [p.volume, p.issue ? `(${p.issue})` : '', p.pages ? ', ' + p.pages : ''].join('');
  const links = [
    p.doi ? externalLink('https://doi.org/' + p.doi, 'DOI') : null,
    p.summarySource && /^https:\/\//i.test(p.summarySource) ? externalLink(p.summarySource, t('common.abstractSource')) : null,
    p.pdf ? externalLink(p.pdf, t('common.pdf')) : null,
    p.code ? externalLink(p.code, t('common.code')) : null,
    p.data ? externalLink(p.data, t('common.data')) : null,
    p.preregistration ? externalLink(p.preregistration, t('common.prereg')) : null
  ].filter(Boolean);
  return h('article', { class: 'pub', id: 'pub-' + p.id, tabindex: '-1', 'aria-labelledby': 'pubt-' + p.id },
    publicationCover(p),
    h('div', { class: 'pub__body' },
    h('div', { class: 'badge-row' }, h('span', { class: 'badge badge--type' }, t('pub.type.' + p.type)), exampleBadge(p), isNew(p.date) ? badge('new', t('badge.new')) : null),
    h('h3', { class: 'pub__title', id: 'pubt-' + p.id }, target ? extTitle(target, p.title) : lt('span', null, p.title)),
    h('p', { class: 'pub__authors' }, authorList(p.authors, D.peopleById)),
    h('p', { class: 'pub__venue' }, lt('em', null, p.venue), venueBits ? ' ' + venueBits : '', ', ', String(p.year)),
    h('div', { class: 'pub__summary' }, h('span', { class: 'pub__summary-label' }, t(p.summarySource ? 'common.abstractIntro' : 'common.researchIntro')), lt('p', null, p.summary)),
    (p.openAccess || p.data || p.code || p.preregistration) ? h('div', { class: 'badge-row' },
      p.openAccess ? badge('oa', t('badge.oa')) : null, p.data ? badge('data', t('badge.data')) : null,
      p.code ? badge('code', t('badge.code')) : null, p.preregistration ? badge('prereg', t('badge.prereg')) : null) : null,
    links.length ? h('div', { class: 'pub__links' }, links) : null,
    h('div', { class: 'disclosures-inline' },
      p.abstract ? disclosure(t('common.abstract'), lt('p', { class: 'prose' }, p.abstract), { cls: 'disc-abstract' }) : null,
      disclosure(t('cite.title'), citeBlock(apa(p, D.peopleById, lang), bibtex(p, D.peopleById)), { cls: 'disc-cite' })),
    (p.areas || []).length ? h('div', { class: 'chips pub__areas' }, p.areas.map((a) => D.areasById.get(a)).filter(Boolean)
      .map((a) => lt('a', { class: 'chip chip--small', 'data-area': a.color, href: 'publications.html?area=' + encodeURIComponent(a.id) }, a.name))) : null));
}

function focusHash(scroll) {
  const m = location.hash.match(/^#pub-([a-z0-9-]+)$/);
  if (!m || !D || !D.publicationsById.has(m[1])) return;
  let el = document.getElementById('pub-' + m[1]);
  if (!el) {
    setParams({}, { push: false });
    history.replaceState(null, '', location.pathname + location.search + '#pub-' + m[1]);
    const i = document.getElementById('search-pubs'); if (i) i.value = '';
    update(false);
    el = document.getElementById('pub-' + m[1]);
  }
  if (!el) return;
  const cite = el.querySelector('.disc-cite'); if (cite) cite.open = true;
  const abs = el.querySelector('.disc-abstract'); if (abs) abs.open = true;
  if (scroll) el.scrollIntoView({ block: 'start', behavior: 'instant' });
  el.focus({ preventScroll: true });
}

function addJsonLd(list) {
  document.getElementById('jsonld-pubs')?.remove();
  if (!D.site || D.site.placeholderMode) return; // D35: no item-level JSON-LD while placeholder
  const data = {
    '@context': 'https://schema.org', '@type': 'ItemList',
    itemListElement: list.map((p, i) => ({
      '@type': 'ListItem', position: i + 1,
      item: { '@type': 'ScholarlyArticle', headline: p.title[p.lang] || p.title.ko, datePublished: String(p.year), inLanguage: p.lang,
        author: (p.authors || []).map((a) => ({ '@type': 'Person', name: a.person ? (D.peopleById.get(a.person) || { name: { en: a.person } }).name.en : (a.name.en || a.name.ko || a.name) })),
        isPartOf: tr(p.venue), abstract: p.summary.en || p.summary.ko, isAccessibleForFree: !!p.openAccess,
        identifier: p.doi ? 'https://doi.org/' + p.doi : undefined }
    }))
  };
  const sc = document.createElement('script');
  sc.type = 'application/ld+json'; sc.id = 'jsonld-pubs'; sc.textContent = JSON.stringify(data);
  document.head.append(sc);
}

function extTitle(href, L) {
  const a = lt('a', { href, target: '_blank', rel: 'noopener', class: 'ext' }, L);
  a.append(h('span', { class: 'visually-hidden' }, ' ' + t('a11y.newTab')));
  return a;
}
