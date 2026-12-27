// index.html: research-led editorial homepage. All content is sourced from data/*.json.
import { h, lt, mailto, icon } from '../lib/dom.js';
import { t, trInfo, tr } from '../lib/i18n.js';
import { loadData, isOpen } from '../lib/data.js';
import { projectHref, newsHref, pubHref } from '../lib/url.js';
import { withData, exampleBadge, timeEl, areaMarker, statusPill, authorList } from '../lib/components.js';

const NAMES = ['site', 'areas', 'projects', 'publications', 'news', 'tools', 'opportunities', 'people'];
// research area id → its placeholder cover image (assets/img/covers/<name>-<width>.jpg|webp)
const AREA_COVER = { 'digital-media': 'misinfo', 'local-public': 'extra-1', environment: 'extra-3' };

let disposeCarousel = () => {};

export async function render(ctx) {
  disposeCarousel();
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

// Keep this list data-driven: a featured project first, then the latest active
// projects and pinned/recent news. Never treat a placeholder as a real result.
/** Thumbnails drawn for the papers introduced in the MIRACLE section. */
const PUB_COVERS = {
  '2026-lee-sulbang': { stem: 'sulbang', alt: { ko: '술병과 잔, 안주가 나오는 영상 화면이 음식, 관계, 음악, 감정, 대화, 시청을 뜻하는 그림과 선으로 이어진 삽화', en: 'Illustration of a video showing a bottle, glasses and a snack, linked by lines to icons for food, relationships, music, emotion, conversation and viewing' } }
};
const SLIDE_COVERS = {
  'health-misinfo-trust': 'health',
  'feed-audit': 'platforms',
  'chart-literacy': 'dataviz',
  'climate-frames': 'extra-3',
  '2026-12-05-winter-symposium': 'extra-2',
  '2026-11-20-paper-published': 'methods',
  '2026-11-11-miracle-project': 'default'
};
const NEWS_COVERS = { notice: 'default', event: 'extra-2', award: 'extra-4', media: 'misinfo', news: 'methods' };
const newer = (a, b) => String(b.date || b.start || '').localeCompare(String(a.date || a.start || ''));

function makeCarousel(D) {
  const projects = [...D.projects].filter(p => p.status === 'active' || p.id === D.site.featured?.project)
    .sort((a, b) => Number(b.id === D.site.featured?.project) - Number(a.id === D.site.featured?.project) || newer(a, b))
    .slice(0, 3);
  const news = [...D.news].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || newer(a, b)).slice(0, 3);
  const slides = [];
  for (let i = 0; i < Math.max(projects.length, news.length); i++) {
    if (projects[i]) slides.push({ type: 'project', item: projects[i] });
    if (news[i]) slides.push({ type: 'news', item: news[i] });
  }
  if (!slides.length) return null;

  const label = s => s.type === 'project' ? t('home.kicker.project') : t('news.category.' + s.item.category);
  const image = s => s.item.image || { stem: 'assets/img/covers/' +
    (SLIDE_COVERS[s.item.id] || (s.type === 'news' ? NEWS_COVERS[s.item.category] : AREA_COVER[s.item.areas?.[0]]) || 'default'), widths: COVER_WIDTHS };
  const href = s => s.type === 'project' ? projectHref(s.item.id) : newsHref(s.item.id);
  const panels = slides.map((s, i) => {
    const n = s.item;
    return h('article', { class: 'home-slide', id: 'home-slide-' + i, hidden: i !== 0,
      'aria-roledescription': t('home.slide'), 'aria-label': t('home.slidePosition', { n: i + 1, total: slides.length }) },
      h('div', { class: 'home-slide__media' },
        responsiveImg(image(s), { class: 'home-slide__image', alt: tr(n.imageAlt) || '',
          loading: i === 0 ? 'eager' : 'lazy', fetchpriority: i === 0 ? 'high' : 'auto', decoding: 'async' },
          '100vw'),
        !n.image && h('span', { class: 'home-slide__image-note' }, t('home.illustration'))),
      h('div', { class: 'home-slide__copy' },
        h('div', { class: 'home-slide__meta' }, h('span', { class: 'home-slide__type' }, label(s)),
          s.type === 'news' ? timeEl(n.date) : statusPill(n.status), exampleBadge(n)),
        lt('h2', { class: 'home-slide__title' }, n.title),
        lt('p', { class: 'home-slide__summary' }, n.summary),
        h('a', { href: href(s), class: 'home-slide__link' }, t('home.learnMore'), h('span', { 'aria-hidden': 'true' }, '→'))));
  });

  const thumbs = slides.map((s, i) => h('button', { class: 'home-slide-thumb', type: 'button',
    'aria-label': t('home.showSlide', { title: tr(s.item.title) }), 'aria-controls': panels[i].id,
    'aria-current': i === 0 ? 'true' : 'false', 'data-slide-index': i },
    responsiveImg(image(s), { class: 'home-slide-thumb__image', alt: '', decoding: 'async', loading: 'lazy' }, '(min-width: 1320px) 210px, (min-width: 900px) 17vw, 200px'),
    h('span', { class: 'home-slide-thumb__type' }, label(s)),
    lt('span', { class: 'home-slide-thumb__title' }, s.item.title)));
  const region = h('div', { class: 'home-carousel', role: 'region', 'aria-roledescription': t('home.carousel'),
    'aria-label': t('home.feedTitle') });
  const stage = h('div', { class: 'home-carousel__stage', 'aria-live': 'off' }, panels);
  const counter = h('span', { class: 'home-carousel__count', 'aria-hidden': 'true' });
  const announce = h('span', { class: 'visually-hidden', role: 'status', 'aria-live': 'polite' });
  const strip = h('div', { class: 'home-carousel__thumbs' }, thumbs);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0, playing = !motion.matches, timer, hovered = false, focusWithin = false;
  const DELAY = 6000;
  const prev = h('button', { type: 'button', class: 'home-carousel__control', 'aria-label': t('home.prevSlide') }, '‹');
  const next = h('button', { type: 'button', class: 'home-carousel__control', 'aria-label': t('home.nextSlide') }, '›');
  const play = h('button', { type: 'button', class: 'home-carousel__control home-carousel__play' });
  const controls = h('div', { class: 'home-carousel__controls' }, counter, prev, play, next);
  region.append(stage, h('div', { class: 'home-carousel__bar' },
    h('h2', { class: 'home-carousel__heading' }, t('home.feedTitle')), slides.length > 1 && controls), slides.length > 1 && strip, announce);

  function schedule() {
    clearTimeout(timer);
    if (playing && !hovered && !focusWithin && !document.hidden && slides.length > 1) {
      timer = setTimeout(() => {
        if (region.isConnected) select(current + 1, false);
      }, DELAY);
    }
  }
  function updatePlay() {
    play.textContent = playing ? 'Ⅱ' : '▶';
    play.setAttribute('aria-label', t(playing ? 'home.pauseSlides' : 'home.playSlides'));
    play.title = play.getAttribute('aria-label');
    schedule();
  }
  function select(index, manual) {
    current = (index + slides.length) % slides.length;
    panels.forEach((p, i) => { p.hidden = i !== current; });
    thumbs.forEach((b, i) => b.setAttribute('aria-current', String(i === current)));
    counter.textContent = String(current + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
    // Keep the selected thumbnail in view without scrolling the whole page.
    const active = thumbs[current], offset = active.offsetLeft;
    if (offset < strip.scrollLeft || offset + active.offsetWidth > strip.scrollLeft + strip.clientWidth)
      strip.scrollLeft = Math.max(0, offset - (strip.clientWidth - active.offsetWidth) / 2);
    if (manual) announce.textContent = t('home.slidePosition', { n: current + 1, total: slides.length }) + ': ' + tr(slides[current].item.title);
    schedule();
  }
  const events = new AbortController();
  const on = (node, name, fn) => node.addEventListener(name, fn, { signal: events.signal });
  function manual(index) { select(index, true); }
  on(prev, 'click', () => manual(current - 1));
  on(next, 'click', () => manual(current + 1));
  on(play, 'click', () => { playing = !playing; updatePlay(); });
  thumbs.forEach((b, i) => on(b, 'click', () => manual(i)));
  on(region, 'keydown', e => {
    if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.target.closest('a')) return;
    e.preventDefault();
    manual(current + (e.key === 'ArrowRight' ? 1 : -1));
    if (document.activeElement?.classList.contains('home-slide-thumb')) thumbs[current].focus({ preventScroll: true });
  });
  on(region, 'pointerenter', e => { if (e.pointerType !== 'touch') { hovered = true; schedule(); } });
  on(region, 'pointerleave', () => { hovered = false; schedule(); });
  on(region, 'focusin', () => { focusWithin = true; schedule(); });
  on(region, 'focusout', e => { if (!region.contains(e.relatedTarget)) { focusWithin = false; schedule(); } });
  on(document, 'visibilitychange', schedule);
  on(motion, 'change', e => { if (e.matches) { playing = false; updatePlay(); } });
  disposeCarousel();
  disposeCarousel = () => { clearTimeout(timer); events.abort(); };
  select(0, false);
  updatePlay();
  return region;
}

function build(root, D) {
  const site = D.site;
  const tagline = trInfo(site.tagline);
  const accent = tr(site.taglineAccent);
  const at = accent ? tagline.text.lastIndexOf(accent) : -1;
  const headline = at >= 0 ? [tagline.text.slice(0, at), h('span', { class: 'home-hero__accent' }, accent), tagline.text.slice(at + accent.length)] : tagline.text;

  // Place current research and news in the central visual, not below a separate hero.
  const hero = h('section', { class: 'home-hero', 'aria-labelledby': 'hero-title' },
    h('div', { class: 'container' },
      h('div', { class: 'home-hero__intro' },
        h('div', { class: 'home-hero__identity' },
          h('p', { class: 'home-hero__affiliation' }, h('span', { lang: 'en' }, site.name.en || site.shortName || '')),
          h('h1', { id: 'hero-title', class: 'home-hero__headline', lang: tagline.lang }, headline)),
        lt('p', { class: 'home-hero__lede' }, site.mission)),
      makeCarousel(D)));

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
  const jointPapers = (site.miracle?.publications || []).map(id => D.publicationsById.get(id)).filter(Boolean);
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
        h('div', { class: 'home-network__theme' }, icon(x.icon), lt('span', null, x.title)))),
      jointPapers.length > 0 && h('div', { class: 'home-network__papers' },
        h('h3', null, t('home.jointPapers')),
        jointPapers.map(p => h('article', { class: ['home-network__paper', PUB_COVERS[p.id] && 'home-network__paper--image'] },
          PUB_COVERS[p.id] && responsiveImg({ stem: 'assets/img/covers/' + PUB_COVERS[p.id].stem, widths: COVER_WIDTHS },
            { class: 'home-network__image', alt: tr(PUB_COVERS[p.id].alt), width: 800, height: 500, loading: 'lazy', decoding: 'async' }, '(min-width: 840px) 400px, 92vw'),
          h('div', null,
          h('h4', null, lt('a', { href: pubHref(p.id) }, p.title)),
          h('p', { class: 'home-network__byline' }, authorList(p.authors, D.peopleById)),
          h('p', { class: 'home-network__byline' }, tr(p.venue), ', ', String(p.year)),
          lt('p', null, p.summary)))))));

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
