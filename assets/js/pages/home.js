// index.html (BLUEPRINT §4.1): 8 sections in fixed order.
import { h, lt, icon, mailto } from '../lib/dom.js';
import { t, tr, formatNumber, parseDate } from '../lib/i18n.js';
import { loadData, resolve, isOpen } from '../lib/data.js';
import { projectHref, pubHref } from '../lib/url.js';
import { withData, sectionHead, pathCard, newsCard, toolCard, statusPill, areaMarker, exampleBadge, badge, timeEl, authorList, isNew } from '../lib/components.js';
import { renderFigure, heroArt } from '../lib/charts.js';

const NAMES = ['site', 'areas', 'projects', 'publications', 'people', 'news', 'tools', 'opportunities', 'figures'];

export async function render(ctx) {
  await withData(ctx.root, NAMES, loadData, (D) => build(ctx.root, D));
}

function build(root, D) {
  const site = D.site;
  // 1. hero
  const activeCount = D.projects.filter((p) => p.status === 'active').length;
  const openTools = D.tools.filter((x) => x.access === 'open').length;
  const stat = (value, label) => h('div', { class: 'stat', role: 'listitem' }, h('span', { class: 'stat__value' }, formatNumber(value)), h('span', { class: 'stat__label' }, label));
  const hero = h('section', { class: 'hero', 'aria-labelledby': 'hero-title' }, h('div', { class: 'container hero__grid' },
    h('div', null,
      h('p', { class: 'eyebrow', lang: 'en' }, t('home.eyebrow')),
      lt('h1', { id: 'hero-title' }, site.tagline),
      lt('p', { class: 'lede' }, site.mission),
      h('div', { class: 'btn-row' },
        h('a', { class: 'btn btn--primary', href: 'research.html' }, t('home.explore')),
        h('a', { class: 'btn btn--secondary', href: 'join.html' }, t('home.getInvolved'))),
      h('div', { class: 'stats', role: 'list', 'aria-label': t('home.stats') },
        stat(activeCount, t('home.stat.active')), stat(D.publications.length, t('home.stat.pubs')), stat(openTools, t('home.stat.tools')))),
    h('div', { class: 'hero__art' }, heroArt())));

  // 2. paths
  const paths = h('section', { class: 'section', 'aria-labelledby': 'paths-title' }, h('div', { class: 'container' },
    sectionHead(t('home.paths'), null, 'h2', 'paths-title'),
    h('div', { class: 'paths' },
      pathCard('path-student', t('path.students.title'), t('path.students.text'), 'join.html#students'),
      pathCard('path-research', t('path.researchers.title'), t('path.researchers.text'), 'publications.html'),
      pathCard('path-press', t('path.press.title'), t('path.press.text'), 'about.html#press'),
      pathCard('path-partner', t('path.partners.title'), t('path.partners.text'), 'join.html#collaborate'))));

  // 3. featured research
  const fp = D.projectsById.get(site.featured && site.featured.project) || D.projects.find((p) => p.status === 'active');
  let featured = null;
  if (fp) {
    const fig = fp.figure && D.figuresById.get(fp.figure);
    featured = h('section', { class: 'section', 'aria-labelledby': 'featured-title' }, h('div', { class: 'container' },
      sectionHead(t('home.featured'), null, 'h2', 'featured-title'),
      h('div', { class: 'featured' },
        h('div', null,
          h('div', { class: 'badge-row' }, resolve(fp.areas, D.areasById).map(areaMarker), statusPill(fp.status), exampleBadge(fp)),
          lt('h3', null, fp.title),
          h('div', { class: 'plain-box' }, h('span', { class: 'plain-box__label' }, t('common.plain')), lt('p', null, fp.summary)),
          h('a', { class: 'btn btn--primary', href: projectHref(fp.id) }, t('common.viewProject'))),
        h('div', null, fig ? renderFigure(fig) : heroArt()))));
  }

  // 4. research areas
  const areas = [...D.areas].sort((a, b) => a.order - b.order);
  const areasSec = h('section', { class: 'section section--surface', 'aria-labelledby': 'areas-title' }, h('div', { class: 'container' },
    sectionHead(t('home.areas'), { href: 'research.html#areas' }, 'h2', 'areas-title'),
    h('div', { class: 'areas-grid' }, areas.map((a) => {
      const n = D.projects.filter((p) => p.areas.includes(a.id)).length;
      return h('article', { class: 'card area-tile', 'data-area': a.color },
        icon(a.icon),
        h('h3', { class: 'card__title' }, lt('a', { class: 'card__link', href: 'research.html?area=' + encodeURIComponent(a.id) }, a.name)),
        lt('p', { class: 'card__text small' }, a.summary),
        h('span', { class: 'count' }, t('common.projectsCount', { n })));
    }))));

  // 5. latest news (pinned + newest, 3 total) + upcoming strip
  const sorted = [...D.news].sort((a, b) => b.date.localeCompare(a.date));
  const pinned = sorted.find((n) => n.pinned);
  const latest = [pinned, ...sorted.filter((n) => n !== pinned)].filter(Boolean).slice(0, 3);
  const now = new Date();
  const upcoming = D.news.filter((n) => n.category === 'event' && n.event && parseDate(n.event.start) >= now)
    .sort((a, b) => a.event.start.localeCompare(b.event.start))[0];
  const newsSec = h('section', { class: 'section', 'aria-labelledby': 'news-title' }, h('div', { class: 'container' },
    sectionHead(t('home.news'), { href: 'news.html' }, 'h2', 'news-title'),
    upcoming ? h('p', { class: 'upcoming-strip' }, h('strong', null, t('home.upcoming')), timeEl(upcoming.event.start), lt('a', { href: 'news-item.html?id=' + encodeURIComponent(upcoming.id) }, upcoming.title)) : null,
    h('div', { class: 'grid grid--3' }, latest.map((n) => newsCard(n, D)))));

  // 6. recent publications
  const pubs = [...D.publications].sort((a, b) => (b.year - a.year) || String(b.date || '').localeCompare(String(a.date || ''))).slice(0, 3);
  const pubSec = h('section', { class: 'section section--surface', 'aria-labelledby': 'pubs-title' }, h('div', { class: 'container' },
    sectionHead(t('home.pubs'), { href: 'publications.html' }, 'h2', 'pubs-title'),
    h('ul', { class: 'compact-list' }, pubs.map((p) => h('li', null,
      h('div', { class: 'badge-row' }, h('span', { class: 'badge badge--type' }, t('pub.type.' + p.type)), exampleBadge(p), isNew(p.date) ? badge('new', t('badge.new')) : null),
      h('h3', null, lt('a', { href: pubHref(p.id) }, p.title)),
      h('p', { class: 'small' }, authorList(p.authors, D.peopleById)),
      h('p', { class: 'small muted' }, h('em', null, tr(p.venue)), ', ', String(p.year)))))));

  // 7. data & tools (2 newest)
  const tools = [...D.tools].sort((a, b) => String(b.released).localeCompare(String(a.released))).slice(0, 2);
  const toolSec = h('section', { class: 'section', 'aria-labelledby': 'tools-title' }, h('div', { class: 'container' },
    sectionHead(t('home.tools'), { href: 'data-tools.html' }, 'h2', 'tools-title'),
    h('div', { class: 'grid grid--2' }, tools.map((x) => toolCard(x, D))),
    h('p', { class: 'small muted' }, t('home.toolsNote'))));

  // 8. recruitment band (D42)
  const openPos = D.opportunities.filter((o) => o.kind === 'position' && isOpen(o));
  const band = h('section', { class: 'recruit-band', 'aria-labelledby': 'recruit-title' }, h('div', { class: 'container recruit-band__inner' },
    openPos.length
      ? [h('div', null, h('h2', { id: 'recruit-title' }, t('home.recruitOpen')), h('p', null, t('home.recruitOpenText', { n: openPos.length }))),
         h('a', { class: 'btn btn--accent', href: 'join.html#positions' }, t('home.recruitCta'))]
      : [h('div', null, h('h2', { id: 'recruit-title' }, t('home.recruitClosed')), h('p', null, t('home.recruitClosedText'))),
         h('a', { class: 'btn btn--accent', href: mailto(site.email, t('mail.apply')) }, t('home.recruitClosedCta'))]));

  root.append(...[hero, paths, featured, areasSec, newsSec, pubSec, toolSec, band].filter(Boolean));
}
