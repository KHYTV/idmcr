// Shared UI components: badges, chips, cards, states, disclosures (BLUEPRINT §3.4)
import { h, lt, icon, link, externalLink, announce, clear } from './dom.js';
import { t, tr, formatDate, parseDate, today, getLang } from './i18n.js';
import { dataUrl, resolve } from './data.js';
import { projectHref, newsHref, personHref, pubHref } from './url.js';
import { NEW_BADGE_DAYS } from './config.js';
import { toolApa, toolBibtex } from './cite.js';
import { STOCK_PHOTOS } from './stock-photos.js';

/* ---------- badges ---------- */
export const exampleBadge = (item) => (item && item.placeholder ? h('span', { class: 'badge badge--example' }, t('badge.example')) : null);
export const badge = (cls, text) => h('span', { class: 'badge badge--' + cls }, text);

export function isNew(date) {
  const d = parseDate(date);
  if (!d) return false;
  const diff = (today() - d) / 86400000;
  return diff >= 0 && diff <= NEW_BADGE_DAYS;
}

const STATUS_GLYPH = { active: '●', planned: '○', completed: '✓' };
export function statusPill(status) {
  return h('span', { class: 'status-pill status-pill--' + status },
    h('span', { class: 'status-pill__glyph', 'aria-hidden': 'true' }, STATUS_GLYPH[status] || ''), t('status.' + status));
}

export function areaMarker(area) {
  if (!area) return null;
  return lt('span', { class: 'area-marker', 'data-area': area.color }, area.name);
}

const ACCESS_ICON = { open: 'unlock', 'on-request': 'mail', restricted: 'lock' };
export function accessChip(access) {
  return h('span', { class: 'access' }, icon(ACCESS_ICON[access] || 'lock'), t('tool.access.' + access));
}

export function avatar(person, areasById, cls = '') {
  const area = areasById && person.areas && areasById.get(person.areas[0]);
  if (person.photo) return h('span', { class: ('avatar avatar--photo ' + cls).trim(), 'aria-hidden': 'true' },
    h('img', { src: person.photo, alt: '', loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer', on: { error: (e) => e.currentTarget.remove() } }));
  // Portrait size without a photo stays blank; small stacks keep the initial so people can be told apart.
  if (!cls) return h('span', { class: 'avatar avatar--blank', 'aria-hidden': 'true' });
  return h('span', { class: ('avatar ' + cls).trim(), 'data-initial': person.initials || '', 'data-area': area ? area.color : null, 'aria-hidden': 'true' });
}

export function timeEl(date, style = 'short', cls = 'mono') {
  return h('time', { datetime: String(date).split('T')[0], class: cls }, formatDate(date, style));
}

/* ---------- layout bits ---------- */
export function sectionHead(title, more, level = 'h2', id = null) {
  return h('div', { class: 'section-head' }, h(level, { id }, title), more ? h('a', { class: 'btn btn--ghost', href: more.href }, more.label || t('common.more')) : null);
}

export function disclosure(summary, body, { open = false, cls = '', id = null } = {}) {
  return h('details', { class: ('disclosure ' + cls).trim(), open, id }, h('summary', null, summary), h('div', { class: 'disclosure__body' }, body));
}

/* ---------- states ---------- */
export function skeleton(rows = 3) {
  return h('div', { class: 'skeleton', 'aria-hidden': 'true' }, Array.from({ length: rows }, () => h('div', { class: 'skeleton__row' })));
}
export function showLoading(root) { clear(root).append(h('p', { class: 'visually-hidden' }, t('state.loading')), skeleton()); }

export function emptyState(text, action) {
  return h('div', { class: 'empty-state' }, h('p', null, text), action || null);
}

export function errorState(err, retry) {
  const file = err && err.file ? err.file : null;
  return h('div', { class: 'error-state', role: 'alert' },
    h('p', null, h('strong', null, t('state.error'))),
    h('div', { class: 'btn-row' },
      h('button', { type: 'button', class: 'btn btn--secondary', on: { click: retry } }, t('state.retry')),
      file ? h('a', { class: 'btn btn--ghost', href: dataUrl(file) }, t('state.rawData')) : null));
}

/** Standard page bootstrap: skeleton → data → render, with error + retry. */
export async function withData(root, names, loader, build) {
  const y = scrollY; // keep scroll position across re-renders (language toggle, filters)
  const minH = root.offsetHeight;
  if (y > 0) root.style.setProperty('min-height', minH + 'px');
  showLoading(root);
  try {
    const d = await loader(...names);
    clear(root);
    await build(d);
    root.style.removeProperty('min-height');
    if (y > 0 && Math.abs(scrollY - y) > 1) scrollTo(0, y);
  } catch (err) {
    console.error(err);
    clear(root).append(errorState(err, () => withData(root, names, loader, build)));
  }
}

export function notFound(root, backHref, backLabel) {
  clear(root).append(h('div', { class: 'container section' }, emptyState(t('state.notFound') + '. ' + t('state.notFoundText'), h('a', { class: 'btn btn--secondary', href: backHref }, backLabel))));
  let m = document.querySelector('meta[name="robots"]');
  if (!m) { m = h('meta', { name: 'robots', content: 'noindex' }); document.head.append(m); }
  m.setAttribute('content', 'noindex');
}

export function setMetaDescription(text) {
  const m = document.querySelector('meta[name="description"]');
  if (m && text) m.setAttribute('content', text.slice(0, 150));
}

/* ---------- chips / filters ---------- */
/**
 * options: [{ value, label, count, area }]  selected: Set
 * Zero-count options are hidden unless selected (D15).
 */
export function chipGroup({ legend, key, options, selected, onToggle }) {
  const fs = h('fieldset', null, h('legend', null, legend));
  const row = h('div', { class: 'chips' });
  for (const o of options) {
    const on = selected.has(o.value);
    if (!on && o.count === 0) continue;
    row.append(h('button', {
      type: 'button', class: 'chip', 'aria-pressed': String(on), 'data-area': o.area || null,
      'data-focus-key': key + ':' + o.value, on: { click: () => onToggle(o.value) }
    }, h('span', null, o.label), o.count !== undefined ? h('span', { class: 'chip__count' }, '(' + o.count + ')') : null));
  }
  fs.append(row);
  return fs;
}

export function searchBox({ value, placeholder, onInput, key = 'q', label = t('filter.search'), describedBy = null }) {
  const id = 'search-' + key;
  return h('div', { class: 'field' },
    h('label', { for: id }, label),
    h('div', { class: 'search' }, icon('search'),
      h('input', { type: 'search', id, class: 'search__input', value: value || '', placeholder, autocomplete: 'off', 'aria-describedby': describedBy, 'data-focus-key': 'search:' + key, on: { input: (e) => onInput(e.target.value) } })));
}

export function selectBox({ id, label, value, options, onChange }) {
  const sel = h('select', { id, class: 'select', 'data-focus-key': 'select:' + id, on: { change: (e) => onChange(e.target.value) } },
    options.map((o) => h('option', { value: o.value, selected: o.value === value }, o.label)));
  return h('div', { class: 'field' }, h('label', { for: id }, label), sel);
}

export function token(label, onRemove) {
  return h('button', { type: 'button', class: 'token', 'aria-label': t('a11y.remove', { label }), on: { click: onRemove } }, label, icon('close'));
}

export function resultCount(n, total) {
  return h('p', { class: 'result-count' }, n === total ? t('filter.countAll', { n: total }) : t('filter.count', { n, total }));
}

/* ---------- copy ---------- */
export function copyButton(getText, label = t('cite.copy')) {
  const btn = h('button', { type: 'button', class: 'btn btn--secondary btn--sm copy-btn' }, icon('copy'), h('span', null, label));
  btn.addEventListener('click', async () => {
    try {
      try { await navigator.clipboard.writeText(getText()); } catch (e) {
        // Fallback for browsers/contexts without the async Clipboard API
        const ta = h('textarea', { readonly: '', class: 'visually-hidden' });
        ta.value = getText(); document.body.append(ta); ta.select();
        const ok = document.execCommand('copy'); ta.remove(); btn.focus();
        if (!ok) throw e;
      }
      btn.querySelector('span').textContent = t('cite.copied');
      announce(t('cite.copied'));
      setTimeout(() => { btn.querySelector('span').textContent = label; }, 2000);
    } catch (e) { announce(t('cite.copyFailed')); }
  });
  return btn;
}

export function citeBlock(apaText, bibText) {
  return h('div', { class: 'cite-block' },
    h('h4', null, t('cite.apa')), h('p', null, apaText), copyButton(() => apaText, t('cite.copyApa')),
    h('h4', null, t('cite.bibtex')), h('pre', null, bibText), copyButton(() => bibText, t('cite.copyBib')));
}

/* ---------- cards ---------- */
export function thumb(area) {
  return h('div', { class: 'thumb', 'data-area': area ? area.color : null, 'aria-hidden': 'true' },
    h('div', { class: 'thumb__bars' }, h('span'), h('span'), h('span')));
}

// Uploaded institute photos take priority over topic-specific reference photography.
export const stockPhoto = item => item && !item.image ? STOCK_PHOTOS[item.id] || null : null;
export const photoPath = item => item?.image || stockPhoto(item)?.path || null;
export const photoAlt = item => tr(item?.image ? item.imageAlt : stockPhoto(item)?.alt) || '';

export function photoCredit(item, cls = 'visual-cover__label') {
  const photo = stockPhoto(item);
  return photo ? h('a', { class: [cls, 'stock-photo-credit'], href: photo.source, target: '_blank',
    rel: 'noopener noreferrer', title: t('home.referencePhotoNote'), 'aria-label': t('home.referencePhotoNote') },
    t('home.referencePhoto')) : null;
}

export function detailPhoto(item) {
  const src = photoPath(item);
  if (!src) return null;
  const img = h('img', { class: 'detail-cover', src, alt: photoAlt(item), decoding: 'async' });
  return stockPhoto(item) ? h('div', { class: 'detail-photo' }, img, photoCredit(item, 'detail-photo__credit')) : img;
}

// Use the institute's existing thematic illustrations, never imply these are event photos.
const AREA_COVERS = { 'digital-media': 'misinfo', 'local-public': 'extra-1', environment: 'extra-3' };
const AWARD_COVERS = {
  '2024-11-15-climate-news-award': 'extra-3',
  '2023-07-10-apic-ist-award': 'platforms',
  '2022-12-21-iconi-award': 'extra-1',
  '2021-12-02-research-proposal-awards': 'misinfo'
};
const NEWS_COVERS = { notice: 'default', news: 'methods', event: 'extra-2', award: 'extra-4', media: 'platforms' };
export function visualCover(item, type = 'project') {
  const stem = 'assets/img/covers/' + (type === 'news' ? AWARD_COVERS[item.id] || NEWS_COVERS[item.category] || 'default' : AREA_COVERS[item.areas?.[0]] || 'default');
  const src = photoPath(item);
  const img = src
    ? h('img', { src, alt: photoAlt(item), loading: 'lazy', decoding: 'async' })
    : h('picture', null,
      h('source', { type: 'image/webp', srcset: [400,800,1200].map(w => stem+'-'+w+'.webp '+w+'w').join(', '), sizes: '(min-width: 768px) 50vw, 100vw' }),
      h('img', { src: stem + '-800.jpg', alt: '', loading: 'lazy', decoding: 'async' }));
  return h('div', { class: 'thumb thumb--photo visual-cover' }, img,
    photoCredit(item) || (!src && h('span', { class: 'visual-cover__label' }, t('home.illustration'))));
}

export function newsCard(n, D, level = 'h3') {
  const ext = n.category === 'media' && n.externalUrl;
  const awarded = n.category === 'award';
  const titleLink = ext
    ? externalLink(n.externalUrl, tr(n.title), { class: 'card__link' })
    : lt('a', { class: 'card__link', href: newsHref(n.id) }, n.title);
  return h('article', { class: 'card card--news' },
    visualCover(n, 'news'),
    h('div', { class: 'card__meta' }, h('span', { class: 'label label-caps' }, t('news.category.' + n.category)), timeEl(n.date), exampleBadge(n), isNew(n.date) ? badge('new', t('badge.new')) : null),
    h(level, { class: 'card__title' }, titleLink),
    ext && n.outlet ? lt('p', { class: 'small muted' }, n.outlet) : null,
    lt('p', { class: 'card__text card__clamp' }, n.summary),
    ((awarded && n.externalUrl) || ((ext || awarded) && (n.links || []).length)) ? h('div', { class: 'card__foot' },
      h('p', { class: 'small muted source-label' }, t(awarded ? 'news.coverage' : 'news.alsoIn')),
      h('div', { class: 'card__links' },
        awarded && n.externalUrl ? externalLink(n.externalUrl, n.outlet ? tr(n.outlet) : t('common.external')) : null,
        (n.links || []).map((l) => externalLink(l.url, tr(l.label))))) : null);
}

// Each article uses a relevant existing illustration until a research image is available.
const STUDY_COVERS = {
  '2026-lee-sulbang': 'sulbang',
  '2026-lee-digital-choices': 'dataviz',
  '2026-you-harassed': 'misinfo',
  '2026-kang-harassment': 'platforms',
  '2026-you-home-shopping': 'platforms',
  '2026-lee-ai-policy': 'dataviz',
  '2026-du-virtual-influencers': 'health',
  '2025-lim-ai-announcer': 'extra-3',
  '2025-you-app-repertoire': 'extra-1',
  '2025-jung-asa-briggs': 'default',
  '2024-you-talk-shows': 'misinfo',
  '2024-choi-b-grade': 'platforms',
  '2024-lee-screen-composition': 'methods',
  '2024-wang-carbon-neutrality': 'extra-3',
  '2024-park-metaverse-avatars': 'extra-4',
  '2024-jang-ott': 'platforms',
  '2024-choi-summit': 'extra-1',
  '2024-tran-reality-tourism': 'extra-4',
  '2024-you-battleground': 'misinfo',
  '2024-kim-party-favorability': 'dataviz'
};
export function publicationCover(p) {
  const src = photoPath(p);
  if (src) return h('div', { class: 'research-cover' },
    h('img', { src, alt: photoAlt(p), loading: 'lazy', decoding: 'async' }), photoCredit(p));
  const stem = 'assets/img/covers/' + (STUDY_COVERS[p.id] || 'default');
  const sizes = '(min-width: 1320px) 628px, (min-width: 760px) 48vw, 100vw';
  const srcset = ext => [400, 800, 1200].map(w => stem + '-' + w + '.' + ext + ' ' + w + 'w').join(', ');
  return h('div', { class: 'research-cover' },
    h('picture', null, h('source', { type: 'image/webp', srcset: srcset('webp'), sizes }),
      h('img', { src: stem + '-800.jpg', srcset: srcset('jpg'), sizes, alt: '', loading: 'lazy', decoding: 'async' })),
    h('span', { class: 'visual-cover__label' }, t('home.illustration')));
}

export function studyPreviewCard(p, D) {
  return h('article', { class: 'study-preview' },
    publicationCover(p),
    h('div', { class: 'study-preview__body' },
      h('p', { class: 'study-preview__venue' }, lt('span', null, p.venue), ' · ', String(p.year), exampleBadge(p)),
      h('h3', null, lt('a', { href: pubHref(p.id) }, p.title)),
      h('p', { class: 'study-preview__authors' }, authorList(p.authors, D.peopleById)),
      lt('p', { class: 'study-preview__summary' }, p.summary),
      h('a', { class: 'study-preview__action', href: pubHref(p.id) }, t('home.learnMore'), ' →')));
}

export function recentStudies(publications, limit) {
  return [...publications].sort((a, b) => b.year - a.year || String(b.date || '').localeCompare(String(a.date || ''))).slice(0, limit);
}

export function projectCard(p, D, level = 'h3') {
  const areas = resolve(p.areas, D.areasById, 'area');
  const team = resolve([...(p.lead || []), ...(p.members || [])], D.peopleById, 'person');
  const uniq = [...new Map(team.map((x) => [x.id, x])).values()];
  const pubs = new Set([...(p.publications || []), ...(D.publications || []).filter((x) => (x.projects || []).includes(p.id)).map((x) => x.id)]);
  const tools = new Set([...(p.tools || []), ...(D.tools || []).filter((x) => (x.projects || []).includes(p.id)).map((x) => x.id)]);
  const period = formatDate(p.start) + ' – ' + (p.end ? formatDate(p.end) : t('common.present'));
  return h('article', { class: 'card card--project project-card', 'data-area': areas[0] ? areas[0].color : null },
    visualCover(p),
    h('div', { class: 'badge-row' }, areas.map(areaMarker), statusPill(p.status), exampleBadge(p)),
    h(level, { class: 'card__title' }, lt('a', { class: 'card__link', href: projectHref(p.id) }, p.title)),
    lt('p', { class: 'card__text' }, p.summary),
    p.question ? h('p', { class: 'question' }, h('strong', null, t('common.question') + ': '), tr(p.question)) : null,
    h('div', { class: 'card__meta card__foot' },
      h('span', { class: 'mono xs' }, period),
      uniq.length ? h('span', { class: 'avatar-stack' }, uniq.slice(0, 4).map((x) => avatar(x, D.areasById, 'avatar--xs')), uniq.length > 4 ? h('span', { class: 'more' }, '+' + (uniq.length - 4)) : null) : null,
      h('span', { class: 'xs' }, t('common.outputs', { p: pubs.size, t: tools.size }))));
}

const LINK_ICON = { github: 'github', docs: 'document', download: 'data', website: 'external' };
export function toolCard(tool, D, level = 'h3') {
  const pubs = resolve(tool.publications, D.publicationsById || new Map(), 'publication');
  const maint = resolve(tool.maintainers, D.peopleById, 'person');
  const links = (tool.links || []).filter((l) => l.url);
  const lang = getLang();
  return h('article', { class: 'card card--tool', id: 'tool-' + tool.id },
    h('div', { class: 'card__meta' }, h('span', { class: 'label label-caps' }, t('tool.kind.' + tool.kind)), accessChip(tool.access), exampleBadge(tool)),
    lt(level, { class: 'card__title' }, tool.name),
    lt('p', { class: 'card__text' }, tool.summary),
    h('p', { class: 'mono-meta muted' }, `v${tool.version} · ${t('common.released')} ${formatDate(tool.released)} · ${tool.license}`),
    links.length || tool.doi
      ? h('div', { class: 'card__links' }, links.map((l) => link(l.url, t('link.' + l.kind))), tool.doi ? externalLink('https://doi.org/' + tool.doi, 'DOI') : null)
      : h('p', { class: 'xs muted' }, t('dt.noLinks')),
    maint.length ? h('p', { class: 'small' }, h('span', { class: 'label' }, t('common.maintainers') + ': '), maint.map((m, i) => [i ? ', ' : '', h('a', { href: personHref(m.id), class: 'raise' }, tr(m.name))])) : null,
    pubs.length ? h('p', { class: 'small' }, h('span', { class: 'label' }, t('common.relatedPubs') + ': '), pubs.map((p, i) => [i ? ' · ' : '', lt('a', { href: 'publications.html#pub-' + p.id, class: 'raise' }, p.title)])) : null,
    disclosure(t('cite.howto'), citeBlock(toolApa(tool, D.peopleById, lang), toolBibtex(tool, D.peopleById))));
}

export function pathCard(iconName, title, text, href) {
  return h('article', { class: 'card card--path' }, icon(iconName),
    h('h3', { class: 'card__title' }, h('a', { class: 'card__link', href }, title)),
    h('p', { class: 'card__text small muted' }, text), h('span', { class: 'arrow', 'aria-hidden': 'true' }, '→'));
}

export function personName(person) { return tr(person.name); }

/** Authors list: lab members bold + linked. */
export function authorList(authors, peopleById) {
  return (authors || []).map((a, i) => {
    const sep = i ? ', ' : '';
    if (a.person) {
      const p = peopleById.get(a.person);
      if (p) return [sep, h('a', { href: personHref(p.id) }, tr(p.name))];
      return [sep, a.person];
    }
    return [sep, tr(a.name)];
  });
}
