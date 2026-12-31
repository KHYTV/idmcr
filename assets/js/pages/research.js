// research.html (BLUEPRINT §4.3): project filters (area/status/q), completed collapse, area blocks
import { h, lt, icon, paras, clear, announce, debounce, focusKey, restoreFocus } from '../lib/dom.js';
import { t, tr } from '../lib/i18n.js';
import { loadData } from '../lib/data.js';
import { getParams, getList, setParams, projectHref } from '../lib/url.js';
import { buildIndex, textOf, tokenize, filterItems, facetCounts } from '../lib/list.js';
import { withData, chipGroup, searchBox, projectCard, emptyState, resultCount, sectionHead, token, studyPreviewCard, recentStudies } from '../lib/components.js';
import { STATUS_ORDER, SEARCH_DEBOUNCE_MS } from '../lib/config.js';

let D, chipsEl, resultsEl, first = true;
const FACETS = [
  { key: 'area', values: (p) => p.areas },
  { key: 'status', values: (p) => [p.status] }
];

export async function render(ctx) {
  await withData(ctx.root, ['projects', 'areas', 'people', 'publications', 'tools', 'tags'], loadData, (data) => { D = data; build(ctx.root); });
  if (first && location.hash) { const el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView({ behavior: 'instant' }); }
  first = false;
}

function state() {
  const p = getParams();
  return { area: new Set(getList(p, 'area')), status: new Set(getList(p, 'status')), q: p.q || '' };
}
function push(s, opts) { setParams({ area: [...s.area], status: [...s.status], q: s.q }, opts); }

function build(root) {
  // Search the actual bilingual content, not just the area/status labels.
  buildIndex(D.projects, (p) => textOf(p.title, p.summary, p.question, p.method, p.description,
    p.funding, p.start, p.end, p.tags, (p.tags || []).map(id => D.tagsById.get(id)?.label),
    (p.areas || []).map(id => D.areasById.get(id)?.name),
    [...(p.lead || []), ...(p.members || [])].map(id => D.peopleById.get(id)?.name)));
  const s = state();
  const search = searchBox({
    value: s.q, label: t('research.keywordSearch'), placeholder: t('research.keywordPlaceholder'), describedBy: 'project-search-help', key: 'projects',
    onInput: debounce((v) => { const st = state(); st.q = v.trim(); push(st); update(true); }, SEARCH_DEBOUNCE_MS)
  });
  chipsEl = h('div', { class: 'filter-bar' });
  resultsEl = h('div');
  const projects = h('section', { id: 'projects', class: 'section', 'aria-labelledby': 'projects-title' },
    sectionHead(t('research.projects'), null, 'h2', 'projects-title'),
    h('div', { class: 'project-search' }, search, h('p', { id: 'project-search-help', class: 'small muted' }, t('research.keywordHelp'))),
    h('details', { class: 'project-facets', open: Boolean(s.area.size || s.status.size) },
      h('summary', null, t('research.refineFilters')), chipsEl), resultsEl);

  const areas = [...D.areas].sort((a, b) => a.order - b.order);
  const areasSec = h('section', { id: 'areas', class: 'section', 'aria-labelledby': 'areas-title' },
    sectionHead(t('research.areas'), null, 'h2', 'areas-title'),
    areas.map((a) => {
      const ps = D.projects.filter((p) => p.areas.includes(a.id));
      return h('div', { class: 'area-block', id: 'area-' + a.id, 'data-area': a.color },
        h('h3', null, icon(a.icon), lt('span', null, a.name)),
        h('div', { class: 'prose' }, paras(a.description)),
        ps.length ? h('ul', null, ps.map((p) => h('li', null, lt('a', { href: projectHref(p.id) }, p.title)))) : h('p', { class: 'muted' }, t('research.noProjects')));
    }),
    D.tools.length > 0 && h('p', { class: 'plain-box' }, t('research.openScienceNote') + ' ', h('a', { href: 'data-tools.html#open-science' }, t('research.openScienceLink'))));

  const individual = D.publications.length ? h('section', { id: 'individual-studies', class: 'section', 'aria-labelledby': 'individual-studies-title' },
    sectionHead(t('home.recentPubs'), { href: 'publications.html', label: t('home.allPubs') }, 'h2', 'individual-studies-title'),
    h('div', { class: 'research-card-grid' }, recentStudies(D.publications, 4).map(p => studyPreviewCard(p, D)))) : null;
  root.append(h('div', { class: 'container' }, projects, individual, areasSec));
  update(false);
}

function update(doAnnounce) {
  const key = focusKey();
  const s = state();
  const tokens = tokenize(s.q.replace(/[,;，；、·]+/g, ' '));
  const st = { area: s.area, status: s.status };
  const toggle = (k) => (v) => { const n = state(); n[k].has(v) ? n[k].delete(v) : n[k].add(v); push(n, { push: true }); update(true); };
  const areaCounts = facetCounts(D.projects, FACETS, st, tokens, 'area');
  const statusCounts = facetCounts(D.projects, FACETS, st, tokens, 'status');
  clear(chipsEl).append(
    chipGroup({ legend: t('filter.area'), key: 'area', selected: s.area, onToggle: toggle('area'),
      options: [...D.areas].sort((a, b) => a.order - b.order).map((a) => ({ value: a.id, label: tr(a.name), count: areaCounts.get(a.id) || 0, area: a.color })) }),
    chipGroup({ legend: t('filter.status'), key: 'status', selected: s.status, onToggle: toggle('status'),
      options: STATUS_ORDER.map((x) => ({ value: x, label: t('status.' + x), count: statusCounts.get(x) || 0 })) }));

  const list = filterItems(D.projects, FACETS, st, tokens)
    .sort((a, b) => (STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)) || String(b.start).localeCompare(String(a.start)));
  const active = s.area.size || s.status.size || s.q;
  const clearBtn = active ? h('button', { type: 'button', class: 'btn btn--ghost', 'data-focus-key': 'clear', on: { click: () => { setParams({}, { push: true }); resetSearch(); update(true); } } }, t('filter.clear')) : null;
  const toks = [
    ...[...s.area].map((v) => token(tr((D.areasById.get(v) || {}).name) || v, () => toggle('area')(v))),
    ...[...s.status].map((v) => token(t('status.' + v), () => toggle('status')(v))),
    s.q ? token(t('filter.query', { q: s.q }), () => { const n = state(); n.q = ''; push(n, { push: true }); resetSearch(); update(true); }) : null
  ];
  clear(resultsEl).append(h('div', { class: 'result-bar' }, resultCount(list.length, D.projects.length), clearBtn, h('div', { class: 'tokens' }, toks)));
  if (!list.length) resultsEl.append(emptyState(t('state.empty'), h('button', { type: 'button', class: 'btn btn--secondary', on: { click: () => { setParams({}, { push: true }); resetSearch(); update(true); } } }, t('filter.clear'))));
  else resultsEl.append(h('div', { class: 'grid visual-grid' }, list.map((p) => projectCard(p, D))));
  restoreFocus(resultsEl.parentElement, key);
  if (doAnnounce) announce(list.length === D.projects.length ? t('filter.countAll', { n: list.length }) : t('filter.count', { n: list.length, total: D.projects.length }));
}

function resetSearch() { const i = document.getElementById('search-projects'); if (i) i.value = ''; }
