// index.html: photo hero with an overlay box, a masonry feed of image cards, then a participation box.
// Layout pattern follows large university-lab homepages; content comes from data/*.json.
import { h, lt, mailto } from '../lib/dom.js';
import { t, tr } from '../lib/i18n.js';
import { loadData, isOpen } from '../lib/data.js';
import { projectHref, newsHref, pubHref } from '../lib/url.js';
import { withData, exampleBadge, timeEl } from '../lib/components.js';
import { mountShader } from '../lib/shader.js';

const NAMES = ['site', 'areas', 'projects', 'publications', 'people', 'news', 'tools', 'opportunities', 'figures'];
// research area id → its placeholder cover image (assets/img/covers/<name>-<width>.jpg|webp)
const AREA_COVER = { 'digital-media': 'misinfo', 'local-public': 'extra-1', environment: 'extra-3' };

export async function render(ctx) {
  photoSets = await loadPhotoSets();
  await withData(ctx.root, NAMES, loadData, (D) => build(ctx.root, D));
}

/** Size sets of real photos, written by scripts/photos.py. Missing or broken → photos load as plain <img>. */
let photoSets = {};
async function loadPhotoSets() {
  try {
    const r = await fetch(new URL('../../img/photos/index.json', import.meta.url), { cache: 'no-cache' });
    return r.ok ? ((await r.json()).images || {}) : {};
  } catch { return {}; }
}

const COVER_POOL = ['misinfo', 'extra-1', 'extra-3', 'platforms', 'dataviz', 'health', 'methods', 'extra-2', 'extra-4', 'default'];
let usedCovers = new Set();
/** Placeholder cover: the item's area image if still unused on the page, otherwise the next unused one.
 *  Returns the path stem; scripts/make_images.py writes <stem>-<width>.{jpg,webp} for COVER_WIDTHS. */
function cover(areaId) {
  const own = AREA_COVER[areaId];
  const pick = own && !usedCovers.has(own) ? own : COVER_POOL.find((c) => !usedCovers.has(c)) || 'default';
  usedCovers.add(pick);
  return { stem: 'assets/img/covers/' + pick, widths: COVER_WIDTHS };
}

const HERO_WIDTHS = [640, 960, 1280, 1920, 2560, 3200];
const COVER_WIDTHS = [400, 800, 1200];
// card column width: 1 column < 640px, 2 columns < 1024px, then 3 columns in a ~1200px container
const COVER_SIZES = '(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw';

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

/** One feed card: cover image, kicker, linked title (whole card clickable), dek, "Learn more". */
function feedCard({ href, external, img, kicker, date, title, text, item, size }) {
  const linkAttrs = { class: 'card__link', href };
  if (external) Object.assign(linkAttrs, { target: '_blank', rel: 'noopener' });
  return h('article', { class: ['feed-card', size && 'feed-card--' + size] },
    responsiveImg(img, { class: 'feed-card__img', alt: '', width: 800, height: 500, loading: 'lazy', decoding: 'async' }, COVER_SIZES),
    h('div', { class: 'feed-card__body' },
      h('p', { class: 'feed-card__kicker' }, h('span', null, kicker), date ? timeEl(date) : null, exampleBadge(item)),
      h('h3', { class: 'feed-card__title' }, lt('a', linkAttrs, title),
        external ? h('span', { class: 'visually-hidden' }, ' ' + t('a11y.newTab')) : null),
      text ? lt('p', { class: 'feed-card__text' }, text) : null,
      h('span', { class: 'feed-card__more', 'aria-hidden': 'true' }, t('home.learnMore'), ' ›')));
}

function build(root, D) {
  const site = D.site;
  usedCovers = new Set();

  // 1. hero: full-bleed animated "data aurora" (still image underneath as fallback), headline with one accented word
  const tagline = tr(site.tagline), accent = tr(site.taglineAccent);
  const at = accent ? tagline.lastIndexOf(accent) : -1;
  const headline = at >= 0 ? [tagline.slice(0, at), h('em', { class: 'accent-word' }, accent), tagline.slice(at + accent.length)] : tagline;
  const hero = h('section', { class: 'home-hero', 'aria-labelledby': 'hero-title' },
    responsiveImg(site.heroImage || { stem: 'assets/img/hero', widths: HERO_WIDTHS },
      { class: 'home-hero__img', alt: '', width: 2400, height: 1000, fetchpriority: 'high' }, '100vw'),
    h('div', { class: 'home-hero__shade', 'aria-hidden': 'true' }),
    h('div', { class: 'container home-hero__content' },
      h('div', { class: 'home-hero__copy' },
      h('p', { class: 'eyebrow-pill' }, h('span', { class: 'eyebrow-pill__dot', 'aria-hidden': 'true' }), t('org.affiliated'), ' · ', site.shortName || ''),
      h('h1', { id: 'hero-title', class: 'home-hero__headline' }, headline),
      lt('p', { class: 'home-hero__lede' }, site.mission),
      h('div', { class: 'home-hero__actions' },
        h('a', { class: 'btn btn--pill btn--light', href: 'research.html' }, t('home.ourResearch'), h('span', { 'aria-hidden': 'true' }, ' →')),
        h('a', { class: 'btn btn--pill btn--ghost-light', href: 'join.html#participate' }, t('home.participateCta')))),
      plate()));
  if (!site.heroImage) mountShader(hero);

  // The institute's signboard (navy frame with a burgundy diagonal, white plate, four screws): logo, Korean and English name.
  function plate() {
    const ko = (site.name && site.name.ko) || '', en = (site.name && site.name.en) || '';
    return h('figure', { class: 'signplate', 'aria-hidden': 'true' },
      h('div', { class: 'signplate__panel' },
        ...['tl', 'tr', 'bl', 'br'].map((k) => h('span', { class: 'signplate__screw signplate__screw--' + k })),
        h('img', { class: 'signplate__jbnu', src: 'assets/img/jbnu-logo.png', alt: '', width: 198, height: 50, decoding: 'async' }),
        h('img', { class: 'signplate__mark', src: 'assets/img/logo-mark.png', alt: '', width: 298, height: 148, decoding: 'async' }),
        h('p', { class: 'signplate__ko', lang: 'ko' }, ko),
        h('p', { class: 'signplate__en', lang: 'en' }, en)));
  }

  // 2. feed: pinned item, active projects, latest news, newest publication and tool
  const byDate = (a, b) => String(b.date || '').localeCompare(String(a.date || ''));
  const news = [...D.news].sort(byDate);
  const pinned = news.find((n) => n.pinned);
  const restNews = news.filter((n) => n !== pinned);
  const projects = D.projects.filter((p) => p.status === 'active');
  const pub = [...D.publications].sort((a, b) => (b.year - a.year) || byDate(a, b))[0];
  const tool = [...D.tools].sort((a, b) => String(b.released).localeCompare(String(a.released)))[0];

  const newsCardOf = (n) => feedCard({
    href: n.category === 'media' && n.externalUrl ? n.externalUrl : newsHref(n.id),
    external: n.category === 'media' && !!n.externalUrl,
    img: n.image || cover(n.areas && n.areas[0]),
    kicker: t('news.category.' + n.category), date: n.date, title: n.title, text: n.summary, item: n,
  });
  const projectCardOf = (p) => feedCard({
    href: projectHref(p.id), img: cover(p.areas[0]), kicker: t('home.kicker.project'),
    title: p.title, text: p.summary, item: p,
  });

  const items = [
    pinned && newsCardOf(pinned),
    projects[0] && projectCardOf(projects[0]),
    restNews[0] && newsCardOf(restNews[0]),
    projects[1] && projectCardOf(projects[1]),
    pub && feedCard({ href: pubHref(pub.id), img: cover(pub.areas && pub.areas[0]), kicker: t('pub.type.' + pub.type), title: pub.title, text: pub.plain || pub.summary, item: pub }),
    restNews[1] && newsCardOf(restNews[1]),
    projects[2] && projectCardOf(projects[2]),
    tool && feedCard({ href: 'data-tools.html#tool-' + encodeURIComponent(tool.id), img: cover(tool.areas && tool.areas[0]), kicker: t('home.kicker.tool'), title: tool.name, text: tool.summary || tool.description, item: tool }),
    restNews[2] && newsCardOf(restNews[2]),
  ].filter(Boolean);

  const feed = h('section', { class: 'section home-feed', 'aria-labelledby': 'feed-title' }, h('div', { class: 'container' },
    h('h2', { id: 'feed-title', class: 'visually-hidden' }, t('home.feedTitle')),
    h('div', { class: 'feed' }, items),
    h('p', { class: 'home-feed__more' },
      h('a', { href: 'news.html' }, t('home.allNews'), ' ›'),
      h('a', { href: 'research.html' }, t('home.allResearch'), ' ›'))));

  // 3. participation box (studies recruiting now) + positions
  const studies = D.opportunities.filter((o) => o.kind === 'study' && isOpen(o));
  const positions = D.opportunities.filter((o) => o.kind === 'position' && isOpen(o));
  const join = h('section', { class: 'section', 'aria-labelledby': 'join-title' }, h('div', { class: 'container join-grid' },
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

  root.append(hero, feed, join);
}
