// project.html?id= (BLUEPRINT §4.4)
import { h, lt, paras, link } from '../lib/dom.js';
import { t, tr, setPageTitle } from '../lib/i18n.js';
import { loadData, resolve } from '../lib/data.js';
import { getParams, newsHref, personHref, pubHref } from '../lib/url.js';
import { withData, statusPill, areaMarker, exampleBadge, avatar, notFound, setMetaDescription, timeEl } from '../lib/components.js';
import { setBreadcrumbLeaf } from '../lib/layout.js';
import { renderFigure } from '../lib/charts.js';
import { formatDate } from '../lib/i18n.js';

const NAMES = ['projects', 'areas', 'people', 'publications', 'tools', 'news', 'figures'];

export async function render(ctx) {
  await withData(ctx.root, NAMES, loadData, (D) => build(ctx.root, D));
}

const uniq = (arr) => [...new Map(arr.map((x) => [x.id, x])).values()];

function build(root, D) {
  const id = getParams().id;
  const p = id && D.projectsById.get(id);
  const hero = document.querySelector('.page-hero');
  if (!p) {
    document.querySelector('.page-hero h1').textContent = t('state.notFound');
    notFound(root, 'research.html', t('common.backResearch'));
    return;
  }
  const title = tr(p.title);
  setPageTitle(title);
  setMetaDescription(tr(p.summary));
  setBreadcrumbLeaf(p.title);

  // hero: markers, h1, period
  const h1 = hero.querySelector('h1');
  h1.removeAttribute('data-i18n');
  h1.replaceWith(lt('h1', null, p.title));
  hero.querySelector('.hero-meta')?.remove();
  hero.querySelector('.lede')?.remove();
  const areas = resolve(p.areas, D.areasById, 'area');
  hero.querySelector('h1').before(h('div', { class: 'hero-meta' }, areas.map(areaMarker), statusPill(p.status), exampleBadge(p)));
  hero.querySelector('.container').append(h('p', { class: 'lede mono-meta' }, t('common.period') + ': ' + formatDate(p.start, 'long') + ' – ' + (p.end ? formatDate(p.end, 'long') : t('common.present'))));

  // outputs, forward + reverse links, de-duplicated
  const pubs = uniq([...resolve(p.publications, D.publicationsById, 'publication'), ...D.publications.filter((x) => (x.projects || []).includes(p.id))]);
  const tools = uniq([...resolve(p.tools, D.toolsById, 'tool'), ...D.tools.filter((x) => (x.projects || []).includes(p.id))]);
  const news = uniq([...resolve(p.news, D.newsById, 'news'), ...D.news.filter((x) => (x.projects || []).includes(p.id))]);
  const fig = p.figure && D.figuresById.get(p.figure);

  const outList = (label, items, hrefFn, labelFn) => items.length ? [h('h3', null, label), h('ul', { class: 'link-list' }, items.map((x) => h('li', null, lt('a', { href: hrefFn(x) }, labelFn(x)))))] : [];
  const main = h('div', { class: 'detail__main' },
    p.image ? h('img', { class: 'detail-cover', src: p.image, alt: tr(p.imageAlt) || '', decoding: 'async' }) : null,
    h('section', null, h('div', { class: 'plain-box' }, h('span', { class: 'plain-box__label' }, t('common.plain')), lt('p', null, p.summary))),
    p.question ? h('section', null, h('h2', null, t('common.question')), lt('p', null, p.question)) : null,
    p.method ? h('section', null, h('h2', null, t('common.method')), lt('p', null, p.method)) : null,
    h('section', null, h('h2', null, t('common.details')), paras(p.description)),
    fig ? h('section', { class: 'wide' }, h('h2', null, t('common.keyFigure')), renderFigure(fig)) : null,
    (pubs.length || tools.length || news.length) ? h('section', null, h('h2', null, t('common.outputsTitle')),
      outList(t('common.publications'), pubs, (x) => pubHref(x.id), (x) => x.title),
      outList(t('common.tools'), tools, (x) => 'data-tools.html#tool-' + x.id, (x) => x.name),
      outList(t('common.news'), news, (x) => newsHref(x.id), (x) => x.title)) : null,
    (p.links || []).length ? h('section', null, h('h2', null, t('common.links')), h('ul', null, p.links.map((l) => h('li', null, link(l.url, tr(l.label)))))) : null,
    h('p', null, h('a', { href: 'research.html' }, t('common.backResearch'))));

  const team = uniq(resolve([...(p.lead || []), ...(p.members || [])], D.peopleById, 'person'));
  const aside = h('aside', { class: 'detail__aside', 'aria-label': t('common.team') },
    h('h2', null, t('common.team')),
    team.length ? team.map((m) => h('div', { class: 'mini-person' }, avatar(m, D.areasById, 'avatar--sm'),
      h('div', null, h('a', { href: personHref(m.id) }, tr(m.name)), h('br'), h('span', { class: 'xs muted' }, tr(m.title))))) : h('p', null, t('common.noTeam')),
    h('h2', null, t('common.period')),
    h('p', { class: 'mono-meta' }, timeEl(p.start, 'short', ''), ' – ', p.end ? timeEl(p.end, 'short', '') : t('common.present')),
    p.funding ? [h('h2', null, t('common.funding')), lt('p', null, p.funding)] : null,
    h('h2', null, t('common.areas')),
    h('div', { class: 'chips' }, areas.map((a) => lt('a', { class: 'chip chip--small', 'data-area': a.color, href: 'research.html?area=' + encodeURIComponent(a.id) }, a.name))));

  root.append(h('div', { class: 'container detail' }, main, aside));
}
