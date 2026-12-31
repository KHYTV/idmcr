// news.html (BLUEPRINT §4.8): upcoming events strip, category/year/search filters, news grid
import { h, lt, clear, announce, debounce, focusKey, restoreFocus } from '../lib/dom.js';
import { t, tr, parseDate, getLang } from '../lib/i18n.js';
import { loadData } from '../lib/data.js';
import { getParams, getList, setParams, newsHref } from '../lib/url.js';
import { buildIndex, textOf, tokenize, filterItems, facetCounts } from '../lib/list.js';
import { withData, chipGroup, searchBox, selectBox, newsCard, emptyState, resultCount, sectionHead, token, timeEl, exampleBadge } from '../lib/components.js';
import { NEWS_CATEGORIES, SEARCH_DEBOUNCE_MS } from '../lib/config.js';

let D, chipsEl, resultsEl, upcomingEl, writeNotice, writeNews;
const FACETS = [{ key: 'category', values: (n) => n.category === 'award' && n.externalUrl ? ['award', 'media'] : [n.category] }, { key: 'year', values: (n) => [n.date.slice(0, 4)] }];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export async function render(ctx) {
  await withData(ctx.root, ['news', 'areas', 'people'], loadData, (data) => { D = data; build(ctx.root); });
}

function state() { const p = getParams(); return { category: new Set(getList(p, 'category')), year: p.year || '', q: p.q || '' }; }
function push(s, o) { setParams({ category: [...s.category], year: s.year, q: s.q }, o); }

function build(root) {
  buildIndex(D.news, (n) => textOf(n.title, n.summary, n.body, n.outlet, (n.links || []).map(l => l.label), n.event && n.event.location));
  const now = new Date();
  const upcoming = D.news.filter((n) => n.category === 'event' && n.event && parseDate(n.event.start) >= now)
    .sort((a, b) => a.event.start.localeCompare(b.event.start));
  const s = state();
  const search = searchBox({ value: s.q, placeholder: t('filter.searchGeneric'), key: 'news',
    onInput: debounce((v) => { const n = state(); n.q = v.trim(); push(n); update(true); }, SEARCH_DEBOUNCE_MS) });
  chipsEl = h('div', { class: 'filter-bar' });
  resultsEl = h('div');
  upcomingEl = h('section', { class: 'section', 'aria-labelledby': 'upcoming-title' },
      sectionHead(t('common.upcoming'), null, 'h2', 'upcoming-title'),
      upcoming.length ? h('div', { class: 'events-strip' }, upcoming.map(eventRow)) : h('p', { class: 'muted' }, t('news.noUpcoming')));
  writeNotice = h('a', { class: 'btn btn--secondary', href: 'admin/index.html?write=notice' }, t('news.writeNotice'));
  writeNews = h('a', { class: 'btn btn--primary', href: 'admin/index.html?write=news' }, t('news.writeNews'));
  root.append(h('div', { class: 'container' },
    h('section', { class: 'section news-board', 'aria-labelledby': 'all-title' },
      h('div', { class: 'news-board__head' }, h('h2', { id: 'all-title' }, t('news.all')), h('div', { class: 'news-board__actions' }, writeNotice, writeNews)),
      h('div', { class: 'filter-bar' }, search), chipsEl, resultsEl), upcoming.length ? upcomingEl : null));
  update(false);
}

function eventRow(n) {
  const d = parseDate(n.event.start);
  const lang = getLang();
  return h('article', { class: 'event-row' },
    h('div', { class: 'date-block', 'aria-hidden': 'true' },
      h('span', { class: 'date-block__day' }, String(d.getDate())),
      h('span', { class: 'date-block__month' }, lang === 'ko' ? `${d.getFullYear()}.${d.getMonth() + 1}` : `${MONTHS_EN[d.getMonth()]} ${d.getFullYear()}`)),
    h('div', null,
      h('h3', null, lt('a', { class: 'card__link', href: newsHref(n.id) }, n.title)),
      h('p', { class: 'small muted' }, h('time', { datetime: n.event.start }, new Intl.DateTimeFormat(lang === 'ko' ? 'ko-KR' : 'en-US', { dateStyle: 'long', timeStyle: 'short' }).format(d)),
        ' · ', tr(n.event.location), n.event.online ? ' · ' + t('common.online') : '')));
}

function update(doAnnounce) {
  const key = focusKey();
  const s = state();
  const onlyNotices = s.category.size === 1 && s.category.has('notice');
  const onlyAwards = s.category.size === 1 && s.category.has('award');
  const onlyMedia = s.category.size === 1 && s.category.has('media');
  upcomingEl.hidden = onlyNotices || onlyAwards || onlyMedia;
  document.getElementById('all-title').textContent = onlyNotices ? t('news.category.notice') : onlyAwards ? t('news.awardsTitle') : onlyMedia ? t('news.category.media') : t('news.all');
  writeNotice.classList.toggle('btn--primary', onlyNotices); writeNotice.classList.toggle('btn--secondary', !onlyNotices);
  writeNews.classList.toggle('btn--primary', !onlyNotices); writeNews.classList.toggle('btn--secondary', onlyNotices);
  const fs = { category: s.category, year: new Set(s.year ? [s.year] : []) };
  const tokens = tokenize(s.q);
  const cc = facetCounts(D.news, FACETS, fs, tokens, 'category');
  const years = [...new Set(D.news.map((n) => n.date.slice(0, 4)))].sort((a, b) => b - a);
  const toggle = (v) => { const n = state(); n.category.has(v) ? n.category.delete(v) : n.category.add(v); push(n, { push: true }); update(true); };
  clear(chipsEl).append(
    chipGroup({ legend: t('filter.category'), key: 'category', selected: s.category, onToggle: toggle, options: NEWS_CATEGORIES.map((c) => ({ value: c, label: t('news.category.' + c), count: c === 'notice' && !cc.get(c) ? undefined : cc.get(c) || 0 })) }),
    h('div', { class: 'filter-row' }, selectBox({ id: 'news-year', label: t('filter.year'), value: s.year,
      onChange: (v) => { const n = state(); n.year = v; push(n, { push: true }); update(true); },
      options: [{ value: '', label: t('filter.yearAll') }, ...years.map((y) => ({ value: y, label: y }))] })));
  const list = filterItems(D.news, FACETS, fs, tokens).sort((a, b) => (onlyNotices ? Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) : 0) || b.date.localeCompare(a.date));
  const active = s.category.size || s.year || s.q;
  const reset = () => { setParams({}, { push: true }); const i = document.getElementById('search-news'); if (i) i.value = ''; update(true); };
  clear(resultsEl).append(h('div', { class: 'result-bar' }, resultCount(list.length, D.news.length),
    active ? h('button', { type: 'button', class: 'btn btn--ghost', 'data-focus-key': 'clear', on: { click: reset } }, t('filter.clear')) : null,
    h('div', { class: 'tokens' }, [...s.category].map((c) => token(t('news.category.' + c), () => toggle(c))),
      s.year ? token(s.year, () => { const n = state(); n.year = ''; push(n, { push: true }); update(true); }) : null)));
  resultsEl.append(list.length ? (onlyNotices ? h('div', { class: 'notice-list' }, list.map(noticeRow)) : h('div', { class: 'grid visual-grid' }, list.map((n) => newsCard(n, D)))) : emptyState(onlyNotices && !s.q && !s.year ? t('news.noNotices') : t('state.empty'), h('button', { type: 'button', class: 'btn btn--secondary', on: { click: reset } }, t('filter.clear'))));
  restoreFocus(chipsEl.parentElement, key);
  if (doAnnounce) announce(t('filter.count', { n: list.length, total: D.news.length }));
}

function noticeRow(n) {
  return h('article', { class: 'notice-row' },
    h('div', { class: 'notice-row__body' },
      h('h3', null, lt('a', { href: newsHref(n.id) }, n.title), exampleBadge(n)),
      lt('p', { class: 'muted' }, n.summary)),
    timeEl(n.date));
}
