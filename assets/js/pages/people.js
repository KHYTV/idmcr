// people.html (BLUEPRINT §4.6): role tabs, person grid, alumni list, person dialog (#person-<id>)
import { h, lt, icon, clear, link, mailto, paras } from '../lib/dom.js';
import { t, tr } from '../lib/i18n.js';
import { loadData, resolve } from '../lib/data.js';
import { getParams, setParams, pubHref } from '../lib/url.js';
import { withData, avatar, exampleBadge, emptyState, sectionHead } from '../lib/components.js';
import { ROLE_ORDER, ROLE_GROUPS } from '../lib/config.js';

let D, panelEl, alumniEl, dialog, lastTrigger = null, first = true;
const hasDialog = typeof HTMLDialogElement === 'function';

export async function render(ctx) {
  await withData(ctx.root, ['people', 'areas', 'publications'], loadData, (data) => { D = data; build(ctx.root); });
  if (first) {
    addEventListener('hashchange', openFromHash);
    if (location.hash === '#alumni' || location.hash === '#team') document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
  }
  openFromHash();
  first = false;
}

const sortPeople = (a, b) => (ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role)) || ((a.order ?? 100) - (b.order ?? 100)) || a.name.ko.localeCompare(b.name.ko, 'ko');
/** Tabs shown: "all", each group that has current members, and alumni once there are any. */
const visibleGroups = () => {
  const cur = D.people.filter((p) => p.status === 'current');
  const hasAlumni = D.people.some((p) => p.status === 'alumni');
  return ROLE_GROUPS.filter((g) => g.id === 'all' || (g.id === 'alumni' ? hasAlumni : cur.some((p) => g.roles.includes(p.role))));
};
const currentTab = () => { const r = getParams().role; return visibleGroups().some((g) => g.id === r) ? r : 'all'; };

function build(root) {
  const tabs = h('div', { class: 'tabs', role: 'tablist', 'aria-label': t('people.tabs') });
  const sel = currentTab();
  visibleGroups().forEach((g) => {
    tabs.append(h('button', {
      type: 'button', role: 'tab', class: 'tab', id: 'tab-' + g.id, 'aria-controls': 'people-panel',
      'aria-selected': String(g.id === sel), tabindex: g.id === sel ? '0' : '-1',
      on: { click: () => selectTab(g.id, false), keydown: onTabKey }
    }, t('roleGroup.' + g.id)));
  });
  panelEl = h('div', { id: 'people-panel', role: 'tabpanel', 'aria-labelledby': 'tab-' + sel, tabindex: '0' });
  alumniEl = h('section', { id: 'alumni', class: 'section', 'aria-labelledby': 'alumni-title' });
  dialog = hasDialog ? h('dialog', { class: 'person-dialog', 'aria-labelledby': 'dlg-title' }) : null;
  if (dialog) dialog.addEventListener('close', onDialogClose);
  root.append(h('div', { class: 'container' },
    h('section', { id: 'team', class: 'section', 'aria-labelledby': 'team-title' }, sectionHead(t('people.team'), null, 'h2', 'team-title'), tabs, panelEl),
    alumniEl), dialog || '');
  renderPanel(sel);
}

function onTabKey(e) {
  const ids = visibleGroups().map((g) => g.id);
  const i = ids.indexOf(e.currentTarget.id.replace('tab-', ''));
  let n = null;
  if (e.key === 'ArrowRight') n = (i + 1) % ids.length;
  else if (e.key === 'ArrowLeft') n = (i - 1 + ids.length) % ids.length;
  else if (e.key === 'Home') n = 0;
  else if (e.key === 'End') n = ids.length - 1;
  if (n === null) return;
  e.preventDefault();
  selectTab(ids[n], true);
}

function selectTab(id, focus) {
  document.querySelectorAll('.tab[role="tab"]').forEach((b) => {
    const on = b.id === 'tab-' + id;
    b.setAttribute('aria-selected', String(on));
    b.tabIndex = on ? 0 : -1;
    if (on && focus) b.focus();
  });
  panelEl.setAttribute('aria-labelledby', 'tab-' + id);
  setParams({ role: id === 'all' ? '' : id }, { push: true });
  renderPanel(id);
}

function personCard(p) {
  const btn = h('button', { type: 'button', class: 'person-btn', id: 'card-' + p.id, 'aria-haspopup': hasDialog ? 'dialog' : null, on: { click: () => openPerson(p.id, btn) } }, tr(p.name));
  const interest = p.interests && p.interests[0];
  return h('article', { class: 'card card--person', id: 'person-card-' + p.id },
    avatar(p, D.areasById),
    h('h3', { class: 'card__title' }, btn),
    h('p', { class: 'small muted' }, p.status === 'alumni' ? t('roleGroup.alumni') : (p.title ? tr(p.title) : t('role.' + p.role))),
    interest ? lt('p', { class: 'small card__clamp' }, interest) : null,
    h('div', { class: 'card__meta' }, exampleBadge(p),
      p.email ? h('a', { class: 'raise', href: mailto(p.email), 'aria-label': t('common.email') + ': ' + tr(p.name) }, icon('mail', 'icon--sm')) : null));
}

function renderPanel(id) {
  clear(panelEl);
  const current = D.people.filter((p) => p.status === 'current').sort(sortPeople);
  const alumni = D.people.filter((p) => p.status === 'alumni').sort((a, b) => (b.left || 0) - (a.left || 0));
  if (id === 'alumni') {
    panelEl.append(alumniList(alumni));
    clear(alumniEl);
    alumniEl.hidden = true;
    return;
  }
  alumniEl.hidden = !alumni.length;
  if (!alumni.length) { clear(alumniEl); } else clear(alumniEl).append(sectionHead(t('people.alumni'), null, 'h2', 'alumni-title'), alumniList(alumni));
  if (id === 'all') {
    ROLE_GROUPS.filter((g) => g.roles).forEach((g) => {
      const ms = current.filter((p) => g.roles.includes(p.role));
      if (ms.length) panelEl.append(h('div', { class: 'role-group' }, h('h3', null, t('roleGroup.' + g.id)), h('div', { class: 'people-grid' }, ms.map(personCard))));
    });
    return;
  }
  const g = ROLE_GROUPS.find((x) => x.id === id);
  const ms = current.filter((p) => g.roles.includes(p.role));
  panelEl.append(ms.length ? h('div', { class: 'people-grid' }, ms.map(personCard)) : emptyState(t('people.none')));
}

function alumniList(alumni) {
  if (!alumni.length) return emptyState(t('people.none'));
  const cell = (label, content, attrs) => h('span', attrs, h('span', { class: 'visually-hidden' }, label + ': '), content);
  return h('ul', { class: 'alumni-list' },
    h('li', { class: 'head', 'aria-hidden': 'true' }, h('span', null, t('people.alumniName')), h('span', null, t('people.alumniDegree')), h('span', null, t('people.alumniNow'))),
    alumni.map((p) => h('li', { id: 'person-row-' + p.id },
      cell(t('people.alumniName'), h('button', { type: 'button', class: 'person-btn', on: { click: (e) => openPerson(p.id, e.currentTarget) } }, tr(p.name))),
      cell(t('people.alumniDegree'), p.degree ? tr(p.degree) : ''),
      cell(t('people.alumniNow'), p.currentPosition ? tr(p.currentPosition) : ''))));
}

function profile(p, headingTag = 'h2') {
  const areas = resolve(p.areas, D.areasById, 'area');
  const pubs = D.publications.filter((x) => (x.authors || []).some((a) => a.person === p.id))
    .sort((a, b) => b.year - a.year || String(b.date || '').localeCompare(String(a.date || ''))).slice(0, 5);
  return [
    h('div', { class: 'person-dialog__head' }, avatar(p, D.areasById),
      h('div', null, h(headingTag, { id: 'dlg-title' }, tr(p.name)), lt('p', { class: 'muted' }, p.title), exampleBadge(p))),
    lt('p', null, p.bio),
    p.interests && p.interests.length ? [h('h3', null, t('common.interests')), h('ul', null, p.interests.map((x) => lt('li', null, x)))] : null,
    areas.length ? [h('h3', null, t('common.areas')), h('div', { class: 'chips' }, areas.map((a) => lt('a', { class: 'chip chip--small', 'data-area': a.color, href: 'research.html?area=' + encodeURIComponent(a.id) }, a.name)))] : null,
    (p.links && p.links.length) || p.email ? [h('h3', null, t('common.links')), h('ul', null,
      p.email ? h('li', null, h('a', { href: mailto(p.email) }, p.email)) : null,
      (p.links || []).map((l) => h('li', null, link(l.url, t('link.' + l.kind)))))] : null,
    pubs.length ? [h('h3', null, t('common.recentPubs')), h('ul', null, pubs.map((x) => h('li', null, lt('a', { href: pubHref(x.id) }, x.title))))] : null,
    h('p', null, h('a', { href: 'publications.html?person=' + encodeURIComponent(p.id) }, t('common.allPubsBy')))
  ];
}

function openPerson(id, trigger) {
  const p = D.peopleById.get(id);
  if (!p) return;
  lastTrigger = trigger || document.getElementById('card-' + id);
  history.replaceState(null, '', location.pathname + location.search + '#person-' + id);
  if (dialog) {
    clear(dialog).append(h('button', { type: 'button', class: 'person-dialog__close', 'aria-label': t('a11y.close'), on: { click: () => dialog.close() } }, icon('close')),
      h('div', { class: 'person-dialog__inner' }, profile(p)));
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('.person-dialog__close').focus();
  } else {
    // Fallback: inline expanded section after the panel
    document.getElementById('person-inline')?.remove();
    const box = h('section', { id: 'person-inline', class: 'person-inline', tabindex: '-1', 'aria-labelledby': 'dlg-title' },
      h('button', { type: 'button', class: 'person-dialog__close', 'aria-label': t('a11y.close'), on: { click: () => { box.remove(); onDialogClose(); } } }, icon('close')),
      h('div', { class: 'person-dialog__inner' }, profile(p)));
    panelEl.after(box);
    box.focus();
  }
}

function onDialogClose() {
  history.replaceState(null, '', location.pathname + location.search);
  if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus();
  else { const id = lastTrigger && lastTrigger.id; const el = id && document.getElementById(id); if (el) el.focus(); }
}

function openFromHash() {
  const m = location.hash.match(/^#person-([a-z0-9-]+)$/);
  if (!m || !D || !D.peopleById.has(m[1])) return;
  const p = D.peopleById.get(m[1]);
  if (p.status === 'alumni' && currentTab() !== 'all' && currentTab() !== 'alumni') selectTab('all', false);
  openPerson(m[1], document.getElementById('card-' + m[1]));
}
