// index.html: research-led editorial homepage. All content is sourced from data/*.json.
import { h, lt, mailto, icon } from '../lib/dom.js';
import { t, trInfo, tr } from '../lib/i18n.js';
import { loadData, isOpen } from '../lib/data.js';
import { projectHref, newsHref, pubHref } from '../lib/url.js';
import { withData, exampleBadge, timeEl, areaMarker, statusPill } from '../lib/components.js';

const NAMES = ['site', 'areas', 'projects', 'publications', 'news', 'tools', 'opportunities'];
// research area id → its placeholder cover image (assets/img/covers/<name>-<width>.jpg|webp)
const AREA_COVER = { 'digital-media': 'misinfo', 'local-public': 'extra-1', environment: 'extra-3' };

export async function render(ctx) {
  const photos = loadPhotoSets();
  const loader = async (...names) => {
    const [sets, data] = await Promise.all([photos, loadData(...names)]);
    photoSets = sets;
    return data;
  };
  await withData(ctx.root, NAMES, loader, (D) => build(ctx.root, D));
}

/** Size sets of real photos, written by scripts/photos.py. Missing or broken → photos load as plain <img>. */
let photoSets = {};
async function loadPhotoSets() {
  try {
    const r = await fetch(new URL('../../img/photos/index.json', import.meta.url), { cache: 'no-cache' });
    return r.ok ? ((await r.json()).images || {}) : {};
  } catch { return {}; }
}

// Existing illustrative covers are used until the institute supplies research photography.
function cover(areaId) {
  return { stem: 'assets/img/covers/' + (AREA_COVER[areaId] || 'default'), widths: COVER_WIDTHS };
}

const HERO_WIDTHS = [640, 960, 1280, 1920, 2560, 3200];
const COVER_WIDTHS = [400, 800, 1200];

/** <picture> with WebP + JPEG srcsets for a generated cover or a processed photo; a plain <img> for any other URL. */
function responsiveImg(src, attrs, sizes) {
  if (typeof src === 'string') {
    const p = photoSets[src];
    if (!p || !Array.isArray(p.widths) || !p.widths.length) return h('img', { ...attrs, src });
    const stem = src.slice(0, -4);
    const set = (ext) => p.widths.map((w) => `${stem}-${w}.${ext} ${w}w`).join(', ');
    const dims = p.width && p.height ? { width: p.width, height: p.height } : {};
    return h('picture', null,
      h('source', { type: 'image/webp', srcset: set('webp'), sizes }),
      h('img', { ...attrs, ...dims, src, srcset: set('jpg'), sizes }));
  }
  const set = (ext) => src.widths.map((w) => `${src.stem}-${w}.${ext} ${w}w`).join(', ');
  const fallback = `${src.stem}-${src.widths[Math.min(1, src.widths.length - 1)]}.jpg`;
  return h('picture', null,
    h('source', { type: 'image/webp', srcset: set('webp'), sizes }),
    h('img', { ...attrs, src: fallback, srcset: set('jpg'), sizes }));
}

/** Consistent headings and meaningful destination links. */
function homeHead(id, title, href, label) {
  return h('div', { class: 'home-head' },
    h('h2', { id }, title),
    href && h('a', { class: 'home-more', href }, label, h('span', { 'aria-hidden': 'true' }, ' →')));
}

function projectMeta(p, D) {
  return h('div', { class: 'home-meta' }, statusPill(p.status), exampleBadge(p),
    (p.areas || []).slice(0, 1).map((id) => areaMarker(D.areasById.get(id))));
}

function projectRow(p, D) {
  return h('article', { class: 'home-project-row' },
    projectMeta(p, D),
    h('h3', null, lt('a', { href: projectHref(p.id) }, p.title)),
    lt('p', null, p.summary));
}

function build(root, D) {
  const site = D.site;
  const tagline = trInfo(site.tagline);
  const accent = tr(site.taglineAccent);
  const at = accent ? tagline.text.lastIndexOf(accent) : -1;
  const headline = at >= 0 ? [tagline.text.slice(0, at), h('span', { class: 'home-hero__accent' }, accent), tagline.text.slice(at + accent.length)] : tagline.text;

  // A calm editorial lockup: existing illustration on the right, no duplicate logo.
  // The original bilingual tagline and mission remain editable in site.json.
  const hero = h('section', { class: 'home-hero', 'aria-labelledby': 'hero-title' },
    h('div', { class: 'home-hero__visual', 'aria-hidden': 'true' },
      responsiveImg(site.heroImage || { stem: 'assets/img/hero', widths: HERO_WIDTHS },
        { class: 'home-hero__img', alt: '', width: 2400, height: 1000, fetchpriority: 'high', decoding: 'async' },
        '(min-width: 900px) 65vw, 100vw')),
    h('div', { class: 'home-hero__shade', 'aria-hidden': 'true' }),
    h('div', { class: 'container home-hero__content' },
      h('div', { class: 'home-hero__copy' },
        h('p', { class: 'home-hero__affiliation' }, t('org.affiliated'), ' · ', site.shortName || ''),
        h('h1', { id: 'hero-title', class: 'home-hero__headline', lang: tagline.lang }, headline),
        lt('p', { class: 'home-hero__lede' }, site.mission),
        h('div', { class: 'home-hero__actions' },
          h('a', { class: 'btn btn--light', href: 'research.html' }, t('home.ourResearch'), h('span', { 'aria-hidden': 'true' }, ' →')),
          h('a', { class: 'btn btn--ghost-light', href: 'about.html#overview' }, t('home.aboutInstitute'))))));

  // Research taxonomy is the first navigation layer after the introduction.
  const areas = [...D.areas].sort((a, b) => a.order - b.order);
  const researchAreas = h('section', { class: 'section home-areas', 'aria-labelledby': 'home-areas-title' },
    h('div', { class: 'container' },
      homeHead('home-areas-title', t('home.areas'), 'research.html#areas', t('home.allResearch')),
      h('div', { class: 'home-area-grid' }, areas.map((a) =>
        h('article', { class: 'home-area-card', 'data-area': a.color },
          h('span', { class: 'home-area-card__icon' }, icon(a.icon)),
          h('h3', null, lt('a', { class: 'card__link', href: 'research.html?area=' + encodeURIComponent(a.id) + '#projects' }, a.name)),
          lt('p', null, a.summary),
          h('span', { class: 'home-area-card__arrow', 'aria-hidden': 'true' }, '→'))))));

  // A single lead story selected by site.featured, supported by other active projects.
  const active = D.projects.filter(p => p.status === 'active');
  const featured = D.projectsById.get(site.featured?.project) || active[0] || D.projects[0];
  const moreProjects = [...active, ...D.projects.filter(p => p.status !== 'active')]
    .filter(p => p.id !== featured?.id).slice(0, 2);
  const featuredResearch = featured && h('section', { class: 'section home-featured', 'aria-labelledby': 'home-featured-title' },
    h('div', { class: 'container' },
      homeHead('home-featured-title', t('home.featured'), 'research.html#projects', t('home.allResearch')),
      h('div', { class: ['home-featured__grid', !moreProjects.length && 'home-featured__grid--single'] },
        h('article', { class: 'home-lead' },
          responsiveImg(featured.image || cover(featured.areas?.[0]),
            { class: 'home-lead__image', alt: '', width: 800, height: 500, loading: 'lazy', decoding: 'async' },
            '(min-width: 1024px) 720px, 100vw'),
          h('div', { class: 'home-lead__body' },
            projectMeta(featured, D),
            h('h3', null, lt('a', { class: 'card__link', href: projectHref(featured.id) }, featured.title)),
            lt('p', null, featured.summary),
            h('span', { class: 'home-lead__action', 'aria-hidden': 'true' }, t('home.learnMore'), ' →'))),
        moreProjects.length ? h('div', { class: 'home-project-list' }, moreProjects.map(p => projectRow(p, D))) : null)));

  // Publications and news deliberately use different visual treatments.
  const byDate = (a, b) => String(b.date || '').localeCompare(String(a.date || ''));
  const pubs = [...D.publications].sort((a, b) =>
    Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || b.year - a.year || byDate(a, b)).slice(0, 4);
  const news = [...D.news].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || byDate(a, b)).slice(0, 4);
  const publicationRows = pubs.map(p => h('article', { class: 'home-publication' },
    h('p', { class: 'home-meta' }, lt('span', { class: 'home-venue' }, p.venue || { ko: t('pub.type.' + p.type), en: t('pub.type.' + p.type) }),
      h('span', { class: 'mono' }, p.year), exampleBadge(p)),
    h('h3', null, lt('a', { href: pubHref(p.id) }, p.title))));
  const newsRows = news.map(n => {
    const external = n.category === 'media' && !!n.externalUrl;
    return h('article', { class: ['home-news-row', n.image && 'home-news-row--photo'] },
      n.image ? responsiveImg(n.image, { class: 'home-news-row__image', alt: '', width: 400, height: 250, loading: 'lazy', decoding: 'async' }, '104px') : null,
      h('div', { class: 'home-news-row__body' },
      h('p', { class: 'home-meta' }, timeEl(n.date), h('span', null, t('news.category.' + n.category)), exampleBadge(n)),
      h('h3', null, lt('a', { href: external ? n.externalUrl : newsHref(n.id), ...(external ? { target: '_blank', rel: 'noopener', class: 'ext' } : {}) }, n.title),
        external && h('span', { class: 'visually-hidden' }, ' ' + t('a11y.newTab')))));
  });
  const outputs = h('div', { class: 'section home-outputs' }, h('div', { class: 'container home-outputs__grid' },
    h('section', { 'aria-labelledby': 'home-pubs-title' },
      homeHead('home-pubs-title', t('home.selectedPubs'), 'publications.html', t('home.allPubs')),
      publicationRows.length ? h('div', { class: 'home-list' }, publicationRows) : h('p', { class: 'muted' }, t('state.empty'))),
    h('section', { 'aria-labelledby': 'home-news-title' },
      homeHead('home-news-title', t('home.news'), 'news.html', t('home.allNews')),
      newsRows.length ? h('div', { class: 'home-list' }, newsRows) : h('p', { class: 'muted' }, t('state.empty')))));

  // The research cluster is optional content, managed alongside the institute's profile.
  const miracle = site.miracle && h('section', { class: 'home-network', 'aria-labelledby': 'home-network-title' },
    h('div', { class: 'container home-network__inner' },
      h('div', { class: 'home-network__copy' },
        h('p', { class: 'home-network__kicker' }, t('home.collaboration')),
        lt('h2', { id: 'home-network-title' }, site.miracle.title),
        lt('p', { class: 'home-network__name' }, site.miracle.fullName),
        lt('p', { class: 'home-network__description' }, site.miracle.description),
        h('div', { class: 'home-network__actions' },
          h('a', { class: 'btn btn--light', href: 'about.html#partners' }, t('home.partnerships'), h('span', { 'aria-hidden': 'true' }, ' →')),
          h('a', { class: 'btn btn--ghost-light', href: 'join.html#collaborate' }, t('home.collaborate')))),
      h('div', { class: 'home-network__themes' }, (site.miracle.themes || []).map((x) =>
        h('div', { class: 'home-network__theme' }, icon(x.icon), lt('span', null, x.title))))));

  // Preserve the existing data/tools path without mixing assets into news.
  const tool = [...D.tools].sort((a, b) => String(b.released).localeCompare(String(a.released)))[0];
  const resources = h('section', { class: 'section home-resources', 'aria-labelledby': 'home-resources-title' },
    h('div', { class: 'container home-resources__inner' },
      h('div', null, h('h2', { id: 'home-resources-title' }, t('home.tools')),
        h('p', null, t('home.toolsNote'))),
      tool && h('div', { class: 'home-resources__item' },
        h('p', { class: 'home-meta' }, t('home.kicker.tool'), exampleBadge(tool)),
        lt('a', { href: 'data-tools.html#tool-' + encodeURIComponent(tool.id) }, tool.name)),
      h('a', { class: 'btn btn--secondary', href: 'data-tools.html' }, t('home.allTools'), h('span', { 'aria-hidden': 'true' }, ' →'))));

  // Participation box (studies recruiting now) + positions
  const studies = D.opportunities.filter((o) => o.kind === 'study' && isOpen(o));
  const positions = D.opportunities.filter((o) => o.kind === 'position' && isOpen(o));
  const join = h('section', { class: 'section home-join', 'aria-labelledby': 'join-title' }, h('div', { class: 'container join-grid' },
    h('div', { class: 'join-box' },
      h('h2', { id: 'join-title' }, t('home.participate')),
      h('p', null, t('home.participateText')),
      studies.length
        ? h('ul', { class: 'join-box__list' }, studies.map((o) => h('li', null,
            lt('a', { href: 'join.html#participate' }, o.title), exampleBadge(o),
            o.closes ? h('span', { class: 'small muted' }, ' · ', t('home.closes'), ' ', timeEl(o.closes)) : null)))
        : h('p', { class: 'muted' }, t('home.noStudies')),
      h('a', { class: 'btn btn--primary', href: 'join.html#participate' }, t('home.participateCta'))),
    h('div', { class: 'join-box join-box--alt' },
      h('h2', null, positions.length ? t('home.recruitOpen') : t('home.recruitClosed')),
      h('p', null, positions.length ? t('home.recruitOpenText', { n: positions.length }) : t('home.recruitClosedText')),
      positions.length
        ? h('a', { class: 'btn btn--secondary', href: 'join.html#positions' }, t('home.recruitCta'))
        : h('a', { class: 'btn btn--secondary', href: mailto(site.email, t('mail.apply')) }, t('home.recruitClosedCta')))));

  root.append(...[hero, researchAreas, featuredResearch, outputs, miracle, resources, join].filter(Boolean));
}
