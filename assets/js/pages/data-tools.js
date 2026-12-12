// data-tools.html (BLUEPRINT §4.5): kind/access chips, tool cards, open-science principles
import { h, clear, announce, focusKey, restoreFocus } from '../lib/dom.js';
import { t } from '../lib/i18n.js';
import { loadData } from '../lib/data.js';
import { getParams, getList, setParams } from '../lib/url.js';
import { filterItems, facetCounts } from '../lib/list.js';
import { withData, chipGroup, toolCard, emptyState, resultCount, sectionHead } from '../lib/components.js';
import { TOOL_KINDS, TOOL_ACCESS } from '../lib/config.js';

let D, chipsEl, resultsEl, first = true;
const FACETS = [{ key: 'kind', values: (x) => [x.kind] }, { key: 'access', values: (x) => [x.access] }];

export async function render(ctx) {
  await withData(ctx.root, ['tools', 'people', 'publications', 'areas'], loadData, (data) => { D = data; build(ctx.root); });
  if (first && location.hash) {
    const el = document.getElementById(location.hash.slice(1));
    if (el) { el.scrollIntoView({ behavior: 'instant' }); if (el.matches('.card--tool')) { el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); } }
  }
  first = false;
}

function state() { const p = getParams(); return { kind: new Set(getList(p, 'kind')), access: new Set(getList(p, 'access')) }; }

function build(root) {
  chipsEl = h('div', { class: 'filter-bar' });
  resultsEl = h('div');
  const principles = [1, 2, 3, 4].map((i) => h('div', { class: 'principle' }, h('h3', null, t(`dt.p${i}.title`)), h('p', null, t(`dt.p${i}.text`))));
  root.append(h('div', { class: 'container' },
    h('section', { class: 'section', 'aria-labelledby': 'tools-title' }, sectionHead(t('dt.list'), null, 'h2', 'tools-title'), chipsEl, resultsEl),
    h('section', { id: 'open-science', class: 'section', 'aria-labelledby': 'os-title' },
      sectionHead(t('dt.openScience'), null, 'h2', 'os-title'),
      h('p', { class: 'prose' }, t('dt.openScienceLede')),
      h('div', { class: 'principles' }, principles),
      h('h3', null, t('dt.preregTitle')), h('p', { class: 'prose' }, t('dt.preregText')),
      h('h3', { id: 'use' }, t('dt.use')), h('p', { class: 'prose' }, t('dt.useText')))));
  update(false);
}

function update(doAnnounce) {
  const key = focusKey();
  const s = state();
  const toggle = (k) => (v) => { const n = state(); n[k].has(v) ? n[k].delete(v) : n[k].add(v); setParams({ kind: [...n.kind], access: [...n.access] }, { push: true }); update(true); };
  const kc = facetCounts(D.tools, FACETS, s, [], 'kind');
  const ac = facetCounts(D.tools, FACETS, s, [], 'access');
  clear(chipsEl).append(
    chipGroup({ legend: t('filter.kind'), key: 'kind', selected: s.kind, onToggle: toggle('kind'), options: TOOL_KINDS.map((k) => ({ value: k, label: t('tool.kind.' + k), count: kc.get(k) || 0 })) }),
    chipGroup({ legend: t('filter.access'), key: 'access', selected: s.access, onToggle: toggle('access'), options: TOOL_ACCESS.map((k) => ({ value: k, label: t('tool.access.' + k), count: ac.get(k) || 0 })) }));
  const list = filterItems(D.tools, FACETS, s, []).sort((a, b) => String(b.released).localeCompare(String(a.released)));
  const active = s.kind.size || s.access.size;
  clear(resultsEl).append(h('div', { class: 'result-bar' }, resultCount(list.length, D.tools.length),
    active ? h('button', { type: 'button', class: 'btn btn--ghost', 'data-focus-key': 'clear', on: { click: () => { setParams({}, { push: true }); update(true); } } }, t('filter.clear')) : null));
  resultsEl.append(list.length ? h('div', { class: 'grid grid--2' }, list.map((x) => toolCard(x, D))) : emptyState(t('state.empty')));
  restoreFocus(chipsEl.parentElement, key);
  if (doAnnounce) announce(t('filter.count', { n: list.length, total: D.tools.length }));
}
